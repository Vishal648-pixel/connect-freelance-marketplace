import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/external-supabase/client";
import { useQuery } from "@tanstack/react-query";
import { accountOptions } from "@/lib/account-queries";
import { isAccountType } from "@/lib/account-experience";

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);
  const account = useQuery(accountOptions(user?.id));
  const metaType = user?.user_metadata?.["account_type"];
  const fallbackType = isAccountType(metaType) ? metaType : null;
  const accountType = account.data ?? fallbackType;
  return {
    user, ready, accountType,
    accountReady: ready && (!user || account.isSuccess || account.isError || !!fallbackType),
    accountError: accountType ? null : account.error,
  };
}
