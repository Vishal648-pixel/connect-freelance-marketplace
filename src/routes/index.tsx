import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Briefcase, ClipboardCheck, Code, Database, DollarSign, Megaphone, Mic, Palette, PenTool, Search, ShieldCheck, Smartphone, Star, Users, Wallet } from "lucide-react";
import { useState } from "react";
import { SiteHeader } from "@/components/site-header";
import { useAuth } from "@/hooks/use-auth";
import { showJobPosting } from "@/lib/account-experience";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CONNECT — Find Talent. Get Work Done." },
      { name: "description", content: "A freelance marketplace connecting businesses with trusted freelancers." },
      { property: "og:title", content: "CONNECT — Find Talent. Get Work Done." },
      { property: "og:description", content: "A freelance marketplace connecting businesses with trusted freelancers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const skills = ["web design", "ui/ux design", "databases", "business cards"];
const avatars = ["mateo", "amara", "kenji", "lena", "sofia", "priya"];

function Index() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const go = () => navigate({ to: "/freelancers" });

  return (
    <div className="relative min-h-screen overflow-hidden bg-hero text-foreground">
      <div className="home-decoration" aria-hidden="true"><i className="home-shape home-shape-left" /><i className="home-shape home-shape-top" /><i className="home-shape home-shape-right" /><i className="home-shape home-shape-bottom" /><i className="home-shape home-shape-coral" /><i className="home-dots home-dots-left" /><i className="home-dots home-dots-right" /></div>
      <SiteHeader />
      <main className="home-reference relative mx-auto px-6">
        <h1 aria-label="Freelance" className="home-word pointer-events-none select-none text-center font-display font-black text-primary">
          FREELANCE
        </h1>

        <img
          src="/images/hero-main.webp"
          alt="Freelancer working on a laptop in a bean bag chair"
          fetchPriority="high"
          width={1111}
          height={813}
          className="home-photo pointer-events-none absolute hidden lg:block"
        />

        <div className="home-copy relative z-10">
          <h2 className="home-headline font-display font-extrabold">
            Find Talent.<br />Get <span className="text-leaf">Work Done.</span>
          </h2>
          <svg className="home-underline" viewBox="0 0 360 22" preserveAspectRatio="none" aria-hidden="true"><path d="M3 15 Q70 5 108 10 M120 15 Q225 -1 356 11 M92 18 Q170 3 301 6" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" /></svg>
          <form onSubmit={(e) => { e.preventDefault(); go(); }} className="home-search flex items-center gap-2 rounded-full border bg-card shadow-lg">
            <Search className="size-5 shrink-0" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search for any services..." aria-label="Search for any services" className="min-w-0 flex-1 bg-transparent py-3 text-sm outline-hidden placeholder:text-foreground" />
            <Button type="button" variant="ghost" size="icon" aria-label="Voice search" className="size-10 shrink-0 rounded-full bg-background"><Mic className="size-4" /></Button>
            <Button type="submit" size="icon" aria-label="Search" className="size-12 shrink-0 rounded-full bg-coral text-primary-foreground hover:bg-coral/90"><ArrowRight className="size-6" /></Button>
          </form>
          <div className="mt-4 flex flex-wrap items-center gap-1.5 text-xs">
            <span className="mr-1 text-sm font-semibold">Popular skills:</span>
            {skills.map((s) => (
              <Button key={s} variant="outline" onClick={go} className="h-8 rounded-full bg-card px-3 text-xs font-medium shadow-sm">{s}</Button>
            ))}
          </div>
          <p className="mt-4 text-base leading-6 text-foreground">
            A freelance service web portal connects businesses with freelancers, facilitating project collaboration and hiring.
          </p>
          <div className="mt-5 rounded-3xl border bg-glass p-5 shadow-xl backdrop-blur">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">Trusted Freelancers</h3>
              <span className="text-xl text-star" aria-label="5 stars">★★★★★</span>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-6">
              <div className="flex">
                {avatars.map((a, i) => (
                  <img key={a} src={`/images/avatars/${a}.jpg`} alt="" className={`size-12 rounded-full border-2 border-background object-cover ${i ? "-ml-3" : ""}`} />
                ))}
              </div>
              <div>
                <div className="font-display text-3xl font-extrabold">200+</div>
                <div>Happy Clients</div>
              </div>
            </div>
          </div>
        </div>

        <div className="home-badge absolute z-10 hidden place-items-center rounded-full border bg-card shadow-md lg:grid">
          <svg viewBox="0 0 200 200" className="absolute inset-0 animate-[spin_18s_linear_infinite] motion-reduce:animate-none" aria-hidden>
            <defs><path id="circ" d="M100,100 m-72,0 a72,72 0 1,1 144,0 a72,72 0 1,1 -144,0" /></defs>
            <text className="fill-foreground font-display text-[17px] font-bold tracking-[4px]"><textPath href="#circ">YOUR DISCOVER · CONNECT · GROW ·</textPath></text>
          </svg>
          <span className="grid size-16 grid-cols-3 place-content-center gap-1 rounded-full bg-primary p-4" aria-hidden>
            {Array.from({ length: 9 }).map((_, i) => <span key={i} className="size-2 rounded-full bg-background" />)}
          </span>
        </div>

        <div className="home-david absolute z-10 hidden rounded-3xl border bg-glass p-6 shadow-xl backdrop-blur lg:block">
          <div className="flex items-center gap-4 border-b border-foreground/10 pb-5">
            <img src="/images/avatars/david.jpg" alt="David" className="size-12 rounded-full object-cover" />
            <div><div className="text-base font-bold">@david</div><div className="text-sm">UI/UX Designer</div></div>
          </div>
          <div className="mt-4 flex items-center gap-3 text-sm"><span className="grid size-9 place-items-center rounded-full bg-primary text-primary-foreground"><ClipboardCheck className="size-4" /></span><b>80+</b> projects completed</div>
          <div className="mt-3 flex items-center gap-3 text-sm"><span className="grid size-9 place-items-center rounded-full bg-primary text-primary-foreground"><DollarSign className="size-4" /></span><b>$30</b> per hour</div>
        </div>
        <div className="home-spark" aria-hidden="true"><i /><i /><i /></div>
      </main>
      <HomeSections />
    </div>
  );
}

