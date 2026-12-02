import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/external-supabase/client";
import { isAccountType, type AccountType } from "@/lib/account-experience";
export const accountOptions = (userId: string | undefined) => queryOptions({
  queryKey: ["account-type", userId ?? null], enabled: !!userId,
  queryFn: async () => {
    const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", userId ?? "").maybeSingle();
    if (error) throw error;
    return isAccountType(data?.role) ? data.role : null;
  },
});
export async function chooseAccountType(type: AccountType) {
  const { data, error } = await supabase.rpc("choose_account_type", { _role: type });
  if (error) throw error;
  if (!isAccountType(data)) throw new Error("Couldn't load your account choice.");
  return data;
}