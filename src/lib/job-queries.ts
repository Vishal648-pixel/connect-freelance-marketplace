import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/external-supabase/client";
import { isSetupMissing } from "@/lib/account-queries";
const retry = (count: number, error: unknown) => !isSetupMissing(error) && count < 2;
export const jobsOptions = (userId: string | undefined) => queryOptions({
  queryKey: ["jobs", userId ?? null], enabled: !!userId, retry,
  queryFn: async () => {
    const { data, error } = await supabase.from("jobs").select("*").order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  },
});
export const requestsOptions = (userId: string | undefined) => queryOptions({
  queryKey: ["job_requests", userId ?? null], enabled: !!userId, retry,
  queryFn: async () => {
    const { data, error } = await supabase.from("job_requests").select("*").order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  },
});