const categories = [
  { icon: Palette, name: "Design & Creative", n: "1,200+ freelancers" },
  { icon: Code, name: "Web Development", n: "950+ freelancers" },
  { icon: Smartphone, name: "Mobile Apps", n: "480+ freelancers" },
  { icon: Database, name: "Data & Databases", n: "390+ freelancers" },
  { icon: Megaphone, name: "Marketing", n: "620+ freelancers" },
  { icon: PenTool, name: "Writing & Content", n: "740+ freelancers" },
];
const steps = [
  { icon: Briefcase, t: "Post your project", d: "Describe what you need, your budget and timeline in a few minutes." },
  { icon: Users, t: "Pick the right freelancer", d: "Compare profiles, ratings and portfolios, then chat before you hire." },
  { icon: Wallet, t: "Pay when it's done", d: "Funds are released only after you approve the delivered work." },
];
const pros = [
  { a: "mateo", n: "Mateo Ruiz", r: "Full-stack Developer", rate: 45 },
  { a: "amara", n: "Amara Okafor", r: "Brand Designer", rate: 38 },
  { a: "kenji", n: "Kenji Sato", r: "Mobile Engineer", rate: 50 },
  { a: "priya", n: "Priya Nair", r: "Data Analyst", rate: 40 },
  { a: "david", n: "David Chen", r: "UI/UX Designer", rate: 30 },
  { a: "lena", n: "Lena Müller", r: "Copywriter", rate: 35 },
  { a: "omar", n: "Omar Haddad", r: "DevOps Engineer", rate: 55 },
  { a: "sofia", n: "Sofia Rossi", r: "Marketing Strategist", rate: 42 },
];
const works = [
  { img: "job-landing", t: "Landing page redesign", c: "Web Design", b: "$800 – $1,200" },
  { img: "job-mobile-ux", t: "Mobile app UX audit", c: "UI/UX", b: "$500 – $900" },
  { img: "job-dashboard", t: "Analytics dashboard build", c: "Web Development", b: "$2,000 – $3,500" },
  { img: "job-store", t: "Online store setup", c: "E-commerce", b: "$1,000 – $1,800" },
  { img: "job-api-payments", t: "Payments API integration", c: "Backend", b: "$1,500 – $2,500" },
  { img: "job-db-audit", t: "Database performance audit", c: "Databases", b: "$600 – $1,000" },
  { img: "job-data-migration", t: "Data migration to cloud", c: "Data", b: "$1,200 – $2,000" },
  { img: "job-cards", t: "Business card design", c: "Print Design", b: "$100 – $250" },
];
const reviews = [
  { a: "lena", n: "Lena M.", q: "We found a designer in two days and launched our new site within a month. Smooth from start to finish." },
  { a: "omar", n: "Omar K.", q: "Clear prices, honest reviews and safe payments. CONNECT is now our go-to for every side project." },
  { a: "sofia", n: "Sofia R.", q: "As a freelancer I get steady, well-briefed work. The project tracking keeps clients and me in sync." },
];

