import { queryOptions } from "@tanstack/react-query";
import { isSetupMissing } from "@/lib/account-queries";
import { listJobs, listRequests } from "@/lib/connect-data.functions";
const retry = (count: number, error: unknown) => !isSetupMissing(error) && count < 2;
export const jobsOptions = (userId: string | undefined) => queryOptions({
  queryKey: ["jobs", userId ?? null], enabled: !!userId, retry,
  queryFn: () => listJobs(),
});
export const requestsOptions = (userId: string | undefined) => queryOptions({
  queryKey: ["job_requests", userId ?? null], enabled: !!userId, retry,
  queryFn: () => listRequests(),
});
