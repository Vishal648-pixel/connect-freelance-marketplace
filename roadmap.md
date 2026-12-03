# Deployment Phase 1

## Direct S3 on EC2
- [x] Replace gateway signing with direct AWS signing and EC2 IAM-role support.
- [x] Update Compose settings and private-bucket IAM instructions.
- [x] Test uploads/download signing and document live validation blockers (23 targeted tests passed).
- [ ] Live EC2 resume upload and client download: blocked until the owner attaches the scoped IAM role, enables IMDSv2 hop limit 2, and deploys the updated code; this workspace has no direct AWS credentials or access to the EC2 session.

- [x] Add a multi-stage Dockerfile and secret-safe build contexts.
- [x] Add root Compose configuration for the Node web app and separate Java API.
- [x] Add runtime settings template and build/pull instructions.
- [x] Validate deployment configuration and record validation limits.

Validation: Compose configuration passed with test settings; missing settings are rejected. Private Java binding, service-specific secrets, private schema, persistent resume volume, and ignored runtime settings were checked. All 14 existing rate-limit/resume-path tests passed. Docker images were not built or run here because no Docker engine is available; build and runtime checks remain part of the EC2 deployment steps.