import { Link, useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/external-supabase/client";
import type { AccountType } from "@/lib/account-experience";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  const navigate = useNavigate();
  return (
    <div className="relative flex min-h-screen items-center justify-center bg-cover bg-center p-4" style={{ backgroundImage: "url(/images/misc/login-forest.jpg)" }}>
      <div className="relative w-full max-w-md rounded-3xl border border-background/50 bg-background/35 px-8 py-10 text-foreground shadow-2xl backdrop-blur-lg sm:px-12">
        <button type="button" onClick={() => navigate({ to: "/" })} aria-label="Close and go home" className="absolute -right-3 -top-3 grid size-10 place-items-center rounded-full bg-foreground text-background shadow-lg">
          <X className="size-5" />
        </button>
        <Link to="/" className="mb-4 block text-center font-display text-xs font-bold tracking-[0.3em] opacity-70">CONNECT</Link>
        <h1 className="text-center font-display text-3xl font-bold">{title}</h1>
        <p className="mt-2 text-center text-sm opacity-75">{subtitle}</p>
        <div className="mt-8">{children}</div>
      </div>
    </div>
  );
}

export function LineField({ label, icon, ...props }: { label: string; icon?: ReactNode } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      <span className="mt-1 flex items-center border-b-2 border-foreground/80 focus-within:border-foreground">
        <input {...props} className="min-w-0 flex-1 bg-transparent py-2 outline-hidden placeholder:text-foreground/50" />
        {icon && <span className="shrink-0 opacity-80 [&_svg]:size-4">{icon}</span>}
      </span>
    </label>
  );
}

export const leafButton = "block w-full rounded-lg bg-foreground py-3 font-semibold text-background shadow-lg transition hover:opacity-90 disabled:opacity-60";

export function SocialButtons({ accountType = "freelancer" }: { accountType?: AccountType }) {
  async function oauth() {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/login?account=${accountType}` },
    });
    if (error) toast.error("Couldn't sign you in. Please try again.");
  }
  return (
    <div className="mt-2">
      <button type="button" onClick={oauth} className="flex w-full items-center justify-center gap-2.5 rounded-lg border border-foreground/30 bg-background/80 px-3 py-2.5 text-sm font-medium">
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.930-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.160-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.290 5.38l3.98-3.090z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
        Continue with Google
      </button>
    </div>
  );
}
