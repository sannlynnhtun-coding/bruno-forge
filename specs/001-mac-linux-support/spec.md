# Feature Specification: macOS and Linux support

**Feature Branch**: `001-mac-linux-support`
**Created**: 2026-12-21
**Status**: Draft
**Input**: Add macOS and Linux support to Bruno Forge while preserving Windows support. User authorized SpecKit initialization and drafting the specification.

## User Scenarios & Testing

### User Story 1 - Use Bruno Forge on macOS (Priority: P1)
A developer installs the matching macOS artifact, opens a collection, sends a request and reopens saved work.

**Why this priority**: macOS is one of the two requested platforms.
**Independent Test**: On Intel and Apple Silicon Macs, launch the package with isolated data, create a collection, send a request to a local server, save and reopen it after restart.

**Acceptance Scenarios**:

1. Given a matching artifact, when installed and opened, then the main window loads without missing resources or native module errors.
2. Given a collection in a path containing spaces and Unicode, when saved and reopened after restart, then requests and environments persist.
3. Given all windows closed, when the app is activated on macOS, then its window reopens with existing work available.

### User Story 2 - Use Bruno Forge on Linux (Priority: P1)
A developer on Ubuntu 24.04 x64 uses an AppImage or DEB for the same core workflow.

**Why this priority**: Linux is the other requested platform; a bounded initial distro/architecture makes support verifiable.
**Independent Test**: Install and launch each format in a clean Ubuntu desktop session and complete the local request/save/reopen flow.

**Acceptance Scenarios**:

1. Given documented prerequisites, when an AppImage or DEB is launched, then it loads without missing system dependencies or packaged resources.
2. Given saved work, when the app closes and restarts, then work persists and shutdown leaves no app-owned child processes.

### User Story 3 - Build and verify supported platforms (Priority: P2)
A contributor builds on a native host using documented commands and gets an artifact or an actionable failure. Windows continues to work.

**Independent Test**: Native CI produces and launches packages without upstream private runners or credentials; injected packaging failure returns nonzero.

**Acceptance Scenarios**:

1. Given a clean checkout, when setup and packaging succeed, then artifacts identify version, platform, architecture and format.
2. Given a required packaging or notarization failure, when the process exits, then both the command and CI fail without a release-ready claim.
3. Given Windows x64, when the packaged core workflow is repeated, then installation, request execution and persistence still work.

### Edge Cases

- Missing/partial signing credentials, incorrect identity or notarization rejection.
- Wrong architecture, unsupported OS, missing Linux GUI session/runtime libraries.
- Missing web build, absent native binding, packager failure or interrupted build.
- Spaces, Unicode, case-sensitive filesystems and read-only collection folders.
- macOS close/reactivate behavior; cleanup with Windows file handles still open.

## Requirements

### Functional Requirements

- **FR-001**: Support macOS x64 and arm64 with DMG and ZIP artifacts. Preserve optional PKG configuration without making it a first-release gate.
- **FR-002**: Support Ubuntu 24.04 x64 with AppImage and DEB. Preserve existing Linux arm64/RPM/Snap settings without declaring them validated in this feature.
- **FR-003**: Preserve Windows packaging and behavior, with Windows x64 as the regression baseline and existing arm64 configuration intact.
- **FR-004**: Verify collection create/open, local request/response, environment persistence, save/reopen, terminal spawn/output/close and clean shutdown on every required platform/architecture.
- **FR-005**: Use one shared packaging preparation path with compatible npm entry points; missing inputs and packaging failures return nonzero.
- **FR-006**: Distinguish development artifacts from signed releases; use maintainer-supplied identities for release signing and fail requested releases on invalid/missing signing or notarization prerequisites.
- **FR-007**: Run required PR checks on available native hosted runners, independent of upstream private runners/secrets.
- **FR-008**: Document fork-specific prerequisites, tested matrix, artifact locations, commands and limitations. Upstream downloads do not prove fork support.
- **FR-009**: Preserve app identity, stored formats and user data locations; no data migration is required.

### Key Entities

- Build target: platform, architecture and distribution format.
- Build result: version, target, artifact paths, status and signing classification.
- Validation result: target, native host, installation/launch/persistence/terminal/shutdown outcomes and logs.

## Success Criteria

- **SC-001**: Every required row in contracts/platform-build.md has an artifact and native packaged-app evidence before support is declared.
- **SC-002**: Each required target passes request/save/reopen with a spaces-and-Unicode collection path and the terminal smoke check.
- **SC-003**: Missing input, packaging failure and required notarization failure each return nonzero.
- **SC-004**: Windows x64 retains a passing packaged regression workflow.
- **SC-005**: A contributor reproduces setup, packaging and focused checks from quickstart.md without upstream private infrastructure.

## Assumptions

- Initial Linux scope is Ubuntu 24.04 x64. Additional distributions and Linux arm64 need their own native evidence.
- macOS minimum version follows the pinned Electron runtime's supported range. Record actual test host versions; do not invent older-version guarantees.
- Maintainer release credentials are an operational prerequisite for a signed macOS release, not a blocker for development builds or this design.
- No rebranding, app ID changes, update service, new package-manager channels or UI redesign.
