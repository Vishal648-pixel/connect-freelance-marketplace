import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireExternalAuth } from "@/lib/external-auth";
import { resumeError } from "@/lib/job-workflow";
import { isS3ResumePath, resumeContentType, resumeExtension, s3KeyFromResumePath, s3ResumePath } from "@/lib/resume-paths";
import { putS3Object, s3DownloadUrl } from "@/lib/s3.server";
import { resumePathFor } from "@/lib/connect-data.server";
import { getDb } from "@/lib/mongodb.server";

/** Stores a freelancer's resume in Amazon S3 under their own folder. */
export const uploadResume = createServerFn({ method: "POST" })
  .middleware([requireExternalAuth])
  .inputValidator((data: FormData) => {
    if (!(data instanceof FormData)) throw new Error("Please attach your resume.");
    const file = data.get("file");
    if (!(file instanceof File)) throw new Error("Please attach your resume.");
    return file;
  })
  .handler(async ({ data: file, context }) => {
    const invalid = resumeError(file);
    const ext = resumeExtension(file.name);
    if (invalid || !ext) throw new Error(invalid ?? "Choose a PDF, DOC or DOCX resume.");
    const path = s3ResumePath(context.userId, crypto.randomUUID(), ext);
    const key = s3KeyFromResumePath(path);
    if (!key) throw new Error("Couldn't prepare your resume upload.");
    await putS3Object(key, await file.arrayBuffer(), resumeContentType(ext));
    return { path, name: file.name.slice(0, 255) };
  });

/**
 * Returns a short-lived link to an application's resume, only for the freelancer who
 * applied and the client who owns the job.
 */
export const getResumeLink = createServerFn({ method: "POST" })
  .middleware([requireExternalAuth])
  .inputValidator((data: { requestId: string }) => z.object({ requestId: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    let resumePath: string | null;
    try {
      resumePath = await resumePathFor(await getDb(), context.userId, data.requestId);
    } catch (error) {
      console.error("Resume lookup failed", error);
      throw new Error("Couldn't open this resume. Please try again.");
    }
    if (!resumePath) throw new Error("This resume isn't available to you.");
    if (!isS3ResumePath(resumePath)) return { kind: "legacy" as const, path: resumePath };
    const key = s3KeyFromResumePath(resumePath);
    if (!key) throw new Error("This resume isn't available.");
    return { kind: "s3" as const, url: await s3DownloadUrl(key) };
  });
