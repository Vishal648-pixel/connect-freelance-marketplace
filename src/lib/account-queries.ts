import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/external-supabase/client";
import type { AccountType } from "@/lib/account-experience";
import { DATA_SETUP_MESSAGE } from "@/lib/connect-data-types";
import { getAccountType, saveAccountType } from "@/lib/connect-data.functions";
export const accountOptions = (userId: string | undefined) => queryOptions({
  queryKey: ["account-type", userId ?? null], enabled: !!userId,
  retry: (count, error) => !isSetupMissing(error) && count < 2,
  queryFn: () => getAccountType(),
});
/** True when the server has no database connection configured yet. */
export function isSetupMissing(error: unknown) {
  return (error as { message?: string } | null)?.message === DATA_SETUP_MESSAGE;
}
export async function chooseAccountType(type: AccountType) {
  try {
    return await saveAccountType({ data: { type } });
  } catch (error) {
    if (!isSetupMissing(error)) throw error;
    // Database not connected yet: remember the choice on the account so navigation still matches it.
    const saved = await supabase.auth.updateUser({ data: { account_type: type } });
    if (saved.error) throw saved.error;
    return type;
  }
}
