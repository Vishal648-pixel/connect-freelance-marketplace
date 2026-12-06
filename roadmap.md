# Deployment Phase 1

## Homepage corrections
- [x] Show job-posting options only for signed-in employers across homepage and work pages.
- [x] Remove the shared dark-mode button and add a small gap below the homepage header.
- [x] Verify account visibility rules (52 tests pass) and signed-out desktop/mobile appearance at 320, 375 and 1303px with a 24px heading gap and no overflow; live signed-in checks require an external account session.

## Dark mode and brand contrast
- [x] Add a persistent dark/light toggle shared by all homepage account states.
- [x] Make CONNECT high-contrast and heavier without resizing desktop navigation.
- [x] Verify theme switching, reload and cross-page persistence, mobile login access, and no overflow at 320, 375, 1024 and 1452px; 12 navigation tests pass and preview builds successfully. Signed-in visual checks remain unavailable without an owner session.

## Shared header navigation
- [x] Match the reference header’s full-width background, compact logo, bold spacing and outlined/charcoal buttons for all homepage account states.
- [x] Verify updated header appearance and menus at 320, 375, 1024, 1069, 1412 and 1920px; navigation tests pass and preview builds successfully. Signed-in visual checks still require an owner-account session.
- [x] Replace standalone About/Blog/FAQ with screenshot navigation for visitors and both account types.
- [x] Preserve role-specific destinations and add an expandable mobile About menu.
- [x] Verify navigation tests (12 passed) and About/FAQ/Solutions interactions at 320, 375, 1069 and 1412px with no overflow; live signed-in sessions were not available for visual checks.

## GitHub Actions CI/CD
- [x] Add web tests, Java verification, and Docker build checks for pull requests and main.
- [x] Add serialized, host-verified EC2 deployments with health checks and image rollback.
- [x] Document required GitHub secrets and EC2 setup; validate the deployment script (45 app tests, 6 deployment tests, and actionlint passed).
- [ ] First live GitHub deployment: requires the owner to add EC2 connection secrets and run the workflow.

## Direct S3 on EC2
- [x] Replace gateway signing with direct AWS signing and EC2 IAM-role support.
- [x] Update Compose settings and private-bucket IAM instructions.
- [x] Test uploads/download signing and document live validation blockers (23 targeted tests passed).
- [x] Live EC2 resume upload and client download: owner confirmed both work on EC2; not independently retested in this workspace.

- [x] Add a multi-stage Dockerfile and secret-safe build contexts.
- [x] Add root Compose configuration for the Node web app and separate Java API.
- [x] Add runtime settings template and build/pull instructions.
- [x] Validate deployment configuration and record validation limits.

Validation: Compose configuration passed with test settings; missing settings are rejected. Private Java binding, service-specific secrets, private schema, persistent resume volume, and ignored runtime settings were checked. All 14 existing rate-limit/resume-path tests passed. Docker images were not built or run here because no Docker engine is available; build and runtime checks remain part of the EC2 deployment steps.