import type { Db } from "mongodb";
import { isAccountType, type AccountType } from "@/lib/account-experience";
import type { FreelancerProfileInput, FreelancerProfileRow, JobRequestRow, JobRow, JobTask, MilestoneRow, NewJob } from "@/lib/connect-data-types";
import { s3KeyFromResumePath } from "@/lib/resume-paths";

/** An error whose message is safe and useful to show to the person using the site. */
export class UserError extends Error {}

type JobDoc = Omit<JobRow, "id" | "created_at" | "accepted_at" | "tasks"> & { _id: string; created_at: Date; accepted_at: Date | null; tasks?: JobTask[] };
type MilestoneDoc = Omit<MilestoneRow, "id" | "created_at" | "submitted_at" | "reviewed_at"> & { _id: string; created_at: Date; submitted_at: Date | null; reviewed_at: Date | null; attachment_key: string | null };
type ProfileDoc = Omit<FreelancerProfileRow, "user_id" | "updated_at"> & { _id: string; updated_at: Date };
type RequestDoc = Omit<JobRequestRow, "id" | "created_at"> & { _id: string; created_at: Date };
type RoleDoc = { _id: string; role: AccountType };

const jobs = (db: Db) => db.collection<JobDoc>("jobs");
const requests = (db: Db) => db.collection<RequestDoc>("job_requests");
const roles = (db: Db) => db.collection<RoleDoc>("user_roles");
const milestones = (db: Db) => db.collection<MilestoneDoc>("project_milestones");
const profiles = (db: Db) => db.collection<ProfileDoc>("freelancer_profiles");

const jobRow = ({ _id, created_at, accepted_at, tasks, ...rest }: JobDoc): JobRow => ({
  id: _id, ...rest, tasks: tasks ?? [], created_at: created_at.toISOString(), accepted_at: accepted_at ? accepted_at.toISOString() : null,
});
const requestRow = ({ _id, created_at, ...rest }: RequestDoc): JobRequestRow => ({ id: _id, ...rest, created_at: created_at.toISOString() });

const iso = (date: Date | null) => (date ? date.toISOString() : null);
const milestoneRow = ({ _id, created_at, submitted_at, reviewed_at, attachment_key: _key, ...rest }: MilestoneDoc): MilestoneRow => ({
  id: _id, ...rest, created_at: created_at.toISOString(), submitted_at: iso(submitted_at), reviewed_at: iso(reviewed_at),
});
const profileRow = ({ _id, updated_at, ...rest }: ProfileDoc): FreelancerProfileRow => ({ user_id: _id, ...rest, updated_at: updated_at.toISOString() });

export const MAX_JOB_TASKS = 10;
export const MAX_PROJECT_TASKS = 20;
/** Used when the client listed no tasks while posting the job. */
export const DEFAULT_TASK: JobTask = { title: "Full project delivery", description: "Deliver the work described in the job post.", amount: null };

/** Only web links are stored, so a saved link can never run code when opened. */
function webLink(value: string | null | undefined) {
  const link = value?.trim() ?? "";
  if (!link) return null;
  let url: URL | null = null;
  try { url = new URL(link); } catch { url = null; }
  if (!url || (url.protocol !== "https:" && url.protocol !== "http:") || link.length > 500) throw new UserError("Enter a full web link starting with https://");
  return url.toString();
}

export async function ensureIndexes(db: Db) {
  await Promise.all([
    jobs(db).createIndex({ created_at: -1 }),
    jobs(db).createIndex({ client_id: 1 }),
    // One application per freelancer per job.
    requests(db).createIndex({ job_id: 1, freelancer_id: 1 }, { unique: true }),
    requests(db).createIndex({ freelancer_id: 1 }),
    milestones(db).createIndex({ job_id: 1, position: 1 }),
    milestones(db).createIndex({ client_id: 1 }),
    milestones(db).createIndex({ freelancer_id: 1 }),
    profiles(db).createIndex({ updated_at: -1 }),
  ]);
}

