export const RESUME_BUCKET = "job-resumes";
export const RESUME_MAX_BYTES = 5 * 1024 * 1024;
export function resumeError(file: { name: string; size: number }) {
  if (!/\.(pdf|doc|docx)$/i.test(file.name)) return "Choose a PDF, DOC or DOCX resume.";
  if (file.size === 0 || file.size > RESUME_MAX_BYTES) return "Your resume must be between 1 byte and 5 MB.";
  return null;
}
export function canApply(job: { client_id: string; status: string }, userId: string | undefined, alreadyApplied: boolean) {
  return !!userId && job.client_id !== userId && job.status === "open" && !alreadyApplied;
}
export function canReview(job: { client_id: string; status: string }, request: { status: string }, userId: string | undefined) {
  return !!userId && job.client_id === userId && job.status === "open" && request.status === "pending";
}
export function jobFormError(form: { title: string; company: string; budget: string; description: string }) {
  if (form.title.trim().length < 5) return "Enter a job title of at least 5 characters.";
  if (!form.company.trim()) return "Enter your company or name.";
  if (!Number.isFinite(Number(form.budget)) || Number(form.budget) <= 0) return "Enter a budget greater than zero.";
  if (form.description.trim().length < 20) return "Describe the work in at least 20 characters.";
  return null;
}
