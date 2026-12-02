import { Link, useNavigate } from "@tanstack/react-router";
import { useId, useState, type ReactNode } from "react";
import { AlertCircle, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/external-supabase/client";
import type { AccountType } from "@/lib/account-experience";
import { Logo } from "@/components/site-header";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  const navigate = useNavigate();
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-hero px-4 py-12">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 select-none">
        <span className="absolute left-1/2 top-4 -translate-x-1/2 font-display text-[22vw] font-black leading-none tracking-tight text-background lg:text-[16rem]">CONNECT</span>
        <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap font-display text-[13vw] font-black leading-none tracking-tight text-background/60 lg:text-[10rem]">FREELANCE</span>
      </div>
      <div className="relative w-full max-w-md rounded-3xl border border-background/60 bg-background/35 px-7 py-9 text-foreground shadow-2xl backdrop-blur-xl sm:px-10">
        <button type="button" onClick={() => navigate({ to: "/" })} aria-label="Close and go home" className="absolute -right-3 -top-3 grid size-10 place-items-center rounded-full bg-foreground text-background shadow-lg transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground">
          <X className="size-5" />
        </button>
        <Link to="/" className="mx-auto mb-5 flex w-fit [&>span]:text-lg" aria-label="CONNECT home"><Logo /></Link>
        <h1 className="text-center font-display text-3xl font-bold">{title}</h1>
        <p className="mt-1.5 text-center text-sm text-foreground/75">{subtitle}</p>
        <div className="mt-7">{children}</div>
      </div>
    </div>
  );
}

export function LineField({ label, icon, error, id, ...props }: { label: string; icon?: ReactNode; error?: string | undefined } & React.InputHTMLAttributes<HTMLInputElement>) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const errorId = `${inputId}-error`;
  return (
    <div>
      <label htmlFor={inputId} className="text-sm font-medium">{label}</label>
      <span className={`mt-1 flex items-center border-b-2 transition-colors ${error ? "border-destructive" : "border-foreground/70 focus-within:border-foreground"}`}>
        <input
          {...props}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="min-w-0 flex-1 bg-transparent py-2 outline-hidden placeholder:text-foreground/45"
        />
        {icon && <span className={`shrink-0 [&_svg]:size-4 ${error ? "text-destructive" : "opacity-80"}`}>{icon}</span>}
      </span>
      {error && (
        <p id={errorId} className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-destructive">
          <AlertCircle aria-hidden="true" className="mt-px size-3.5 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}

export const leafButton = "block w-full rounded-lg bg-foreground py-3 font-semibold text-background shadow-lg transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground disabled:cursor-not-allowed disabled:opacity-60";

export function SocialButtons({ accountType = "freelancer", disabled = false }: { accountType?: AccountType; disabled?: boolean }) {
  const [busy, setBusy] = useState(false);
  async function oauth() {
    setBusy(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/login?account=${accountType}` },
    });
    if (error) {
      setBusy(false);
      toast.error("Couldn't start Google sign-in. Please try again.");
    }
  }
  return (
    <div>
      <div className="mb-4 flex items-center gap-3 text-xs text-foreground/60">
        <span className="h-px flex-1 bg-foreground/20" />or<span className="h-px flex-1 bg-foreground/20" />
      </div>
      <button type="button" onClick={oauth} disabled={disabled || busy} className="flex w-full items-center justify-center gap-2.5 rounded-lg border border-foreground/25 bg-background/70 px-3 py-2.5 text-sm font-medium transition hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground disabled:cursor-not-allowed disabled:opacity-60">
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
        {busy ? "Opening Google…" : "Continue with Google"}
      </button>
    </div>
  );
}
