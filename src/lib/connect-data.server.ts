import type { Db } from "mongodb";
import { isAccountType, type AccountType } from "@/lib/account-experience";
import type { JobRequestRow, JobRow, NewJob } from "@/lib/connect-data-types";
import { s3KeyFromResumePath } from "@/lib/resume-paths";

/** An error whose message is safe and useful to show to the person using the site. */
export class UserError extends Error {}

type JobDoc = Omit<JobRow, "id" | "created_at" | "accepted_at"> & { _id: string; created_at: Date; accepted_at: Date | null };
type RequestDoc = Omit<JobRequestRow, "id" | "created_at"> & { _id: string; created_at: Date };
type RoleDoc = { _id: string; role: AccountType };

const jobs = (db: Db) => db.collection<JobDoc>("jobs");
const requests = (db: Db) => db.collection<RequestDoc>("job_requests");
const roles = (db: Db) => db.collection<RoleDoc>("user_roles");

const jobRow = ({ _id, created_at, accepted_at, ...rest }: JobDoc): JobRow => ({
  id: _id, ...rest, created_at: created_at.toISOString(), accepted_at: accepted_at ? accepted_at.toISOString() : null,
});
const requestRow = ({ _id, created_at, ...rest }: RequestDoc): JobRequestRow => ({ id: _id, ...rest, created_at: created_at.toISOString() });

export async function ensureIndexes(db: Db) {
  await Promise.all([
    jobs(db).createIndex({ created_at: -1 }),
    jobs(db).createIndex({ client_id: 1 }),
    // One application per freelancer per job.
    requests(db).createIndex({ job_id: 1, freelancer_id: 1 }, { unique: true }),
    requests(db).createIndex({ freelancer_id: 1 }),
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
  await jobs(db).insertOne({
    _id: id, client_id: userId, ...job, duration: job.duration || null,
    status: "open", freelancer_id: null, freelancer_name: null, accepted_at: null, created_at: new Date(),
  });
  return { id };
}

export async function deleteJob(db: Db, userId: string, jobId: string) {
  const removed = await jobs(db).deleteOne({ _id: jobId, client_id: userId });
  if (removed.deletedCount === 0) throw new UserError("Only the client who posted this job can delete it.");
  await requests(db).deleteMany({ job_id: jobId });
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
