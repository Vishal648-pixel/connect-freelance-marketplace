import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { FileUp } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/external-supabase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { RESUME_BUCKET, resumeError } from "@/lib/job-workflow";

export function JobApplication({ job, userId, onClose }: { job: { id: string; title: string }; userId: string; onClose: () => void }) {
  const qc = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) { setError("Please attach your resume."); return; }
    const invalid = resumeError(file);
    if (invalid) { setError(invalid); return; }
    setBusy(true); setError(null);
    const extension = file.name.split(".").pop()?.toLowerCase() ?? "pdf";
    const path = `${userId}/${crypto.randomUUID()}.${extension}`;
    let uploaded = false;
    try {
      const contentType = extension === "pdf" ? "application/pdf" : extension === "doc" ? "application/msword" : "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
      const upload = await supabase.storage.from(RESUME_BUCKET).upload(path, file, { contentType, upsert: false });
      if (upload.error) throw upload.error;
      uploaded = true;
      const result = await supabase.rpc("apply_job", { _job_id: job.id, _resume_path: path, _resume_name: file.name, _message: message.trim() });
      if (result.error) throw result.error;
      await qc.invalidateQueries({ queryKey: ["job_requests"] });
      toast.success("Application and resume sent to the client.");
      onClose();
    } catch (err) {
      if (uploaded) await supabase.storage.from(RESUME_BUCKET).remove([path]);
      setError(err instanceof Error ? err.message : (err as { message?: string })?.message ?? "Couldn't send your application. Please try again.");
    } finally { setBusy(false); }
  }
  return <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
    <DialogContent className="max-h-[90dvh] overflow-y-auto">
      <DialogHeader><DialogTitle>Apply for work</DialogTitle><DialogDescription>{job.title}</DialogDescription></DialogHeader>
      <form onSubmit={submit} className="space-y-5">
        <label className="block space-y-2 text-sm font-medium">Resume <span className="text-muted-foreground">(PDF, DOC or DOCX · up to 5 MB)</span>
          <input type="file" accept=".pdf,.doc,.docx" aria-label="Resume" disabled={busy} onChange={(e) => { setFile(e.target.files?.[0] ?? null); setError(null); }} className="block w-full min-w-0 rounded-md border border-input bg-background p-3 text-sm file:mr-3 file:border-0 file:bg-muted file:px-3 file:py-1 file:text-foreground" />
        </label>
        <label className="block space-y-2 text-sm font-medium">Cover message <span className="text-muted-foreground">(optional)</span>
          <textarea aria-label="Cover message" value={message} maxLength={2000} rows={4} disabled={busy} onChange={(e) => setMessage(e.target.value)} className="w-full rounded-md border border-input bg-background p-3" />
        </label>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="flex justify-end gap-2"><Button type="button" variant="outline" disabled={busy} onClick={onClose}>Cancel</Button><Button type="submit" disabled={busy}><FileUp />{busy ? "Sending…" : "Send application"}</Button></div>
      </form>
    </DialogContent>
  </Dialog>;
}
