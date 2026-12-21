# Bruno Forge Planning Constitution

Status: Draft baseline for this SpecKit initialization, derived from existing repository guidance and the user's Ponytail instruction. Not a claim of maintainer ratification.

## Core Principles

### I. Smallest complete change
Reuse the Electron monorepo, existing platform branches, dependencies and fixtures. Add abstraction only when existing facilities cannot satisfy the requirement. Keep diffs focused (CODING_STANDARDS.md).

### II. Cross-platform correctness
Filesystem, process and shutdown changes must work on Windows, macOS and Linux. Follow .claude/rules/cross-platform.md and require native validation before claiming support.

### III. Preserve local data and interfaces
Preserve local collections, existing formats, application identity, user data locations and IPC. Platform support does not require data migrations or cloud services.

### IV. Fail visibly and protect credentials
Failed setup, packaging and required signing return failure. Credentials belong in the build environment. Development artifacts must not be described as signed releases.

### V. Verify meaningful behavior
Use focused behavior tests and native packaged-app smoke checks with isolated data. Retain the Windows regression gate and existing e2e conventions.

## Scope and workflow
The user expanded this feature to implementation and local validation on 2026-12-21. The user subsequently authorized publishing version 0.2.0 to GitHub for Windows and Linux after validating final packages; unsigned Windows builds are explicitly accepted. macOS artifacts remain excluded without native validation. Enumerate platform and architecture coverage and distinguish intended support from validated support.

## Governance
This draft records existing guidance as planning gates; repository standards and explicit user instructions govern. Re-evaluate gates after design changes. Passing design gates does not establish runtime support.

**Version**: 0.1.0-draft | **Ratified**: Not ratified | **Last Amended**: 2026-12-21
