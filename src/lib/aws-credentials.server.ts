type Credentials = { accessKeyId: string; secretAccessKey: string; sessionToken?: string };
let cachedRole: { credentials: Credentials; expires: number } | undefined;
const METADATA = "http://169.254.169.254/latest";

async function metadata(path: string, init: RequestInit) {
  const response = await fetch(`${METADATA}/${path}`, { ...init, signal: AbortSignal.timeout(3000), redirect: "manual" });
  if (!response.ok) throw new Error("EC2 IAM role unavailable. Attach the S3 resume role and enable IMDSv2 with hop limit 2.");
  return response;
}

/** Only called server-side. No gateway keys are AWS credentials. */
export async function awsCredentials(): Promise<Credentials> {
  const accessKeyId = process.env["AWS_ACCESS_KEY_ID"];
  const secretAccessKey = process.env["AWS_SECRET_ACCESS_KEY"];
  const sessionToken = process.env["AWS_SESSION_TOKEN"];
  if (accessKeyId || secretAccessKey) {
    if (!accessKeyId || !secretAccessKey) throw new Error("Set both AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY, or use the EC2 IAM role.");
    return { accessKeyId, secretAccessKey, ...(sessionToken ? { sessionToken } : {}) };
  }
  if (process.env["AWS_USE_EC2_ROLE"] !== "true") throw new Error("Resume storage needs AWS credentials or AWS_USE_EC2_ROLE=true on EC2.");
  if (cachedRole && cachedRole.expires > Date.now() + 300_000) return cachedRole.credentials;
  const token = await (await metadata("api/token", { method: "PUT", headers: { "X-aws-ec2-metadata-token-ttl-seconds": "21600" } })).text();
  const headers = { "X-aws-ec2-metadata-token": token };
  const role = (await (await metadata("meta-data/iam/security-credentials/", { headers })).text()).trim();
  if (!/^[\w+=,.@-]+$/.test(role)) throw new Error("No valid IAM role is attached to EC2.");
  const data = await (await metadata(`meta-data/iam/security-credentials/${encodeURIComponent(role)}`, { headers })).json() as Record<string, unknown>;
  const expires = typeof data["Expiration"] === "string" ? Date.parse(data["Expiration"]) : NaN;
  if (data["Code"] !== "Success" || typeof data["AccessKeyId"] !== "string" || typeof data["SecretAccessKey"] !== "string" || typeof data["Token"] !== "string" || !Number.isFinite(expires) || expires <= Date.now()) {
    throw new Error("EC2 did not provide valid S3 role credentials.");
  }
  const credentials = { accessKeyId: data["AccessKeyId"], secretAccessKey: data["SecretAccessKey"], sessionToken: data["Token"] };
  cachedRole = { credentials, expires };
  return credentials;
}