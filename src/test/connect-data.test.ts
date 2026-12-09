// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { MongoClient, type Db } from "mongodb";
import { MongoMemoryServer } from "mongodb-memory-server";
import * as store from "@/lib/connect-data.server";
import { DATA_SETUP_MESSAGE } from "@/lib/connect-data-types";
import { getDb } from "@/lib/mongodb.server";

const client = "11111111-1111-4111-8111-111111111111";
const ana = "22222222-2222-4222-8222-222222222222";
const ben = "33333333-3333-4333-8333-333333333333";
const job = { title: "Build a landing page", company: "Acme", category: "Web development", budget: 500, budget_type: "Fixed", duration: "2 weeks", description: "A responsive marketing page for our launch.", skills: ["react"] };
const resume = (userId: string) => ({ resumePath: `${userId}/s3/cv.pdf`, resumeName: "cv.pdf", message: "Hi" });

let server: MongoMemoryServer;
let connection: MongoClient;
let db: Db;

beforeAll(async () => {
  server = await MongoMemoryServer.create();
  connection = await MongoClient.connect(server.getUri());
}, 240_000);
afterAll(async () => {
  await connection?.close();
  await server?.stop();
});
beforeEach(async () => {
  db = connection.db(`t_${crypto.randomUUID().slice(0, 8)}`);
  await store.ensureIndexes(db);
});

async function postedJob() {
  return (await store.createJob(db, client, job)).id;
}
async function applied(jobId: string, userId: string) {
  await store.applyJob(db, { id: userId, name: userId === ana ? "Ana" : "Ben" }, { jobId, ...resume(userId) });
  const mine = (await store.listRequests(db, userId)).find((r) => r.job_id === jobId);
  return mine!.id;
}

describe("MongoDB connection setting", () => {
  it("reports missing setup when the connection string is absent or still has the password placeholder", async () => {
    vi.stubEnv("MONGODB_URI", "");
    await expect(getDb()).rejects.toThrow(DATA_SETUP_MESSAGE);
    vi.stubEnv("MONGODB_URI", "mongodb+srv://user:<db_password>@cluster.example.net/");
    await expect(getDb()).rejects.toThrow(DATA_SETUP_MESSAGE);
    vi.unstubAllEnvs();
  });
  it("connects with a valid connection string and uses the connect_db database", async () => {
    vi.stubEnv("MONGODB_URI", server.getUri());
    expect((await getDb()).databaseName).toBe("connect_db");
    vi.unstubAllEnvs();
  });
});

