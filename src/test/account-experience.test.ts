import { describe, expect, it } from "vitest";
import { aboutLinks, accountHome, accountLinks, headerAccountLinks, infoLinks, isAccountType, marketplaceLinks, matchesWorkView, showJobPosting } from "@/lib/account-experience";
describe("Account experiences", () => {
  it("hides job-posting options from freelancers", () => expect(showJobPosting("freelancer")).toBe(false));
  it("shows job-posting options to employers", () => expect(showJobPosting("employee")).toBe(true));
  it("hides job-posting options before login or while the account is unknown", () => expect(showJobPosting(null)).toBe(false));
  it("opens Find Work for freelancers", () => expect(accountHome("freelancer")).toBe("/jobs"));
  it("opens Responses for the hiring account", () => expect(accountHome("employee")).toBe("/responses"));
  it("shows freelancer work links instead of hiring links", () => {
    expect(accountLinks("freelancer").map((l) => l.to)).toEqual(["/jobs", "/applications", "/active-projects", "/profile"]);
  });
  it("shows the hiring account's job and response links", () => {
    expect(accountLinks("employee").map((l) => l.to)).toEqual(["/post-job", "/responses", "/my-jobs", "/active-projects", "/freelancers"]);
  });
  it("rejects privileged or unknown account choices", () => {
    expect(isAccountType("admin")).toBe(false);
    expect(isAccountType("employee")).toBe(true);
    expect(isAccountType("freelancer")).toBe(true);
  });
  const job = { id: "job", client_id: "client", freelancer_id: "worker", status: "in_progress" };
  it("shows only the current user's posted jobs", () => {
    expect(matchesWorkView(job, [], "client", "posted")).toBe(true);
    expect(matchesWorkView(job, [], "other-client", "posted")).toBe(false);
  });
  it("shows only applications submitted by the current freelancer", () => {
    const requests = [{ job_id: "job", freelancer_id: "worker" }];
    expect(matchesWorkView(job, requests, "worker", "applications")).toBe(true);
    expect(matchesWorkView(job, requests, "other-worker", "applications")).toBe(false);
  });
  it("shows active work only after assignment to the freelancer", () => {
    expect(matchesWorkView(job, [], "worker", "active")).toBe(true);
    expect(matchesWorkView({ ...job, status: "open", freelancer_id: null }, [], "worker", "active")).toBe(false);
    expect(matchesWorkView(job, [], "other-worker", "active")).toBe(false);
  });
  it("shows a project in progress to its client too, but not while the job is still open", () => {
    expect(matchesWorkView(job, [], "client", "active")).toBe(true);
    expect(matchesWorkView({ ...job, status: "open", freelancer_id: null }, [], "client", "active")).toBe(false);
  });
  it("provides shared marketplace and information destinations", () => {
    expect(marketplaceLinks.map((l) => l.to)).toEqual(["/freelancers", "/jobs"]);
    expect(infoLinks.map((l) => l.p)).toEqual(["/solutions", "/blog"]);
    expect(aboutLinks.map((l) => l.p)).toEqual(["/about", "/process", "/testimonials", "/faq", "/book", "/pricing", "/services", "/contact"]);
  });
  it("does not expose account-specific destinations to visitors", () => {
    expect(headerAccountLinks(null)).toEqual([]);
  });
  it("preserves freelancer destinations without duplicating shared work links", () => {
    expect(headerAccountLinks("freelancer").map((l) => l.to)).toEqual(["/applications", "/active-projects", "/profile"]);
  });
  it("preserves employee destinations without duplicating shared freelancer links", () => {
    expect(headerAccountLinks("employee").map((l) => l.to)).toEqual(["/post-job", "/responses", "/my-jobs", "/active-projects"]);
  });
});