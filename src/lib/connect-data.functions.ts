import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireExternalAuth } from "@/lib/external-auth";
import * as store from "@/lib/connect-data.server";
import { getDb } from "@/lib/mongodb.server";

/** Passes on messages meant for the person; anything unexpected is logged and replaced. */
async function run<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    if (error instanceof store.UserError) throw new Error(error.message);
    console.error("CONNECT data request failed", error);
    throw new Error("Something went wrong. Please try again.");
  }
}

const id = z.string().uuid();
const jobInput = z.object({
  title: z.string().trim().min(5).max(200),
  company: z.string().trim().min(1).max(200),
  category: z.string().trim().min(1).max(80),
  budget: z.number().positive().finite(),
  budget_type: z.enum(["Fixed", "Hourly"]),
  duration: z.string().trim().max(80),
  description: z.string().trim().min(20).max(5000),
  skills: z.array(z.string().trim().min(1).max(40)).max(6),
  tasks: z.array(z.object({ title: z.string().trim().min(2).max(120), description: z.string().trim().max(500), amount: z.number().positive().finite().nullable() })).max(store.MAX_JOB_TASKS).default([]),
});

export const listJobs = createServerFn({ method: "GET" })
  .middleware([requireExternalAuth])
  .handler(() => run(async () => store.listJobs(await getDb())));

export const listRequests = createServerFn({ method: "GET" })
  .middleware([requireExternalAuth])
  .handler(({ context }) => run(async () => store.listRequests(await getDb(), context.userId)));

export const postJob = createServerFn({ method: "POST" })
  .middleware([requireExternalAuth])
  .inputValidator((data: z.input<typeof jobInput>) => jobInput.parse(data))
  .handler(({ data, context }) => run(async () => store.createJob(await getDb(), context.userId, data)));

export const deleteJob = createServerFn({ method: "POST" })
  .middleware([requireExternalAuth])
  .inputValidator((data: { jobId: string }) => z.object({ jobId: id }).parse(data))
  .handler(({ data, context }) => run(async () => { await store.deleteJob(await getDb(), context.userId, data.jobId); return { ok: true }; }));

const applyInput = z.object({ jobId: id, resumePath: z.string().min(1).max(300), resumeName: z.string().min(1).max(255), message: z.string().max(2000) });
export const applyToJob = createServerFn({ method: "POST" })
  .middleware([requireExternalAuth])
  .inputValidator((data: z.input<typeof applyInput>) => applyInput.parse(data))
  .handler(({ data, context }) => run(async () => {
    await store.applyJob(await getDb(), { id: context.userId, name: context.userName }, data);
    return { ok: true };
  }));

const reviewInput = z.object({ requestId: id, action: z.enum(["select", "reject"]) });
export const reviewRequest = createServerFn({ method: "POST" })
  .middleware([requireExternalAuth])
  .inputValidator((data: z.input<typeof reviewInput>) => reviewInput.parse(data))
  .handler(({ data, context }) => run(async () => {
    const db = await getDb();
    if (data.action === "select") await store.acceptRequest(db, context.userId, data.requestId);
    else await store.rejectRequest(db, context.userId, data.requestId);
    return { ok: true };
  }));

export const getAccountType = createServerFn({ method: "GET" })
  .middleware([requireExternalAuth])
  .handler(({ context }) => run(async () => store.getAccountType(await getDb(), context.userId, context.signupAccountType)));

export const saveAccountType = createServerFn({ method: "POST" })
  .middleware([requireExternalAuth])
  .inputValidator((data: { type: "freelancer" | "employee" }) => z.object({ type: z.enum(["freelancer", "employee"]) }).parse(data))
  .handler(({ data, context }) => run(async () => store.chooseAccountType(await getDb(), context.userId, data.type)));

export const listMilestones = createServerFn({ method: "GET" })
  .middleware([requireExternalAuth])
  .handler(({ context }) => run(async () => store.listMilestones(await getDb(), context.userId)));

const taskInput = z.object({ jobId: id, title: z.string().trim().min(2).max(120), description: z.string().trim().max(500), amount: z.number().positive().finite().nullable() });
export const addMilestone = createServerFn({ method: "POST" })
  .middleware([requireExternalAuth])
  .inputValidator((data: z.input<typeof taskInput>) => taskInput.parse(data))
  .handler(({ data, context }) => run(async () => { await store.addMilestone(await getDb(), context.userId, data); return { ok: true }; }));

const milestoneAction = z.discriminatedUnion("action", [
  z.object({ action: z.literal("start"), milestoneId: id }),
  z.object({ action: z.literal("approve"), milestoneId: id, feedback: z.string().max(2000) }),
  z.object({ action: z.literal("revise"), milestoneId: id, feedback: z.string().max(2000) }),
]);
export const updateMilestone = createServerFn({ method: "POST" })
  .middleware([requireExternalAuth])
  .inputValidator((data: z.input<typeof milestoneAction>) => milestoneAction.parse(data))
  .handler(({ data, context }) => run(async () => {
    const db = await getDb();
    if (data.action === "start") await store.startMilestone(db, context.userId, data.milestoneId);
    else await store.reviewMilestone(db, context.userId, { milestoneId: data.milestoneId, decision: data.action, feedback: data.feedback });
    return { ok: true };
  }));

export const listProfiles = createServerFn({ method: "GET" })
  .middleware([requireExternalAuth])
  .handler(() => run(async () => store.listProfiles(await getDb())));

export const getMyProfile = createServerFn({ method: "GET" })
  .middleware([requireExternalAuth])
  .handler(({ context }) => run(async () => store.getProfile(await getDb(), context.userId)));

const profileInput = z.object({
  headline: z.string().trim().min(3).max(100),
  bio: z.string().trim().min(20).max(1500),
  hourly_rate: z.number().positive().max(10000),
  experience_years: z.number().int().min(0).max(60),
  location: z.string().trim().max(80),
  skills: z.array(z.string().trim().min(1).max(40)).min(1).max(12),
  portfolio: z.array(z.object({ title: z.string().trim().min(2).max(120), description: z.string().trim().max(500), link: z.string().trim().max(500).nullable() })).max(6),
});
export const saveMyProfile = createServerFn({ method: "POST" })
  .middleware([requireExternalAuth])
  .inputValidator((data: z.input<typeof profileInput>) => profileInput.parse(data))
  .handler(({ data, context }) => run(async () => store.saveProfile(await getDb(), { id: context.userId, name: context.userName, signupChoice: context.signupAccountType }, data)));
