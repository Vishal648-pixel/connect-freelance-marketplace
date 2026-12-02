import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/external-supabase/client";
import { isAccountType, type AccountType } from "@/lib/account-experience";
export const accountOptions = (userId: string | undefined) => queryOptions({
  queryKey: ["account-type", userId ?? null], enabled: !!userId,
  retry: (count, error) => !isSetupMissing(error) && count < 2,
  queryFn: async () => {
    const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", userId ?? "").maybeSingle();
    if (error) throw error;
    return isAccountType(data?.role) ? data.role : null;
  },
});
/** Errors meaning the CONNECT tables/functions haven't been created in the database yet. */
export function isSetupMissing(error: unknown) {
  const code = (error as { code?: string } | null)?.code;
  return code === "PGRST202" || code === "PGRST205" || code === "42P01" || code === "42883";
}
export async function chooseAccountType(type: AccountType) {
  const { data, error } = await supabase.rpc("choose_account_type", { _role: type });
  if (error && isSetupMissing(error)) {
    // Database not set up yet: remember the choice on the account so navigation still matches it.
    const saved = await supabase.auth.updateUser({ data: { account_type: type } });
    if (saved.error) throw saved.error;
    return type;
  }
  if (error) throw error;
  if (!isAccountType(data)) throw new Error("Couldn't load your account choice.");
  return data;
}