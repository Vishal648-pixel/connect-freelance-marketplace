import { describe, expect, it } from "vitest";
import { friendlyAuthError, loginSchema, registerSchema, validateFields } from "@/lib/auth-validation";

const good = { name: "Asha Patel", mobile: "+91 98765 43210", email: "asha@example.com", password: "secret123" };

describe("Sign-up form rules", () => {
  it("accepts a complete, valid sign-up", () => {
    expect(validateFields(registerSchema, good)).toEqual({});
  });
  it("requires every field", () => {
    const errors = validateFields(registerSchema, { name: "", mobile: "", email: "", password: "" });
    expect(Object.keys(errors).sort()).toEqual(["email", "mobile", "name", "password"]);
  });
  it("rejects names shorter than 2 letters or with digits", () => {
    expect(validateFields(registerSchema, { ...good, name: "A" }).name).toBeDefined();
    expect(validateFields(registerSchema, { ...good, name: "Asha99" }).name).toBeDefined();
  });
  it("needs 10 to 15 digits in the mobile number", () => {
    expect(validateFields(registerSchema, { ...good, mobile: "98765" }).mobile).toBeDefined();
    expect(validateFields(registerSchema, { ...good, mobile: "1234567890123456" }).mobile).toBeDefined();
    expect(validateFields(registerSchema, { ...good, mobile: "98765abcde" }).mobile).toBeDefined();
    expect(validateFields(registerSchema, { ...good, mobile: "9876543210" }).mobile).toBeUndefined();
  });
  it("rejects badly formed email addresses", () => {
    expect(validateFields(registerSchema, { ...good, email: "asha@" }).email).toBeDefined();
  });
  it("needs a password of 8+ characters with a letter and a number", () => {
    expect(validateFields(registerSchema, { ...good, password: "abc123" }).password).toBeDefined();
    expect(validateFields(registerSchema, { ...good, password: "abcdefgh" }).password).toBeDefined();
    expect(validateFields(registerSchema, { ...good, password: "12345678" }).password).toBeDefined();
    expect(validateFields(registerSchema, { ...good, password: "abcd1234" }).password).toBeUndefined();
  });
});

describe("Login form rules", () => {
  it("requires email and password", () => {
    const errors = validateFields(loginSchema, { email: "", password: "" });
    expect(errors.email).toBeDefined();
    expect(errors.password).toBeDefined();
  });
  it("lets existing accounts with short passwords log in", () => {
    expect(validateFields(loginSchema, { email: "a@b.co", password: "abc123" })).toEqual({});
  });
});

describe("Sign-in error wording", () => {
  it("explains wrong credentials plainly", () => {
    expect(friendlyAuthError("Invalid login credentials")).toBe("Email or password is incorrect.");
  });
});
