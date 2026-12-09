import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Briefcase, Building2, Clock, DollarSign, Plus, Tag, Trash2 } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { postJob } from "@/lib/connect-data.functions";
import { useAuth } from "@/hooks/use-auth";
import { AuthShell, LineField, leafButton } from "@/components/auth-shell";
import { Button } from "@/components/ui/button";
import { jobFormError, taskFormError, tasksFromDrafts, type TaskDraft } from "@/lib/job-workflow";
import { useQueryClient } from "@tanstack/react-query";

export const Route = createFileRoute("/post-job")({
  head: () => ({
    meta: [
      { title: "Post a job — CONNECT" },
      { name: "description", content: "Post work on CONNECT and review freelancer applications with resumes." },
      { property: "og:title", content: "Post a job — CONNECT" },
      { property: "og:description", content: "Post work on CONNECT and review freelancer applications with resumes." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PostJob,
});

const categories = ["Web development", "UI/UX design", "Mobile apps", "Databases", "Marketing", "Writing", "Graphic design"];

function PostJob() {
  const { user, ready } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const saveJob = useServerFn(postJob);
  const [f, setF] = useState({ title: "", company: "", category: "Web development", budget: "", budget_type: "Fixed", duration: "2 weeks", description: "", skills: "" });
  const [tasks, setTasks] = useState<TaskDraft[]>([]);
  const setTask = (index: number, key: keyof TaskDraft, value: string) => setTasks(tasks.map((t, i) => (i === index ? { ...t, [key]: value } : t)));
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) { setErrorMessage("Please log in to post a job."); return; }
    const invalid = jobFormError(f) ?? taskFormError(tasks);
    if (invalid) { setErrorMessage(invalid); return; }
    setErrorMessage(null);
    setBusy(true);
    try {
    const data = await saveJob({ data: {
      title: f.title.trim(), company: f.company.trim(), category: f.category,
      budget: Number(f.budget), budget_type: f.budget_type === "Hourly" ? "Hourly" : "Fixed", duration: f.duration.trim(), description: f.description.trim(),
      skills: f.skills.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean).slice(0, 6),
      tasks: tasksFromDrafts(tasks),
    } });
    if (!data?.id) throw new Error("The job wasn't saved. Please try again.");
    await qc.invalidateQueries({ queryKey: ["jobs"] });
    toast.success("Job posted — freelancers can now apply with their resume.");
    await navigate({ to: "/my-jobs" });
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : (error as { message?: string })?.message ?? "Couldn't post the job. Please try again.");
    } finally { setBusy(false); }
  }

  const box = "w-full border-b-2 border-foreground/80 bg-transparent py-2 outline-hidden";
  return (
    <AuthShell title="Post a Job" subtitle="Find the right freelancer for your work">
      {!ready ? null : !user ? (
        <div className="space-y-4 text-center">
          <p>Please log in to post a job.</p>
          <Link to="/login" className={leafButton}>Login</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="mx-auto max-w-sm space-y-5">
          <LineField label="Job title" required minLength={5} icon={<Briefcase />} value={f.title} onChange={set("title")} />
          <LineField label="Company / your name" required icon={<Building2 />} value={f.company} onChange={set("company")} />
          <label className="block text-sm font-medium">Category
            <select value={f.category} onChange={set("category")} className={box}>{categories.map((c) => <option key={c}>{c}</option>)}</select>
          </label>
          <div className="grid grid-cols-2 gap-4">
            <LineField label="Budget (USD)" type="number" min={0.01} step="0.01" required icon={<DollarSign />} value={f.budget} onChange={set("budget")} />
            <label className="block text-sm font-medium">Type
              <select value={f.budget_type} onChange={set("budget_type")} className={box}><option>Fixed</option><option>Hourly</option></select>
            </label>
          </div>
          <LineField label="Duration" icon={<Clock />} value={f.duration} onChange={set("duration")} />
          <label className="block text-sm font-medium">Description
            <textarea rows={3} required value={f.description} onChange={set("description")} className={box} />
          </label>
          <LineField label="Skills (comma separated)" icon={<Tag />} value={f.skills} onChange={set("skills")} />
          <fieldset className="space-y-3">
            <legend className="text-sm font-medium">Tasks for the freelancer <span className="font-normal text-foreground/70">(optional)</span></legend>
            <p className="text-xs text-foreground/75">The freelancer you select gets these tasks automatically and delivers them one by one.</p>
            {tasks.map((task, index) => (
              <div key={index} className="space-y-2 rounded-lg border border-foreground/30 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold">Task {index + 1}</span>
                  <button type="button" aria-label={`Remove task ${index + 1}`} onClick={() => setTasks(tasks.filter((_, i) => i !== index))} className="rounded p-1 hover:bg-foreground/10 focus-visible:outline-2 focus-visible:outline-foreground"><Trash2 className="size-4" /></button>
                </div>
                <input aria-label={`Task ${index + 1} name`} placeholder="Task name, e.g. Initial draft" maxLength={120} value={task.title} onChange={(e) => setTask(index, "title", e.target.value)} className={`${box} placeholder:text-foreground/50`} />
                <input aria-label={`Task ${index + 1} details`} placeholder="Details (optional)" maxLength={500} value={task.description} onChange={(e) => setTask(index, "description", e.target.value)} className={`${box} placeholder:text-foreground/50`} />
                <input aria-label={`Task ${index + 1} amount in USD`} type="number" min={0.01} step="0.01" placeholder="Amount in USD (optional)" value={task.amount} onChange={(e) => setTask(index, "amount", e.target.value)} className={`${box} placeholder:text-foreground/50`} />
              </div>
            ))}
            {tasks.length < 10 && <Button type="button" variant="outline" onClick={() => setTasks([...tasks, { title: "", description: "", amount: "" }])} className="w-full border-foreground/50 bg-transparent"><Plus />Add a task</Button>}
          </fieldset>
          {errorMessage && <p role="alert" className="text-sm font-medium text-destructive">{errorMessage}</p>}
          <Button type="submit" disabled={busy} className={`${leafButton} h-auto`}>{busy ? "Posting…" : "Post job"}</Button>
        </form>
      )}
    </AuthShell>
  );
}
