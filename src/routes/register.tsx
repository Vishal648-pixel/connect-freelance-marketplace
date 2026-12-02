import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Lock, Mail, Phone, User } from "lucide-react";
import { supabase } from "@/integrations/external-supabase/client";
import { AuthShell, LineField, leafButton, SocialButtons } from "@/components/auth-shell";
import { AccountTypeChoice, type AccountType } from "@/components/account-type-choice";
import { useValidatedForm } from "@/hooks/use-validated-form";
import { friendlyAuthError, normalizeMobile, registerSchema } from "@/lib/auth-validation";
import { checkAuthAttempt } from "@/lib/auth-rate-limit.functions";
import { rateLimitMessage } from "@/lib/rate-limit";

export const Route = createFileRoute("/register")({
  head: () => ({
    meta: [
      { title: "Get Started — CONNECT" },
      { name: "description", content: "Create your CONNECT account." },
      { property: "og:title", content: "Get Started — CONNECT" },
      { property: "og:description", content: "Create your CONNECT account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Register,
});

function Register() {
  const form = useValidatedForm(registerSchema, { name: "", mobile: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const checkAttempt = useServerFn(checkAuthAttempt);
  const [accountType, setAccountType] = useState<AccountType>("freelancer");
  const navigate = useNavigate();
  const qc = useQueryClient();
  const formRef = useRef<HTMLFormElement>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.check()) {
      const key = form.firstError();
      if (key) formRef.current?.querySelector<HTMLInputElement>(`[name="${key}"]`)?.focus();
      return;
    }
    setBusy(true);
    const email = form.values.email.trim();
    const password = form.values.password;
    try {
      const gate = await checkAttempt({ data: { action: "signup" } });
      if (!gate.allowed) { toast.error(rateLimitMessage(gate.retryAfterSeconds)); return; }
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/login?account=${accountType}&next=home`,
          data: { full_name: form.values.name.trim().replace(/\s+/g, " "), mobile: normalizeMobile(form.values.mobile), account_type: accountType },
        },
      });
      if (error) throw error;
      // An empty identities list means this email is already registered.
      if (data.user && data.user.identities?.length === 0) throw new Error("User already registered");
      let session = data.session;
      if (!session) {
        const signIn = await supabase.auth.signInWithPassword({ email, password });
        if (signIn.error?.message.toLowerCase().includes("email not confirmed")) {
          toast.success("Account created! Open the confirmation link we emailed you, then log in.");
          navigate({ to: "/login", search: { account: accountType, next: "home" }, replace: true });
          return;
        }
        if (signIn.error) throw signIn.error;
        session = signIn.data.session;
      }
      if (!session) throw new Error("Couldn't sign you in. Please log in.");
      await qc.invalidateQueries({ queryKey: ["account-type"] });
      toast.success("Welcome to CONNECT!");
      // New accounts land on the home page first.
      navigate({ to: "/", replace: true });
    } catch (e) {
      toast.error(e instanceof Error ? friendlyAuthError(e.message) : "Couldn't create your account. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title="Register" subtitle="Register here to find talent or get hired">
      <form ref={formRef} onSubmit={submit} noValidate className="mx-auto max-w-sm space-y-5">
        <AccountTypeChoice value={accountType} onChange={setAccountType} disabled={busy} />
        <LineField label="Name" autoComplete="name" maxLength={60} icon={<User />} {...form.field("name")} />
        <LineField label="Mobile" type="tel" autoComplete="tel" inputMode="tel" maxLength={20} icon={<Phone />} {...form.field("mobile")} />
        <LineField label="Email" type="email" autoComplete="email" inputMode="email" maxLength={255} icon={<Mail />} {...form.field("email")} />
        <LineField label="Password" type="password" autoComplete="new-password" maxLength={72} icon={<Lock />} {...form.field("password")} />
        {!form.errors.password && <p className="-mt-3 text-xs text-foreground/70">At least 8 characters, with a letter and a number.</p>}
        <button type="submit" disabled={busy} className={leafButton}>{busy ? "Creating account…" : "Register"}</button>
        <SocialButtons accountType={accountType} disabled={busy} openHome />
        <p className="text-center text-sm text-foreground/85">Already have an account? <Link to="/login" className="font-semibold hover:underline">Login</Link></p>
      </form>
    </AuthShell>
  );
}
