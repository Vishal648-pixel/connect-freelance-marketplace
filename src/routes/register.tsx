import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { accountHome } from "@/lib/account-experience";
import { useState } from "react";
import { toast } from "sonner";
import { Lock, Mail, Phone, User } from "lucide-react";
import { supabase } from "@/integrations/external-supabase/client";
import { AuthShell, LineField, leafButton, SocialButtons } from "@/components/auth-shell";
import { AccountTypeChoice, type AccountType } from "@/components/account-type-choice";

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
  const [f, setF] = useState({ name: "", mobile: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [accountType, setAccountType] = useState<AccountType>("freelancer");
  const navigate = useNavigate();
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email: f.email,
      password: f.password,
      options: { emailRedirectTo: `${window.location.origin}/login`, data: { full_name: f.name, mobile: f.mobile, account_type: accountType } },
    });
    if (error) { setBusy(false); toast.error(error.message); return; }
    let session = data.session;
    if (!session) {
      const signIn = await supabase.auth.signInWithPassword({ email: f.email, password: f.password });
      session = signIn.data.session;
    }
    setBusy(false);
    if (!session) { toast.error("Your account was created, but sign-in is blocked until email confirmation is turned off."); return; }
    toast.success("Welcome to CONNECT!");
    navigate({ to: accountHome(accountType), replace: true });
  }

  return (
    <AuthShell title="Register" subtitle="Register here to find talent or get hired">
      <form onSubmit={submit} className="mx-auto max-w-sm space-y-6">
          <AccountTypeChoice value={accountType} onChange={setAccountType} disabled={busy} />
          <LineField label="Name" required autoComplete="name" icon={<User />} value={f.name} onChange={set("name")} />
          <LineField label="Mobile" type="tel" required autoComplete="tel" icon={<Phone />} value={f.mobile} onChange={set("mobile")} />
          <LineField label="Email" type="email" required autoComplete="email" icon={<Mail />} value={f.email} onChange={set("email")} />
          <LineField label="Password" type="password" required minLength={6} autoComplete="new-password" icon={<Lock />} value={f.password} onChange={set("password")} />
          <button disabled={busy} className={leafButton}>{busy ? "Creating account…" : "Register"}</button>
          <SocialButtons accountType={accountType} />
          <p className="text-center text-sm opacity-90">Already have an account? <Link to="/login" className="font-semibold hover:underline">Login</Link></p>
        </form>
    </AuthShell>
  );
}
