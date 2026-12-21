# Phase 0 Research

Date: 2026-12-21. Repository baseline: ee5177a8105aa4334eaea231a9dca557a6a26015.
Method: source inspection plus a delegated read-only platform investigation; no installation, builds or native execution.

## 1. Scope: complete existing platform support
**Decision**: Reuse the Electron application and make native packaging/validation reproducible for macOS Intel/Apple Silicon and Ubuntu 24.04 x64, retaining Windows x64 as the regression baseline.
**Rationale**: root package.json already has mac/linux/deb/rpm/snap commands; electron-builder-config.js already declares macOS and Linux x64/arm64 targets. This is completion and verification of existing scaffolding, not a framework port.
**Alternatives considered**: New desktop framework or platform service adds unnecessary migration risk. Guaranteeing every distribution/architecture without hardware evidence creates unsupported claims. Existing optional targets remain configured.

## 2. Packaging preparation
**Decision**: Use scripts/build-electron.js as the single preparation path and route existing platform npm aliases through it. Keep the shell script only as a thin compatibility delegate if existing callers require it.
**Rationale**: The JS script already stages renderer assets, rewrites paths and selects the host OS. It currently swallows errors; missing copies can be logged without failing. Its promisified spawn is unnecessary and complicates lifecycle handling. The shell path duplicates staging and depends on sed/glob behavior.
**Alternatives considered**: A second platform-specific implementation duplicates fixes. A build framework or new dependency is unnecessary.
Implementation must validate arguments and inputs before deleting output, use a normal spawn exit/error promise, preserve safe Windows npm invocation, and exit nonzero on failure.

## 3. Native dependencies
**Decision**: Build and smoke-test on each target host/architecture. Verify the actual terminal PTY binding and built-in SQLite inside the packaged Electron runtime.
**Rationale**: scripts/setup.js installs host-platform PTY packages for x64/arm64, while the CI setup action uses npm ci. These paths may differ in native binding availability. packages/bruno-sqlite uses Node built-in SQLite, not a better-sqlite3 addon. Existing terminal OS branches already exist.
**Alternatives considered**: Blindly adding addon rebuilds or dependencies does not prove runtime compatibility. Cross-compiling all artifacts on Windows does not establish native runtime correctness.
External reference: [electron-builder v26 multi-platform builds](https://www.electron.build/v26/docs/features/multi-platform-build/) describes native dependency and macOS signing host constraints.

## 4. Signing and notarization
**Decision**: Provide explicit development and release build modes. Development mode uses the signing appropriate for local testing (including ad-hoc signing where necessary); release mode uses the fork maintainer's environment credentials and requires successful signing/notarization. Preserve app ID/user data identity.
**Rationale**: electron-builder-config.js hardcodes the upstream identity, notarize.js hardcodes its team, and resources/app-requirements.txt contains upstream team identifiers. The notarize hook catches errors and prints completion anyway. These are incompatible with a reliable fork release.
Remove hardcoded upstream ownership from the release path; derive any designated requirement from the maintainer identity or omit that override and use the builder default. Do not weaken release validation. Keep entitlements unless native validation requires a narrowly scoped correction.
**Alternatives considered**: Upstream credentials are unavailable; globally skipping signing cannot satisfy public release readiness. Rebranding and changing app ID risks user data continuity.
External reference: [electron-builder v26 macOS configuration](https://www.electron.build/v26/docs/mac/). Use the installed v26 configuration schema; newer v27 signing option names must not be copied into this project.

## 5. CI availability and architecture
**Decision**: Required PR build/smoke jobs use ubuntu-24.04 (x64), macos-15-intel (x64), macos-15 (arm64), windows-2025 (x64), subject to repository Actions availability. Assert process.arch in each job and retain logs recording host versions.
**Rationale**: Linux workflows require self-hosted labels; macOS E2E uses private self-hosted labels and lacks a PR trigger. Existing unit/CLI jobs do not prove installation or packaged launch.
Reuse composite setup/test actions. Put focused packaged checks on hosted runners; leave broad optional self-hosted suites only where available. Install distro-appropriate GUI libraries and use Xvfb/DBus for headless Linux. Never resolve sandbox failures by shipping a disabled sandbox.
**Alternatives considered**: Only source-level E2E misses packaged resource/native binding failures; macos-latest alone does not cover Intel.
External reference: [GitHub hosted runner reference](https://docs.github.com/en/actions/reference/runners/github-hosted-runners) maps these labels to CPU architectures. Labels and access must be rechecked when implementing.

## 6. Validation and runtime scope
**Decision**: Reuse e2e fixtures for a bounded core smoke journey; add packaged-executable selection and data isolation only where needed.
**Rationale**: e2e/tests/collection/create/create-collection.spec.ts and e2e/tests/workspace/git-backed-collections/git-backed-collections.spec.ts already cover related behavior. Extend the existing fixture rather than introduce a second harness. Verify local request, environment persistence, terminal, Git/shell discovery when desktop-launched, macOS activation and shutdown.
**Alternatives considered**: Rewriting runtime OS branches speculatively adds risk. Fix dev-process shutdown/readiness only if reproductions show a blocker.

## Resolved assumptions and remaining release prerequisites
No unresolved design clarification remains. Initial Linux coverage is deliberately Ubuntu x64; minimum macOS compatibility is bounded by the pinned Electron runtime and actual native evidence. Maintainer signing credentials and native execution evidence remain implementation/release prerequisites, not completed research results.
