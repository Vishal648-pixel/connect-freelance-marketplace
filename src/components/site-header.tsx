import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ChevronDown, Menu, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/external-supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { aboutLinks, headerAccountLinks, infoLinks, marketplaceLinks } from "@/lib/account-experience";

export function Logo() {
  return (
    <span className="flex items-center gap-3 font-display text-xl font-black max-[359px]:gap-2 max-[359px]:text-lg">
      <span className="grid shrink-0 grid-cols-3 gap-[3px] text-header-foreground" aria-hidden>
        {Array.from({ length: 9 }).map((_, i) => (
          <span key={i} className="size-[7px] rounded-full bg-current" />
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
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const darkMode = mounted && resolvedTheme === "dark";
  const name = (user?.user_metadata?.["full_name"] as string | undefined) ?? user?.email;

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/login", replace: true });
  }

  const links = headerAccountLinks(user ? accountType : null);

  return (
    <header className="relative z-20 w-full bg-header text-header-foreground">
      <div className="mx-auto grid min-h-[72px] max-w-[1440px] grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 sm:gap-4 sm:px-6 lg:min-h-[76px] lg:grid-cols-[minmax(0,0.45fr)_auto_minmax(0,1fr)] lg:gap-6">
      <Link to="/" aria-label="CONNECT home" className="min-w-0 justify-self-start text-header-brand"><Logo /></Link>
      <nav aria-label="Main navigation" className="hidden items-center gap-6 whitespace-nowrap text-base font-bold lg:flex xl:gap-8 xl:text-lg">
        {marketplaceLinks.map((link) => <Link key={link.to} to={link.to} className="hover:opacity-70" activeProps={{ className: "font-bold underline underline-offset-4" }}>{link.label}</Link>)}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-auto gap-1 p-0 text-base font-bold hover:bg-transparent hover:text-header-foreground hover:opacity-70 xl:text-lg">About <ChevronDown className="size-3" /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="min-w-48">
            {aboutLinks.map((link) => <DropdownMenuItem key={link.p} asChild><Link to="/explore" search={{ p: link.p }}>{link.label}</Link></DropdownMenuItem>)}
          </DropdownMenuContent>
        </DropdownMenu>
        {infoLinks.map((link) => <Link key={link.p} to="/explore" search={{ p: link.p }} className="hover:opacity-70">{link.label}</Link>)}
      </nav>
      <div className="flex shrink-0 items-center justify-self-end gap-2 max-[359px]:gap-1 sm:gap-3">
        <Button
          variant="outline"
          size="icon"
          disabled={!mounted}
          onClick={() => setTheme(darkMode ? "light" : "dark")}
          aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
          title={darkMode ? "Switch to light mode" : "Switch to dark mode"}
          className="shrink-0 rounded-full border-header-foreground/30 bg-transparent text-header-foreground shadow-none hover:bg-header-foreground/10 hover:text-header-foreground sm:size-[46px]"
        >
          {darkMode ? <Sun className="size-5" /> : <Moon className="size-5" />}
        </Button>
        {user ? (
          <>
            <span className="hidden max-w-28 truncate text-sm font-medium sm:inline lg:hidden">Hi, {name}</span>
            {links.length > 0 && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="hidden px-2 font-semibold hover:bg-header-foreground/10 hover:text-header-foreground lg:inline-flex">{accountType === "freelancer" ? "My work" : "My jobs"} <ChevronDown /></Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-48">
                  {links.map((link) => <DropdownMenuItem key={link.to} asChild><Link to={link.to}>{link.label}</Link></DropdownMenuItem>)}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            <Button onClick={signOut} className="hidden h-[46px] rounded-full bg-header-action px-6 font-semibold text-header-action-foreground shadow-none hover:bg-header-action/90 lg:inline-flex">Log out</Button>
          </>
        ) : (
          <>
            <Button asChild variant="outline" className="h-10 rounded-full border-header-foreground bg-transparent px-4 text-sm font-semibold text-header-foreground shadow-none hover:bg-header-foreground/10 hover:text-header-foreground max-[479px]:hidden sm:h-[46px] sm:px-7 sm:text-base"><Link to="/login">Log in</Link></Button>
            <Button asChild className="h-10 rounded-full bg-header-action px-4 text-sm font-semibold text-header-action-foreground shadow-none hover:bg-header-action/90 max-[389px]:px-3 max-[359px]:px-2 sm:h-[46px] sm:px-7 sm:text-base"><Link to="/register">Join us</Link></Button>
          </>
        )}
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon" className="shrink-0 rounded-full border-header-foreground/40 bg-transparent text-header-foreground shadow-none hover:bg-header-foreground/10 hover:text-header-foreground lg:hidden" aria-label="Open menu"><Menu className="size-5" /></Button>
          </SheetTrigger>
          <SheetContent side="right" className="flex w-[82vw] max-w-xs flex-col overflow-y-auto">
            <SheetHeader className="text-left">
              <SheetTitle>Menu</SheetTitle>
              <SheetDescription className="truncate">{user ? `Hi, ${name}` : "Browse CONNECT"}</SheetDescription>
            </SheetHeader>
            <nav aria-label="Mobile navigation" className="flex flex-col gap-1 px-4 text-base font-medium">
              {marketplaceLinks.map((link) => (
                <Link key={link.to} to={link.to} onClick={() => setMenuOpen(false)} className="rounded-md px-3 py-3 hover:bg-accent" activeProps={{ className: "bg-accent font-bold" }}>{link.label}</Link>
              ))}
              <Accordion type="single" collapsible>
                <AccordionItem value="about" className="border-0">
                  <AccordionTrigger className="rounded-md px-3 py-3 text-base hover:bg-accent hover:no-underline">About</AccordionTrigger>
                  <AccordionContent className="flex flex-col pl-3">
                    {aboutLinks.map((link) => <Link key={link.p} to="/explore" search={{ p: link.p }} onClick={() => setMenuOpen(false)} className="rounded-md px-3 py-3 hover:bg-accent">{link.label}</Link>)}
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
              {infoLinks.map((link) => (
                <Link key={link.p} to="/explore" search={{ p: link.p }} onClick={() => setMenuOpen(false)} className="rounded-md px-3 py-3 hover:bg-accent">{link.label}</Link>
              ))}
              {links.length > 0 && <div className="my-2 border-t" />}
              {links.map((link) => <Link key={link.to} to={link.to} onClick={() => setMenuOpen(false)} className="rounded-md px-3 py-3 hover:bg-accent" activeProps={{ className: "bg-accent font-bold" }}>{link.label}</Link>)}
            </nav>
            {!user && (
              <div className="mt-auto p-4 min-[480px]:hidden">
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
      </div>
    </header>
  );
}
