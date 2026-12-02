const GATEWAY_URL = "https://connector-gateway.lovable.dev";

function credentials() {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const s3Key = process.env["AWS_S3_API_KEY"];
  if (!lovableKey || !s3Key) throw new Error("Resume storage isn't connected yet. Please try again later.");
  return { Authorization: `Bearer ${lovableKey}`, "X-Connection-Api-Key": s3Key };
}

async function signedUrl(objectKey: string, mode: "read" | "write") {
  const res = await fetch(`${GATEWAY_URL}/api/v1/sign_storage_url?provider=aws_s3&mode=${mode}`, {
    method: "POST",
    headers: { ...credentials(), "Content-Type": "application/json" },
    body: JSON.stringify({ object_path: objectKey }),
  });
  if (!res.ok) {
    console.error(`S3 sign (${mode}) failed [${res.status}]: ${await res.text()}`);
    throw new Error(mode === "write" ? "Couldn't upload your resume. Please try again." : "Couldn't open this resume. Please try again.");
  }
  const body = (await res.json()) as { url: string };
  return body.url;
}

export async function putS3Object(objectKey: string, body: ArrayBuffer, contentType: string) {
  const url = await signedUrl(objectKey, "write");
  const res = await fetch(url, { method: "PUT", body, headers: { "Content-Type": contentType } });
  if (!res.ok) {
    console.error(`S3 upload failed [${res.status}]: ${await res.text()}`);
    throw new Error("Couldn't upload your resume. Please try again.");
  }
}

export function s3DownloadUrl(objectKey: string) {
  return signedUrl(objectKey, "read");
}
