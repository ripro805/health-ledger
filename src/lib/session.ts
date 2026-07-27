import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { User } from "@supabase/supabase-js";

export type AppRole = "super_admin" | "receptionist";

export interface SessionInfo {
  user: User | null;
  role: AppRole | null;
  name: string;
  email: string;
}

export function useSession() {
  const qc = useQueryClient();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      qc.invalidateQueries({ queryKey: ["session"] });
    });
    setReady(true);
    return () => { sub.subscription.unsubscribe(); };
  }, [qc]);

  return useQuery<SessionInfo>({
    queryKey: ["session"],
    enabled: ready,
    queryFn: async () => {
      const { data } = await supabase.auth.getUser();
      const user = data.user;
      if (!user) return { user: null, role: null, name: "", email: "" };
      const [{ data: profile }, { data: roles }] = await Promise.all([
        supabase.from("profiles").select("name,email").eq("id", user.id).maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", user.id),
      ]);
      const role = (roles?.[0]?.role as AppRole | undefined) ?? "receptionist";
      return {
        user,
        role,
        name: profile?.name || user.email?.split("@")[0] || "User",
        email: profile?.email || user.email || "",
      };
    },
  });
}

export async function signOutAndRedirect() {
  await supabase.auth.signOut();
  window.location.href = "/auth";
}
