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
- Data, sign-in and resume storage use the owner's own Supabase project through `src/integrations/external-supabase/client.ts` (public URL + publishable key in code); never import `@/integrations/supabase/*` in app code; why: the owner chose not to use Lovable Cloud.
- Schema for the owner's Supabase lives in `external-db/` (setup.sql + migrations) and is run by the owner in their SQL editor; keep it out of `supabase/migrations/`; why: that folder is applied to the managed backend, not the owner's project.
- Home (/), /login, /register, /reset-password, /jobs, /freelancers, /post-job, /responses, /applications, /active-projects, /my-jobs are native routes; other CONNECT pages open through /explore?p=<path>, which iframes the prebuilt public/connect.html; why: the original upload only had build output for those pages.
- Jobs and applications are signed-in-only; apply_job requires a private resume, accept_request/reject_request authorize the owning client; account choices live in public.user_roles and only personalize navigation; why: prevent unauthorized access and conflicting reviews.
- `backend/` holds the Java 21 + Spring Boot API from the original archive; it runs separately (Maven/Docker), keeps its tables in the private `connect_api` schema (never `public`), and the web app does not call it yet; why: public-schema tables are reachable through Supabase's web API with the public key.
- Log in, sign up and password reset call `checkAuthAttempt` (`src/lib/auth-rate-limit.functions.ts`) before contacting Supabase; limits and IP selection live in `src/lib/rate-limit.ts` (in-memory, per server process) and trust proxy headers only when the socket address is private; why: the owner wants IP-based limiting in the Node server, and Supabase still sees the real visitor IP for its own limits.
- New resumes go to Amazon S3 (connector) via server functions in `src/lib/resumes.functions.ts`, authenticated with `requireExternalAuth` (owner's Supabase session sent as `x-connect-auth`); resume_path `<uid>/s3/<file>` maps to key `resumes/<uid>/<file>`, older paths stay in the Supabase bucket; why: server-side upload avoids S3 CORS setup and RLS on job_requests decides who may view.
- Root Docker builds use `NITRO_PRESET=node-server` and run the standalone `.output/server/index.mjs`; root Compose passes service-specific secrets from ignored `.env.ec2.local` and binds Java port 8081 to loopback while persisting its resume directory; why: EC2 needs Node output without altering Lovable's build target or publicly exposing the separate Java API.
