## MongoDB for app data
- [x] Move jobs, applications and account types from the old database to MongoDB behind signed-in server functions; sign-in stays as is. MongoDB starts empty (owner's choice).
- [x] Leave S3 resume storage untouched (owner request); only the application lookup before a resume link moved to MongoDB.
- [x] Add MONGODB_URI to Compose and the EC2 settings template; document the EC2 step.
- [x] Test the posting, applying, accepting and rejecting rules against a real MongoDB engine (12 tests; 64 total pass).
- [ ] Owner: add MONGODB_URI to `.env.ec2.local` on EC2, allow the EC2 address in Atlas Network Access, then rebuild the web container. Not yet tried against the live Atlas cluster or with a signed-in account.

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
## Tasks, delivery tracker and freelancer profiles
- [x] Post a job: optional task list that is handed to the freelancer when the client selects them (one default task if none listed).
- [x] Active projects: task tracker for both sides (start, hand in, approve, request changes, add task).
- [x] Hand-in accepts a note, a link and an uploaded file stored in the existing S3 bucket (owner chose file uploads).
- [x] Freelancer profile builder (/profile) and real profiles with search on Find freelancers.
- [x] Tested: 81 automatic checks pass; a full browser run (visitor pages, post job with tasks, profile, apply with resume, select, tasks through changes to approval, file open, phone widths) passed with no page errors, using stand-in sign-in, storage and database services. Not run against the live EC2 site, Atlas or the real S3 bucket.
- [ ] Owner: pull and rebuild on EC2 to publish these changes.

## Website-wide reference palette
- [x] Expand the homepage and shared header for wide desktops; verified 1920/1440/1280/1190/1024/375px with no overflow or page errors, working search and phone navigation, and 16 passing account-menu tests. Phone sizing unchanged.
- [x] Match the supplied homepage composition: constrained header, oversized wordmark, coral underline, skill pills, sage/coral shapes, photo and floating profile; checked 320/375/1190/1365px, search and mobile navigation, and 16 account-menu tests.
- [x] Apply ivory, forest green, sage and coral to native pages, authentication, menus and dialogs.
- [x] Apply the same palette to every embedded informational page without changing layout or functionality.
- [x] Verify desktop/mobile pages and navigation; 26 related tests pass. Native signed-out pages, embedded pages, login validation, mobile drawer navigation and saved dark appearance checked. Signed-in records were not retested for this color-only update. Pre-existing embedded /privacy fails to render; /case-studies is not a supported destination.
