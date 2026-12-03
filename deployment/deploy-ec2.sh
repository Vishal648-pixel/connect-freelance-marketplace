#!/usr/bin/env bash
set -Eeuo pipefail

# Run from an extracted, immutable source release on the EC2 host.
revision="${1:-}"
if [[ ! "$revision" =~ ^[0-9a-f]{40}$ ]]; then
  echo "Expected the full Git commit SHA." >&2
  exit 1
fi

env_file="$HOME/connect-freelance-marketplace/.env.ec2.local"
state_dir="$HOME/connect-deploy"
previous_file="$state_dir/current-release"
mkdir -p "$state_dir"
exec 9>"$state_dir/deploy.lock"
flock -n 9 || { echo "Another deployment is running." >&2; exit 1; }
test -s "$env_file" || { echo "Create the private EC2 runtime settings first." >&2; exit 1; }

export WEB_IMAGE="connect-web:$revision"
export API_IMAGE="connect-api:$revision"
compose() { docker compose --project-name connect --env-file "$env_file" "$@"; }

# Do not print resolved configuration: it contains credentials.
compose config --quiet
# Build while the existing containers continue serving traffic.
compose build --pull

rollback() {
  if [[ -s "$previous_file" ]]; then
    local previous
    previous="$(cat "$previous_file")"
    if [[ "$previous" =~ ^[0-9a-f]{40}$ ]] && [[ -d "$state_dir/releases/$previous" ]]; then
      echo "Restoring the last successful release."
      export WEB_IMAGE="connect-web:$previous"
      export API_IMAGE="connect-api:$previous"
      (cd "$state_dir/releases/$previous" && compose up -d --no-build)
    fi
  else
    echo "No previous pipeline release exists; inspect the containers on EC2." >&2
  fi
}

if ! compose up -d --no-build; then
  rollback
  exit 1
fi

# Check inside each container, independent of ALB, DNS, and the host's web port.
healthy=false
for _attempt in $(seq 1 36); do
  # The status variable must expand inside the container, not on the EC2 host.
  # shellcheck disable=SC2016
  if timeout 10s docker compose --project-name connect --env-file "$env_file" exec -T web node -e "fetch('http://127.0.0.1:3000/').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))" >/dev/null 2>&1 \
    && timeout 10s docker compose --project-name connect --env-file "$env_file" exec -T api bash -c 'exec 3<>/dev/tcp/127.0.0.1/8081; printf "GET /api/health HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n\r\n" >&3; IFS= read -r status <&3; [[ "$status" == *" 200 "* ]]' >/dev/null 2>&1; then
    healthy=true
    break
  fi
  sleep 5
done

if [[ "$healthy" != true ]]; then
  echo "Readiness checks failed; deployment is not successful." >&2
  rollback
  exit 1
fi

printf '%s\n' "$revision" > "$previous_file.tmp"
mv "$previous_file.tmp" "$previous_file"
echo "Deployment passed web and Java readiness checks: $revision"