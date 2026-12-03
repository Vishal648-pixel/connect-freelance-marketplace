export type AccountType = "freelancer" | "employee";
export type WorkView = "available" | "applications" | "active" | "posted";
export function isAccountType(value: unknown): value is AccountType {
  return value === "freelancer" || value === "employee";
}
export function accountHome(type: AccountType) {
  return type === "freelancer" ? "/jobs" : "/responses";
}
export function accountLinks(type: AccountType) {
  return type === "freelancer"
    ? [{ to: "/jobs", label: "Find work" }, { to: "/applications", label: "My applications" }, { to: "/active-projects", label: "Active projects" }] as const
    : [{ to: "/post-job", label: "Post a job" }, { to: "/responses", label: "Responses" }, { to: "/my-jobs", label: "My jobs" }, { to: "/freelancers", label: "Find freelancers" }] as const;
}
/** Pages everyone sees in the top bar, signed in or not; they open through /explore?p=<path>. */
export const infoLinks = [{ p: "/about", label: "About" }, { p: "/blog", label: "Blog" }, { p: "/faq", label: "FAQ" }] as const;
export function matchesWorkView(job: { id: string; client_id: string; freelancer_id: string | null; status: string }, requests: readonly { job_id: string; freelancer_id: string }[], userId: string, view: WorkView) {
  if (view === "posted") return job.client_id === userId;
  if (view === "active") return job.freelancer_id === userId && job.status === "in_progress";
  if (view === "applications") return requests.some((r) => r.job_id === job.id && r.freelancer_id === userId);
  return job.status === "open" && job.client_id !== userId;
}