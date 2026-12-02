import { describe, expect, it } from "vitest";
import { sampleJobsFor } from "@/lib/sample-jobs";
describe("Sample work posts", () => {
  it("shows sample posts in Find Work", () => expect(sampleJobsFor("available").length).toBeGreaterThan(0));
  it("keeps sample posts out of applications, active projects and posted jobs", () => {
    expect(sampleJobsFor("applications")).toHaveLength(0);
    expect(sampleJobsFor("active")).toHaveLength(0);
    expect(sampleJobsFor("posted")).toHaveLength(0);
  });
});
