<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Use one root `next-themes` provider with the `dark` class and `connect-appearance` storage key, and keep homepage surfaces on semantic tokens; why: preserve saved appearance across navigation and reloads without hydration mismatches.
- Use `showJobPosting` with a signed-in account type for job-posting CTAs; why: homepage and work pages must consistently hide hiring options from freelancers and visitors without changing database authorization.
- Keep shared header destinations in `account-experience.ts`, using Radix menus for About and desktop account links and an accordion in the mobile drawer; why: all account states share navigation without crowding the header or duplicating destinations.
- Sign-in (and resumes sent before S3) use the owner's own Supabase project through `src/integrations/external-supabase/client.ts` (public URL + publishable key in code); never import `@/integrations/supabase/*` in app code; why: the owner chose not to use Lovable Cloud.
- Jobs, applications, project tasks, freelancer profiles and account types live in MongoDB (`MONGODB_URI`, server-only) and are reached only through `requireExternalAuth` server functions in `src/lib/connect-data.functions.ts`; every access rule is enforced in `src/lib/connect-data.server.ts` from the verified user id, never in the browser; why: MongoDB has no row-level security, so the server is the only gate.
- Keep the `connect-userland-punycode` resolver in `vite.config.ts` and the direct `punycode` dependency; why: the MongoDB driver requires the npm `punycode/` package, which the hosted server build otherwise cannot load, failing the build.
- `external-db/` is the retired SQL schema for the old database, kept for reference only; keep SQL out of `supabase/migrations/`; why: app data moved to MongoDB and that folder is applied to the managed backend.
- Home (/), /login, /register, /reset-password, /jobs, /freelancers, /post-job, /responses, /applications, /active-projects, /my-jobs, /profile are native routes; other CONNECT pages open through /explore?p=<path>, which iframes the prebuilt public/connect.html; why: the original upload only had build output for those pages.
- Jobs and applications are signed-in-only; apply_job requires a private resume, accept_request/reject_request authorize the owning client; account choices live in public.user_roles and only personalize navigation; why: prevent unauthorized access and conflicting reviews.
- `backend/` holds the Java 21 + Spring Boot API from the original archive; it runs separately (Maven/Docker), keeps its tables in the private `connect_api` schema (never `public`), and the web app does not call it yet; why: public-schema tables are reachable through Supabase's web API with the public key.
- Log in, sign up and password reset call `checkAuthAttempt` (`src/lib/auth-rate-limit.functions.ts`) before contacting Supabase; limits and IP selection live in `src/lib/rate-limit.ts` (in-memory, per server process) and trust proxy headers only when the socket address is private; why: the owner wants IP-based limiting in the Node server, and Supabase still sees the real visitor IP for its own limits.
- New resumes use direct S3 SigV4 via aws4fetch in server-only helpers, with explicit AWS keys or opt-in cached IMDSv2 EC2 role credentials; never use gateway credentials as AWS keys. `resumes.functions.ts` retains `requireExternalAuth`, existing resume keys and the applicant-or-owning-client check; why: independent EC2 storage without exposing credentials, changing legacy paths or weakening client access.
- Root Docker builds use `NITRO_PRESET=node-server` and run the standalone `.output/server/index.mjs`; root Compose passes service-specific secrets from ignored `.env.ec2.local` and binds Java port 8081 to loopback while persisting its resume directory; why: EC2 needs Node output without altering Lovable's build target or publicly exposing the separate Java API.
- GitHub Actions tests and checks both Docker images before deploying tracked source into immutable EC2 release directories; deployments verify the SSH host, reuse EC2-only runtime settings and the `connect` Compose project, and restore the previous successful images on readiness failure; why: prevent secret leakage and unsafe or overlapping production updates without requiring GitHub credentials on EC2.
- Task hand-in files reuse the existing S3 helpers unchanged and are stored under `resumes/<user id>/deliverables/`; the object key stays server-side and opens only through `getDeliverableLink`; why: the bucket permission covers only `resumes/*`, and only the project's client and freelancer may open a file.
- Task state changes are single conditional MongoDB updates (actor id and current status in the filter); why: two people or two clicks can never both move the same task.

- Keep native and embedded pages on the shared semantic palette in `public/connect-palette.css`, imported by `src/styles.css`; use `public/connect-legacy-theme.css` for prebuilt-page overrides without editing compiled assets; why: iframe pages do not inherit the parent stylesheet.
- Keep screenshot-specific homepage composition in scoped `home-*` styles with wider desktop containers from 1200px, larger elements from 1440px and separate phone breakpoints; why: fill wide displays without resizing inner-page content or clipping the phone wordmark.
