# Singpass Authentication Implementation Plan

## Overview
Adding Singpass external authentication support to Azure API Management Developer Portal using OAuth2 authorization code flow with PKCE, MyInfo Person API integration, and mock support for local development.

## Implementation Tasks

### 1. Create Singpass Contracts and Constants
- [ ] Add `singpassClientConfig` to `SettingNames` enum in `src/constants.ts`
- [ ] Add `singpass` to identity provider types
- [ ] Create `src/contracts/singpassClientConfig.ts` interface with:
  - `clientId`: string
  - `authorizeEndpoint`: string
  - `tokenEndpoint`: string
  - `personEndpoint`: string (MyInfo Person API)
  - `environment`: "sandbox" | "production"
  - `redirectUri`: string
  - `scopes`: string[]

### 2. Implement SingpassService with PKCE Flow
- [ ] Create `src/services/singpassService.ts`
- [ ] Create `src/services/ISingpassService.ts` interface
- [ ] Implement PKCE code generation (code_verifier, code_challenge with S256/plain)
- [ ] Implement `signInWithSingpass()` method:
  - Generate PKCE parameters
  - Open popup to Singpass authorize endpoint
  - Handle authorization code callback
  - Exchange code for access token
  - Call MyInfo Person API with access token
  - Extract user attributes (name, email, NRIC/uinfin)
  - Exchange via `usersService.authenticate()` or `createUserWithOAuth()`
  - Handle redirect to returnUrl

### 3. Build Singpass UI Components
- [ ] Create `src/components/users/signin-social/react/runtime/SignInSingpassRuntime.tsx`
- [ ] Update `src/components/users/signin-social/signinSocialModel.ts`:
  - Add Singpass button label properties
  - Add Singpass reply URL property
- [ ] Update `src/components/users/signin-social/ko/signinSocialViewModelBinder.ts`:
  - Fetch Singpass identity provider
  - Add Singpass button state to view model
- [ ] Register Singpass component in runtime module

### 4. Implement SingpassConfigPublisher
- [ ] Create `src/publishing/singpassConfigPublisher.ts`
- [ ] Implement `IPublisher` interface
- [ ] Fetch identity providers via `identityService.getIdentityProviders()`
- [ ] Filter by type "singpass"
- [ ] Extract and build `SingpassClientConfig` object
- [ ] Add to runtime config via `runtimeConfigBuilder.addSetting()`

### 5. Register Singpass in Dependency Injection Modules
- [ ] Update `src/apim.runtime.module.ts`:
  - Import and bind `singpassService` as singleton
  - Import and bind `signInSingpass` component
- [ ] Update `src/apim.publish.module.ts`:
  - Import `SingpassConfigPublisher`
  - Add to publishers collection

### 6. Create Mock Singpass Responses
- [ ] Update `tests/mocks/mockData.ts`:
  - Add mock Singpass identity provider object
  - Use sandbox endpoints (test.api.myinfo.gov.sg)
- [ ] Create mock MyInfo Person API response with sample data:
  - uinfin: "S9812381D"
  - name: "TAN XIAO HUI"
  - email: "TANXH@GMAIL.COM"
  - mobileno: "+65 12345678"
- [ ] Update `tests/mocks/mockHttpClient.ts`:
  - Intercept Singpass authorize endpoint
  - Intercept Singpass token endpoint (return mock access token)
  - Intercept MyInfo Person API endpoint (return mock user data)
  - Handle authentication flow in mock environment

## Technical Specifications

### PKCE Implementation
- Use `crypto.subtle` for S256 (SHA-256) code challenge generation
- Fallback to "plain" method if crypto.subtle unavailable
- Store code_verifier in sessionStorage
- Code verifier length: 64 characters (random)

### Singpass Endpoints
**Sandbox Environment:**
- Authorize: `https://test.api.myinfo.gov.sg/com/v3/authorize`
- Token: `https://test.api.myinfo.gov.sg/com/v3/token`
- Person: `https://test.api.myinfo.gov.sg/com/v3/person/{uinfin}`

**Production Environment:**
- Authorize: `https://api.myinfo.gov.sg/com/v3/authorize`
- Token: `https://api.myinfo.gov.sg/com/v3/token`
- Person: `https://api.myinfo.gov.sg/com/v3/person/{uinfin}`

### MyInfo Person API Attributes
Requested scopes/attributes:
- `uinfin` - Unique identification number
- `name` - Full name
- `email` - Email address
- `mobileno` - Mobile number (optional)

