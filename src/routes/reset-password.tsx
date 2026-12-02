import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Lock } from "lucide-react";
import { supabase } from "@/integrations/external-supabase/client";
import { AuthShell, LineField, leafButton } from "@/components/auth-shell";
import { useValidatedForm } from "@/hooks/use-validated-form";
import { friendlyAuthError, newPasswordSchema } from "@/lib/auth-validation";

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
  const form = useValidatedForm(newPasswordSchema, { password: "" });
  const [busy, setBusy] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.check()) { formRef.current?.querySelector<HTMLInputElement>('[name="password"]')?.focus(); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: form.values.password });
    setBusy(false);
    if (error) { toast.error(friendlyAuthError(error.message)); return; }
    toast.success("Password updated.");
    navigate({ to: "/" });
  }
  return (
    <AuthShell title="New Password" subtitle="Choose a new password for your account">
      <form ref={formRef} onSubmit={submit} noValidate className="mx-auto max-w-sm space-y-5">
        <LineField label="New password" type="password" autoComplete="new-password" maxLength={72} icon={<Lock />} {...form.field("password")} />
        {!form.errors.password && <p className="-mt-3 text-xs text-foreground/70">At least 8 characters, with a letter and a number.</p>}
        <button type="submit" disabled={busy} className={leafButton}>{busy ? "Saving…" : "Save password"}</button>
      </form>
    </AuthShell>
  );
}
