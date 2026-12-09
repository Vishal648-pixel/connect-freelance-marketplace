import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, Download, ExternalLink, Play, Plus, RotateCcw, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { addMilestone, updateMilestone } from "@/lib/connect-data.functions";
import { getDeliverableLink, submitMilestone } from "@/lib/deliverables.functions";
import type { JobRow, MilestoneRow } from "@/lib/connect-data-types";
import { milestonesOptions } from "@/lib/job-queries";
import { deliverableError, milestoneActions, milestoneProgress } from "@/lib/job-workflow";

const statusLabel: Record<MilestoneRow["status"], string> = {
  pending: "Not started", in_progress: "In progress", submitted: "Handed in", needs_revision: "Changes requested", approved: "Approved",
};
const statusStyle: Record<MilestoneRow["status"], string> = {
  pending: "bg-muted text-muted-foreground",
  in_progress: "bg-secondary text-secondary-foreground ring-1 ring-border",
  submitted: "bg-star/15 text-foreground ring-1 ring-star/50",
  needs_revision: "bg-destructive/10 text-destructive",
  approved: "bg-leaf text-leaf-foreground",
};
const field = "w-full rounded-md border border-input bg-background p-3 text-sm";
const message = (error: unknown, fallback: string) => (error instanceof Error && error.message) || fallback;

type Open = { kind: "submit" | "revise"; task: MilestoneRow } | { kind: "add" } | null;

