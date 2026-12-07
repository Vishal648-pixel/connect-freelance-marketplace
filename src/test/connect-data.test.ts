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
});
