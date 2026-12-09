import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, Download, X, Inbox } from "lucide-react";
import { toast } from "sonner";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/external-supabase/client";
import { jobsOptions, requestsOptions } from "@/lib/job-queries";
import { isSetupMissing } from "@/lib/account-queries";
import { canReview, RESUME_BUCKET } from "@/lib/job-workflow";
import { getResumeLink } from "@/lib/resumes.functions";
import { reviewRequest } from "@/lib/connect-data.functions";
import { showJobPosting } from "@/lib/account-experience";

export const Route = createFileRoute("/responses")({
  head: () => ({ meta: [
    { title: "Responses — CONNECT" },
    { name: "description", content: "Review freelancer applications and resumes for your CONNECT jobs." },
    { property: "og:title", content: "Responses — CONNECT" },
    { property: "og:description", content: "Review applicants, select your freelancer and start work on CONNECT." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: Responses,
});
function Responses() {
  const { user, ready, accountType } = useAuth();
  const qc = useQueryClient();
  const jobs = useQuery(jobsOptions(user?.id));
  const requests = useQuery(requestsOptions(user?.id));
  const [filter, setFilter] = useState("all");
  const [resumeBusy, setResumeBusy] = useState<string | null>(null);
  const resumeLink = useServerFn(getResumeLink);
  const sendReview = useServerFn(reviewRequest);
  const ownJobs = (jobs.data ?? []).filter((j) => j.client_id === user?.id);
  const applications = (requests.data ?? []).filter((r) => ownJobs.some((j) => j.id === r.job_id) && (filter === "all" || r.status === filter));
  const review = useMutation({
    mutationFn: async ({ id, action }: { id: string; action: "select" | "reject" }) => {
      await sendReview({ data: { requestId: id, action } });
      return action;
    },
    onSuccess: async (action) => {
      await Promise.all([qc.invalidateQueries({ queryKey: ["jobs"] }), qc.invalidateQueries({ queryKey: ["job_requests"] }), qc.invalidateQueries({ queryKey: ["milestones"] })]);
      toast.success(action === "select" ? "Freelancer selected — their tasks are ready in Active projects." : "Application rejected.");
    },
    onError: (e: Error) => toast.error(e.message),
  });
  async function openResume(id: string) {
    setResumeBusy(id);
    // Open on the click so browsers allow the new tab; populate it only after access is verified.
    const tab = window.open("about:blank", "_blank");
    if (tab) tab.opener = null;
    try {
      const link = await resumeLink({ data: { requestId: id } });
      let url: string;
      if (link.kind === "s3") url = link.url;
      else {
        // Resumes sent before the move to Amazon S3 stay in the original storage bucket.
        const { data, error } = await supabase.storage.from(RESUME_BUCKET).createSignedUrl(link.path, 60);
        if (error) throw error;
        url = data.signedUrl;
      }
      if (tab) tab.location.href = url;
      else window.location.assign(url);
    } catch (e) { tab?.close(); toast.error(e instanceof Error ? e.message : "Couldn't open this resume."); }
    finally { setResumeBusy(null); }
  }
  return <div className="min-h-screen bg-hero text-foreground">
    <SiteHeader />
    <main className="mx-auto max-w-[1400px] px-6 pb-20 lg:px-10">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><h1 className="font-display text-4xl font-extrabold sm:text-5xl">Responses</h1><p className="mt-2 text-muted-foreground">Applications for your posted work</p></div>{showJobPosting(user ? accountType : null) && <Button asChild><Link to="/post-job">Post a job</Link></Button>}</div>
      {!ready ? <p className="mt-10">Loading…</p> : !user ? <p className="mt-10">Please <Link to="/login" className="font-semibold underline">log in</Link> to review responses.</p> : jobs.isPending || requests.isPending ? <p className="mt-10">Loading responses…</p> : jobs.error || requests.error ? <div role="alert" className="mt-10 space-y-3"><p>{isSetupMissing(jobs.error ?? requests.error) ? "Jobs aren't set up yet. Please check back soon." : "Couldn't load responses."}</p><Button variant="outline" onClick={() => { jobs.refetch(); requests.refetch(); }}>Try again</Button></div> : <>
        <label className="mt-8 flex items-center gap-3 text-sm font-medium">Status<select aria-label="Response status" value={filter} onChange={(e) => setFilter(e.target.value)} className="rounded-md border border-input bg-background px-3 py-2"><option value="all">All responses</option><option value="pending">Pending</option><option value="accepted">Selected</option><option value="declined">Rejected</option></select></label>
        {applications.length === 0 ? <div className="py-16 text-center"><Inbox className="mx-auto size-10 text-muted-foreground" /><h2 className="mt-4 text-xl font-semibold">No {filter === "all" ? "" : filter === "accepted" ? "selected " : filter === "declined" ? "rejected " : "pending "}responses yet</h2></div> : <div className="mt-6 grid gap-5 md:grid-cols-2">
          {applications.map((r) => {
            const job = ownJobs.find((j) => j.id === r.job_id);
            if (!job) return null;
            const actionable = canReview(job, r, user.id);
            return <article key={r.id} className="rounded-lg border border-border bg-background p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h2 className="break-words text-xl font-bold">{r.freelancer_name}</h2><p className="mt-1 break-words text-sm text-muted-foreground">{job.title}</p></div><span className="rounded-md bg-muted px-2 py-1 text-xs font-semibold">{r.status === "accepted" ? "Selected" : r.status === "declined" ? "Rejected" : "Pending"}</span></div>
              <p className="mt-3 text-xs text-muted-foreground">Applied {new Date(r.created_at).toLocaleDateString()}</p>
              {r.message && <p className="mt-4 whitespace-pre-wrap break-words text-sm">{r.message}</p>}
              <div className="mt-5 border-t border-border pt-4">{r.resume_path ? <Button variant="outline" disabled={resumeBusy === r.id} onClick={() => openResume(r.id)}><Download />{resumeBusy === r.id ? "Opening…" : "View resume"}</Button> : <p className="text-sm text-muted-foreground">No resume attached to this earlier application.</p>}{r.resume_name && <p className="mt-2 break-all text-xs text-muted-foreground">{r.resume_name}</p>}</div>
              {actionable && <div className="mt-5 flex flex-wrap gap-2"><Button disabled={review.isPending} onClick={() => review.mutate({ id: r.id, action: "select" })}><Check />Select & start</Button><Button variant="outline" disabled={review.isPending} onClick={() => review.mutate({ id: r.id, action: "reject" })}><X />Reject</Button></div>}
              {r.status === "accepted" && <p className="mt-4 flex flex-wrap items-center gap-3 text-sm font-semibold">Work in progress <Link to="/active-projects" className="underline underline-offset-2">Track tasks</Link></p>}
            </article>;
          })}
        </div>}
      </>}
    </main>
  </div>;
}
