# GitHub Actions → existing EC2

The pipeline checks pull requests and `main` pushes. Only successful checks on `main` deploy. Manual runs on `main` are also available under **Actions → Check and deploy CONNECT → Run workflow**.

Checks include web tests, deployment safeguard tests, Java verification, and both production Docker builds. Deployment sends tracked source over host-verified SSH, builds commit-tagged images on EC2, restarts the existing `connect` Compose services, and checks both services. No Docker registry or private-repository access token is needed on EC2.

## 1. Prepare EC2 once

Use the existing Ubuntu instance with Docker Compose, Git, and enough free disk space. In your trusted EC2 terminal:

```bash
cd ~/connect-freelance-marketplace
test -s .env.ec2.local
chmod 600 .env.ec2.local
docker compose --env-file .env.ec2.local config --quiet
docker info >/dev/null
command -v flock
```

If you only have a filled-in `.env`, copy it **to** `.env.ec2.local` on EC2, then check it using the commands above. Do not overwrite the repository's `.env`, add dummy auth keys, or upload runtime settings to GitHub. Keep the existing AWS and Java database settings in `.env.ec2.local`.

The deployment user must be able to run Docker without `sudo`. The pipeline uses `~/connect-deploy/releases/<commit>` and the existing settings at `~/connect-freelance-marketplace/.env.ec2.local`. It preserves the Compose project name and Java resume volume. Local, uncommitted EC2 source fixes are **not** included: ensure any needed fixes are saved in GitHub before deploying.

## 2. Add GitHub secrets

Open your repository → **Settings → Secrets and variables → Actions → New repository secret**:

| Name | Value |
| --- | --- |
| `EC2_HOST` | Your EC2 public IP or Elastic IP, **not** the domain pointing to the load balancer |
| `EC2_USER` | `ubuntu` |
| `EC2_SSH_KEY` | Entire private key file used to access this instance; preferably a dedicated deployment key |
| `EC2_KNOWN_HOSTS` | Verified SSH host-key line, obtained below |

Never paste private keys or AWS secrets into chat. Rotate the AWS credentials previously exposed in chat and update EC2's private runtime settings.

To obtain the host-key line, run this **inside your already trusted EC2 terminal**, replacing `YOUR_EC2_IP` with exactly the same value as `EC2_HOST`:

```bash
printf '%s ' 'YOUR_EC2_IP'
cat /etc/ssh/ssh_host_ed25519_key.pub
```

Copy the resulting single line (`host ssh-ed25519 public-key ...`) into `EC2_KNOWN_HOSTS`. This is the public host key, not a private key. If the instance is replaced, verify and update this secret; do not disable host-key checking.

## 3. Production environment and SSH access

In GitHub → **Settings → Environments**, create **production**. If your plan supports it, restrict deployment branches to `main` and optionally require approval.

GitHub-hosted runners need network access to EC2 port 22. A rule limited to your personal IP will not work. **Do not open SSH to `0.0.0.0/0`.** Use a runner with a fixed egress IP and allow only that IP, or maintain an approved GitHub Actions runner IP allowlist (large and changing). For a private-only EC2 host, use an AWS Systems Manager deployment instead; this SSH workflow needs to be adapted first. Keep Java port 8081 private.

## 4. Run and verify

After these files reach GitHub, use **Actions → Check and deploy CONNECT → Run workflow → main**. Later, pushing to `main` runs it automatically. Pull requests run checks without EC2 secrets or deployment.

Once the job is green, open your domain and test login, a freelancer application with a resume, and the owning client's resume view. Service readiness checks alone do not prove these signed-in flows work.

## Limitations and recovery

- This targets **one existing EC2 instance**, not an Auto Scaling Group. ASG deployments need immutable registry images and an instance-refresh pipeline.
- Container recreation can briefly interrupt requests. This is not blue/green or zero-downtime deployment.
- Failed builds leave running containers untouched. Failed startup/readiness restores the last successful **pipeline** release if one exists; the first pipeline run has no automatic rollback baseline.
- Image rollback does not reverse database changes. Java currently uses `DDL_AUTO=update`; make database backups and use backward-compatible changes.
- Old release directories/images are retained for recovery. Monitor disk space; remove only confirmed unused old releases, never the current/previous images or `api-resumes` volume.
- Deployment logs intentionally avoid printing runtime configuration or application logs that might contain private data. Inspect errors privately on EC2 with `docker compose --env-file .env.ec2.local logs --tail=100 web api` from the current release directory.