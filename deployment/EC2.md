# CONNECT Docker deployment — Phase 1

The repository now includes a multi-stage Node.js web image, the existing Java 21 / Spring Boot API image, and a root Compose file for both services.

## What this does and does not change

- The web container serves the site on port 3000, published on EC2 port 80 by default. Login and signup continue using the existing Node.js IP limiter.
- Java listens on port **8081**, not 8080. Only EC2 itself can reach its published port; containers on the Compose network can reach `http://api:8081`.
- The site still uses the owner's external database and authentication directly. **Adding these files does not connect the site to the Java API.** Java maintains separate tables in the private `connect_api` schema.
- Freelancer resumes use S3 directly, with the EC2 IAM role (recommended) or dedicated AWS IAM keys. No Lovable Gateway credentials are required. Existing S3 objects remain readable when the same bucket is configured.
- Java's own uploaded resumes persist in the `api-resumes` Docker volume. They are separate from the web app's S3 uploads. Do not run `docker compose down -v` unless you intend to delete the Java resume volume.

## 1. Fill in runtime settings

From the project root:

```bash
cp .env.ec2.example .env.ec2.local
chmod 600 .env.ec2.local
nano .env.ec2.local
```

Replace the image usernames and fill in database/auth settings. AWS key fields can stay empty with an EC2 IAM role. Do not paste secrets into chat. Use your own database's PostgreSQL connection details, not its public web API URL or publishable key. Use the IPv4-compatible **session pooler** if the direct hostname is unreachable from EC2, with `sslmode=require`. Java needs a database account that can create its private schema and tables. Its JWT verification requires your external auth service's asymmetric signing keys.

The Compose file passes only AWS settings to the web container and only database/auth settings to Java. Secrets are supplied at runtime, never copied into images. The app's existing generated `.env` is not used for EC2; leave it alone. The filled-in `.env.ec2.local` is excluded by the repository's existing `*.local` ignore rule.

### S3 setup on your existing EC2

1. Keep the existing `connect-resume` bucket private with Block Public Access enabled. Verify its region is `ap-south-1`. Uploading resumes incurs normal S3 storage/request charges; no new bucket is created by this app.
2. In AWS IAM, create a role with trusted entity **AWS service → EC2**, named `ConnectResumeRole`. Add this inline policy (change the bucket name if yours differs):

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Action": ["s3:PutObject", "s3:GetObject"],
    "Resource": "arn:aws:s3:::connect-resume/resumes/*"
  }]
}
```

3. Select your instance → **Actions → Security → Modify IAM role** → attach `ConnectResumeRole`.
4. **Actions → Instance settings → Modify instance metadata options**: enable metadata, require IMDSv2, set response hop limit to **2** so the Docker container can receive credentials. No IMDSv1 fallback is used. Credentials refresh automatically. If the bucket uses a customer-managed KMS key, also grant this role narrowly scoped `kms:GenerateDataKey` and `kms:Decrypt` on that key and allow the role in the key policy.
5. In the existing `.env.ec2.local`, remove the two gateway lines and add:

```env
AWS_REGION=ap-south-1
AWS_S3_BUCKET=connect-resume
AWS_USE_EC2_ROLE=true
```

Leave `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, and `AWS_SESSION_TOKEN` empty. Alternatively, use a dedicated IAM user's scoped keys with `AWS_USE_EC2_ROLE=false` (never root/admin keys). Temporary credentials also require `AWS_SESSION_TOKEN`. Do not put secrets into GitHub.

6. After receiving the updated source on EC2, rebuild:

```bash
git pull
docker compose --env-file .env.ec2.local config --quiet
docker compose --env-file .env.ec2.local up -d --build
```

7. Sign in as a freelancer, apply to a real job with a PDF resume, then sign in as the owning client and open **Responses → View resume**. Confirm the same file opens and exists under `resumes/` in your bucket. Resume viewing links expire after 15 minutes; reopening View resume generates a fresh link after checking access. Uploads are server-side, so no browser PUT CORS setup is needed. No existing files are moved or deleted.

The Lovable preview also needs separately supplied AWS credentials to exercise resume upload after this change; it cannot use your EC2 IAM role. This workspace currently has only gateway credentials, so a live direct-S3 upload/download cannot be verified here until AWS access is configured.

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
## MongoDB Atlas for jobs, applications and account types

The web app keeps jobs, applications and account types in MongoDB. Sign-in and S3 resume storage are unchanged.

1. In Atlas → **Network Access**, allow your EC2 public address (for example `43.204.230.250/32`).
2. On EC2, add the connection string to the private settings file with your real database password in place of `<db_password>` (URL-encode special characters such as `@` or `#`):

```bash
cd ~/connect-freelance-marketplace
nano .env.ec2.local
```

```env
MONGODB_URI="mongodb+srv://USER:PASSWORD@connect.znypf5n.mongodb.net/?retryWrites=true&w=majority"
MONGODB_DB=connect_db
```

3. Rebuild and restart the web container:

```bash
git pull origin main
docker compose --env-file .env.ec2.local up -d --build web
docker compose --env-file .env.ec2.local logs --tail 50 web
```

Collections (`jobs`, `job_requests`, `user_roles`) and their indexes are created automatically on first use. Never commit the connection string.
