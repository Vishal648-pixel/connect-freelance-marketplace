# CONNECT API (Java 21 + Spring Boot 3 + Supabase Postgres)

## Run locally
1. Install Java 21 and Maven.
2. `cp .env.example .env` and fill in your Supabase JDBC URL, DB password and auth issuer
   (`https://<project-ref>.supabase.co/auth/v1`).
3. Export the variables (`set -a; source .env; set +a`) and run `mvn spring-boot:run`.
4. Check `http://localhost:8081/api/health`.

Tables (`app_profiles`, `app_jobs`, `app_job_applications`) are created automatically (`DDL_AUTO=update`)
inside the private `connect_api` schema (`DB_SCHEMA`), not in `public`, so Supabase's web API cannot reach them.
The CONNECT web app does not call this API yet; it reads and writes the `public` tables directly.

## Auth
The frontend signs in with Supabase (email/password or Google) and sends
`Authorization: Bearer <access_token>`. Spring verifies it against the Supabase JWKS.
Your Supabase project must use an asymmetric signing key (JWT Signing Keys -> ES256/RS256).

## Endpoints
| Method | Path | Who |
|---|---|---|
| GET | /api/health | public |
| GET/PUT | /api/me | signed in |
| GET | /api/jobs | open jobs |
| POST | /api/jobs | post a job |
| GET | /api/jobs/mine | jobs I posted |
| GET | /api/jobs/active | jobs assigned to me |
| POST | /api/jobs/{id}/applications | apply (multipart: resume, message) |
| GET | /api/applications/mine | my applications |
| GET | /api/responses | applicants to my jobs |
| POST | /api/applications/{id}/accept | client selects & starts |
| POST | /api/applications/{id}/reject | client rejects |
| GET | /api/applications/{id}/resume | applicant or client |

## Deploy on EC2
`docker compose up -d --build` (needs Docker), with `.env` next to `docker-compose.yml`.
Put Nginx + HTTPS in front of port 8081.
