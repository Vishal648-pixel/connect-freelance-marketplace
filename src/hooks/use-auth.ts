import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/external-supabase/client";
import { useQuery } from "@tanstack/react-query";
import { accountOptions } from "@/lib/account-queries";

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
  return { user, ready, accountType: account.data ?? null, accountReady: ready && (!user || account.isSuccess), accountError: account.error };
}
