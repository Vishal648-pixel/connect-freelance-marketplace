import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { accountHome, isAccountType } from "@/lib/account-experience";
import { chooseAccountType } from "@/lib/account-queries";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Lock, Mail } from "lucide-react";
import { supabase } from "@/integrations/external-supabase/client";
import { AuthShell, LineField, leafButton, SocialButtons } from "@/components/auth-shell";
import { AccountTypeChoice, type AccountType } from "@/components/account-type-choice";

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): { account?: AccountType } => isAccountType(search["account"]) ? { account: search["account"] } : {},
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

function Login() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { user, accountType: savedType, accountReady, accountError } = useAuth();
  const search = Route.useSearch();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [accountType, setAccountType] = useState<AccountType>(search.account ?? "freelancer");

  useEffect(() => {
    if (user && accountReady && savedType) navigate({ to: accountHome(savedType), replace: true });
  }, [user, accountReady, savedType, navigate]);
  useEffect(() => {
    if (!user || !accountReady || savedType || !search.account) return;
    let active = true;
    chooseAccountType(search.account).then(() => { if (active) qc.invalidateQueries({ queryKey: ["account-type"] }); }).catch((e: Error) => { if (active) toast.error(e.message); });
    return () => { active = false; };
  }, [user, accountReady, savedType, search.account, qc]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (!user) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
      const type = await chooseAccountType(accountType);
      await qc.invalidateQueries({ queryKey: ["account-type"] });
      navigate({ to: accountHome(type), replace: true });
    } catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't log in. Please try again."); }
    finally { setBusy(false); }
  }

  async function forgot() {
    if (!email) { toast.error("Enter your email first."); return; }
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
    if (error) { toast.error(error.message); return; }
    toast.success("Check your email for a reset link.");
  }

  return (
    <AuthShell title="Login" subtitle="Log in to find talent and get work done">
      <form onSubmit={submit} className="mx-auto max-w-sm space-y-6">
        <AccountTypeChoice value={accountType} onChange={setAccountType} disabled={busy} />
        {accountError && <p role="alert">Couldn't load your account choice. Please try again.</p>}
        {!user && <><LineField label="Email" type="email" required autoComplete="email" icon={<Mail />} value={email} onChange={(e) => setEmail(e.target.value)} />
        <LineField label="Password" type="password" required autoComplete="current-password" icon={<Lock />} value={password} onChange={(e) => setPassword(e.target.value)} />
        <div className="flex items-center justify-between text-sm"><label className="flex items-center gap-2"><input type="checkbox" defaultChecked /> Remember me</label><button type="button" onClick={forgot} className="hover:underline">Forgot Password?</button></div>
        </>}
        <Button type="submit" disabled={busy} className={leafButton}>{busy ? "Logging in…" : user ? "Continue" : "Login"}</Button>
        {!user && <SocialButtons accountType={accountType} />}
        <p className="text-center text-sm opacity-90">Don't have an account? <Link to="/register" className="font-semibold hover:underline">Register</Link></p>
      </form>
    </AuthShell>
  );
}
