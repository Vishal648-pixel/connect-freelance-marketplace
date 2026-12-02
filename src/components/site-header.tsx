import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/external-supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { accountLinks } from "@/lib/account-experience";

export function Logo() {
  return (
    <span className="flex items-center gap-2 font-display text-2xl font-extrabold tracking-tight">
      <span className="grid grid-cols-3 gap-[3px]" aria-hidden>
        {Array.from({ length: 9 }).map((_, i) => (
          <span key={i} className="size-[7px] rounded-full bg-foreground" />
        ))}
      </span>
      CONNECT
    </span>
  );
}

export function SiteHeader() {
  const { user, accountType } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const name = (user?.user_metadata?.["full_name"] as string | undefined) ?? user?.email;

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/login", replace: true });
  }

  return (
    <header className="relative z-20 mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-6 lg:px-10">
      <Link to="/" aria-label="CONNECT home"><Logo /></Link>
      <nav aria-label="Main navigation" className="order-3 flex w-full flex-wrap items-center gap-x-5 gap-y-3 text-sm font-medium lg:order-none lg:w-auto lg:gap-6 lg:text-base">
        {user && accountType && accountLinks(accountType).map((link) => <Link key={link.to} to={link.to} className="hover:opacity-70" activeProps={{ className: "font-bold underline underline-offset-4" }}>{link.label}</Link>)}
      </nav>
      <div className="flex items-center gap-3">
        {user ? (
          <>
            <span className="hidden max-w-40 truncate text-sm font-medium sm:inline">Hi, {name}</span>
            <Button onClick={signOut}>Log out</Button>
          </>
        ) : (
          <>
            <Button asChild variant="outline" className="h-11 rounded-full px-6 text-base"><Link to="/login">Log in</Link></Button>
            <Button asChild className="h-11 rounded-full px-7 text-base"><Link to="/register">Join us</Link></Button>
          </>
        )}
      </div>
    </header>
  );
}
