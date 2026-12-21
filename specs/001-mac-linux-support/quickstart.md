# Native validation quickstart

Implementation commands and prerequisites are documented in [the platform guide](../../docs/platform-support.md). Windows x64 build, host smoke and isolated NSIS install/smoke have passed. macOS/Linux native support remains pending until their gates pass.

## Local checks
Use Node from .nvmrc in a checkout with sufficient disk space.

```sh
npm run test:build
npm run setup
npm run build:web
npm run test:ci --workspace=packages/bruno-electron
npm run test --workspace=packages/bruno-sqlite -- --runInBand
npm run build:electron
```

The dependency-free build tests can run before npm installation. setup reinstalls dependencies; use a development checkout. CI instead uses the existing setup-node-deps composite action.

## Target-specific native builds

```sh
# Apple Silicon
npm run build:electron:mac -- --arch=arm64
# Intel Mac
npm run build:electron:mac -- --arch=x64
# Ubuntu x64 (retain the first artifact before the next build)
npm run build:electron:linux -- --arch=x64
npm run build:electron:deb -- --arch=x64
# Windows x64
npm run build:electron:win -- --arch=x64
```

Expect correctly named artifacts in packages/bruno-electron/out and a zero exit. Missing renderer input, invalid arguments, failed packager or required signing failures must return nonzero. Existing output must survive invalid arguments/missing renderer input.

## Native installed smoke
1. Install/extract each required format in [the matrix](contracts/platform-build.md).
2. Set BRUNO_PACKAGED_EXECUTABLE to its real executable and run `npm run test:packaged`. Use Xvfb/DBus for headless Linux.
3. Confirm the test asserts app.isPackaged, isolated user-data path and architecture; completes a local request/save/reopen journey; exercises PTY; checks SQLite and macOS activation.
4. Manually validate normal desktop launch, Git/shell discovery, AppImage runtime support and process cleanup.
5. Supply maintainer release credentials in a trusted environment, append --release and verify macOS signatures/notarization/Gatekeeper. No secrets are required for development CI.
6. Record actual host versions, artifacts, test results and remaining failures in [implementation-results.md](implementation-results.md).

.github/workflows/platform-builds.yml automates native format smoke on four OS/CPU hosts. CI configuration alone is not passing evidence. Optional architectures/formats remain outside the verified baseline.
