# CONNECT Docker deployment — Phase 1

The repository now includes a multi-stage Node.js web image, the existing Java 21 / Spring Boot API image, and a root Compose file for both services.

## What this does and does not change

- The web container serves the site on port 3000, published on EC2 port 80 by default. Login and signup continue using the existing Node.js IP limiter.
- Java listens on port **8081**, not 8080. Only EC2 itself can reach its published port; containers on the Compose network can reach `http://api:8081`.
- The site still uses the owner's external database and authentication directly. **Adding these files does not connect the site to the Java API.** Java maintains separate tables in the private `connect_api` schema.
- Freelancer resumes still use S3 through the existing connector gateway. Self-hosting currently requires valid `LOVABLE_API_KEY` and `AWS_S3_API_KEY` gateway credentials. Ordinary AWS access keys cannot replace these; removing that gateway dependency is a separate code change.
- Java's own uploaded resumes persist in the `api-resumes` Docker volume. They are separate from the web app's S3 uploads. Do not run `docker compose down -v` unless you intend to delete the Java resume volume.

## 1. Fill in runtime settings

From the project root:

```bash
cp .env.ec2.example .env.ec2.local
chmod 600 .env.ec2.local
nano .env.ec2.local
```

Replace the image usernames and fill in every blank setting. Do not paste secrets into chat. Use your own database's PostgreSQL connection details, not its public web API URL or publishable key. Use the IPv4-compatible **session pooler** if the direct hostname is unreachable from EC2, with `sslmode=require`. Java needs a database account that can create its private schema and tables. Its JWT verification requires your external auth service's asymmetric signing keys.

The Compose file passes only S3 gateway credentials to the web container and only database/auth settings to Java. Secrets are supplied at runtime, never copied into images. The app's existing generated `.env` is not used for EC2; leave it alone. The filled-in `.env.ec2.local` is excluded by the repository's existing `*.local` ignore rule.

Check the settings without printing the filled-in configuration:

```bash
docker compose --env-file .env.ec2.local config --quiet
```

## 2. Build and push both images

Run on your computer **from the project root**, not inside `backend/`. Install Docker with the Compose plugin first.

```bash
docker login
docker compose --env-file .env.ec2.local build --pull
docker compose --env-file .env.ec2.local push
```

Build images for the EC2 CPU architecture. For a `t3.medium` (AMD64), if building on an ARM computer, use these commands instead of the Compose build/push commands, replacing `YOUR_DOCKERHUB_USERNAME`:

```bash
docker buildx build --platform linux/amd64 --push \
  -t YOUR_DOCKERHUB_USERNAME/connect-web:latest .
docker buildx build --platform linux/amd64 --push \
  -t YOUR_DOCKERHUB_USERNAME/connect-api:latest ./backend
```

## 3. Pull and start on EC2 later

Copy `docker-compose.yml` and `.env.ec2.example` to your EC2 project folder. Create and fill in `.env.ec2.local` there securely; never distribute a filled-in secret file with your images. No source files are needed to run pulled images.

```bash
docker login
docker compose --env-file .env.ec2.local pull
docker compose --env-file .env.ec2.local up -d --no-build
docker compose --env-file .env.ec2.local ps
curl -f http://localhost/
curl -f http://127.0.0.1:8081/api/health
```

For troubleshooting:

```bash
docker compose --env-file .env.ec2.local logs --tail=100 web api
```

Keep EC2 port 8081 closed in the security group. Use SSH restricted to your IP and public ports 80/443 only. Before real users sign in, configure a domain with HTTPS and add that site origin to the external authentication service's allowed redirects. The Google callback remains the external auth service's callback, not the Java container.

Phase 1 prepares the files only. Images still need to be built and pushed; EC2, HTTPS, and runtime credentials are not configured by these files.

## Validation performed

Compose configuration was validated with non-secret test settings, including the port mappings, private Java binding, separate service credentials, private schema, persistent resume volume, and rejection of missing required settings. The existing rate-limit and resume-path tests passed (14 tests). A Docker engine is unavailable in this workspace, so the images have **not** been built or started here; run the build and health-check commands above before production use.