/** Every signed-in person can browse all jobs. */
export async function listJobs(db: Db) {
  return (await jobs(db).find().sort({ created_at: -1 }).limit(500).toArray()).map(jobRow);
}

/** Applications are visible only to the freelancer who applied and the client who owns the job. */
export async function listRequests(db: Db, userId: string) {
  const own = await jobs(db).find({ client_id: userId }, { projection: { _id: 1 } }).limit(500).toArray();
  const rows = await requests(db)
    .find({ $or: [{ freelancer_id: userId }, { job_id: { $in: own.map((j) => j._id) } }] })
    .sort({ created_at: -1 }).limit(1000).toArray();
  return rows.map(requestRow);
}

export async function createJob(db: Db, userId: string, job: NewJob) {
  const id = crypto.randomUUID();
  const tasks = (job.tasks ?? []).slice(0, MAX_JOB_TASKS).map((t) => ({ title: t.title.trim(), description: t.description.trim(), amount: t.amount }));
  await jobs(db).insertOne({
    _id: id, client_id: userId, ...job, tasks, duration: job.duration || null,
    status: "open", freelancer_id: null, freelancer_name: null, accepted_at: null, created_at: new Date(),
  });
  return { id };
}

export async function deleteJob(db: Db, userId: string, jobId: string) {
  const removed = await jobs(db).deleteOne({ _id: jobId, client_id: userId });
  if (removed.deletedCount === 0) throw new UserError("Only the client who posted this job can delete it.");
  await requests(db).deleteMany({ job_id: jobId });
  await milestones(db).deleteMany({ job_id: jobId });
}

export async function applyJob(
  db: Db,
  user: { id: string; name: string },
  input: { jobId: string; resumePath: string; resumeName: string; message: string },
) {
  const job = await jobs(db).findOne({ _id: input.jobId });
  if (!job || job.status !== "open" || job.client_id === user.id) throw new UserError("This job is not open for applications");
  const resumeName = input.resumeName.trim();
  // The resume must be a private file in the applicant's own folder.
  if (!resumeName || !s3KeyFromResumePath(input.resumePath) || input.resumePath.split("/")[0] !== user.id) {
    throw new UserError("Please upload your resume first");
  }
  try {
    await requests(db).insertOne({
      _id: crypto.randomUUID(), job_id: job._id, freelancer_id: user.id, freelancer_name: user.name.trim() || "Freelancer",
      message: input.message.trim().slice(0, 2000) || null, resume_path: input.resumePath, resume_name: resumeName.slice(0, 255),
      status: "pending", created_at: new Date(),
    });
  } catch (error) {
    if ((error as { code?: number } | null)?.code === 11000) throw new UserError("You have already applied to this job");
    throw error;
  }
}

/** The owning client selects one applicant: work starts and every other application is declined. */
export async function acceptRequest(db: Db, userId: string, requestId: string) {
  const request = await requests(db).findOne({ _id: requestId, status: "pending" });
  if (!request) throw new UserError("Request not found");
  // The owner and open-status conditions are part of the update, so two reviews can't both win.
  const started = await jobs(db).updateOne(
    { _id: request.job_id, client_id: userId, status: "open" },
    { $set: { status: "in_progress", freelancer_id: request.freelancer_id, freelancer_name: request.freelancer_name, accepted_at: new Date() } },
  );
  if (started.matchedCount === 0) throw new UserError("Only the job owner can accept, and the job must be open");
  await requests(db).updateOne({ _id: request._id }, { $set: { status: "accepted" } });
  await requests(db).updateMany({ job_id: request.job_id, _id: { $ne: request._id } }, { $set: { status: "declined" } });
  // The tasks listed on the job post are handed to the selected freelancer.
  const job = await jobs(db).findOne({ _id: request.job_id });
  const tasks = job?.tasks?.length ? job.tasks : [DEFAULT_TASK];
  const now = new Date();
  await milestones(db).insertMany(tasks.map((task, position) => ({
    _id: crypto.randomUUID(), job_id: request.job_id, client_id: userId, freelancer_id: request.freelancer_id,
    title: task.title, description: task.description, amount: task.amount, position, status: "pending" as const,
    submission_note: null, submission_link: null, attachment_name: null, attachment_key: null, feedback: null, submitted_at: null, reviewed_at: null, created_at: now,
  })));
}