function HomeSections() {
  const { user, accountType } = useAuth();
  const showPostJob = showJobPosting(user ? accountType : null);
  return (
    <>
      <section className="bg-background py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="grid gap-6 text-center sm:grid-cols-4">
            {[["10k+", "Registered freelancers"], ["25k+", "Projects completed"], ["4.9★", "Average rating"], ["120+", "Countries served"]].map(([v, l]) => (
              <div key={l}><div className="font-display text-4xl font-extrabold">{v}</div><div className="mt-1 text-muted-foreground">{l}</div></div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="font-display text-4xl font-extrabold">Browse by category</h2>
          <p className="mt-2 text-foreground/70">Whatever you need, there's an expert ready to help.</p>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map(({ icon: I, name, n }) => (
              <Link key={name} to="/freelancers" className="flex items-center gap-4 rounded-2xl bg-glass p-6 shadow-md backdrop-blur transition hover:-translate-y-1">
                <span className="grid size-12 shrink-0 place-items-center rounded-full bg-foreground text-background"><I className="size-5" /></span>
                <div><div className="font-display text-lg font-bold">{name}</div><div className="text-sm text-foreground/70">{n}</div></div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-background py-20">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="text-center font-display text-4xl font-extrabold">How CONNECT works</h2>
          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {steps.map(({ icon: I, t, d }, i) => (
              <div key={t} className="rounded-2xl border p-8">
                <div className="flex items-center gap-3"><span className="grid size-12 place-items-center rounded-full bg-hero"><I className="size-5" /></span><span className="font-display text-5xl font-black text-foreground/15">0{i + 1}</span></div>
                <h3 className="mt-5 font-display text-xl font-bold">{t}</h3>
                <p className="mt-2 text-muted-foreground">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex items-end justify-between gap-4">
            <h2 className="font-display text-4xl font-extrabold">Top freelancers</h2>
            <Link to="/freelancers" className="font-semibold hover:underline">See all →</Link>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {pros.map((p) => (
              <Link key={p.n} to="/freelancers" className="rounded-2xl bg-glass p-6 text-center shadow-md backdrop-blur transition hover:-translate-y-1">
                <img src={`/images/avatars/${p.a}.jpg`} alt={p.n} loading="lazy" className="mx-auto size-24 rounded-full object-cover" />
                <div className="mt-4 font-display text-lg font-bold">{p.n}</div>
                <div className="text-sm text-foreground/70">{p.r}</div>
                <div className="mt-3 flex items-center justify-center gap-1 text-star"><Star className="size-4 fill-current" /><span className="text-foreground">4.9 · <b>${p.rate}</b>/hr</span></div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-background py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-4xl font-extrabold">Latest work</h2>
              <p className="mt-2 text-muted-foreground">Fresh projects posted by businesses this week.</p>
            </div>
            <Link to="/jobs" className="font-semibold hover:underline">See all jobs →</Link>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {works.map((w) => (
              <Link key={w.t} to="/jobs" className="overflow-hidden rounded-2xl border bg-background shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
                <img src={`/images/jobs/${w.img}.jpg`} alt={w.t} loading="lazy" width={400} height={260} className="aspect-[3/2] w-full object-cover" />
                <div className="p-5">
                  <span className="rounded-full bg-hero px-3 py-1 text-xs font-medium">{w.c}</span>
                  <div className="mt-3 font-display text-lg font-bold">{w.t}</div>
                  <div className="mt-1 text-sm text-muted-foreground">Budget {w.b}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 md:grid-cols-2">
          <div>
            <h2 className="font-display text-4xl font-extrabold">Why businesses choose CONNECT</h2>
            <ul className="mt-8 space-y-5">
              {[["Vetted profiles", "Every featured freelancer is checked for identity, portfolio quality and client ratings."], ["Clear pricing", "Rates and budgets are visible up front — no surprise quotes."], ["Safe payments", "Money is held securely and released when you approve the work."]].map(([t, d]) => (
                <li key={t} className="flex gap-4"><ShieldCheck className="mt-1 size-6 shrink-0" /><div><b>{t}</b><p className="text-muted-foreground">{d}</p></div></li>
              ))}
            </ul>
          </div>
          <img src="/images/misc/about-team.jpg" alt="Team collaborating with a freelancer on a video call" loading="lazy" className="aspect-[4/3] w-full rounded-3xl object-cover shadow-xl" />
        </div>
      </section>

      <section className="bg-background py-20">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="text-center font-display text-4xl font-extrabold">What our clients say</h2>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {reviews.map((r) => (
              <figure key={r.n} className="rounded-2xl bg-glass p-7 shadow-md backdrop-blur">
                <div className="text-star">★★★★★</div>
                <blockquote className="mt-3 text-foreground/85">“{r.q}”</blockquote>
                <figcaption className="mt-5 flex items-center gap-3"><img src={`/images/avatars/${r.a}.jpg`} alt="" loading="lazy" className="size-10 rounded-full object-cover" /><b>{r.n}</b></figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="px-6 pb-20">
        <div className="mx-auto max-w-6xl rounded-3xl bg-foreground px-8 py-14 text-center text-background">
          <h2 className="font-display text-4xl font-extrabold">Ready to get work done?</h2>
          <p className="mt-3 opacity-80">Join thousands of businesses and freelancers already on CONNECT.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link to="/register" className="rounded-full bg-background px-8 py-3 font-semibold text-foreground">Get started</Link>
            {showPostJob && <Button asChild variant="outline" className="h-auto rounded-full border-background/60 bg-transparent px-8 py-3 font-semibold text-background hover:bg-background/10 hover:text-background"><Link to="/post-job">Post a job</Link></Button>}
          </div>
        </div>
      </section>

      <footer className="bg-foreground py-10 text-background/80">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 text-sm">
          <span className="font-display font-bold tracking-[0.3em] text-background">CONNECT</span>
          <nav className="flex flex-wrap gap-6">
            <Link to="/explore" search={{ p: "/about" }}>About</Link>
            <Link to="/explore" search={{ p: "/blog" }}>Blog</Link>
            <Link to="/explore" search={{ p: "/faq" }}>FAQ</Link>
            <Link to="/explore" search={{ p: "/contact" }}>Contact</Link>
          </nav>
          <span>© {new Date().getFullYear()} CONNECT</span>
        </div>
      </footer>
    </>
  );
}
