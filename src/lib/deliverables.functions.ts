import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireExternalAuth } from "@/lib/external-auth";
import { deliverableError, deliverableExtension, DELIVERABLE_TYPES } from "@/lib/job-workflow";
import { putS3Object, s3DownloadUrl } from "@/lib/s3.server";
import * as store from "@/lib/connect-data.server";
import { getDb } from "@/lib/mongodb.server";

const fields = z.object({ milestoneId: z.string().uuid(), note: z.string().max(2000), link: z.string().max(500) });

/**
 * Hands in a task: a note, an optional link and an optional file.
 * Files go to the existing private bucket under the freelancer's own folder
 * (resumes/<user id>/deliverables/), which the server's storage permission already covers.
 */
export const submitMilestone = createServerFn({ method: "POST" })
  .middleware([requireExternalAuth])
  .inputValidator((data: FormData) => {
    if (!(data instanceof FormData)) throw new Error("Please describe what you delivered.");
    const text = (name: string) => { const value = data.get(name); return typeof value === "string" ? value : ""; };
    const file = data.get("file");
    return { ...fields.parse({ milestoneId: text("milestoneId"), note: text("note"), link: text("link") }), file: file instanceof File && file.size > 0 ? file : null };
  })
  .handler(async ({ data, context }) => {
    try {
      const db = await getDb();
      await store.assertCanSubmit(db, context.userId, data.milestoneId);
      let attachment: { key: string; name: string } | undefined;
      if (data.file) {
        const invalid = deliverableError(data.file);
        const ext = deliverableExtension(data.file.name);
        if (invalid || !ext) throw new store.UserError(invalid ?? "This file type isn't supported.");
        const key = `resumes/${context.userId}/deliverables/${crypto.randomUUID()}.${ext}`;
        try {
          await putS3Object(key, await data.file.arrayBuffer(), DELIVERABLE_TYPES[ext] ?? "application/octet-stream");
        } catch (error) {
          console.error("Deliverable upload failed", error instanceof Error ? error.message : error);
          throw new store.UserError("Couldn't upload your file. Please try again, or hand in a link instead.");
        }
        attachment = { key, name: data.file.name };
      }
      await store.submitMilestone(db, context.userId, attachment ? { ...data, attachment } : data);
      return { ok: true };
    } catch (error) {
      if (error instanceof store.UserError) throw new Error(error.message);
      console.error("Task hand-in failed", error);
      throw new Error("Something went wrong. Please try again.");
    }
  });

/** A short-lived link to a task's file, only for the client and the freelancer of that project. */
export const getDeliverableLink = createServerFn({ method: "POST" })
  .middleware([requireExternalAuth])
  .inputValidator((data: { milestoneId: string }) => z.object({ milestoneId: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    let key: string | null;
    try {
      key = await store.deliverableKeyFor(await getDb(), context.userId, data.milestoneId);
    } catch (error) {
      console.error("Deliverable lookup failed", error);
      throw new Error("Couldn't open this file. Please try again.");
    }
    if (!key) throw new Error("This file isn't available to you.");
    return { url: await s3DownloadUrl(key) };
  });