/** The task list of a project in progress, with the actions each side may take. */
export function MilestoneTracker({ job, userId }: { job: Pick<JobRow, "id" | "client_id" | "freelancer_id">; userId: string }) {
  const qc = useQueryClient();
  const query = useQuery(milestonesOptions(userId));
  const role = job.client_id === userId ? "client" : "freelancer";
  const tasks = (query.data ?? []).filter((m) => m.job_id === job.id);
  const progress = milestoneProgress(tasks);
  const update = useServerFn(updateMilestone);
  const add = useServerFn(addMilestone);
  const handIn = useServerFn(submitMilestone);
  const fileLink = useServerFn(getDeliverableLink);
  const [open, setOpen] = useState<Open>(null);
  const [form, setForm] = useState({ note: "", link: "", feedback: "", title: "", description: "", amount: "" });
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [opening, setOpening] = useState<string | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: ["milestones"] });

  const act = useMutation({
    mutationFn: async (input: { milestoneId: string; action: "start" } | { milestoneId: string; action: "approve" | "revise"; feedback: string }) => {
      await update({ data: input });
      return input.action;
    },
    onSuccess: async (action) => {
      await refresh();
      setOpen(null);
      toast.success(action === "start" ? "Task started." : action === "approve" ? "Task approved." : "Changes requested from the freelancer.");
    },
    onError: (e) => { setError(message(e, "Couldn't update this task.")); if (!open) toast.error(message(e, "Couldn't update this task.")); },
  });
  const send = useMutation({
    mutationFn: async (task: MilestoneRow) => {
      const data = new FormData();
      data.append("milestoneId", task.id);
      data.append("note", form.note.trim());
      data.append("link", form.link.trim());
      if (file) data.append("file", file);
      await handIn({ data });
    },
    onSuccess: async () => { await refresh(); setOpen(null); toast.success("Work handed in — the client will review it."); },
    onError: (e) => setError(message(e, "Couldn't hand in this task.")),
  });
  const create = useMutation({
    mutationFn: async () => { await add({ data: { jobId: job.id, title: form.title.trim(), description: form.description.trim(), amount: form.amount.trim() ? Number(form.amount) : null } }); },
    onSuccess: async () => { await refresh(); setOpen(null); toast.success("Task added for the freelancer."); },
    onError: (e) => setError(message(e, "Couldn't add this task.")),
  });
  const busy = act.isPending || send.isPending || create.isPending;

  function show(next: Open) {
    setError(null); setFile(null);
    setForm({ note: next && "task" in next && next.kind === "submit" ? next.task.submission_note ?? "" : "", link: next && "task" in next && next.kind === "submit" ? next.task.submission_link ?? "" : "", feedback: "", title: "", description: "", amount: "" });
    setOpen(next);
  }
  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!open) return;
    setError(null);
    if (open.kind === "submit") {
      if (form.note.trim().length < 5) return setError("Describe what you delivered in at least 5 characters.");
      if (form.link.trim() && !/^https?:\/\/\S+$/i.test(form.link.trim())) return setError("Enter a full web link starting with https://");
      const invalid = file ? deliverableError(file) : null;
      if (invalid) return setError(invalid);
      send.mutate(open.task);
    } else if (open.kind === "revise") {
      if (form.feedback.trim().length < 5) return setError("Tell the freelancer what to change in at least 5 characters.");
      act.mutate({ milestoneId: open.task.id, action: "revise", feedback: form.feedback.trim() });
    } else {
      if (form.title.trim().length < 2) return setError("Give the task a name of at least 2 characters.");
      if (form.amount.trim() && !(Number(form.amount) > 0)) return setError("The amount must be greater than zero.");
      create.mutate();
    }
  }
  async function openFile(id: string) {
    setOpening(id);
    // Open on the click so browsers allow the new tab; fill it only after access is checked.
    const tab = window.open("about:blank", "_blank");
    if (tab) tab.opener = null;
    try {
      const { url } = await fileLink({ data: { milestoneId: id } });
      if (tab) tab.location.href = url; else window.location.assign(url);
    } catch (e) { tab?.close(); toast.error(message(e, "Couldn't open this file.")); }
    finally { setOpening(null); }
  }

  return <section aria-label="Project tasks" className="mt-5 border-t border-border pt-5">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="font-display text-lg font-bold">Tasks</h3>
      {role === "client" && <Button size="sm" variant="outline" onClick={() => show({ kind: "add" })}><Plus />Add task</Button>}
    </div>
    {query.isPending ? <p className="mt-3 text-sm text-muted-foreground">Loading tasks…</p>
      : query.error ? <div role="alert" className="mt-3 space-y-2 text-sm"><p>Couldn't load the tasks.</p><Button size="sm" variant="outline" onClick={() => query.refetch()}>Try again</Button></div>
      : tasks.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">{role === "client" ? "No tasks yet. Add the first task for your freelancer." : "The client hasn't added any tasks yet."}</p>
      : <>
        <p className="mt-3 text-sm text-muted-foreground">{progress.approved} of {progress.total} task{progress.total === 1 ? "" : "s"} approved · {progress.percent}% complete</p>
        <Progress value={progress.percent} aria-label="Project progress" className="mt-2" />
        <ol className="mt-4 space-y-3">
          {tasks.map((task, index) => {
            const actions: readonly string[] = milestoneActions(task.status, role);
            return <li key={task.id} className="rounded-lg border border-border p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="min-w-0 break-words font-semibold">{index + 1}. {task.title}</p>
                <span className={`shrink-0 rounded-md px-2 py-1 text-xs font-semibold ${statusStyle[task.status]}`}>{statusLabel[task.status]}</span>
              </div>
              {task.description && <p className="mt-1 whitespace-pre-wrap break-words text-sm text-muted-foreground">{task.description}</p>}
              {task.amount != null && <p className="mt-1 text-sm font-medium">${task.amount.toLocaleString()}</p>}
              {task.submission_note && <div className="mt-3 rounded-md bg-muted p-3 text-sm">
                <p className="text-xs font-semibold text-muted-foreground">Delivered{task.submitted_at ? ` ${new Date(task.submitted_at).toLocaleDateString()}` : ""}</p>
                <p className="mt-1 whitespace-pre-wrap break-words">{task.submission_note}</p>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
                  {task.submission_link && <a href={task.submission_link} target="_blank" rel="noopener noreferrer" className="inline-flex min-w-0 items-center gap-1 break-all font-medium underline underline-offset-2"><ExternalLink className="size-4 shrink-0" />Open link</a>}
                  {task.attachment_name && <button type="button" disabled={opening === task.id} onClick={() => openFile(task.id)} className="inline-flex min-w-0 items-center gap-1 break-all text-left font-medium underline underline-offset-2 disabled:opacity-60"><Download className="size-4 shrink-0" />{opening === task.id ? "Opening…" : task.attachment_name}</button>}
                </div>
              </div>}
              {task.feedback && task.status !== "approved" && <p className="mt-3 whitespace-pre-wrap break-words rounded-md border border-destructive/30 p-3 text-sm"><span className="font-semibold">Client feedback: </span>{task.feedback}</p>}
              {actions.length > 0 && <div className="mt-3 flex flex-wrap gap-2">
                {actions.includes("start") && <Button size="sm" disabled={busy} onClick={() => act.mutate({ milestoneId: task.id, action: "start" })}><Play />Start work</Button>}
                {actions.includes("submit") && <Button size="sm" disabled={busy} onClick={() => show({ kind: "submit", task })}><Upload />{task.status === "needs_revision" ? "Hand in again" : "Hand in work"}</Button>}
                {actions.includes("approve") && <Button size="sm" disabled={busy} onClick={() => act.mutate({ milestoneId: task.id, action: "approve", feedback: "" })}><Check />Approve</Button>}
                {actions.includes("revise") && <Button size="sm" variant="outline" disabled={busy} onClick={() => show({ kind: "revise", task })}><RotateCcw />Request changes</Button>}
              </div>}
            </li>;
          })}
        </ol>
        {progress.total > 0 && progress.approved === progress.total && <p className="mt-4 text-sm font-semibold">All tasks are approved — this project is delivered.</p>}
      </>}
    <Dialog open={!!open} onOpenChange={(next) => { if (!next && !busy) setOpen(null); }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{open?.kind === "submit" ? "Hand in work" : open?.kind === "revise" ? "Request changes" : "Add a task"}</DialogTitle>
          <DialogDescription>{open && "task" in open ? open.task.title : "The freelancer sees the new task straight away."}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          {open?.kind === "submit" && <>
            <label className="block space-y-2 text-sm font-medium">What did you deliver?
              <textarea aria-label="What did you deliver?" rows={4} maxLength={2000} disabled={busy} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} className={field} />
            </label>
            <label className="block space-y-2 text-sm font-medium">Link <span className="text-muted-foreground">(optional)</span>
              <input aria-label="Link" type="url" inputMode="url" placeholder="https://" maxLength={500} disabled={busy} value={form.link} onChange={(e) => setForm({ ...form, link: e.target.value })} className={field} />
            </label>
            <label className="block space-y-2 text-sm font-medium">File <span className="text-muted-foreground">(optional · PDF, DOC, DOCX, ZIP, PNG, JPG or TXT · up to 10 MB)</span>
              <input aria-label="File" type="file" accept=".pdf,.doc,.docx,.zip,.png,.jpg,.jpeg,.txt" disabled={busy} onChange={(e) => { setFile(e.target.files?.[0] ?? null); setError(null); }} className={`${field} block min-w-0 file:mr-3 file:border-0 file:bg-muted file:px-3 file:py-1 file:text-foreground`} />
            </label>
            {open.task.attachment_name && !file && <p className="break-all text-xs text-muted-foreground">Keeps the file you sent earlier: {open.task.attachment_name}</p>}
          </>}
          {open?.kind === "revise" && <label className="block space-y-2 text-sm font-medium">What should change?
            <textarea aria-label="What should change?" rows={4} maxLength={2000} disabled={busy} value={form.feedback} onChange={(e) => setForm({ ...form, feedback: e.target.value })} className={field} />
          </label>}
          {open?.kind === "add" && <>
            <label className="block space-y-2 text-sm font-medium">Task name
              <input aria-label="Task name" maxLength={120} disabled={busy} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={field} />
            </label>
            <label className="block space-y-2 text-sm font-medium">Details <span className="text-muted-foreground">(optional)</span>
              <textarea aria-label="Details" rows={3} maxLength={500} disabled={busy} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={field} />
            </label>
            <label className="block space-y-2 text-sm font-medium">Amount in USD <span className="text-muted-foreground">(optional)</span>
              <input aria-label="Amount in USD" type="number" min={0.01} step="0.01" disabled={busy} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className={field} />
            </label>
          </>}
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" disabled={busy} onClick={() => setOpen(null)}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? "Saving…" : open?.kind === "submit" ? "Hand in" : open?.kind === "revise" ? "Send feedback" : "Add task"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  </section>;
}
