/**
 * Service interface for Singpass MyInfo identity provider operations.
 */
export interface ISingpassService {
    /**
     * Initiates signing-in with Singpass identity provider using OAuth2 with PKCE.
     * @param {string} clientId - Singpass client ID.
     * @param {string} authorizeEndpoint - Singpass authorization endpoint.
     * @param {string} tokenEndpoint - Singpass token endpoint.
     * @param {string} personEndpoint - MyInfo Person API endpoint.
     * @param {string[]} scopes - OAuth2 scopes to request.
     * @param {string} redirectUri - OAuth2 redirect URI.
     */
    signInWithSingpass(
        clientId: string,
        authorizeEndpoint: string,
        tokenEndpoint: string,
        personEndpoint: string,
        scopes: string[],
        redirectUri: string
    ): Promise<void>;
}
