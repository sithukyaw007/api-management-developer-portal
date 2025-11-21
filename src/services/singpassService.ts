import * as Constants from "../constants";
import { HttpClient, HttpMethod } from "@paperbits/common/http";
import { Router } from "@paperbits/common/routing";
import { RouteHelper } from "../routing/routeHelper";
import { Utils } from "../utils";
import { UsersService } from "./usersService";
import { ISingpassService } from "./ISingpassService";

/**
 * Service for operations with Singpass MyInfo identity provider.
 */
export class SingpassService implements ISingpassService {
    constructor(
        private readonly router: Router,
        private readonly routeHelper: RouteHelper,
        private readonly usersService: UsersService,
        private readonly httpClient: HttpClient
    ) { }

    /**
     * Generates a random string for PKCE code verifier.
     * @param {number} length - Length of the random string.
     */
    private generateRandomString(length: number): string {
        const charset = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~";
        let result = "";
        const randomValues = new Uint8Array(length);
        crypto.getRandomValues(randomValues);
        
        for (let i = 0; i < length; i++) {
            result += charset[randomValues[i] % charset.length];
        }
        
        return result;
    }

    /**
     * Generates SHA-256 hash of the code verifier for PKCE code challenge.
     * @param {string} codeVerifier - The code verifier string.
     */
    private async generateCodeChallenge(codeVerifier: string): Promise<string> {
        const encoder = new TextEncoder();
        const data = encoder.encode(codeVerifier);
        const hash = await crypto.subtle.digest("SHA-256", data);
        
        // Convert hash to base64url encoding
        return btoa(String.fromCharCode(...new Uint8Array(hash)))
            .replace(/\+/g, "-")
            .replace(/\//g, "_")
            .replace(/=/g, "");
    }

    /**
     * Fetches user information from MyInfo Person API.
     * @param {string} accessToken - OAuth2 access token.
     * @param {string} personEndpoint - MyInfo Person API endpoint.
     */
    private async fetchPersonInfo(accessToken: string, personEndpoint: string): Promise<any> {
        try {
            const response = await this.httpClient.send({
                url: personEndpoint,
                method: HttpMethod.get,
                headers: [
                    { name: "Authorization", value: `Bearer ${accessToken}` }
                ]
            });

            if (response.statusCode === 200) {
                return response.toObject();
            } else {
                console.error("Failed to fetch MyInfo person data:", response.statusCode);
                throw new Error(`Failed to fetch person info: ${response.statusCode}`);
            }
        } catch (error) {
            console.error("Error fetching MyInfo person data:", error);
            throw error;
        }
    }

    /**
     * Converts Singpass access token and user info into APIM Shared Access Signature.
     * @param {string} accessToken - OAuth2 access token from Singpass.
     * @param {any} personData - User information from MyInfo Person API.
     */
    private async exchangeTokenForSas(accessToken: string, personData: any): Promise<void> {
        const credentials = `${Constants.IdentityProviders.singpass} id_token="${accessToken}"`;
        const userId = await this.usersService.authenticate(credentials);

        if (!userId) { // User not registered with APIM.
            // Extract user information from MyInfo Person API response
            const nameData = personData.name?.value || "";
            const emailData = personData.email?.value || "";
            const uinfin = personData.uinfin?.value || "";

            // Split name into first and last name (Singpass typically returns full name)
            const nameParts = nameData.trim().split(" ");
            const firstName = nameParts[0] || "";
            const lastName = nameParts.slice(1).join(" ") || nameParts[0] || "";
            const email = emailData;

            if (firstName && lastName && email) {
                await this.usersService.createUserWithOAuth(
                    Constants.IdentityProviders.singpass,
                    accessToken,
                    firstName,
                    lastName,
                    email
                );
            } else {
                // If required information is missing, redirect to signup page
                const signupUrl = this.routeHelper.getIdTokenReferenceUrl(
                    Constants.IdentityProviders.singpass,
                    accessToken
                );
                await this.router.navigateTo(signupUrl);
                return;
            }
        }

        // Navigate to return URL or home page
        const hash = this.router.getHash();
        let returnUrl = this.routeHelper.getQueryParameter("returnUrl") || Constants.pageUrlHome;

        if (hash) {
            returnUrl += `#${hash}`;
        }

        this.router.getCurrentUrl() === returnUrl
            ? location.reload()
            : await this.router.navigateTo(Utils.sanitizeReturnUrl(returnUrl));
    }

    /**
     * Initiates signing-in with Singpass identity provider using OAuth2 with PKCE.
     * @param {string} clientId - Singpass client ID.
     * @param {string} authorizeEndpoint - Singpass authorization endpoint.
     * @param {string} tokenEndpoint - Singpass token endpoint.
     * @param {string} personEndpoint - MyInfo Person API endpoint.
     * @param {string[]} scopes - OAuth2 scopes to request.
     * @param {string} redirectUri - OAuth2 redirect URI.
     */
    public async signInWithSingpass(
        clientId: string,
        authorizeEndpoint: string,
        tokenEndpoint: string,
        personEndpoint: string,
        scopes: string[],
        redirectUri: string
    ): Promise<void> {
        if (!clientId) {
            throw new Error(`Parameter "clientId" not specified.`);
        }

        if (!authorizeEndpoint) {
            throw new Error(`Parameter "authorizeEndpoint" not specified.`);
        }

        if (!tokenEndpoint) {
            throw new Error(`Parameter "tokenEndpoint" not specified.`);
        }

        if (!personEndpoint) {
            throw new Error(`Parameter "personEndpoint" not specified.`);
        }

        // Generate PKCE parameters
        const codeVerifier = this.generateRandomString(64);
        const challengeMethod = crypto.subtle ? "S256" : "plain";
        const codeChallenge = challengeMethod === "S256"
            ? await this.generateCodeChallenge(codeVerifier)
            : codeVerifier;

        // Store code verifier for later use in token exchange
        sessionStorage.setItem("singpass_code_verifier", codeVerifier);
        sessionStorage.setItem("singpass_token_endpoint", tokenEndpoint);
        sessionStorage.setItem("singpass_person_endpoint", personEndpoint);

        // Build authorization URL with PKCE parameters
        const state = this.generateRandomString(32);
        sessionStorage.setItem("singpass_state", state);

        const authParams = new URLSearchParams({
            client_id: clientId,
            redirect_uri: redirectUri,
            scope: scopes.join(" "),
            response_type: "code",
            state: state,
            code_challenge: codeChallenge,
            code_challenge_method: challengeMethod
        });

        const authorizationUrl = `${authorizeEndpoint}?${authParams.toString()}`;

        // Open Singpass authorization in popup
        const popup = window.open(authorizationUrl, "_blank", "width=500,height=600");

        // Listen for callback message from popup
        return new Promise((resolve, reject) => {
            const receiveMessage = async (event: MessageEvent): Promise<void> => {
                try {
                    const authorizationCode = event.data["code"];
                    const receivedState = event.data["state"];

                    if (!authorizationCode) {
                        window.removeEventListener("message", receiveMessage);
                        reject(new Error("No authorization code received"));
                        return;
                    }

                    // Verify state parameter to prevent CSRF
                    const storedState = sessionStorage.getItem("singpass_state");
                    if (receivedState !== storedState) {
                        window.removeEventListener("message", receiveMessage);
                        reject(new Error("State mismatch - possible CSRF attack"));
                        return;
                    }

                    // Exchange authorization code for access token
                    const storedCodeVerifier = sessionStorage.getItem("singpass_code_verifier");
                    const storedTokenEndpoint = sessionStorage.getItem("singpass_token_endpoint");
                    const storedPersonEndpoint = sessionStorage.getItem("singpass_person_endpoint");

                    const tokenParams = new URLSearchParams({
                        grant_type: "authorization_code",
                        code: authorizationCode,
                        redirect_uri: redirectUri,
                        client_id: clientId,
                        code_verifier: storedCodeVerifier
                    });

                    const tokenResponse = await this.httpClient.send({
                        url: storedTokenEndpoint,
                        method: HttpMethod.post,
                        headers: [
                            { name: "Content-Type", value: "application/x-www-form-urlencoded" }
                        ],
                        body: tokenParams.toString()
                    });

                    if (tokenResponse.statusCode !== 200) {
                        window.removeEventListener("message", receiveMessage);
                        reject(new Error(`Token exchange failed: ${tokenResponse.statusCode}`));
                        return;
                    }

                    const tokenData = tokenResponse.toObject();
                    const accessToken = tokenData.access_token;

                    if (!accessToken) {
                        window.removeEventListener("message", receiveMessage);
                        reject(new Error("No access token received"));
                        return;
                    }

                    // Fetch user information from MyInfo Person API
                    const personData = await this.fetchPersonInfo(accessToken, storedPersonEndpoint);

                    // Exchange token for APIM SAS token and authenticate user
                    await this.exchangeTokenForSas(accessToken, personData);

                    // Clean up
                    sessionStorage.removeItem("singpass_code_verifier");
                    sessionStorage.removeItem("singpass_token_endpoint");
                    sessionStorage.removeItem("singpass_person_endpoint");
                    sessionStorage.removeItem("singpass_state");
                    window.removeEventListener("message", receiveMessage);

                    resolve();
                } catch (error) {
                    window.removeEventListener("message", receiveMessage);
                    reject(error);
                }
            };

            window.addEventListener("message", receiveMessage);

            // Handle popup close without authentication
            const checkPopupClosed = setInterval(() => {
                if (popup && popup.closed) {
                    clearInterval(checkPopupClosed);
                    window.removeEventListener("message", receiveMessage);
                    reject(new Error("Authentication popup was closed"));
                }
            }, 1000);
        });
    }
}
