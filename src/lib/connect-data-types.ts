// Shapes of the CONNECT records kept in MongoDB, as the pages receive them.
export type JobRow = {
  id: string;
  client_id: string;
  title: string;
  company: string;
  category: string;
  budget: number;
  budget_type: string;
  duration: string | null;
  description: string;
  skills: string[];
  /** Tasks the client listed when posting; they become the freelancer's tasks once selected. */
  tasks: JobTask[];
  status: string;
  freelancer_id: string | null;
  freelancer_name: string | null;
  accepted_at: string | null;
  created_at: string;
};

export type JobRequestRow = {
  id: string;
  job_id: string;
  freelancer_id: string;
  freelancer_name: string;
  message: string | null;
  resume_path: string | null;
  resume_name: string | null;
  status: string;
  created_at: string;
};

export type NewJob = {
  title: string;
  company: string;
  category: string;
  budget: number;
  budget_type: string;
  duration: string;
  description: string;
  skills: string[];
  tasks?: JobTask[];
};

export type JobTask = { title: string; description: string; amount: number | null };

export const MILESTONE_STATUSES = ["pending", "in_progress", "submitted", "needs_revision", "approved"] as const;
export type MilestoneStatus = (typeof MILESTONE_STATUSES)[number];

/** One task of a project in progress, allocated to the selected freelancer. */
export type MilestoneRow = {
  id: string;
  job_id: string;
  client_id: string;
  freelancer_id: string;
  title: string;
  description: string;
  amount: number | null;
  position: number;
  status: MilestoneStatus;
  submission_note: string | null;
  submission_link: string | null;
  /** Name of the file handed in with the task; the file itself opens through a short-lived link. */
  attachment_name: string | null;
  feedback: string | null;
  submitted_at: string | null;
  reviewed_at: string | null;
  created_at: string;
};

export type PortfolioItem = { title: string; description: string; link: string | null };

export type FreelancerProfileInput = {
  headline: string;
  bio: string;
  hourly_rate: number;
  experience_years: number;
  location: string;
  skills: string[];
  portfolio: PortfolioItem[];
};

export type FreelancerProfileRow = FreelancerProfileInput & { user_id: string; name: string; updated_at: string };

/** Shown when the server has no MongoDB connection string yet. */
export const DATA_SETUP_MESSAGE = "The database isn't connected yet.";
