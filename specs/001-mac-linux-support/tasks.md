# Tasks: macOS and Linux support

**Input**: specs/001-mac-linux-support/{plan,spec,research,data-model,quickstart}.md and contracts/platform-build.md.
**Approach**: Smallest complete change using existing Electron Builder, Node scripts and Playwright fixtures. Native evidence is a separate gate from writing CI.

## Phase 1: Setup
- [X] T001 Inspect repository guidance, hooks and platform callers; record validation environment in specs/001-mac-linux-support/implementation-results.md.
- [X] T002 Verify ignore coverage and install locked dependencies from package-lock.json without changing dependency versions.

## Phase 2: Foundation
- [X] T003 Write focused negative/positive build tests in scripts/build-electron.test.js for "platform: win32, darwin or linux", "architecture: x64 or arm64", missing renderer input and nonzero child exits.
- [X] T004 Implement one staging/build path in scripts/build-electron.js with validated targets, native architecture default, safe cleanup and failure propagation.
- [X] T005 Route existing package.json build aliases and scripts/build-electron.sh through shared preparation while retaining optional formats.

## Phase 3: US1 — macOS (P1, MVP)
Goal: Package for Intel/Apple Silicon without upstream signing identities.
Independent test: Native DMG/ZIP launch, request/save/reopen, PTY and close/reactivate on both architectures.
- [X] T006 [US1] Add development/release signing and rejection tests in scripts/build-electron.test.js and scripts/notarize.test.js.
- [X] T007 [US1] Configure maintainer signing, explicit DMG/ZIP targets, optional PKG and failure-safe notarization in packages/bruno-electron/electron-builder-config.js and packages/bruno-electron/notarize.js.
- [X] T008 [US1] Extend e2e/playwright/index.ts for packaged executable launch and isolated packaged profiles; preserve existing source launch.
- [X] T009 [US1] Implement packaged smoke including persistence, native modules and macOS activation in e2e/tests/platform/packaged.spec.ts using e2e/pages/platform.ts.
- [ ] T010 [US1] Run native Intel/Apple Silicon DMG/ZIP install/launch and signed release checks; record evidence in specs/001-mac-linux-support/implementation-results.md.

## Phase 4: US2 — Linux (P1)
Goal: Build and launch Ubuntu x64 AppImage/DEB.
Independent test: Native install/launch and core packaged workflow for both formats.
- [X] T011 [US2] Preserve AppImage/DEB and optional Linux targets and validate distro dependencies in packages/bruno-electron/electron-builder-config.js.
- [X] T012 [US2] Add headless Linux packaged validation using Xvfb/DBus in .github/workflows/platform-builds.yml.
- [x] T013 [US2] Run Ubuntu 24.04 x64 AppImage/DEB native install/launch checks and record evidence in specs/001-mac-linux-support/implementation-results.md.

## Phase 5: US3 — Build and retain Windows (P2)
Goal: Repeatable native PR gates with actionable errors and Windows regression.
Independent test: Native matrix produces packages and packaged smoke; build negative tests pass.
- [X] T014 [US3] Add hosted architecture-explicit package/smoke matrix and artifact retention in .github/workflows/platform-builds.yml.
- [X] T015 [US3] Remove required private runner dependency and add macOS PR checks in .github/workflows/tests-linux.yml and .github/workflows/tests-macos.yml.
- [X] T016 [US3] Add runnable scripts for focused build tests and packaged smoke in package.json and playwright.packaged.config.ts.
- [X] T017 [US3] Run local build checks and Windows packaged regression and record exact results in specs/001-mac-linux-support/implementation-results.md.

## Phase 6: Documentation and final verification
- [X] T018 Update contributing.md, readme.md and specs/001-mac-linux-support/quickstart.md with actual commands and support limitations.
- [X] T019 Review changed files, run appropriate syntax/lint/tests, check hooks, and record remaining gates in specs/001-mac-linux-support/implementation-results.md.

## Dependencies and execution order
T001 -> T002 -> T003 -> T004 -> T005. US1 and US2 then use the same foundation; execute overlapping builder files sequentially. T006 precedes T007. T008 precedes T009. T011 precedes T012. T014 integrates both platforms, T015/T016 complete PR entry points, then T017-T019. T010/T013 are native evidence gates and stay unchecked if native hosts/credentials are unavailable.

## Parallel opportunities
After foundation, macOS signing tests and Linux CI preparation touch different files, but builder edits remain sequential. Within US1, fixture work can accompany signing tests after contracts are fixed. Within US2, native artifact install checks can run independently per format in separate checkouts. Within US3, native OS/CPU jobs run concurrently with separate output directories. No agent delegation is required.

## Implementation strategy
Deliver the shared packaging path and macOS MVP first, then Linux packaging and the hosted matrix. Preserve Windows defaults and source test behavior throughout. Use meaningful focused tests; avoid new runtime abstractions. A checked implementation task does not replace unchecked native evidence/release gates.
