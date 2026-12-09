import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ExternalLink, MapPin, Search, Star } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/hooks/use-auth";
import { showJobPosting } from "@/lib/account-experience";
import type { FreelancerProfileRow } from "@/lib/connect-data-types";
import { profilesOptions } from "@/lib/job-queries";
import { matchesProfileSearch } from "@/lib/job-workflow";

export const Route = createFileRoute("/freelancers")({
  head: () => ({
    meta: [
      { title: "Find Freelancers — CONNECT" },
      { name: "description", content: "Browse freelancer profiles on CONNECT: rates, skills and past projects." },
      { property: "og:title", content: "Find Freelancers — CONNECT" },
      { property: "og:description", content: "Browse freelancer profiles on CONNECT: rates, skills and past projects." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Freelancers,
});

const people = [
  { id: "mateo", name: "Mateo Rossi", role: "Full-stack developer", rate: 55, rating: 4.9 },
  { id: "amara", name: "Amara Okafor", role: "UI/UX designer", rate: 48, rating: 5.0 },
  { id: "kenji", name: "Kenji Tanaka", role: "Mobile app developer", rate: 60, rating: 4.8 },
  { id: "lena", name: "Lena Fischer", role: "Brand & graphic designer", rate: 42, rating: 4.9 },
  { id: "sofia", name: "Sofia Martinez", role: "Content writer", rate: 35, rating: 4.7 },
  { id: "priya", name: "Priya Sharma", role: "Database engineer", rate: 58, rating: 4.9 },
  { id: "david", name: "David Chen", role: "Backend & API developer", rate: 62, rating: 4.8 },
  { id: "omar", name: "Omar Haddad", role: "Digital marketer", rate: 40, rating: 4.7 },
];

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "F";

function Freelancers() {
  const { user, accountType } = useAuth();
  const hiring = accountType !== "freelancer";
  const canPost = showJobPosting(user ? accountType : null);
  const profiles = useQuery(profilesOptions(user?.id));
  const [search, setSearch] = useState("");
  const [viewing, setViewing] = useState<FreelancerProfileRow | null>(null);
  const real = (profiles.data ?? []).filter((p) => matchesProfileSearch(p, search));
  const samples = people.filter((p) => matchesProfileSearch({ name: p.name, headline: p.role, skills: [], location: "" }, search));
  const mine = user && accountType === "freelancer" ? (profiles.data ?? []).some((p) => p.user_id === user.id) : false;
  return (
    <div className="min-h-screen bg-hero text-foreground">
      <SiteHeader />
      <main className="mx-auto max-w-[1400px] px-6 pb-20 lg:px-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-4xl font-extrabold sm:text-5xl">Find Freelancers</h1>
            <p className="mt-2 text-foreground/75">{hiring ? "Trusted talent ready to pick up your work. Post a job and they can apply." : "Meet other freelancers in the CONNECT community."}</p>
          </div>
          {user && accountType === "freelancer" && <Button asChild><Link to="/profile">{mine ? "Edit my profile" : "Create my profile"}</Link></Button>}
        </div>
        <label className="mt-8 flex max-w-md items-center gap-2 rounded-full border border-foreground/30 bg-background px-4 py-2.5">
          <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <input aria-label="Search freelancers" placeholder="Search by name, role or skill" value={search} onChange={(e) => setSearch(e.target.value)} className="min-w-0 flex-1 bg-transparent text-sm outline-hidden" />
        </label>
        {!!user && !!profiles.error && <p role="alert" className="mt-4 text-sm">Couldn't load freelancer profiles right now. <button type="button" onClick={() => profiles.refetch()} className="font-semibold underline">Try again</button></p>}
        {real.length === 0 && samples.length === 0 ? <p className="mt-10">No freelancers match “{search}”.</p> : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {real.map((p) => (
              <article key={p.user_id} className="flex min-w-0 flex-col rounded-3xl bg-background p-6 text-center shadow-lg">
                <span aria-hidden className="mx-auto grid size-24 place-items-center rounded-full bg-primary font-display text-3xl font-bold text-primary-foreground">{initials(p.name)}</span>
                <h2 className="mt-4 break-words font-display text-lg font-bold">{p.name}</h2>
                <p className="break-words text-sm text-muted-foreground">{p.headline}</p>
                <p className="mt-2 text-sm">${p.hourly_rate.toLocaleString()}/hr · {p.experience_years} yr{p.experience_years === 1 ? "" : "s"} experience</p>
                <div className="mt-3 flex flex-1 flex-wrap content-start justify-center gap-1.5">{p.skills.slice(0, 4).map((s) => <span key={s} className="rounded-md border px-2 py-0.5 text-xs">{s}</span>)}</div>
                <Button variant="outline" className="mt-4 rounded-full" onClick={() => setViewing(p)}>View profile</Button>
              </article>
            ))}
            {samples.map((p) => (
              <article key={p.id} className="rounded-3xl bg-background p-6 text-center shadow-lg">
                <img src={`/images/avatars/${p.id}.jpg`} alt={p.name} loading="lazy" className="mx-auto size-24 rounded-full object-cover" />
                <h2 className="mt-4 font-display text-lg font-bold">{p.name}</h2>
                <p className="text-sm text-muted-foreground">{p.role}</p>
                <p className="mt-2 flex items-center justify-center gap-1 text-sm"><Star className="size-4 fill-star text-star" />{p.rating} · ${p.rate}/hr</p>
                {hiring && <Link to="/post-job" className="mt-4 inline-block rounded-full bg-foreground px-5 py-2 text-sm font-semibold text-background">Hire — post a job</Link>}
              </article>
            ))}
          </div>
        )}
      </main>
      <Dialog open={!!viewing} onOpenChange={(open) => { if (!open) setViewing(null); }}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          {viewing && <>
            <DialogHeader>
              <DialogTitle className="break-words">{viewing.name}</DialogTitle>
              <DialogDescription className="break-words">{viewing.headline}</DialogDescription>
            </DialogHeader>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-medium">
              <span>${viewing.hourly_rate.toLocaleString()}/hr</span>
              <span>{viewing.experience_years} yr{viewing.experience_years === 1 ? "" : "s"} experience</span>
              {viewing.location && <span className="inline-flex items-center gap-1"><MapPin className="size-4" />{viewing.location}</span>}
            </p>
            <p className="whitespace-pre-wrap break-words text-sm">{viewing.bio}</p>
            <div className="flex flex-wrap gap-1.5">{viewing.skills.map((s) => <span key={s} className="rounded-md border px-2 py-0.5 text-xs">{s}</span>)}</div>
            {viewing.portfolio.length > 0 && <div className="space-y-3">
              <h3 className="font-display font-bold">Past projects</h3>
              {viewing.portfolio.map((item, index) => (
                <div key={index} className="rounded-lg border border-border p-3 text-sm">
                  <p className="break-words font-semibold">{item.title}</p>
                  {item.description && <p className="mt-1 whitespace-pre-wrap break-words text-muted-foreground">{item.description}</p>}
                  {item.link && <a href={item.link} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 break-all font-medium underline underline-offset-2"><ExternalLink className="size-4 shrink-0" />Open project</a>}
                </div>
              ))}
            </div>}
            {canPost && <Button asChild><Link to="/post-job">Hire — post a job</Link></Button>}
          </>}
        </DialogContent>
      </Dialog>
    </div>
  );
}
