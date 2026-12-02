import { createFileRoute, Link } from "@tanstack/react-router";
import { Star } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/freelancers")({
  head: () => ({
    meta: [
      { title: "Find Freelancers — CONNECT" },
      { name: "description", content: "Browse trusted freelancers on CONNECT." },
      { property: "og:title", content: "Find Freelancers — CONNECT" },
      { property: "og:description", content: "Browse trusted freelancers on CONNECT." },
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

function Freelancers() {
  const { accountType } = useAuth();
  const hiring = accountType !== "freelancer";
  return (
    <div className="min-h-screen bg-hero text-foreground">
      <SiteHeader />
      <main className="mx-auto max-w-[1400px] px-6 pb-20 lg:px-10">
        <h1 className="font-display text-5xl font-extrabold">Find Freelancers</h1>
        <p className="mt-2 text-foreground/75">{hiring ? "Trusted talent ready to pick up your work. Post a job and they can apply." : "Meet other freelancers in the CONNECT community."}</p>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {people.map((p) => (
            <article key={p.id} className="rounded-3xl bg-background p-6 text-center shadow-lg">
              <img src={`/images/avatars/${p.id}.jpg`} alt={p.name} loading="lazy" className="mx-auto size-24 rounded-full object-cover" />
              <h2 className="mt-4 font-display text-lg font-bold">{p.name}</h2>
              <p className="text-sm text-muted-foreground">{p.role}</p>
              <p className="mt-2 flex items-center justify-center gap-1 text-sm"><Star className="size-4 fill-star text-star" />{p.rating} · ${p.rate}/hr</p>
              {hiring && <Link to="/post-job" className="mt-4 inline-block rounded-full bg-foreground px-5 py-2 text-sm font-semibold text-background">Hire — post a job</Link>}
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}
