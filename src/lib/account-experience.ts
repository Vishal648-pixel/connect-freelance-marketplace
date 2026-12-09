export type AccountType = "freelancer" | "employee";
export type WorkView = "available" | "applications" | "active" | "posted";
export function isAccountType(value: unknown): value is AccountType {
  return value === "freelancer" || value === "employee";
}
/** Presentation only: database authorization remains unchanged. */
export function showJobPosting(type: AccountType | null) {
  return type === "employee";
}
export function accountHome(type: AccountType) {
  return type === "freelancer" ? "/jobs" : "/responses";
}
export function accountLinks(type: AccountType) {
  return type === "freelancer"
    ? [{ to: "/jobs", label: "Find work" }, { to: "/applications", label: "My applications" }, { to: "/active-projects", label: "Active projects" }, { to: "/profile", label: "My profile" }] as const
    : [{ to: "/post-job", label: "Post a job" }, { to: "/responses", label: "Responses" }, { to: "/my-jobs", label: "My jobs" }, { to: "/active-projects", label: "Active projects" }, { to: "/freelancers", label: "Find freelancers" }] as const;
}
/** Shared marketplace links do not grant access to protected pages. */
export const marketplaceLinks = [{ to: "/freelancers", label: "Find freelancers" }, { to: "/jobs", label: "Find work" }] as const;
/** Informational pages use the existing prebuilt site. */
export const infoLinks = [{ p: "/solutions", label: "Solutions" }, { p: "/blog", label: "Blog" }] as const;
export const aboutLinks = [
  { p: "/about", label: "About CONNECT" },
  { p: "/process", label: "Process" },
  { p: "/testimonials", label: "Testimonials" },
  { p: "/faq", label: "FAQ" },
  { p: "/book", label: "Book a Call" },
  { p: "/pricing", label: "Pricing" },
  { p: "/services", label: "Services" },
  { p: "/contact", label: "Contact" },
] as const;
export function headerAccountLinks(type: AccountType | null) {
  return type ? accountLinks(type).filter((link) => !marketplaceLinks.some((shared) => shared.to === link.to)) : [];
}
export function matchesWorkView(job: { id: string; client_id: string; freelancer_id: string | null; status: string }, requests: readonly { job_id: string; freelancer_id: string }[], userId: string, view: WorkView) {
  if (view === "posted") return job.client_id === userId;
  // Both sides of a project in progress track its tasks.
  if (view === "active") return (job.freelancer_id === userId || job.client_id === userId) && job.status === "in_progress";
  if (view === "applications") return requests.some((r) => r.job_id === job.id && r.freelancer_id === userId);
  return job.status === "open" && job.client_id !== userId;
}