export async function rejectRequest(db: Db, userId: string, requestId: string) {
  const request = await requests(db).findOne({ _id: requestId });
  if (!request) throw new UserError("Application not found");
  const job = await jobs(db).findOne({ _id: request.job_id });
  if (!job || job.client_id !== userId || job.status !== "open") throw new UserError("Only the client can reject applications for an open job");
  const declined = await requests(db).updateOne({ _id: requestId, status: "pending" }, { $set: { status: "declined" } });
  if (declined.matchedCount === 0) throw new UserError("This application has already been reviewed");
}

/** The first choice is kept; later calls return the saved one. */
export async function chooseAccountType(db: Db, userId: string, role: AccountType) {
  await roles(db).updateOne({ _id: userId }, { $setOnInsert: { role } }, { upsert: true });
  const saved = await roles(db).findOne({ _id: userId });
  if (!isAccountType(saved?.role)) throw new UserError("Couldn't load your account choice.");
  return saved.role;
}

/** `signupChoice` is what the person picked when registering, used once to fill a missing record. */
export async function getAccountType(db: Db, userId: string, signupChoice: unknown) {
  const saved = await roles(db).findOne({ _id: userId });
  if (isAccountType(saved?.role)) return saved.role;
  return isAccountType(signupChoice) ? chooseAccountType(db, userId, signupChoice) : null;
}

/** The resume path of an application, only for the applicant or the client who owns the job. */
export async function resumePathFor(db: Db, userId: string, requestId: string) {
  const request = await requests(db).findOne({ _id: requestId });
  if (!request?.resume_path) return null;
  if (request.freelancer_id === userId) return request.resume_path;
  const owned = await jobs(db).findOne({ _id: request.job_id, client_id: userId }, { projection: { _id: 1 } });
  return owned ? request.resume_path : null;
}


/** Tasks are visible only to the client and the freelancer of that project. */
export async function listMilestones(db: Db, userId: string) {
  const rows = await milestones(db).find({ $or: [{ client_id: userId }, { freelancer_id: userId }] }).sort({ job_id: 1, position: 1 }).limit(2000).toArray();
  return rows.map(milestoneRow);
}

/** The client can add more tasks while the project is in progress. */
export async function addMilestone(db: Db, userId: string, input: { jobId: string } & JobTask) {
  const job = await jobs(db).findOne({ _id: input.jobId, client_id: userId });
  if (!job || job.status !== "in_progress" || !job.freelancer_id) throw new UserError("Only the client can add tasks, after selecting a freelancer.");
  const last = await milestones(db).find({ job_id: job._id }).sort({ position: -1 }).limit(1).toArray();
  if ((await milestones(db).countDocuments({ job_id: job._id })) >= MAX_PROJECT_TASKS) throw new UserError(`A project can have up to ${MAX_PROJECT_TASKS} tasks.`);
  await milestones(db).insertOne({
    _id: crypto.randomUUID(), job_id: job._id, client_id: userId, freelancer_id: job.freelancer_id,
    title: input.title.trim(), description: input.description.trim(), amount: input.amount, position: (last[0]?.position ?? -1) + 1, status: "pending",
    submission_note: null, submission_link: null, attachment_name: null, attachment_key: null, feedback: null, submitted_at: null, reviewed_at: null, created_at: new Date(),
  });
}

/** Pending -> in progress, by the selected freelancer only. */
export async function startMilestone(db: Db, userId: string, milestoneId: string) {
  const started = await milestones(db).updateOne({ _id: milestoneId, freelancer_id: userId, status: "pending" }, { $set: { status: "in_progress" } });
  if (started.matchedCount === 0) throw new UserError("Only the selected freelancer can start a task that hasn't been started.");
}

