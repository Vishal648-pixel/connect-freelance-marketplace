import { describe, expect, it } from "vitest";
import { isS3ResumePath, resumeContentType, resumeExtension, s3KeyFromResumePath, s3ResumePath } from "@/lib/resume-paths";

describe("S3 resume paths", () => {
  it("files each resume under the freelancer's own folder", () => {
    const path = s3ResumePath("user-1", "file-9", "pdf");
    expect(path).toBe("user-1/s3/file-9.pdf");
    expect(s3KeyFromResumePath(path)).toBe("resumes/user-1/file-9.pdf");
  });

  it("tells S3 resumes apart from older bucket resumes", () => {
    expect(isS3ResumePath("user-1/s3/file-9.pdf")).toBe(true);
    expect(isS3ResumePath("user-1/file-9.pdf")).toBe(false);
    expect(s3KeyFromResumePath("user-1/file-9.pdf")).toBeNull();
    expect(s3KeyFromResumePath("user-1/s3/../other/file.pdf")).toBeNull();
  });

  it("accepts only PDF, DOC and DOCX resumes", () => {
    expect(resumeExtension("CV.PDF")).toBe("pdf");
    expect(resumeExtension("cv.docx")).toBe("docx");
    expect(resumeExtension("cv.exe")).toBeNull();
    expect(resumeContentType("doc")).toBe("application/msword");
  });
});
