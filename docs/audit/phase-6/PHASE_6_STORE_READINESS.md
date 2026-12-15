# Phase 6 Store Readiness

## Google Play
| Item | Status |
|---|---|
| Application ID `com.truediet.truedietwelcome` | Configured |
| Version code 13 / version name 1.0.0 (repo) | Configured; the production AAB build auto-incremented |
| Signing | EAS-managed keystore; AAB signed (SHA256withRSA) |
| Production AAB | FINISHED (build `6337923a…`) |
| Play Console access / internal testing track | BLOCKED - not available in this environment |
| Store listing, screenshots | NOT CREATED |
| Privacy policy URL | NOT CONFIGURED in repo |
| Data safety / content declarations | NOT PREPARED |
| Account deletion requirements | In-app deletion exists (Screen 38) |

## iOS
| Item | Status |
|---|---|
| Bundle identifier `com.truediet.truedietwelcome` | Configured |
| Apple Developer account / certificate / provisioning | MISSING (fine-grained check: `eas build --platform ios` cannot set up credentials) |
| EAS iOS build | NOT EXECUTED |
| App Store Connect readiness | BLOCKED |

Neither store is ready; repository configuration alone is not store readiness. Payments remain deferred.
