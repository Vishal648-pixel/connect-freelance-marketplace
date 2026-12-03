import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Menu } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/external-supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { accountLinks, infoLinks } from "@/lib/account-experience";

export function Logo() {
  return (
    <span className="flex items-center gap-2 font-display text-xl font-extrabold max-[359px]:text-lg sm:text-2xl tracking-tight">
      <span className="grid shrink-0 grid-cols-3 gap-[3px]" aria-hidden>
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
  const [menuOpen, setMenuOpen] = useState(false);
  const name = (user?.user_metadata?.["full_name"] as string | undefined) ?? user?.email;

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/login", replace: true });
  }

  const links = user && accountType ? accountLinks(accountType) : [];

  return (
    <header className="relative z-20 mx-auto grid max-w-[1400px] grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-4 sm:gap-4 sm:px-6 sm:py-5 lg:flex lg:justify-between lg:px-10">
      <Link to="/" aria-label="CONNECT home" className="min-w-0 justify-self-start"><Logo /></Link>
      <nav aria-label="Main navigation" className="hidden items-center gap-4 text-sm font-semibold lg:flex xl:gap-8 xl:text-lg">
        {links.map((link) => <Link key={link.to} to={link.to} className="hover:opacity-70" activeProps={{ className: "font-bold underline underline-offset-4" }}>{link.label}</Link>)}
        {infoLinks.map((link) => <Link key={link.p} to="/explore" search={{ p: link.p }} className="hover:opacity-70">{link.label}</Link>)}
      </nav>
      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        {user ? (
          <>
            <span className="hidden max-w-40 truncate text-sm font-medium sm:inline">Hi, {name}</span>
            <Button onClick={signOut} className="hidden lg:inline-flex">Log out</Button>
          </>
        ) : (
          <>
            <Button asChild variant="outline" className="h-10 rounded-full px-4 text-sm max-[359px]:hidden max-[389px]:px-3 sm:h-11 sm:px-6 sm:text-base"><Link to="/login">Log in</Link></Button>
            <Button asChild className="h-10 rounded-full px-4 text-sm max-[389px]:px-3 sm:h-11 sm:px-7 sm:text-base"><Link to="/register">Join us</Link></Button>
          </>
        )}
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon" className="shrink-0 rounded-full lg:hidden" aria-label="Open menu"><Menu className="size-5" /></Button>
          </SheetTrigger>
          <SheetContent side="right" className="flex w-[82vw] max-w-xs flex-col">
            <SheetHeader className="text-left">
              <SheetTitle>Menu</SheetTitle>
              <SheetDescription className="truncate">{user ? `Hi, ${name}` : "Browse CONNECT"}</SheetDescription>
            </SheetHeader>
            <nav aria-label="Mobile navigation" className="flex flex-col gap-1 px-4 text-base font-medium">
              {links.map((link) => (
                <Link key={link.to} to={link.to} onClick={() => setMenuOpen(false)} className="rounded-md px-3 py-3 hover:bg-accent" activeProps={{ className: "bg-accent font-bold" }}>{link.label}</Link>
              ))}
              {infoLinks.map((link) => (
                <Link key={link.p} to="/explore" search={{ p: link.p }} onClick={() => setMenuOpen(false)} className="rounded-md px-3 py-3 hover:bg-accent">{link.label}</Link>
              ))}
            </nav>
            {!user && (
              <div className="mt-auto p-4 min-[360px]:hidden">
                <Button asChild variant="outline" className="w-full rounded-full"><Link to="/login" onClick={() => setMenuOpen(false)}>Log in</Link></Button>
              </div>
            )}
            {user && (
              <div className="mt-auto p-4">
                <Button onClick={() => { setMenuOpen(false); void signOut(); }} className="w-full">Log out</Button>
              </div>
            )}
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
