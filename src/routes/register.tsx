import { createFileRoute, Link } from "@tanstack/react-router";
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
  const [sent, setSent] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.signUp({
      email: f.email,
      password: f.password,
      options: { emailRedirectTo: `${window.location.origin}/login`, data: { full_name: f.name, mobile: f.mobile, account_type: accountType } },
    });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    setSent(true);
  }

  return (
    <AuthShell title="Register" subtitle="Register here to find talent or get hired">
      {sent ? (
        <p className="text-center">Check your email ({f.email}) and click the link to confirm your account.</p>
      ) : (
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
      )}
    </AuthShell>
  );
}
