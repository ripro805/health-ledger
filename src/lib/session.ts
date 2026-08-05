import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getCurrentUser, signOut } from "@/lib/auth.functions";

export type AppRole = "super_admin" | "receptionist";

export interface SessionInfo {
  user: { id: string; email: string } | null;
  role: AppRole | null;
  name: string;
  email: string;
}

export function useSession() {
  const qc = useQueryClient();

  useEffect(() => {
    function onFocus() {
      qc.invalidateQueries({ queryKey: ["session"] });
    }
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [qc]);

  return useQuery<SessionInfo>({
    queryKey: ["session"],
    staleTime: 30_000,
    queryFn: async () => {
      const u = await getCurrentUser();
      if (!u) return { user: null, role: null, name: "", email: "" };
      return {
        user: { id: u.id, email: u.email },
        role: u.role,
        name: u.name || u.email.split("@")[0] || "User",
        email: u.email,
      };
    },
  });
}

export async function signOutAndRedirect() {
  await signOut();
  window.location.href = "/auth";
}
