/**
 * Singpass client configuration for MyInfo OAuth2 integration.
 */
export interface SingpassClientConfig {
    /**
     * Client ID provided by Singpass for the application.
     */
    clientId: string;

    /**
     * Singpass OAuth2 authorization endpoint.
     * Sandbox: https://test.api.myinfo.gov.sg/com/v3/authorize
     * Production: https://api.myinfo.gov.sg/com/v3/authorize
     */
    authorizeEndpoint: string;

    /**
     * Singpass OAuth2 token endpoint.
     * Sandbox: https://test.api.myinfo.gov.sg/com/v3/token
     * Production: https://api.myinfo.gov.sg/com/v3/token
     */
    tokenEndpoint: string;

    /**
     * MyInfo Person API endpoint.
     * Sandbox: https://test.api.myinfo.gov.sg/com/v3/person
     * Production: https://api.myinfo.gov.sg/com/v3/person
     */
    personEndpoint: string;

    /**
     * Environment type for Singpass MyInfo.
     */
    environment: "sandbox" | "production";

    /**
     * OAuth2 redirect URI for callback after authentication.
     */
    redirectUri: string;

    /**
     * OAuth2 scopes to request from Singpass.
     * Common scopes: openid, uinfin, name, email, mobileno
     */
    scopes: string[];
}
