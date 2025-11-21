export const bookStoreApi = {
    id: "/apis/book-store-api",
    type: "Microsoft.ApiManagement/service/apis",
    name: "book-store-api",
    properties: {
        displayName: "Book store API",
        description: null,
        serviceUrl: "https://contoso.azure-api.net/book-store-api",
        path: "book-store-api",
        protocols: ["https"],
        isCurrent: true
    }
};

export const starterProduct = {
    id: "/products/starter",
    type: "Microsoft.ApiManagement/service/products",
    name: "starter",
    properties: {
        displayName: "Starter",
        description: null,
        subscriptionRequired: true,
        approvalRequired: false,
        subscriptionsLimit: 1,
        state: "published"
    }
};

export const singpassIdentityProvider = {
    id: "/identityProviders/singpass",
    type: "Microsoft.ApiManagement/service/identityProviders",
    name: "singpass",
    properties: {
        type: "singpass",
        clientId: "STG2-MYINFO-SELF-TEST",
        authority: "https://test.api.myinfo.gov.sg/com/v3/authorize",
        signinTenant: "https://localhost:3000/signin-singpass",
        allowedTenants: ["openid", "uinfin", "name", "email"]
    }
};

export const mockSingpassTokenResponse = {
    access_token: "mock_singpass_access_token_12345",
    token_type: "Bearer",
    expires_in: 3600,
    scope: "openid uinfin name email"
};

export const mockMyInfoPersonData = {
    uinfin: {
        lastupdated: "2023-01-01",
        source: "1",
        classification: "C",
        value: "S9812381D"
    },
    name: {
        lastupdated: "2023-01-01",
        source: "1",
        classification: "C",
        value: "TAN XIAO HUI"
    },
    email: {
        lastupdated: "2023-01-01",
        source: "4",
        classification: "C",
        value: "TANXH@GMAIL.COM"
    },
    mobileno: {
        lastupdated: "2023-01-01",
        source: "4",
        classification: "C",
        areacode: {
            value: "65"
        },
        prefix: {
            value: "+"
        },
        nbr: {
            value: "97399245"
        }
    }
};