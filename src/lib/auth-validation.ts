import { z } from "zod";

/** Mobile numbers may be typed with spaces, dashes or brackets; only digits and a leading + are kept. */
export function normalizeMobile(value: string) {
  return value.trim().replace(/[\s\-().]/g, "");
}

const email = z
  .string()
  .trim()
  .min(1, "Enter your email address.")
  .max(255, "Email must be 255 characters or fewer.")
  .pipe(z.email("Enter a valid email address, like name@example.com."));

const newPassword = z
  .string()
  .min(1, "Enter a password.")
  .min(8, "Password must be at least 8 characters.")
  .max(72, "Password must be 72 characters or fewer.")
  .refine((v) => /[A-Za-z]/.test(v), "Password must include at least one letter.")
  .refine((v) => /\d/.test(v), "Password must include at least one number.");

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password.").max(72, "Password must be 72 characters or fewer."),
});

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter your name.")
    .min(2, "Name must be at least 2 characters.")
    .max(60, "Name must be 60 characters or fewer.")
    .regex(/^\p{L}[\p{L} .'-]*$/u, "Name can only contain letters, spaces, dots, apostrophes and hyphens."),
  mobile: z
    .string()
    .transform(normalizeMobile)
    .pipe(
      z
        .string()
        .min(1, "Enter your mobile number.")
        .regex(/^\+?\d+$/, "Mobile number can only contain digits and an optional leading +.")
        .refine((v) => {
          const digits = v.replace("+", "").length;
          return digits >= 10 && digits <= 15;
        }, "Mobile number must have 10 to 15 digits."),
    ),
  email,
  password: newPassword,
});

export const emailOnlySchema = z.object({ email });
export const newPasswordSchema = z.object({ password: newPassword });

export type FieldErrors<K extends string> = Partial<Record<K, string>>;

/** Returns the first error message for each field, or an empty object when everything is valid. */
export function validateFields<K extends string>(schema: z.ZodType, values: Record<K, string>): FieldErrors<K> {
  const result = schema.safeParse(values);
  if (result.success) return {};
  const errors: FieldErrors<K> = {};
  for (const issue of result.error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !(key in errors)) errors[key as K] = issue.message;
  }
  return errors;
}

/** Turns sign-in service messages into plain sentences. */
export function friendlyAuthError(message: string) {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return "Email or password is incorrect.";
  if (m.includes("email not confirmed")) return "This email hasn't been confirmed yet. Check your inbox for the confirmation link.";
  if (m.includes("already registered") || m.includes("already been registered")) return "An account with this email already exists. Log in instead.";
  if (m.includes("email rate limit")) return "Too many sign-up emails were sent in the last hour. Please try again later.";
  if (m.includes("rate limit") || m.includes("too many")) return "Too many attempts. Please wait a minute and try again.";
  if (m.includes("invalid format") || (m.includes("email address") && m.includes("invalid"))) return "Enter a valid email address.";
  if (m.includes("failed to fetch") || m.includes("network")) return "Couldn't reach the server. Check your internet connection and try again.";
  return message;
}
