import kdcLogo from "@/assets/kdc-logo.png.asset.json";
import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useSession } from "@/lib/session";
import { SidebarProvider, SidebarTrigger, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { Sun, Moon, Calendar } from "lucide-react";
import { CENTER } from "@/lib/format";

export const Route = createFileRoute("/_authenticated")({
  component: AuthedLayout,
});

function AuthedLayout() {
  const { data } = useSession();
  const navigate = useNavigate();
  const [dark, setDark] = useState(false);
  const [dateStr, setDateStr] = useState("");

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
    setDateStr(
      new Date().toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
    );
  }, []);

  useEffect(() => {
    if (data === undefined) return;
    if (!data.user) navigate({ to: "/auth", replace: true });
  }, [data, navigate]);

  function toggleDark() {
    const isDark = document.documentElement.classList.toggle("dark");
    setDark(isDark);
  }

  if (data === undefined || !data.user) {
    return (
      <div className="min-h-screen grid place-items-center bg-background">
        <div className="flex flex-col items-center gap-5">
          <div className="relative h-28 w-28 grid place-items-center">
            <span className="absolute inset-0 rounded-full border-2 border-primary/15" />
            <span className="absolute inset-0 rounded-full border-2 border-transparent border-t-primary animate-spin [animation-duration:1.4s]" />
            <span className="absolute inset-2 rounded-full border border-transparent border-b-primary/50 animate-spin [animation-duration:2.2s] [animation-direction:reverse]" />
            <span className="absolute inset-0 rounded-full bg-primary/10 blur-xl animate-pulse" />
            <img
              src={kdcLogo.url}
              alt="Kanti Diagnostic Centre logo"
              className="relative h-16 w-16 object-contain animate-[pulse_2s_ease-in-out_infinite]"
            />
          </div>
          <div className="text-center">
            <p className="text-sm font-semibold text-foreground tracking-tight">
              Kanti Diagnostic Centre
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">Loading your workspace…</p>
          </div>
        </div>
      </div>

    );
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <AppSidebar />
        <SidebarInset className="flex-1 flex flex-col min-w-0">
          {/* Premium Navbar */}
          <header className="no-print sticky top-0 z-20 glass border-b border-border/60">
            <div className="flex items-center gap-3 px-4 h-14">
              <img
                src={kdcLogo.url}
                alt="Kanti Diagnostic Centre logo"
                className="h-8 w-8 object-contain rounded-lg bg-white p-0.5 shadow-sm"
              />
              <SidebarTrigger className="text-muted-foreground hover:text-foreground transition-colors" />

              {/* Center Info */}
              <div className="flex-1 min-w-0 hidden sm:block">
                <div className="text-sm font-semibold text-foreground truncate">{CENTER.name}</div>
                <div className="text-[11px] text-muted-foreground truncate">{CENTER.address}</div>
              </div>

              {/* Right Side Controls */}
              <div className="flex items-center gap-2 ml-auto">
                {/* Date Chip */}
                {dateStr ? (
                  <div className="hidden md:flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-xs font-medium text-muted-foreground">
                    <Calendar className="h-3 w-3" />
                    <span>{dateStr}</span>
                  </div>
                ) : null}

                {/* Dark Mode Toggle */}
                <button
                  onClick={toggleDark}
                  className="h-8 w-8 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-all duration-150"
                  title={dark ? "Light mode" : "Dark mode"}
                >
                  {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </header>

          <main className="flex-1 min-w-0 animate-fade-in">
            <Outlet />
          </main>

          <footer className="no-print border-t border-border/60 bg-card px-4 py-3 text-[11px] text-muted-foreground flex flex-wrap gap-x-4">
            <span className="font-medium">{CENTER.name}</span>
            <span>{CENTER.address}</span>
            <span>{CENTER.phone}</span>
            <span>{CENTER.email}</span>
          </footer>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
