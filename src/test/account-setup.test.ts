import { describe, expect, it } from "vitest";
import { isSetupMissing } from "@/lib/account-queries";
describe("Missing database setup detection", () => {
  it("treats a missing table or function as setup missing", () => {
    expect(isSetupMissing({ code: "PGRST205" })).toBe(true);
    expect(isSetupMissing({ code: "PGRST202" })).toBe(true);
  });
  it("does not hide real permission errors", () => {
    expect(isSetupMissing({ code: "42501" })).toBe(false);
    expect(isSetupMissing(null)).toBe(false);
  });
});
