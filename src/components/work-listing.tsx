import { Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { deleteJob } from "@/lib/connect-data.functions";
import { useAuth } from "@/hooks/use-auth";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { JobApplication } from "@/components/job-application";
import { MilestoneTracker } from "@/components/milestone-tracker";
import { jobsOptions, requestsOptions } from "@/lib/job-queries";
import { canApply } from "@/lib/job-workflow";
import { sampleJobsFor } from "@/lib/sample-jobs";
import { isSetupMissing } from "@/lib/account-queries";

import { matchesWorkView, showJobPosting, type WorkView } from "@/lib/account-experience";

export function WorkListing({ view = "available" }: { view?: WorkView }) {
  const { user, ready, accountType } = useAuth();
  const qc = useQueryClient();
  const jobQuery = useQuery(jobsOptions(user?.id));
  const requestQuery = useQuery(requestsOptions(user?.id));
  const jobs = (jobQuery.data ?? []).filter((job) => user && matchesWorkView(job, requestQuery.data ?? [], user.id, view));
  const title = { available: "Find Work", applications: "My applications", active: "Active projects", posted: "My jobs" }[view];
  const subtitle = { available: "Apply with your resume. Work starts when the client selects you.", applications: "Track your submitted applications and client decisions.", active: accountType === "employee" ? "Track the tasks your selected freelancers are delivering." : "Work where the client has selected you, with the tasks to deliver.", posted: "Your posted work and hiring progress." }[view];
  const requests = requestQuery.data ?? [];
  const samples = sampleJobsFor(view);
  const loadFailed = !!(jobQuery.error || requestQuery.error);
  const [applying, setApplying] = useState<{ id: string; title: string } | null>(null);
  const removeJob = useServerFn(deleteJob);
  const remove = useMutation({
    mutationFn: async (id: string) => { await removeJob({ data: { jobId: id } }); },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["jobs"] }); qc.invalidateQueries({ queryKey: ["job_requests"] }); qc.invalidateQueries({ queryKey: ["milestones"] }); },
    onError: (e: Error) => toast.error(e.message || "Couldn't delete this job."),
  });
  return <div className="min-h-screen bg-hero text-foreground">
    <SiteHeader />
    <main className="mx-auto max-w-[1400px] px-6 pb-20 lg:px-10">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><h1 className="font-display text-4xl font-extrabold sm:text-5xl">{title}</h1><p className="mt-2 text-foreground/75">{subtitle}</p></div>{showJobPosting(user ? accountType : null) && view === "posted" && <Button asChild><Link to="/post-job">Post a job</Link></Button>}</div>
      {ready && !user ? <p className="mt-10">Please <Link to="/login" className="font-semibold underline">log in</Link> to see open jobs.</p> : (!ready || jobQuery.isPending || requestQuery.isPending) && samples.length === 0 ? <p className="mt-10">Loading jobs…</p> : loadFailed && samples.length === 0 ? <div role="alert" className="mt-10 space-y-3"><p>{isSetupMissing(jobQuery.error ?? requestQuery.error) ? "Jobs aren't set up yet. Please check back soon." : "Couldn't load jobs or applications."}</p><Button variant="outline" onClick={() => { jobQuery.refetch(); requestQuery.refetch(); }}>Try again</Button></div> : jobs.length === 0 && samples.length === 0 ? <div className="mt-10 space-y-4"><p>{view === "applications" ? "You haven’t applied to any jobs yet." : view === "active" ? "No active projects yet." : view === "posted" ? "You haven’t posted any jobs yet." : "No open jobs right now."}</p>{view === "posted" && showJobPosting(user ? accountType : null) ? <Button asChild><Link to="/post-job">Post a job</Link></Button> : view !== "available" && accountType !== "employee" ? <Button asChild variant="outline"><Link to="/jobs">Find work</Link></Button> : null}</div> : <div className={view === "active" ? "mt-10 grid items-start gap-6 lg:grid-cols-2" : "mt-10 grid gap-6 md:grid-cols-2 xl:grid-cols-3"}>
        {jobs.map((j) => {
          const mine = user?.id === j.client_id;
          const takenByMe = user?.id === j.freelancer_id;
          const jobReqs = requests.filter((r) => r.job_id === j.id);
          const myReq = jobReqs.find((r) => r.freelancer_id === user?.id);
          const pending = jobReqs.filter((r) => r.status === "pending");
          return <article key={j.id} className="flex min-w-0 flex-col rounded-lg border border-border bg-background p-6 shadow-lg">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm"><span className="rounded-md bg-muted px-3 py-1">{j.category}</span><span className="font-semibold text-muted-foreground">{j.status === "open" ? "Open" : "In progress"}</span></div>
            <h2 className="mt-4 break-words font-display text-xl font-bold">{j.title}</h2><p className="break-words text-sm text-muted-foreground">{j.company} · {j.duration}</p>
            <p className="mt-3 line-clamp-3 flex-1 break-words text-sm">{j.description}</p>
            {j.skills.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{j.skills.map((s) => <span key={s} className="rounded-md border px-2 py-0.5 text-xs">{s}</span>)}</div>}
            <p className="mt-5 font-display text-2xl font-extrabold">${Number(j.budget).toLocaleString()}<span className="text-sm font-normal text-muted-foreground"> {j.budget_type === "Hourly" ? "/hr" : "fixed"}</span></p>
            <div className="mt-4 border-t border-border pt-4">
              {mine ? <div className="space-y-3"><p className="text-sm">{j.status !== "open" ? <>In progress with <b>{j.freelancer_name}</b></> : `${pending.length} pending response${pending.length === 1 ? "" : "s"}`}</p><div className="flex flex-wrap gap-2">{j.status !== "open" && view !== "active" && <Button asChild><Link to="/active-projects">Track tasks</Link></Button>}<Button asChild variant="outline"><Link to="/responses">View responses</Link></Button><Button variant="ghost" disabled={remove.isPending} onClick={() => { if (window.confirm("Delete this job, its applications and its tasks?")) remove.mutate(j.id); }} className="text-destructive">Delete</Button></div></div>
                : myReq ? <span className="text-sm font-medium">{myReq.status === "declined" ? "Application rejected" : myReq.status === "accepted" ? "Selected — you're working on this" : "Application sent — waiting for client"}</span>
                : j.status !== "open" ? <span className="text-sm">{takenByMe ? "You're working on this" : "This job is in progress"}</span>
                : canApply(j, user?.id, !!myReq) ? <Button onClick={() => setApplying({ id: j.id, title: j.title })}>Apply with resume</Button> : null}
            </div>
            {view === "active" && user && <MilestoneTracker job={j} userId={user.id} />}
            {view !== "active" && j.status === "open" && j.tasks.length > 0 && <p className="mt-3 text-xs text-muted-foreground">{j.tasks.length} task{j.tasks.length === 1 ? "" : "s"} planned: {j.tasks.map((t) => t.title).join(" · ")}</p>}
          </article>;
        })}
        {samples.map((j) => <article key={j.id} className="flex min-w-0 flex-col rounded-lg border border-border bg-background p-6 shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm"><span className="rounded-md bg-muted px-3 py-1">{j.category}</span><span className="font-semibold text-muted-foreground">Open</span></div>
          <h2 className="mt-4 break-words font-display text-xl font-bold">{j.title}</h2><p className="break-words text-sm text-muted-foreground">{j.company} · {j.duration}</p>
          <p className="mt-3 line-clamp-3 flex-1 break-words text-sm">{j.description}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">{j.skills.map((s) => <span key={s} className="rounded-md border px-2 py-0.5 text-xs">{s}</span>)}</div>
          <p className="mt-5 font-display text-2xl font-extrabold">${j.budget.toLocaleString()}<span className="text-sm font-normal text-muted-foreground"> {j.budget_type === "Hourly" ? "/hr" : "fixed"}</span></p>
          <div className="mt-4 border-t border-border pt-4"><Button onClick={() => toast.info("This is a sample post — applications open on real job posts.")}>Apply with resume</Button></div>
        </article>)}
      </div>}
    </main>
    {applying && user && <JobApplication job={applying} userId={user.id} onClose={() => setApplying(null)} />}
  </div>;
}
