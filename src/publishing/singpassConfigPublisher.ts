import { IPublisher } from "@paperbits/common/publishing";
import { SettingNames } from "../constants";
import { IdentityService } from "../services";
import { SingpassClientConfig } from "../contracts/singpassClientConfig";
import { RuntimeConfigBuilder } from "./runtimeConfigBuilder";

/**
 * Singpass configuration publisher propagates public Singpass identity provider settings to runtime configuration.
 */
export class SingpassConfigPublisher implements IPublisher {
    constructor(
        private readonly runtimeConfigBuilder: RuntimeConfigBuilder,
        private readonly identityService: IdentityService
    ) { }

    public async publish(): Promise<void> {
        const identityProviders = await this.identityService.getIdentityProviders();

        const singpassIdentityProvider = identityProviders.find(x => x.type === SettingNames.singpassClientConfig);

        if (singpassIdentityProvider) {
            // Determine environment based on authority URL
            const environment = singpassIdentityProvider.authority?.includes("test.api.myinfo") 
                ? "sandbox" 
                : "production";

            // Build endpoint URLs based on environment
            const baseUrl = environment === "sandbox" 
                ? "https://test.api.myinfo.gov.sg" 
                : "https://api.myinfo.gov.sg";

            const singpassConfig: SingpassClientConfig = {
                clientId: singpassIdentityProvider.clientId,
                authorizeEndpoint: singpassIdentityProvider.authority || `${baseUrl}/com/v3/authorize`,
                tokenEndpoint: `${baseUrl}/com/v3/token`,
                personEndpoint: `${baseUrl}/com/v3/person`,
                environment: environment,
                redirectUri: singpassIdentityProvider.signinTenant || "", // Using signinTenant field for redirectUri
                scopes: singpassIdentityProvider.allowedTenants || ["openid", "uinfin", "name", "email"] // Using allowedTenants for scopes
            };

            this.runtimeConfigBuilder.addSetting(SettingNames.singpassClientConfig, singpassConfig);
        }
    }
}
