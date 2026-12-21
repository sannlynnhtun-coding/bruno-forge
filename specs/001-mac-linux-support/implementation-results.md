# Build validation results

Branch: `001-mac-linux-support`. Validation date: 2026-12-21. Everything stayed local: no commits, pushes, PRs, remote CI or releases.

## Ubuntu 24.04 x64: passed

Validation used Ubuntu 24.04 userspace in a disposable local Docker container on the WSL2 Linux kernel. Builds used native Linux storage, Node 24.22.3, npm 11.19.1 and Electron 43.8.4. A separate source copy preserved the Windows dependencies and output.

- APT update and dependency installation passed with the unchanged Ubuntu archive keyring and signature verification enabled. Native `TMPDIR=/tmp` fixed the Windows-backed temporary-file verification failure. Metadata updates used `APT::Update::Error-Mode=any`.
- Node's downloaded archive passed its published SHA-256 check. Locked dependency installation added 2,538 packages; the lockfile is unchanged.
- All ten shared-package build steps, the production renderer and 10 build/signing tests passed.
- Linux Electron: 97 suites passed; 2,146 tests passed and 3 skipped. SQLite: 6 suites passed; all 61 tests passed.
- AppImage and DEB builds passed. A stale-lock timeout in the Windows-backed Electron Builder cache was resolved using a native Linux tool cache; no dependency/configuration changes were needed.
- Extracted AppImage smoke passed: 1 test, 19.0 seconds total.
- AppImage launcher smoke with its built-in `APPIMAGE_EXTRACT_AND_RUN=1` mode passed: 1 test, about 1.6 minutes total.
- DEB installation passed; dpkg reports bruno 2.0.0 amd64 installed. Its installed `/opt/Bruno/bruno` smoke passed: 1 test, 19.7 seconds total.
- Each smoke ran as a non-root user with Chromium sandboxing explicitly enabled. The test asserts that the `--no-sandbox` flag is absent. Container `SYS_ADMIN` permits the required namespaces; no host sandbox settings were changed.
- Each smoke verified a spaces/Unicode collection path, environment-backed local HTTP request, saved request/environment persistence, SQLite, native PTY output/resize/close, clean shutdown with an open terminal, no remaining terminal PID, restart and reopening the saved request.
- All 150 renderer assets in each Linux package matched the staged inputs byte-for-byte.

Artifacts retained under `.packaged-smoke/work/linux-cache/artifacts`:

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| bruno_2.0.0_x86_64_linux.AppImage | 173752816 | 394c91187f0ebaf8984aa976152026f0fdc1dd22354ad29aec1908eb2eb88a4e |
| bruno_2.0.0_amd64_linux.deb | 131534364 | 4884fafc2b4975c66d10553ca37bd7db3ce9f9ea2596429352706e71a1d0d3fe |

## Windows x64: passed

- Locked dependency installation: 2,541 packages; lockfile unchanged. All shared packages, production renderer and NSIS build passed.
- All 150 packaged renderer assets matched staged inputs byte-for-byte.
- Host packaged smoke passed again after enabling Chromium sandboxing explicitly: 1 test, about 1.1 minutes total. Protocol registration stayed unchanged and profiles were isolated.
- Previously, NSIS installation and installed-app smoke passed in disposable Windows Sandbox (installer exit 0, smoke exit 0, error null). The host's installed Bruno was not replaced.
- Installer SHA-256 remains `ddce3218418f5fa247314c9b9d41f90a30ddc137d42283c737da9a65fd2f522a`.

Windows validation used Node 24.22.3 and npm 11.12.1. Prior checks: Electron 96 suites / 2,136 passed / 10 skipped; terminal lifecycle 3 passed; SQLite 59 passed / 2 skipped; build/signing 10 passed. Changed fixture/spec lint passed with no output. Earlier broader changed-file lint had no errors and four pre-existing warnings.

## Proven runtime fixes

