// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { putS3Object, s3DownloadUrl } from "../lib/s3.server";

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });
function configure() {
  vi.stubEnv("AWS_REGION", "ap-south-1");
  vi.stubEnv("AWS_S3_BUCKET", "connect-resume");
  vi.stubEnv("AWS_ACCESS_KEY_ID", "test-access");
  vi.stubEnv("AWS_SECRET_ACCESS_KEY", "test-secret");
  vi.stubEnv("AWS_SESSION_TOKEN", "test-session");
}
describe("direct S3 resumes", () => {
  it("uploads bytes directly to the configured S3 bucket with signed authentication", async () => {
    configure();
    const network = vi.fn().mockResolvedValue(new Response(null, { status: 200 }));
    vi.stubGlobal("fetch", network);
    await putS3Object("resumes/user/resume.pdf", new TextEncoder().encode("resume").buffer, "application/pdf");
    expect(network).toHaveBeenCalledTimes(1);
    const request = network.mock.calls[0]?.[0] as Request;
    expect(request.url).toBe("https://s3.ap-south-1.amazonaws.com/connect-resume/resumes/user/resume.pdf");
    expect(request.method).toBe("PUT");
    expect(request.headers.get("authorization")).toContain("AWS4-HMAC-SHA256");
    expect(request.headers.get("content-type")).toBe("application/pdf");
    expect(await request.text()).toBe("resume");
  });
  it("signs private downloads without calling the gateway and includes temporary credentials", async () => {
    configure();
    const network = vi.fn();
    vi.stubGlobal("fetch", network);
    const url = new URL(await s3DownloadUrl("resumes/user/resume.pdf"));
    expect(url.host).toBe("s3.ap-south-1.amazonaws.com");
    expect(url.searchParams.get("X-Amz-Expires")).toBe("900");
    expect(url.searchParams.get("X-Amz-Security-Token")).toBe("test-session");
    expect(url.searchParams.get("X-Amz-Signature")).toMatch(/^[a-f0-9]{64}$/);
    expect(network).not.toHaveBeenCalled();
  });
  it("does not accept gateway credentials as AWS credentials", async () => {
    configure();
    vi.stubEnv("AWS_ACCESS_KEY_ID", ""); vi.stubEnv("AWS_SECRET_ACCESS_KEY", "");
    vi.stubEnv("AWS_USE_EC2_ROLE", "false");
    vi.stubEnv("LOVABLE_API_KEY", "test-gateway"); vi.stubEnv("AWS_S3_API_KEY", "test-connector");
    await expect(s3DownloadUrl("resumes/user/resume.pdf")).rejects.toThrow("Resume storage needs AWS credentials");
  });
  it("surfaces failed uploads instead of claiming success", async () => {
    configure(); vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 403 })));
    await expect(putS3Object("resumes/user/resume.pdf", new ArrayBuffer(0), "application/pdf")).rejects.toThrow("Couldn't upload");
  });
  it("uses only IMDSv2 when EC2 role authentication is enabled", async () => {
    configure(); vi.stubEnv("AWS_ACCESS_KEY_ID", ""); vi.stubEnv("AWS_SECRET_ACCESS_KEY", ""); vi.stubEnv("AWS_USE_EC2_ROLE", "true");
    const network = vi.fn()
      .mockResolvedValueOnce(new Response("test-metadata-token"))
      .mockResolvedValueOnce(new Response("ConnectResumeRole"))
      .mockResolvedValueOnce(Response.json({ Code: "Success", AccessKeyId: "role-access", SecretAccessKey: "role-secret", Token: "role-session", Expiration: new Date(Date.now() + 3600000).toISOString() }));
    vi.stubGlobal("fetch", network);
    const url = new URL(await s3DownloadUrl("resumes/user/resume.pdf"));
    expect(network.mock.calls[0]?.[0]).toBe("http://169.254.169.254/latest/api/token");
    expect(network.mock.calls[0]?.[1].method).toBe("PUT");
    expect(network.mock.calls[1]?.[1].headers["X-aws-ec2-metadata-token"]).toBe("test-metadata-token");
    expect(url.searchParams.get("X-Amz-Security-Token")).toBe("role-session");
    await s3DownloadUrl("resumes/user/resume.pdf");
    expect(network).toHaveBeenCalledTimes(3);
  });
});