const canSubmit = (userId: string, milestoneId: string) => ({ _id: milestoneId, freelancer_id: userId, status: { $in: ["in_progress", "needs_revision"] as const } });
const SUBMIT_DENIED = "Only the selected freelancer can hand in a task they have started.";

/** Checked before a file is uploaded, so only the selected freelancer can store one. */
export async function assertCanSubmit(db: Db, userId: string, milestoneId: string) {
  if (!(await milestones(db).findOne(canSubmit(userId, milestoneId), { projection: { _id: 1 } }))) throw new UserError(SUBMIT_DENIED);
}

/** In progress or changes requested -> submitted, by the selected freelancer only. */
export async function submitMilestone(
  db: Db, userId: string,
  input: { milestoneId: string; note: string; link: string; attachment?: { key: string; name: string } },
) {
  const note = input.note.trim();
  if (note.length < 5) throw new UserError("Describe what you delivered in at least 5 characters.");
  const link = webLink(input.link);
  // A hand-in without a new file keeps the file sent earlier.
  const file = input.attachment ? { attachment_key: input.attachment.key, attachment_name: input.attachment.name.slice(0, 255) } : {};
  const sent = await milestones(db).updateOne(
    canSubmit(userId, input.milestoneId),
    { $set: { status: "submitted", submission_note: note.slice(0, 2000), submission_link: link, submitted_at: new Date(), ...file } },
  );
  if (sent.matchedCount === 0) throw new UserError(SUBMIT_DENIED);
}

/** The stored file of a task, only for the client and the freelancer of that project. */
export async function deliverableKeyFor(db: Db, userId: string, milestoneId: string) {
  const found = await milestones(db).findOne({ _id: milestoneId, $or: [{ client_id: userId }, { freelancer_id: userId }] });
  return found?.attachment_key ?? null;
}

/** Submitted -> approved or changes requested, by the owning client only. */
export async function reviewMilestone(db: Db, userId: string, input: { milestoneId: string; decision: "approve" | "revise"; feedback: string }) {
  const feedback = input.feedback.trim().slice(0, 2000);
  if (input.decision === "revise" && feedback.length < 5) throw new UserError("Tell the freelancer what to change in at least 5 characters.");
  const reviewed = await milestones(db).updateOne(
    { _id: input.milestoneId, client_id: userId, status: "submitted" },
    { $set: { status: input.decision === "approve" ? "approved" : "needs_revision", feedback: feedback || null, reviewed_at: new Date() } },
  );
  if (reviewed.matchedCount === 0) throw new UserError("Only the client can review a task that has been handed in.");
}

/** Signed-in people can browse every freelancer profile. */
export async function listProfiles(db: Db) {
  return (await profiles(db).find().sort({ updated_at: -1 }).limit(200).toArray()).map(profileRow);
}

export async function getProfile(db: Db, userId: string) {
  const saved = await profiles(db).findOne({ _id: userId });
  return saved ? profileRow(saved) : null;
}

/** Only freelancer accounts have a profile, and each person can only write their own. */
export async function saveProfile(db: Db, user: { id: string; name: string; signupChoice: unknown }, input: FreelancerProfileInput) {
  if ((await getAccountType(db, user.id, user.signupChoice)) !== "freelancer") throw new UserError("Only freelancer accounts can have a profile.");
  const portfolio = input.portfolio.slice(0, 6).map((item) => ({ title: item.title.trim(), description: item.description.trim(), link: webLink(item.link) }));
  const skills = [...new Set(input.skills.map((s) => s.trim().toLowerCase()).filter(Boolean))].slice(0, 12);
  await profiles(db).updateOne(
    { _id: user.id },
    { $set: {
      name: user.name.trim() || "Freelancer", headline: input.headline.trim(), bio: input.bio.trim(), hourly_rate: input.hourly_rate,
      experience_years: input.experience_years, location: input.location.trim(), skills, portfolio, updated_at: new Date(),
    } },
    { upsert: true },
  );
  return (await getProfile(db, user.id))!;
}
