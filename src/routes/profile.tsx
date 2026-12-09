import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { isSetupMissing } from "@/lib/account-queries";
import { saveMyProfile } from "@/lib/connect-data.functions";
import { myProfileOptions } from "@/lib/job-queries";
import { profileFormError, profileFromDraft, type ProfileDraft } from "@/lib/job-workflow";

export const Route = createFileRoute("/profile")({
  head: () => ({ meta: [
    { title: "My profile — CONNECT" },
    { name: "description", content: "Build your CONNECT freelancer profile with your rate, skills and past projects so clients can find you." },
    { property: "og:title", content: "My profile — CONNECT" },
    { property: "og:description", content: "Show clients your rate, skills and past projects on CONNECT." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: Profile,
});

const empty: ProfileDraft = { headline: "", bio: "", hourly_rate: "", experience_years: "", location: "", skills: "", portfolio: [] };
const field = "mt-1 w-full rounded-md border border-input bg-background p-3 text-sm font-normal";

function Profile() {
  const { user, ready, accountType, accountReady } = useAuth();
  const qc = useQueryClient();
  const saved = useQuery({ ...myProfileOptions(user?.id), enabled: !!user && accountType === "freelancer" });
  const save = useServerFn(saveMyProfile);
  const [form, setForm] = useState<ProfileDraft>(empty);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (key: Exclude<keyof ProfileDraft, "portfolio">) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [key]: e.target.value });
  const setItem = (index: number, key: "title" | "description" | "link", value: string) => setForm({ ...form, portfolio: form.portfolio.map((p, i) => (i === index ? { ...p, [key]: value } : p)) });

  // Fill the form once with what was saved earlier.
  useEffect(() => {
    const p = saved.data;
    if (!p) return;
    setForm({
      headline: p.headline, bio: p.bio, hourly_rate: String(p.hourly_rate), experience_years: String(p.experience_years), location: p.location,
      skills: p.skills.join(", "), portfolio: p.portfolio.map((item) => ({ title: item.title, description: item.description, link: item.link ?? "" })),
    });
  }, [saved.data]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const invalid = profileFormError(form);
    if (invalid) { setError(invalid); return; }
    setError(null); setBusy(true);
    try {
      await save({ data: profileFromDraft(form) });
      await Promise.all([qc.invalidateQueries({ queryKey: ["my-profile"] }), qc.invalidateQueries({ queryKey: ["profiles"] })]);
      toast.success("Profile saved — clients can now see it in Find freelancers.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save your profile. Please try again.");
    } finally { setBusy(false); }
  }

  return <div className="min-h-screen bg-hero text-foreground">
    <SiteHeader />
    <main className="mx-auto max-w-3xl px-6 pb-20">
      <h1 className="font-display text-4xl font-extrabold sm:text-5xl">My profile</h1>
      <p className="mt-2 text-foreground/75">Clients see this when they browse Find freelancers.</p>
      {!ready || (user && !accountReady) ? <p className="mt-10">Loading…</p>
        : !user ? <p className="mt-10">Please <Link to="/login" className="font-semibold underline">log in</Link> to build your profile.</p>
        : accountType !== "freelancer" ? <div className="mt-10 space-y-4"><p>Profiles are for freelancer accounts. As a client you can browse them.</p><Button asChild><Link to="/freelancers">Find freelancers</Link></Button></div>
        : saved.isPending ? <p className="mt-10">Loading your profile…</p>
        : saved.error ? <div role="alert" className="mt-10 space-y-3"><p>{isSetupMissing(saved.error) ? "Profiles aren't set up yet. Please check back soon." : "Couldn't load your profile."}</p><Button variant="outline" onClick={() => saved.refetch()}>Try again</Button></div>
        : <form onSubmit={submit} className="mt-8 space-y-5 rounded-lg border border-border bg-background p-6 shadow-lg sm:p-8">
          <label className="block text-sm font-medium">Headline
            <input aria-label="Headline" placeholder="Full-stack React and Node developer" maxLength={100} value={form.headline} onChange={set("headline")} className={field} />
          </label>
          <label className="block text-sm font-medium">About you
            <textarea aria-label="About you" rows={5} maxLength={1500} value={form.bio} onChange={set("bio")} className={field} />
          </label>
          <div className="grid gap-5 sm:grid-cols-3">
            <label className="block text-sm font-medium">Hourly rate (USD)
              <input aria-label="Hourly rate (USD)" type="number" min={0.01} step="0.01" value={form.hourly_rate} onChange={set("hourly_rate")} className={field} />
            </label>
            <label className="block text-sm font-medium">Years of experience
              <input aria-label="Years of experience" type="number" min={0} max={60} step={1} value={form.experience_years} onChange={set("experience_years")} className={field} />
            </label>
            <label className="block text-sm font-medium">Location <span className="font-normal text-muted-foreground">(optional)</span>
              <input aria-label="Location" maxLength={80} value={form.location} onChange={set("location")} className={field} />
            </label>
          </div>
          <label className="block text-sm font-medium">Skills <span className="font-normal text-muted-foreground">(comma separated, up to 12)</span>
            <input aria-label="Skills" placeholder="react, node, aws" value={form.skills} onChange={set("skills")} className={field} />
          </label>
          <fieldset className="space-y-3">
            <legend className="text-sm font-medium">Past projects <span className="font-normal text-muted-foreground">(optional, up to 6)</span></legend>
            {form.portfolio.map((item, index) => (
              <div key={index} className="space-y-2 rounded-lg border border-border p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold">Project {index + 1}</span>
                  <button type="button" aria-label={`Remove project ${index + 1}`} onClick={() => setForm({ ...form, portfolio: form.portfolio.filter((_, i) => i !== index) })} className="rounded p-1 hover:bg-muted focus-visible:outline-2 focus-visible:outline-foreground"><Trash2 className="size-4" /></button>
                </div>
                <input aria-label={`Project ${index + 1} name`} placeholder="Project name" maxLength={120} value={item.title} onChange={(e) => setItem(index, "title", e.target.value)} className={field} />
                <textarea aria-label={`Project ${index + 1} description`} placeholder="What you built (optional)" rows={2} maxLength={500} value={item.description} onChange={(e) => setItem(index, "description", e.target.value)} className={field} />
                <input aria-label={`Project ${index + 1} link`} type="url" inputMode="url" placeholder="https:// (optional)" maxLength={500} value={item.link} onChange={(e) => setItem(index, "link", e.target.value)} className={field} />
              </div>
            ))}
            {form.portfolio.length < 6 && <Button type="button" variant="outline" onClick={() => setForm({ ...form, portfolio: [...form.portfolio, { title: "", description: "", link: "" }] })}><Plus />Add a project</Button>}
          </fieldset>
          {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
          <div className="flex flex-wrap gap-3">
            <Button type="submit" disabled={busy}>{busy ? "Saving…" : saved.data ? "Save changes" : "Publish profile"}</Button>
            <Button asChild variant="outline"><Link to="/freelancers">See all freelancers</Link></Button>
          </div>
        </form>}
    </main>
  </div>;
}
