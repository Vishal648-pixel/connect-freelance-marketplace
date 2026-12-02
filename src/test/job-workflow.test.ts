import { describe, expect, it } from "vitest";
import { canApply, canReview, jobFormError, resumeError } from "@/lib/job-workflow";
const openJob = { client_id: "client", status: "open" };
describe("Job application rules", () => {
  it("allows a freelancer to apply to another client's open work", () => {
    expect(canApply(openJob, "freelancer", false)).toBe(true);
    expect(canApply(openJob, "client", false)).toBe(false);
    expect(canApply(openJob, "freelancer", true)).toBe(false);
    expect(canApply({ ...openJob, status: "in_progress" }, "freelancer", false)).toBe(false);
  });
  it("only allows the owning client to select or reject a pending application", () => {
    expect(canReview(openJob, { status: "pending" }, "client")).toBe(true);
    expect(canReview(openJob, { status: "pending" }, "freelancer")).toBe(false);
    expect(canReview(openJob, { status: "declined" }, "client")).toBe(false);
    expect(canReview({ ...openJob, status: "in_progress" }, { status: "pending" }, "client")).toBe(false);
  });
  it("accepts resumes and rejects invalid or oversize files", () => {
    expect(resumeError({ name: "resume.pdf", size: 1024 })).toBeNull();
    expect(resumeError({ name: "resume.docx", size: 1024 })).toBeNull();
    expect(resumeError({ name: "resume.exe", size: 1024 })).not.toBeNull();
    expect(resumeError({ name: "resume.pdf", size: 5 * 1024 * 1024 + 1 })).not.toBeNull();
  });
  it("validates job data before posting", () => {
    const form = { title: "Website redesign", company: "Client", budget: "250.50", description: "Build an accessible website for our company." };
    expect(jobFormError(form)).toBeNull();
    expect(jobFormError({ ...form, budget: "0" })).not.toBeNull();
    expect(jobFormError({ ...form, budget: "invalid" })).not.toBeNull();
  });
});
