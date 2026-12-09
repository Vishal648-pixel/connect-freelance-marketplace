import { queryOptions } from "@tanstack/react-query";
import { isSetupMissing } from "@/lib/account-queries";
import { getMyProfile, listJobs, listMilestones, listProfiles, listRequests } from "@/lib/connect-data.functions";
const retry = (count: number, error: unknown) => !isSetupMissing(error) && count < 2;
export const jobsOptions = (userId: string | undefined) => queryOptions({
  queryKey: ["jobs", userId ?? null], enabled: !!userId, retry,
  queryFn: () => listJobs(),
});
export const requestsOptions = (userId: string | undefined) => queryOptions({
  queryKey: ["job_requests", userId ?? null], enabled: !!userId, retry,
  queryFn: () => listRequests(),
});
export const milestonesOptions = (userId: string | undefined) => queryOptions({
  queryKey: ["milestones", userId ?? null], enabled: !!userId, retry,
  queryFn: () => listMilestones(),
});
export const profilesOptions = (userId: string | undefined) => queryOptions({
  queryKey: ["profiles", userId ?? null], enabled: !!userId, retry,
  queryFn: () => listProfiles(),
});
export const myProfileOptions = (userId: string | undefined) => queryOptions({
  queryKey: ["my-profile", userId ?? null], enabled: !!userId, retry,
  queryFn: () => getMyProfile(),
});
