import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useSession } from "@/lib/session";
import { SidebarProvider, SidebarTrigger, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { Loader2 } from "lucide-react";
import { CENTER } from "@/lib/format";

export const Route = createFileRoute("/_authenticated")({
  component: AuthedLayout,
});

function AuthedLayout() {
  const { data } = useSession();
  const navigate = useNavigate();
  useEffect(() => {
    if (data === undefined) return;
    if (!data.user) navigate({ to: "/auth", replace: true });
  }, [data, navigate]);

  if (data === undefined || !data.user) {
    return <div className="min-h-screen grid place-items-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }


  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <AppSidebar />
        <SidebarInset className="flex-1 flex flex-col min-w-0">
          <header className="no-print h-14 border-b bg-card flex items-center gap-3 px-4 sticky top-0 z-20">
            <SidebarTrigger />
            <div className="flex-1 min-w-0">
              <div className="text-sm font-semibold truncate">{CENTER.name}</div>
              <div className="text-[11px] text-muted-foreground truncate">{CENTER.address} • {CENTER.phone}</div>
            </div>
          </header>
          <main className="flex-1 min-w-0"><Outlet /></main>
          <footer className="no-print border-t bg-card px-4 py-3 text-[11px] text-muted-foreground flex flex-wrap gap-x-4">
            <span>{CENTER.address}</span><span>{CENTER.phone}</span><span>{CENTER.email}</span><span>{CENTER.website}</span>
          </footer>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
