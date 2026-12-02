import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/external-supabase/client";
import { AuthShell, LineField, leafButton } from "@/components/auth-shell";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Reset password — CONNECT" },
      { name: "description", content: "Choose a new password for CONNECT." },
      { property: "og:title", content: "Reset password — CONNECT" },
      { property: "og:description", content: "Choose a new password for CONNECT." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Reset,
});

function Reset() {
  const navigate = useNavigate();
  const [pw, setPw] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.auth.updateUser({ password: pw });
    if (error) { toast.error(error.message); return; }
    toast.success("Password updated.");
    navigate({ to: "/" });
  }
  return (
    <AuthShell title="New Password" subtitle="Choose a new password for your account">
      <form onSubmit={submit} className="mx-auto max-w-sm space-y-6">
        <LineField label="New password" type="password" required minLength={6} autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />
        <button className={leafButton}>Save password</button>
      </form>
    </AuthShell>
  );
}
