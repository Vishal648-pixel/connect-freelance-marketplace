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

export type TaskDraft = { title: string; description: string; amount: string };
/** Checks the optional tasks on the job form; blank rows are ignored. */
export function taskFormError(tasks: readonly TaskDraft[]) {
  for (const task of tasks) {
    if (!task.title.trim() && !task.description.trim() && !task.amount.trim()) continue;
    if (task.title.trim().length < 2) return "Give every task a name of at least 2 characters.";
    if (task.amount.trim() && (!Number.isFinite(Number(task.amount)) || Number(task.amount) <= 0)) return "Task amounts must be greater than zero.";
  }
  return null;
}
export function tasksFromDrafts(tasks: readonly TaskDraft[]) {
  return tasks.filter((t) => t.title.trim()).map((t) => ({ title: t.title.trim(), description: t.description.trim(), amount: t.amount.trim() ? Number(t.amount) : null }));
}
/** What each side may do with a task in its current state. */
export function milestoneActions(status: string, role: "client" | "freelancer") {
  if (role === "freelancer") return status === "pending" ? ["start"] as const : status === "in_progress" || status === "needs_revision" ? ["submit"] as const : [] as const;
  return status === "submitted" ? ["approve", "revise"] as const : [] as const;
}
export function milestoneProgress(items: readonly { status: string }[]) {
  const approved = items.filter((m) => m.status === "approved").length;
  return { approved, total: items.length, percent: items.length ? Math.round((approved / items.length) * 100) : 0 };
}

export const DELIVERABLE_MAX_BYTES = 10 * 1024 * 1024;
export const DELIVERABLE_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  zip: "application/zip",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  txt: "text/plain",
};
export function deliverableExtension(fileName: string) {
  const ext = fileName.includes(".") ? fileName.split(".").pop()?.toLowerCase() ?? "" : "";
  return ext in DELIVERABLE_TYPES ? ext : null;
}
export function deliverableError(file: { name: string; size: number }) {
  if (!deliverableExtension(file.name)) return "Choose a PDF, DOC, DOCX, ZIP, PNG, JPG or TXT file.";
  if (file.size === 0 || file.size > DELIVERABLE_MAX_BYTES) return "Your file must be between 1 byte and 10 MB.";
  return null;
}

export type ProfileDraft = {
  headline: string; bio: string; hourly_rate: string; experience_years: string; location: string; skills: string;
  portfolio: { title: string; description: string; link: string }[];
};
export const isWebLink = (value: string) => /^https?:\/\/\S+$/i.test(value.trim());
export function profileFormError(form: ProfileDraft) {
  if (form.headline.trim().length < 3) return "Enter a headline of at least 3 characters.";
  if (form.bio.trim().length < 20) return "Describe yourself in at least 20 characters.";
  if (!(Number(form.hourly_rate) > 0)) return "Enter an hourly rate greater than zero.";
  const years = Number(form.experience_years || "0");
  if (!Number.isInteger(years) || years < 0 || years > 60) return "Enter your years of experience as a whole number from 0 to 60.";
  if (form.skills.split(",").filter((s) => s.trim()).length === 0) return "Add at least one skill.";
  for (const item of form.portfolio) {
    if (!item.title.trim() && !item.description.trim() && !item.link.trim()) continue;
    if (item.title.trim().length < 2) return "Give every portfolio project a name of at least 2 characters.";
    if (item.link.trim() && !isWebLink(item.link)) return "Portfolio links must start with https://";
  }
  return null;
}
export function profileFromDraft(form: ProfileDraft) {
  return {
    headline: form.headline.trim(), bio: form.bio.trim(), hourly_rate: Number(form.hourly_rate), experience_years: Number(form.experience_years || "0"),
    location: form.location.trim(),
    skills: [...new Set(form.skills.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean))].slice(0, 12),
    portfolio: form.portfolio.filter((p) => p.title.trim()).slice(0, 6).map((p) => ({ title: p.title.trim(), description: p.description.trim(), link: p.link.trim() || null })),
  };
}
/** Matches a freelancer against what was typed in the search box; an empty search matches everyone. */
export function matchesProfileSearch(profile: { name: string; headline: string; skills: readonly string[]; location: string }, search: string) {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const text = [profile.name, profile.headline, profile.location, ...profile.skills].join(" ").toLowerCase();
  return words.every((word) => text.includes(word));
}
