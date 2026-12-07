import { describe, expect, it } from "vitest";
import { isSetupMissing } from "@/lib/account-queries";
import { DATA_SETUP_MESSAGE } from "@/lib/connect-data-types";
describe("Missing database setup detection", () => {
  it("treats a missing database connection as setup missing", () => {
    expect(isSetupMissing(new Error(DATA_SETUP_MESSAGE))).toBe(true);
  });
  it("does not hide real errors", () => {
    expect(isSetupMissing(new Error("Only the client who posted this job can delete it."))).toBe(false);
    expect(isSetupMissing(null)).toBe(false);
  });
});
