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

import { deliverableError, milestoneActions, milestoneProgress, profileFormError, taskFormError, tasksFromDrafts, matchesProfileSearch } from "@/lib/job-workflow";
describe("Task and profile rules", () => {
  it("offers each side only the actions for the task's current state", () => {
    expect(milestoneActions("pending", "freelancer")).toEqual(["start"]);
    expect(milestoneActions("in_progress", "freelancer")).toEqual(["submit"]);
    expect(milestoneActions("needs_revision", "freelancer")).toEqual(["submit"]);
    expect(milestoneActions("submitted", "freelancer")).toEqual([]);
    expect(milestoneActions("submitted", "client")).toEqual(["approve", "revise"]);
    expect(milestoneActions("pending", "client")).toEqual([]);
    expect(milestoneActions("approved", "client")).toEqual([]);
    expect(milestoneActions("approved", "freelancer")).toEqual([]);
  });
  it("counts progress from approved tasks", () => {
    expect(milestoneProgress([{ status: "approved" }, { status: "submitted" }, { status: "pending" }])).toEqual({ approved: 1, total: 3, percent: 33 });
    expect(milestoneProgress([])).toEqual({ approved: 0, total: 0, percent: 0 });
  });
  it("ignores blank task rows on the job form and checks the rest", () => {
    const blank = { title: "", description: "", amount: "" };
    expect(taskFormError([blank])).toBeNull();
    expect(taskFormError([{ ...blank, description: "no name" }])).toBe("Give every task a name of at least 2 characters.");
    expect(taskFormError([{ title: "Draft", description: "", amount: "-5" }])).toBe("Task amounts must be greater than zero.");
    expect(tasksFromDrafts([blank, { title: " Draft ", description: "", amount: "200" }, { title: "Final", description: "x", amount: "" }])).toEqual([
      { title: "Draft", description: "", amount: 200 }, { title: "Final", description: "x", amount: null },
    ]);
  });
  it("accepts handed-in files up to 10 MB in the listed formats", () => {
    expect(deliverableError({ name: "work.zip", size: 10 * 1024 * 1024 })).toBeNull();
    expect(deliverableError({ name: "work.zip", size: 10 * 1024 * 1024 + 1 })).toBe("Your file must be between 1 byte and 10 MB.");
    expect(deliverableError({ name: "page.html", size: 10 })).toBe("Choose a PDF, DOC, DOCX, ZIP, PNG, JPG or TXT file.");
    expect(deliverableError({ name: "noextension", size: 10 })).toBe("Choose a PDF, DOC, DOCX, ZIP, PNG, JPG or TXT file.");
  });
  it("checks the profile form", () => {
    const form = { headline: "React developer", bio: "I build fast marketing sites.", hourly_rate: "40", experience_years: "3", location: "", skills: "react", portfolio: [] };
    expect(profileFormError(form)).toBeNull();
    expect(profileFormError({ ...form, hourly_rate: "0" })).toBe("Enter an hourly rate greater than zero.");
    expect(profileFormError({ ...form, skills: " , " })).toBe("Add at least one skill.");
    expect(profileFormError({ ...form, portfolio: [{ title: "Shop", description: "", link: "ftp://x" }] })).toBe("Portfolio links must start with https://");
  });
  it("searches freelancers by name, role, skill and location", () => {
    const p = { name: "Ana Diaz", headline: "React developer", skills: ["node"], location: "Pune" };
    expect(matchesProfileSearch(p, "")).toBe(true);
    expect(matchesProfileSearch(p, "react pune")).toBe(true);
    expect(matchesProfileSearch(p, "NODE")).toBe(true);
    expect(matchesProfileSearch(p, "designer")).toBe(false);
  });
});
