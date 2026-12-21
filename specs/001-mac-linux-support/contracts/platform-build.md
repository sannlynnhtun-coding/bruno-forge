# Platform build and validation contract

Status: implemented build interface; native validation evidence is still pending in implementation-results.md.

## Required support matrix

| Host/architecture | Artifact format | Gate |
|---|---|---|
| macOS x64 | DMG | native install, launch and core smoke |
| macOS x64 | ZIP | native extract, launch and core smoke |
| macOS arm64 | DMG | native install, launch and core smoke |
| macOS arm64 | ZIP | native extract, launch and core smoke |
| Ubuntu 24.04 x64 | AppImage | native launch and core smoke |
| Ubuntu 24.04 x64 | DEB | native install, launch and core smoke |
| Windows x64 | NSIS | native install, launch and regression smoke |

Existing Windows arm64, Linux arm64/RPM/Snap and macOS PKG configuration stays available but is not a newly verified support promise. macOS minimum runtime support follows the pinned Electron release; CI host versions are evidence for those versions, not all older releases.

## Contributor command interface

- Existing `npm run build:electron`: native host and host-architecture development build by default.
- Explicit interface: `npm run build:electron -- --target=mac --arch=arm64`.
- Target values: mac, pkg, win, linux (AppImage), deb, rpm, snap. Architecture: x64 or arm64.
- Existing platform aliases keep names and delegate to shared Node preparation; forwarded architecture arguments must reach the packager.
- mac selects the required DMG/ZIP outputs; PKG remains an optional configuration. Preserve optional-format access without adding it to required PR gates.
- `--release`: request applicable signing/notarization and fail on missing/invalid prerequisites. Development builds must never be advertised as release signed.
- Required CI uses a native matching host; unsupported hosts and invalid arguments fail before destructive preparation.
- Root remains the command working directory. Output stays packages/bruno-electron/out with version/arch/platform distinguishable in filenames.
- The caller builds shared packages and renderer first; missing renderer assets cause a nonzero result.

## Failure semantics
Exit 0 only after all requested outputs and applicable signing steps succeed.
Nonzero on invalid input, absent renderer input, failed staging, spawn failure, child nonzero exit, or required signing/notarization failure. Print an actionable error without secrets.
Validate inputs before cleanup and restrict deletion to the existing staging/output directories. Partial output is never marked release-ready.

## Signing
Preserve com.usebruno.app and user data identity.
Development: no maintainer release credentials required; ad-hoc signing where needed is a development artifact.
macOS release: maintainer certificate identity, Apple ID/app-specific password/team configuration (or an established equivalent supported by pinned tooling), and notarization must be valid. Remove upstream hardcoded ownership requirements. Use one notarization path and do not print completion after a rejection.
Windows: retain existing signing configuration/behavior; a signed release request must satisfy its configured credentials.
No secrets in repository or logs; no signing/notarization on untrusted PR input with privileged credentials.

## Packaged runtime evidence
Each required row must load the renderer and bundled resources, open/create a collection in a spaces/Unicode path, send a request to an isolated local server, save/reopen environment values after restart, load SQLite, exercise terminal output/close and leave no app-owned children after shutdown. macOS additionally closes/reactivates a window. Verify Git and shell discovery in a desktop-launched app where these features are exposed.

PR jobs can share an app smoke per OS/CPU while checking format contents; release acceptance still requires actual install/extract-and-launch evidence for every required format. Never substitute source Electron launch for packaged evidence.
