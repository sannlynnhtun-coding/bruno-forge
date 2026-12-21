# Bruno Forge desktop platform support

This fork has native packaging commands and a hosted package-validation workflow. Windows x64 build, packaged smoke, and isolated NSIS installation/smoke have passed locally. Ubuntu 24.04 x64 AppImage extract-and-run and installed DEB validation also passed. Native macOS Intel and Apple Silicon DMG/ZIP development smokes have also passed on hosted Macs. Developer ID signing, notarization and Gatekeeper acceptance remain unverified. Do not treat upstream Bruno downloads or CI configuration as proof that a fork artifact is verified.

## Validation matrix

| Platform | Architecture | Formats | Status for this change |
|---|---|---|---|
| macOS | Intel x64 | DMG, ZIP | Native development smokes passed; signed-release checks unverified |
| macOS | Apple Silicon arm64 | DMG, ZIP | Native development smokes passed; signed-release checks unverified |
| Ubuntu 24.04 | x64 | AppImage, DEB | AppImage extract-and-run and installed DEB smoke passed |
| Windows | x64 | NSIS installer | Build, host smoke and Sandbox install/smoke passed |

[Native macOS validation](https://github.com/sannlynnhtun-coding/bruno-forge/actions/runs/50891443703) passed both ZIP and mounted-DMG smokes on Intel x64 and Apple Silicon arm64 runners. The smoke verifies version 0.2.0, isolated profiles, request/environment persistence, Unicode paths, SQLite, PTY cleanup, shutdown/restart and Mac close/hide/activate behavior. These are ad-hoc development packages, not Developer ID signed or notarized releases. T010 stays open for the remaining signed-release/Gatekeeper checks.

Existing Windows arm64, Linux arm64/RPM/Snap and macOS PKG configurations remain available; they are outside this change's required validation baseline. macOS compatibility follows the pinned Electron runtime and actual native test evidence.

## Build on the native host

Use the Node version in .nvmrc, npm and Git. Install native build tools if a dependency requires compilation.

`````sh
npm run setup
npm run build:web
npm run test:build
npm run build:electron
```

setup reinstalls dependencies and builds shared packages; use a development checkout. build:electron defaults to the host platform and CPU architecture. It validates renderer input before clearing packages/bruno-electron/web and out, stages assets, strips source maps and runs Electron Builder. All required failures return nonzero.

Explicit targets (run only the one matching your host):

`````sh
npm run build:electron:mac -- --arch=arm64
npm run build:electron:mac -- --arch=x64
npm run build:electron:linux -- --arch=x64
npm run build:electron:deb -- --arch=x64
npm run build:electron:win -- --arch=x64
```

mac produces DMG and ZIP; linux produces AppImage. The existing rpm/snap aliases remain and pkg is available via build:electron:pkg. The underlying interface is `npm run build:electron -- --target=mac --arch=arm64`. Targets are validated against the native OS; CPU variants may be packaged explicitly but require native runtime evidence.

Output is packages/bruno-electron/out. Copy artifacts elsewhere before another build clears that directory. Do not run builds concurrently in one checkout.

Ubuntu 24.04 needs its desktop/runtime libraries (including libgtk-3-0t64, libnss3, libasound2t64, libsecret-1-0 and libgbm1). DEB dependencies provide alternatives for older package names. AppImage requires its normal runtime prerequisites; CI also tests its extracted contents.

## Development and signed releases

Development is the default: macOS uses ad-hoc signing without Hardened Runtime for local validation. This is not a notarized distributable release; Gatekeeper acceptance is not claimed. Windows retains its existing installer targets and signing behavior.

For a macOS release, provide maintainer credentials through a trusted environment:

- CSC_LINK and CSC_KEY_PASSWORD for a Developer ID certificate, or CSC_NAME for an identity already in the keychain.
- APPLE_ID, APPLE_ID_PASSWORD (app-specific password), APPLE_TEAM_ID for notarization.
- A real Developer ID identity; CSC_NAME=- is rejected for a release.
- Add `--release` to the build command.

Release mode requires code signing, retains Hardened Runtime and fails on missing credentials, a missing application or rejected notarization. The upstream signing identity/team is not used. Optional PKG releases also need a suitable installer certificate supported by Electron Builder. Windows release mode requires WIN_CSC_LINK or CSC_LINK with the corresponding signing password.

Never put secrets in source, logs or untrusted PR jobs. The native PR workflow builds development artifacts and does not publish releases.

See [Electron Builder v26 macOS signing](https://www.electron.build/v26/docs/features/code-signing/code-signing-mac/) for supported certificate configuration. This repository remains on v26 configuration keys.

## Packaged validation

`````sh
npm run test:build
# Set BRUNO_PACKAGED_EXECUTABLE to the absolute native executable, then:
npm run test:packaged
```

On PowerShell:

```powershell
$env:BRUNO_PACKAGED_EXECUTABLE = 'C:\path\to\Bruno.exe'
npm run test:packaged
```

On macOS/Linux:

`````sh
BRUNO_PACKAGED_EXECUTABLE="/path/to/native/executable" npm run test:packaged
# Headless Linux:
BRUNO_PACKAGED_EXECUTABLE="/path/to/bruno" xvfb-run -a dbus-run-session -- npm run test:packaged
```

The executable must be a packaged app, not the development Electron binary. Packaged launches explicitly enable Chromium sandboxing; the smoke asserts that --no-sandbox is absent. The existing fixture creates isolated temporary user data; packaged isolation is enabled only in PLAYWRIGHT mode. The test verifies that the real profile matches the test directory before manipulating any collections.

The smoke creates a spaces/Unicode collection path, persists an environment-backed request, calls an isolated local HTTP server, exercises native PTY output/resize/close, verifies a SQLite file, restarts and reruns the saved request. On macOS it checks close/hide and activation; explicit Quit uses existing cleanup.

.github/workflows/platform-builds.yml runs these checks on native hosted runners, testing ZIP/DMG contents, extracted AppImage, installed DEB and installed NSIS. Its Linux sandbox setup grants the extracted/installed sandbox helper the ownership/mode required on the disposable runner; it does not disable Chromium's sandbox or alter the distributed artifact.

Before declaring support, review passing native CI and perform normal user installation/launch (including AppImage runtime/FUSE, desktop Git/shell discovery and signed macOS Gatekeeper checks). Record evidence in specs/001-mac-linux-support/implementation-results.md. Windows x64 and Ubuntu 24.04 x64 headless container validation passed, including AppImage extraction/extract-and-run and installed DEB. Desktop FUSE launch and macOS Developer ID signing, notarization and Gatekeeper checks remain pending.

When validating Ubuntu in a container with Windows-backed cache mounts, keep APT's temporary files on native Linux storage (for example, TMPDIR=/tmp). A Windows-backed TMPDIR caused gpgv verification failures in local validation; switching to /tmp verified the same repositories with the unchanged Ubuntu archive keyring. Do not disable repository signature checks. Use apt-get update -o APT::Update::Error-Mode=any to fail on incomplete metadata refreshes.

For a Linux environment without FUSE, the generated AppImage also supports its built-in extract-and-run mode:

```sh
APPIMAGE_EXTRACT_AND_RUN=1 BRUNO_PACKAGED_EXECUTABLE=/absolute/path/to/bruno.AppImage xvfb-run -a dbus-run-session -- npm run test:packaged
```

For container builds, keep Electron Builder's tool cache and the working tree on native Linux storage. The local Windows-backed tool cache caused a stale-lock timeout; a native cache resolved it without dependency or package configuration changes.
