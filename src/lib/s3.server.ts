import { AwsClient } from "aws4fetch";
import { awsCredentials } from "./aws-credentials.server";

async function storage(objectKey: string) {
  const bucket = process.env["AWS_S3_BUCKET"];
  const region = process.env["AWS_REGION"];
  if (!bucket || !region) throw new Error("Set AWS_S3_BUCKET and AWS_REGION for resume storage.");
  if (!/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(bucket) || !/^[a-z]{2}(?:-[a-z]+)+-\d$/.test(region)) throw new Error("Invalid S3 bucket or region.");
  const key = objectKey.split("/").map(encodeURIComponent).join("/");
  const url = `https://s3.${region}.amazonaws.com/${bucket}/${key}`;
  const client = new AwsClient({ ...await awsCredentials(), service: "s3", region, retries: 0 });
  return { url, client };
}

export async function putS3Object(objectKey: string, body: ArrayBuffer, contentType: string) {
  const { url, client } = await storage(objectKey);
  const request = await client.sign(url, { method: "PUT", body, headers: { "Content-Type": contentType }, aws: { allHeaders: true } });
  const res = await fetch(request);
  if (!res.ok) {
    console.error(`S3 upload failed [${res.status}], request ${res.headers.get("x-amz-request-id") ?? "unknown"}`);
    throw new Error("Couldn't upload your resume. Please try again.");
  }
}

export async function s3DownloadUrl(objectKey: string) {
  const { url, client } = await storage(objectKey);
  const request = await client.sign(`${url}?X-Amz-Expires=900`, { method: "GET", aws: { signQuery: true } });
  return request.url;
}