describe("CONNECT records in MongoDB", () => {
  it("lets every signed-in person browse a newly posted open job", async () => {
    const id = await postedJob();
    const [row] = await store.listJobs(db);
    expect(row).toMatchObject({ id, client_id: client, status: "open", budget: 500, freelancer_id: null });
  });

  it("only lets the client who posted a job delete it, and removes its applications", async () => {
    const id = await postedJob();
    await applied(id, ana);
    await expect(store.deleteJob(db, ana, id)).rejects.toThrow("Only the client who posted this job can delete it.");
    await store.deleteJob(db, client, id);
    expect(await store.listJobs(db)).toHaveLength(0);
    expect(await store.listRequests(db, ana)).toHaveLength(0);
  });

  it("refuses an application to your own job", async () => {
    const id = await postedJob();
    await expect(store.applyJob(db, { id: client, name: "C" }, { jobId: id, ...resume(client) })).rejects.toThrow("This job is not open for applications");
  });

  it("requires a private resume from the applicant's own folder", async () => {
    const id = await postedJob();
    await expect(store.applyJob(db, { id: ana, name: "Ana" }, { jobId: id, ...resume(ben) })).rejects.toThrow("Please upload your resume first");
    await expect(store.applyJob(db, { id: ana, name: "Ana" }, { jobId: id, resumePath: `${ana}/cv.pdf`, resumeName: "cv.pdf", message: "" })).rejects.toThrow("Please upload your resume first");
  });

  it("allows one application per freelancer per job", async () => {
    const id = await postedJob();
    await applied(id, ana);
    await expect(store.applyJob(db, { id: ana, name: "Ana" }, { jobId: id, ...resume(ana) })).rejects.toThrow("You have already applied to this job");
  });

  it("shows applications only to the applicant and the owning client", async () => {
    const id = await postedJob();
    await applied(id, ana);
    expect(await store.listRequests(db, client)).toHaveLength(1);
    expect(await store.listRequests(db, ana)).toHaveLength(1);
    expect(await store.listRequests(db, ben)).toHaveLength(0);
  });

  it("only lets the owning client select an applicant; work starts and others are declined", async () => {
    const id = await postedJob();
    const anaRequest = await applied(id, ana);
    await applied(id, ben);
    await expect(store.acceptRequest(db, ben, anaRequest)).rejects.toThrow("Only the job owner can accept, and the job must be open");
    await store.acceptRequest(db, client, anaRequest);
    const [row] = await store.listJobs(db);
    expect(row).toMatchObject({ status: "in_progress", freelancer_id: ana, freelancer_name: "Ana" });
    const statuses = Object.fromEntries((await store.listRequests(db, client)).map((r) => [r.freelancer_id, r.status]));
    expect(statuses).toEqual({ [ana]: "accepted", [ben]: "declined" });
    await expect(store.applyJob(db, { id: ben, name: "Ben" }, { jobId: id, ...resume(ben) })).rejects.toThrow("This job is not open for applications");
  });

  it("only lets the owning client reject, and only once", async () => {
    const id = await postedJob();
    const request = await applied(id, ana);
    await expect(store.rejectRequest(db, ana, request)).rejects.toThrow("Only the client can reject applications for an open job");
    await store.rejectRequest(db, client, request);
    await expect(store.rejectRequest(db, client, request)).rejects.toThrow("This application has already been reviewed");
    await expect(store.acceptRequest(db, client, request)).rejects.toThrow("Request not found");
  });

  it("keeps the first account type and fills it from the signup choice", async () => {
    expect(await store.getAccountType(db, ana, undefined)).toBeNull();
    expect(await store.chooseAccountType(db, ana, "freelancer")).toBe("freelancer");
    expect(await store.chooseAccountType(db, ana, "employee")).toBe("freelancer");
    expect(await store.getAccountType(db, client, "employee")).toBe("employee");
    expect(await store.getAccountType(db, ben, "admin")).toBeNull();
  });

  it("gives a resume path only to the applicant and the owning client", async () => {
    const id = await postedJob();
    const request = await applied(id, ana);
    expect(await store.resumePathFor(db, ana, request)).toBe(`${ana}/s3/cv.pdf`);
    expect(await store.resumePathFor(db, client, request)).toBe(`${ana}/s3/cv.pdf`);
    expect(await store.resumePathFor(db, ben, request)).toBeNull();
  });

  it("hands the tasks listed on the job post to the selected freelancer", async () => {
    const id = (await store.createJob(db, client, { ...job, tasks: [{ title: "Initial draft", description: "First version", amount: 200 }, { title: "Final delivery", description: "", amount: null }] })).id;
    const request = await applied(id, ana);
    expect(await store.listMilestones(db, ana)).toHaveLength(0);
    await store.acceptRequest(db, client, request);
    const tasks = await store.listMilestones(db, ana);
    expect(tasks.map((t) => [t.title, t.amount, t.status, t.freelancer_id, t.client_id])).toEqual([
      ["Initial draft", 200, "pending", ana, client], ["Final delivery", null, "pending", ana, client],
    ]);
    expect(await store.listMilestones(db, client)).toHaveLength(2);
    expect(await store.listMilestones(db, ben)).toHaveLength(0);
  });

  it("creates one default task when the job post listed none", async () => {
    const id = await postedJob();
    await store.acceptRequest(db, client, await applied(id, ana));
    expect((await store.listMilestones(db, ana)).map((t) => t.title)).toEqual(["Full project delivery"]);
  });

  async function startedProject() {
    const id = await postedJob();
    await store.acceptRequest(db, client, await applied(id, ana));
    const [task] = await store.listMilestones(db, ana);
    return { jobId: id, taskId: task!.id };
  }
  const status = async (taskId: string) => (await store.listMilestones(db, client)).find((t) => t.id === taskId)!.status;

  it("moves a task through start, hand-in, changes requested, hand-in again and approval", async () => {
    const { taskId } = await startedProject();
    await expect(store.submitMilestone(db, ana, { milestoneId: taskId, note: "Done early", link: "" })).rejects.toThrow("Only the selected freelancer can hand in a task they have started.");
    await store.startMilestone(db, ana, taskId);
    expect(await status(taskId)).toBe("in_progress");
    await expect(store.startMilestone(db, ana, taskId)).rejects.toThrow("Only the selected freelancer can start a task that hasn't been started.");
    await store.submitMilestone(db, ana, { milestoneId: taskId, note: "First version is ready", link: "https://example.com/draft", attachment: { key: `resumes/${ana}/deliverables/a.pdf`, name: "draft.pdf" } });
    expect(await status(taskId)).toBe("submitted");
    await store.reviewMilestone(db, client, { milestoneId: taskId, decision: "revise", feedback: "Please fix the header" });
    expect(await status(taskId)).toBe("needs_revision");
    await store.submitMilestone(db, ana, { milestoneId: taskId, note: "Header fixed", link: "" });
    const [task] = await store.listMilestones(db, client);
    expect(task).toMatchObject({ status: "submitted", submission_note: "Header fixed", submission_link: null, attachment_name: "draft.pdf", feedback: "Please fix the header" });
    expect(task).not.toHaveProperty("attachment_key");
    await store.reviewMilestone(db, client, { milestoneId: taskId, decision: "approve", feedback: "" });
    expect(await status(taskId)).toBe("approved");
    await expect(store.reviewMilestone(db, client, { milestoneId: taskId, decision: "revise", feedback: "One more thing" })).rejects.toThrow("Only the client can review a task that has been handed in.");
  });

  it("only lets the selected freelancer work on a task and only the client review it", async () => {
    const { taskId } = await startedProject();
    await expect(store.startMilestone(db, ben, taskId)).rejects.toThrow("Only the selected freelancer can start");
    await expect(store.startMilestone(db, client, taskId)).rejects.toThrow("Only the selected freelancer can start");
    await store.startMilestone(db, ana, taskId);
    await expect(store.assertCanSubmit(db, ben, taskId)).rejects.toThrow("Only the selected freelancer can hand in");
    await store.submitMilestone(db, ana, { milestoneId: taskId, note: "All done", link: "" });
    await expect(store.reviewMilestone(db, ana, { milestoneId: taskId, decision: "approve", feedback: "" })).rejects.toThrow("Only the client can review");
    await expect(store.reviewMilestone(db, ben, { milestoneId: taskId, decision: "approve", feedback: "" })).rejects.toThrow("Only the client can review");
  });

  it("requires a note on hand-in, feedback when asking for changes, and a web link", async () => {
    const { taskId } = await startedProject();
    await store.startMilestone(db, ana, taskId);
    await expect(store.submitMilestone(db, ana, { milestoneId: taskId, note: "ok", link: "" })).rejects.toThrow("Describe what you delivered in at least 5 characters.");
    await expect(store.submitMilestone(db, ana, { milestoneId: taskId, note: "All done", link: "javascript:alert(1)" })).rejects.toThrow("Enter a full web link starting with https://");
    await store.submitMilestone(db, ana, { milestoneId: taskId, note: "All done", link: "" });
    await expect(store.reviewMilestone(db, client, { milestoneId: taskId, decision: "revise", feedback: " " })).rejects.toThrow("Tell the freelancer what to change in at least 5 characters.");
  });

  it("gives a handed-in file only to the client and the freelancer of that project", async () => {
    const { taskId } = await startedProject();
    await store.startMilestone(db, ana, taskId);
    const key = `resumes/${ana}/deliverables/a.zip`;
    await store.submitMilestone(db, ana, { milestoneId: taskId, note: "Files attached", link: "", attachment: { key, name: "work.zip" } });
    expect(await store.deliverableKeyFor(db, ana, taskId)).toBe(key);
    expect(await store.deliverableKeyFor(db, client, taskId)).toBe(key);
    expect(await store.deliverableKeyFor(db, ben, taskId)).toBeNull();
  });

  it("only lets the owning client add tasks, once a freelancer is selected, up to 20 per project", async () => {
    const open = await postedJob();
    const extra = { title: "Revision", description: "", amount: 50 };
    await expect(store.addMilestone(db, client, { jobId: open, ...extra })).rejects.toThrow("Only the client can add tasks, after selecting a freelancer.");
    const { jobId } = await startedProject();
    await expect(store.addMilestone(db, ana, { jobId, ...extra })).rejects.toThrow("Only the client can add tasks, after selecting a freelancer.");
    for (let i = 0; i < 19; i++) await store.addMilestone(db, client, { jobId, ...extra });
    const tasks = (await store.listMilestones(db, ana)).filter((t) => t.job_id === jobId);
    expect(tasks).toHaveLength(20);
    expect(tasks.map((t) => t.position)).toEqual([...Array(20).keys()]);
    await expect(store.addMilestone(db, client, { jobId, ...extra })).rejects.toThrow("A project can have up to 20 tasks.");
  });

  it("removes a project's tasks when the client deletes the job", async () => {
    const { jobId } = await startedProject();
    await store.deleteJob(db, client, jobId);
    expect(await store.listMilestones(db, ana)).toHaveLength(0);
  });

  const profile = { headline: "React developer", bio: "I build fast marketing sites and dashboards.", hourly_rate: 40, experience_years: 3, location: "Pune", skills: ["React", "react", " Node "], portfolio: [{ title: "Shop site", description: "", link: "https://example.com/shop" }] };

  it("only lets freelancer accounts publish a profile, and each person only their own", async () => {
    await store.chooseAccountType(db, client, "employee");
    await expect(store.saveProfile(db, { id: client, name: "Client", signupChoice: undefined }, profile)).rejects.toThrow("Only freelancer accounts can have a profile.");
    const saved = await store.saveProfile(db, { id: ana, name: "Ana", signupChoice: "freelancer" }, profile);
    expect(saved).toMatchObject({ user_id: ana, name: "Ana", hourly_rate: 40, skills: ["react", "node"] });
    await store.saveProfile(db, { id: ana, name: "Ana", signupChoice: "freelancer" }, { ...profile, hourly_rate: 55 });
    const all = await store.listProfiles(db);
    expect(all.map((p) => [p.user_id, p.hourly_rate])).toEqual([[ana, 55]]);
    expect(await store.getProfile(db, ben)).toBeNull();
  });

  it("refuses portfolio links that are not web links", async () => {
    await expect(store.saveProfile(db, { id: ana, name: "Ana", signupChoice: "freelancer" }, { ...profile, portfolio: [{ title: "Bad", description: "", link: "javascript:alert(1)" }] })).rejects.toThrow("Enter a full web link starting with https://");
  });
});
