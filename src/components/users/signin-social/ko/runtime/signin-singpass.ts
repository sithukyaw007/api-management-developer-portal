import * as ko from "knockout";
import template from "./signin-singpass.html";
import { ISettingsProvider } from "@paperbits/common/configuration";
import { EventManager } from "@paperbits/common/events";
import { Component, Param, RuntimeComponent } from "@paperbits/common/ko/decorators";
import { SingpassService } from "../../../../../services/singpassService";
import { SettingNames } from "../../../../../constants";
import { SingpassClientConfig } from "../../../../../contracts/singpassClientConfig";
import { dispatchErrors, parseAndDispatchError } from "../../../validation-summary/utils";
import { ErrorSources } from "../../../validation-summary/constants";

@RuntimeComponent({
    selector: "signin-singpass"
})
@Component({
    selector: "signin-singpass",
    template: template
})
export class SignInSingpass {
    constructor(
        private readonly singpassService: SingpassService,
        private readonly eventManager: EventManager,
        private readonly settingsProvider: ISettingsProvider
    ) {
        this.classNames = ko.observable();
        this.label = ko.observable();
        this.replyUrl = ko.observable();
        this.termsOfUse = ko.observable();
    }

    @Param()
    public classNames: ko.Observable<string>;

    @Param()
    public label: ko.Observable<string>;

    @Param()
    public replyUrl: ko.Observable<string>;

    @Param()
    public termsOfUse: ko.Observable<string>;

    /**
     * Initiates signing-in with Singpass.
     */
    public async signIn(): Promise<void> {
        dispatchErrors(this.eventManager, ErrorSources.signInOAuth, []);
        try {
            const config = await this.settingsProvider.getSetting<SingpassClientConfig>(SettingNames.singpassClientConfig);

            if (config) {
                await this.singpassService.signInWithSingpass(
                    config.clientId,
                    config.authorizeEndpoint,
                    config.tokenEndpoint,
                    config.personEndpoint,
                    config.scopes,
                    config.redirectUri || this.replyUrl()
                );
            }
        } catch (error) {
            parseAndDispatchError(this.eventManager, ErrorSources.signInOAuth, error);
        }
    }
}
