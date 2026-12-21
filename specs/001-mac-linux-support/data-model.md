# Phase 1 Data Model

This feature adds no application database tables, migrations, collection format or IPC fields. The following are build/validation concepts, not a proposed persistent service or mandatory JSON manifest.

## BuildTarget

- platform: win32, darwin or linux.
- architecture: x64 or arm64.
- format: nsis, dmg, zip, AppImage, deb; existing optional pkg/rpm/snap remain configured.
- host: native platform and architecture used to build/validate.

Validation: required combinations are enumerated in [the build contract](contracts/platform-build.md). Reject invalid values before cleanup. A cross-built artifact does not count as native validation.

## BuildResult

- version: existing package version.
- target: one BuildTarget.
- artifactPaths: files in packages/bruno-electron/out.
- mode: development or release.
- status: preparing, packaging, signing, completed or failed.
- signingStatus: development (unsigned/ad-hoc as appropriate), signed, notarized or not-applicable.

Transitions: preparing -> packaging -> completed for development; release additionally requires applicable signing/notarization before completed. Any required step can transition to failed. Failed builds have nonzero exit and no release-ready claim. Output left by a failed build is not a valid completed result.

## ValidationResult

- target/build: exact artifact and version under test.
- hostOS/hostArch/runtimeVersion: actual execution environment.
- installation, launch, request, persistence, terminal, shutdown: pass/fail evidence.
- macOSActivation: pass/fail when applicable.
- signingVerification: required for signed macOS releases.
- logs: existing CI attachments/test output; no new reporting service.

One BuildTarget can have many build attempts. A successful build can have multiple validation results. Support is verified only when required native checks pass for the exact artifact.

## Existing user data
Collection and environment contents keep their existing formats. Platform-specific absolute workspace paths are local to their host; this feature does not promise to migrate Windows absolute paths into macOS/Linux paths. Smoke tests create native temporary paths and preserve data through restart.
