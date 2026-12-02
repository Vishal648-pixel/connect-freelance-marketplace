import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useAuth } from "@/hooks/use-auth";
import { accountHome, isAccountType } from "@/lib/account-experience";
import { chooseAccountType } from "@/lib/account-queries";
import { toast } from "sonner";
import { Lock, Mail } from "lucide-react";
import { supabase } from "@/integrations/external-supabase/client";
import { AuthShell, LineField, leafButton, SocialButtons } from "@/components/auth-shell";
import { AccountTypeChoice, type AccountType } from "@/components/account-type-choice";
import { useValidatedForm } from "@/hooks/use-validated-form";
import { emailOnlySchema, friendlyAuthError, loginSchema, validateFields } from "@/lib/auth-validation";
import { checkAuthAttempt } from "@/lib/auth-rate-limit.functions";
import { rateLimitMessage } from "@/lib/rate-limit";

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): { account?: AccountType; next?: "home" } => ({
    ...(isAccountType(search["account"]) ? { account: search["account"] } : {}),
    ...(search["next"] === "home" ? { next: "home" as const } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Log in — CONNECT" },
      { name: "description", content: "Log in to your CONNECT account." },
      { property: "og:title", content: "Log in — CONNECT" },
      { property: "og:description", content: "Log in to your CONNECT account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Login,
});

const typeLabel = (t: AccountType) => (t === "freelancer" ? "Freelancer" : "Employee");

function Login() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const formRef = useRef<HTMLFormElement>(null);
  const { user, accountType: savedType, accountReady, accountError } = useAuth();
  const search = Route.useSearch();
  const form = useValidatedForm(loginSchema, { email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const checkAttempt = useServerFn(checkAuthAttempt);
  const [accountType, setAccountType] = useState<AccountType>(search.account ?? "freelancer");

  useEffect(() => {
    if (user && accountReady && savedType && !busy) navigate({ to: search.next === "home" ? "/" : accountHome(savedType), replace: true });
  }, [user, accountReady, savedType, busy, navigate, search.next]);
  useEffect(() => {
    if (!user || !accountReady || savedType || !search.account) return;
    let active = true;
    chooseAccountType(search.account).then(() => { if (active) qc.invalidateQueries({ queryKey: ["account-type"] }); }).catch((e: Error) => { if (active) toast.error(e.message); });
    return () => { active = false; };
  }, [user, accountReady, savedType, search.account, qc]);

  function focusFirstError() {
    const key = form.firstError();
    if (key) formRef.current?.querySelector<HTMLInputElement>(`[name="${key}"]`)?.focus();
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user && !form.check()) { focusFirstError(); return; }
    setBusy(true);
    try {
      if (!user) {
        const gate = await checkAttempt({ data: { action: "login" } });
        if (!gate.allowed) { toast.error(rateLimitMessage(gate.retryAfterSeconds)); return; }
        const { error } = await supabase.auth.signInWithPassword({ email: form.values.email.trim(), password: form.values.password });
        if (error) throw error;
      }
      const type = await chooseAccountType(accountType);
      await qc.invalidateQueries({ queryKey: ["account-type"] });
      if (type !== accountType) toast.info(`This account is registered as ${typeLabel(type) === "Employee" ? "an Employee" : "a Freelancer"}, so we opened your ${typeLabel(type)} pages.`);
      else toast.success("Welcome back!");
      navigate({ to: search.next === "home" ? "/" : accountHome(type), replace: true });
    } catch (e) {
      toast.error(e instanceof Error ? friendlyAuthError(e.message) : "Couldn't log in. Please try again.");
    } finally { setBusy(false); }
  }

  async function forgot() {
    const errors = validateFields(emailOnlySchema, { email: form.values.email });
    if (errors.email) {
      form.touch("email");
      formRef.current?.querySelector<HTMLInputElement>('[name="email"]')?.focus();
      toast.error("Enter a valid email above, then tap Forgot password again.");
      return;
    }
    try {
      const gate = await checkAttempt({ data: { action: "reset" } });
      if (!gate.allowed) { toast.error(rateLimitMessage(gate.retryAfterSeconds)); return; }
    } catch {
      toast.error("Couldn't reach the server. Check your internet connection and try again.");
      return;
    }
    const { error } = await supabase.auth.resetPasswordForEmail(form.values.email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
    if (error) { toast.error(friendlyAuthError(error.message)); return; }
    toast.success("If an account exists for that email, a reset link is on its way.");
  }

  return (
    <AuthShell title="Login" subtitle="Log in to find talent and get work done">
      <form ref={formRef} onSubmit={submit} noValidate className="mx-auto max-w-sm space-y-5">
        <AccountTypeChoice value={accountType} onChange={setAccountType} disabled={busy} />
        {accountError && <p role="alert" className="text-sm text-destructive">Couldn't load your account choice. Please try again.</p>}
        {!user && <>
          <LineField label="Email" type="email" autoComplete="email" inputMode="email" maxLength={255} icon={<Mail />} {...form.field("email")} />
          <LineField label="Password" type="password" autoComplete="current-password" maxLength={72} icon={<Lock />} {...form.field("password")} />
          <div className="flex items-center justify-between text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" defaultChecked className="accent-foreground" /> Remember me</label>
            <button type="button" onClick={forgot} disabled={busy} className="font-medium hover:underline">Forgot password?</button>
          </div>
        </>}
        <button type="submit" disabled={busy} className={leafButton}>{busy ? "Logging in…" : user ? "Continue" : "Login"}</button>
        {!user && <SocialButtons accountType={accountType} disabled={busy} />}
        <p className="text-center text-sm text-foreground/85">Don't have an account? <Link to="/register" className="font-semibold hover:underline">Register</Link></p>
      </form>
    </AuthShell>
  );
}
