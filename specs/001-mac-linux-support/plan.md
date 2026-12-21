# Implementation Plan: macOS and Linux support

**Branch**: `001-mac-linux-support` | **Date**: 2026-12-21 | **Spec**: [spec.md](./spec.md)
**Status**: Implementation written; Windows x64 native validation passed. macOS/Linux native validation remains pending. See [tasks.md](tasks.md) and [implementation-results.md](implementation-results.md).

## Summary
Complete the existing cross-platform Electron packaging and verification path. Reuse Node preparation, Electron Builder v26, native PTY support and existing test fixtures. Correct build failure reporting and upstream-specific macOS signing configuration; add native hosted PR package/smoke coverage. Preserve Windows behavior and local data.

## Technical Context
**Language/Version**: JavaScript/TypeScript; development Node v24.22.3 from .nvmrc; Electron 43.8.4 from builder config/package metadata.
**Primary Dependencies**: Existing Electron Builder ^26.18.0, @electron/notarize ^3.1.2, fs-extra, @lydell/node-pty, React/Redux; no new dependency planned.
**Storage**: Existing local collection files, electron-store and built-in SQLite. No schema changes.
**Testing**: Jest, Playwright Electron fixtures, focused native packaged smoke and install checks.
**Target Platform**: macOS x64/arm64; Ubuntu 24.04 x64; Windows x64 regression. See [matrix](contracts/platform-build.md).
**Project Type**: Desktop Electron application in npm workspaces.
**Performance Goals**: Preserve existing runtime behavior; no new startup service or performance claim. Focus on deterministic success/failure and native launch.
**Constraints**: Existing app/data identity; native runtime validation; no private upstream CI dependency; release credentials supplied by maintainers.
**Scale/Scope**: Four native OS/architecture job rows; seven required artifact-format rows; packaging/scripts/CI/docs and focused fixtures, with runtime changes only for demonstrated failures.

## Constitution Check
Baseline: [.specify/memory/constitution.md](../../.specify/memory/constitution.md) is a draft derived from repository standards and Ponytail, not newly ratified governance.

| Gate | Before research | After design |
|---|---|---|
| Smallest complete change | PASS: existing builder and scripts reused | PASS: no new framework/dependency |
| Cross-platform correctness | PASS: native checks required | PASS: explicit native matrix and Windows baseline |
| Local data/interface preservation | PASS: no migration needed | PASS: app ID, formats and persistence preserved |
| Visible errors/credential protection | PASS: failure semantics required | PASS: development/release separation and strict release gates |
| Meaningful verification | PASS: behavior tests required | PASS: packaged launch, persistence, PTY and install evidence specified |

These are design checks; runtime and release checks remain pending. No unjustified gate violations.

## Phase 0: Research
Completed in [research.md](research.md). Source inspection confirmed existing OS support scaffolding, duplicated packaging, swallowed failures, upstream macOS identity and private runner dependencies. The delegated platform investigation also confirmed native PTY/SQLite validation needs. No unresolved design clarification.

## Phase 1: Design

1. Extend scripts/build-electron.js with validated target/architecture and release selection, keeping native-host defaults. Validate renderer inputs before cleanup. Use ordinary child process lifecycle handling and propagate failures.
2. Route existing build:electron platform aliases through shared preparation. Preserve mac/win/linux/deb/rpm/snap commands and optional formats. Remove duplicate shell preparation, retaining a small delegate if callers need the script.
3. Update Electron Builder configuration and notarize hook for explicit development versus release behavior. Replace upstream identity/team requirements with maintainer environment configuration. Required signing/notarization failures abort releases; development mode is clearly identified.
4. Prove clean native dependency installation in CI and packaged PTY/SQLite loading. Change dependency installation only if evidence shows a missing binding.
5. Add hosted native PR package/smoke jobs using existing composite actions, covering both macOS architectures, Ubuntu x64 and Windows x64. Specify architecture explicitly; avoid building every optional format on every PR.
6. Extend existing Playwright fixtures to launch an actual packaged executable with isolated user data and persisted collection files. Add targeted regression checks for build errors and signing preflight without contacting Apple.
7. Update contributing.md and fork installation/build documentation to name the tested matrix, artifact location and development/release differences.

No public IPC, collection schema or HTTP API is added. [data-model.md](data-model.md) records build/validation concepts; [contracts/platform-build.md](contracts/platform-build.md) defines the contributor-facing build contract; [quickstart.md](quickstart.md) is the validation guide.

## Project Structure

### Documentation
```text
.specify/memory/constitution.md
specs/001-mac-linux-support/
  spec.md
  plan.md
  research.md
  data-model.md
  quickstart.md
  contracts/platform-build.md
```

### Source Code (existing unless marked proposed)
```text
scripts/
  build-electron.js
  build-electron.sh
packages/bruno-electron/
  package.json
  electron-builder-config.js
  notarize.js
  resources/app-requirements.txt
  src/ipc/terminal.js
packages/bruno-sqlite/
e2e/
  playwright/                     # reuse fixture locations discovered during implementation
  tests/collection/create/
  tests/workspace/git-backed-collections/
  tests/platform/                 # proposed focused packaged smoke
.github/
  workflows/tests-{macos,linux,windows}.yml
  workflows/platform-builds.yml   # proposed hosted package/smoke matrix
  actions/common/setup-node-deps/action.yml
  actions/tests/
package.json
contributing.md
readme.md
```

**Structure Decision**: Retain the existing workspace boundaries. Build plumbing belongs in scripts and electron configuration; platform smoke uses existing e2e infrastructure. No platform services layer or application schema is introduced.

## Verification and rollout

- Focused script checks: missing dist, invalid target/arch, unsupported host, child spawn error/nonzero exit; verify no success on failure.
- Signing checks: development without secrets; release with missing/partial credentials; rejected notarization must fail. Verify configured release signing with maintainer credentials only in a trusted release environment.
- Native PR matrix: setup, relevant workspace tests, renderer/package build, packaged smoke and artifact upload. Linux uses Xvfb/DBus; Windows uses existing shell conventions.
- Before support declaration: install/extract and launch every required format on its native host. Record architecture, host/runtime versions, PTY/SQLite results, request/save/reopen, shutdown and macOS activation.
- Release gate: signed/notarized macOS evidence and clean Windows regression; never publish merely because a development package exists. Preserve old known-good artifacts for rollback; no data rollback/migration is introduced.

## Complexity Tracking
No violations or additional abstractions require justification.

## Completion boundary
Phase 0/1 artifacts and implementation tasks are generated. Source changes and CI are written. Windows x64 build and installed-app validation passed; macOS/Linux native evidence and signed releases remain pending. No hooks are registered because .specify/extensions.yml is absent. rules.md was absent in both the chat directory and target repository; existing repository guidance was used.