Test-mode startup preserves host protocol registration. PTY shutdown tracks pending exits, including closed tabs, and waits for asynchronous cleanup with a ten-second bound. Packaged test launches preserve isolated profiles, capture the child before Playwright disposal and explicitly enable Chromium sandboxing.

Builds used unchanged application inputs while Electron Builder packed them. Never edit packaged application sources during packaging.

## Scope and remaining gates

T013 is complete for local Ubuntu 24.04 x64 headless validation. Tasks: 18/19 complete; T010 remains open for native Intel/Apple Silicon DMG/ZIP installation, signing, notarization and Gatekeeper checks.

Desktop AppImage FUSE mounting, graphical desktop integration and other Linux distributions/architectures were not tested. The AppImage's extracted contents and actual extract-and-run launcher were tested. These are development artifacts; signed release readiness and upgrading the user's existing Windows installation are not established.

Large caches, source copies and artifacts remain under ignored `.packaged-smoke/work` on D:. The validation-only Windows Node cache was moved to `windows-node-runtime`; no global npm configuration was changed. Exported artifact directories use local outputs junctions to avoid duplicating large binaries on C:.

The local validation container is stopped and retained with native dependencies for repeat checks. Other Docker containers were unchanged. No test app or Windows Sandbox remains running.

## macOS continuation

The user confirmed that no Mac is available. No configured Mac/SSH host or macOS VM was found, so T010 remains open. The ten local build/signing-contract tests passed again on Windows; their Apple responses are simulated and do not establish native macOS launch/signing readiness. Windows packaged regression passed again (23.0 seconds total). Windows/Linux artifact hashes remain unchanged. Linux extracted-AppImage (18.7 seconds total) and installed-DEB (17.8 seconds total) regressions and all ten build/signing-contract tests passed again; the output report retains the results. No application code, dependencies, lockfile or binaries changed in this continuation.

## Authorized Windows/Linux release 0.2.0

The user authorized GitHub publication of version 0.2.0 and explicitly accepted unsigned Windows packages. All final versioned Windows, AppImage and DEB smokes passed, including fresh Windows Sandbox and DEB installation. See [the release validation record](../../docs/releases/0.2.0.md) for artifact hashes, tests and limitations. macOS assets remain excluded; T010 stays open.

## Hosted macOS retry: native development validation passed

[Native platform package run 50891443703](https://github.com/sannlynnhtun-coding/bruno-forge/actions/runs/50891443703), source commit 657b0bfe63d3686f4908cde0d02ac0d07905d84b, completed successfully for native macOS Intel x64 and Apple Silicon arm64, Windows x64 and Linux x64. The first ARM attempt was cancelled before execution because GitHub could not allocate a hosted runner. Retrying that job obtained a real Apple Silicon runner; no Intel-to-ARM cross-build fallback was needed.

Both native Mac jobs passed dependency/shared builds, architecture/build contracts, Electron/SQLite tests, production renderer and DMG/ZIP packaging, and native packaged-app smokes for ZIP contents and mounted DMG. The smoke asserts packaged mode, version 0.2.0, native architecture, isolated profiles and enabled Chromium sandboxing; it exercises requests/environments, Unicode paths, SQLite, PTY output/cleanup, shutdown/restart and Mac close/hide/activate behavior. Each native Mac job passed 97 Electron suites / 2,148 tests / 1 skipped and all 61 SQLite tests.

Development artifacts:

- [Intel DMG and ZIP](https://github.com/sannlynnhtun-coding/bruno-forge/actions/runs/50891443703/artifacts/17477827323)
- [Apple Silicon DMG and ZIP](https://github.com/sannlynnhtun-coding/bruno-forge/actions/runs/50891443703/artifacts/17479222508)

These are ad-hoc development packages. Developer ID signing, notarization and normal Gatekeeper installation/acceptance remain unverified, so T010 remains open for those release checks. No Mac artifact was added to the published Windows/Linux 0.2.0 release; its tag and existing five assets remain unchanged. The application sources and dependencies were unchanged for this retry.
