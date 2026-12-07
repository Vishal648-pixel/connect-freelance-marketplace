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
};

/** Shown when the server has no MongoDB connection string yet. */
export const DATA_SETUP_MESSAGE = "The database isn't connected yet.";