### Token Exchange Flow
1. User clicks "Sign in with Singpass" button
2. Generate PKCE code_verifier and code_challenge
3. Redirect to Singpass authorize endpoint with:
   - `client_id`
   - `redirect_uri`
   - `scope=openid uinfin name email`
   - `response_type=code`
   - `code_challenge` and `code_challenge_method`
4. User authenticates with Singpass
5. Receive authorization code via callback
6. Exchange code for access token (with code_verifier)
7. Call MyInfo Person API with access token
8. Extract user attributes from Person API response
9. Call APIM `authenticate()` endpoint with format: `Singpass id_token="{access_token}"`
10. Store returned SAS token via authenticator

## Open Questions & Decisions

1. **MyInfo Attribute Mapping**: Map to APIM user profile fields:
   - `uinfin` → custom property or user note
   - `name` → split into firstName/lastName
   - `email` → email
   - `mobileno` → custom property

2. **Environment Configuration**: Endpoints configurable via identity provider settings (recommended) vs hardcoded per environment

3. **Backend Token Validation**: APIM backend identity provider needs to:
   - Verify Singpass JWT signatures
   - Validate token with Singpass/MyInfo
   - Return SAS token in `Ocp-Apim-SasToken` header
   - *(Backend implementation separate from this frontend work)*

4. **Signature Verification**: MyInfo Person API responses use JWS signatures:
   - Frontend trusts backend validation during `authenticate()` call
   - Backend responsible for signature verification

## References
- Singpass MyInfo Connector: https://github.com/singpass/myinfo-connector-nodejs
- MyInfo OAuth2 Tutorial: https://docs.developer.singpass.gov.sg/docs/legacy-myinfo/technical-specifications/myinfo-v3/tutorials/tutorial-2-using-oauth2
- Existing AAD implementation: `src/services/aadService.ts`
- PKCE implementation: `src/services/oauthService.ts` (`authenticateCodeWithPkce` method)

## Progress Tracking
- Implementation started: November 21, 2025
- Implementation completed: November 21, 2025
- Current status: ✅ All core implementation complete, committed to feature branch
- Branch: `feature/singpass`
- Commit: `ca3cd86d` - "feat: Add Singpass authentication support with PKCE and MyInfo integration"

### Completed Tasks
✅ All 6 major implementation tasks completed:
1. Singpass contracts and constants created
2. SingpassService with PKCE flow implemented
3. Singpass UI components built
4. SingpassConfigPublisher implemented
5. Dependencies registered in DI modules
6. Mock Singpass responses created

### Files Created (7 new files)
- `SINGPASS_IMPLEMENTATION_PLAN.md` - This implementation plan
- `src/contracts/singpassClientConfig.ts` - Singpass configuration contract
- `src/services/ISingpassService.ts` - Service interface
- `src/services/singpassService.ts` - Main service with PKCE OAuth2 flow (287 lines)
- `src/publishing/singpassConfigPublisher.ts` - Configuration publisher
- `src/components/users/signin-social/ko/runtime/signin-singpass.ts` - Runtime component
- `src/components/users/signin-social/ko/runtime/signin-singpass.html` - Component template

### Files Modified (14 files)
- `src/constants.ts` - Added Singpass to enums
- `src/apim.runtime.module.ts` - Registered service and component
- `src/apim.publish.module.ts` - Registered publisher
- `src/components/users/signin-social/*` - Updated widget for Singpass support
- `tests/mocks/mockData.ts` - Added mock data for testing

### Next Steps (Backend/Configuration)
The frontend implementation is complete. To enable Singpass authentication in production:

1. **Configure Identity Provider in APIM Backend**:
   - Add Singpass as identity provider type in Azure API Management
   - Configure client ID, endpoints, and scopes
   - Set environment (sandbox/production)

2. **Backend Token Validation**:
   - Implement JWT signature verification for Singpass tokens
   - Add MyInfo Person API integration in backend
   - Handle token exchange at `/users/authenticate` endpoint
   - Return SAS token in `Ocp-Apim-SasToken` header

3. **Testing**:
   - Test with mock data in local development
   - Test with Singpass sandbox environment
   - Verify MyInfo attribute mapping
   - Test production flow with real Singpass credentials

4. **Documentation**:
   - Document configuration steps for APIM administrators
   - Create user guide for Singpass sign-in flow
   - Document MyInfo attribute mapping
