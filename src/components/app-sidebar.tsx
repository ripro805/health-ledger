import kdcLogo from "@/assets/kdc-logo.png.asset.json";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  FilePlus,
  Users,
  ReceiptText,
  UserRound,
  FlaskConical,
  UserCog,
  Stethoscope,
  LogOut,
  ChevronRight,
  Activity,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { useSession, signOutAndRedirect, type AppRole } from "@/lib/session";
import { cn } from "@/lib/utils";

interface Item {
  title: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: AppRole[];
}
const items: Item[] = [
  { title: "Dashboard", to: "/dashboard", icon: LayoutDashboard, roles: ["super_admin"] },
  {
    title: "New Receipt",
    to: "/new-receipt",
    icon: FilePlus,
    roles: ["super_admin", "receptionist"],
  },
  { title: "Receipts", to: "/receipts", icon: ReceiptText, roles: ["super_admin", "receptionist"] },
  { title: "Patients", to: "/patients", icon: UserRound, roles: ["super_admin", "receptionist"] },
  { title: "Doctors", to: "/doctors", icon: Stethoscope, roles: ["super_admin"] },
  { title: "Tests", to: "/tests", icon: FlaskConical, roles: ["super_admin"] },
  { title: "Receptionists", to: "/receptionists", icon: UserCog, roles: ["super_admin"] },
];

// Group navigation items
const workflowItems = ["New Receipt", "Receipts", "Patients"];
const adminItems = ["Dashboard", "Doctors", "Tests", "Receptionists"];

export function AppSidebar() {
  const path = useRouterState({ select: (r) => r.location.pathname });
  const { data } = useSession();
  const role = (data?.role ?? "receptionist") as AppRole;
  const visible = items.filter((i) => i.roles.includes(role));
  const workflowVisible = visible.filter((i) => workflowItems.includes(i.title));
  const adminVisible = visible.filter((i) => adminItems.includes(i.title));

  const initials = (data?.name ?? data?.email ?? "U")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <Sidebar collapsible="icon" className="border-r border-border/60">
      {/* Logo Header */}
      <SidebarHeader className="border-b border-border/60 py-4">
        <div className="flex items-center gap-3 px-3">
          <div className="h-9 w-9 rounded-xl grid place-items-center flex-shrink-0 bg-white shadow-sm overflow-hidden">
            <img src={kdcLogo.url} alt="Kanti Diagnostic Centre logo" className="h-8 w-8 object-contain" />
          </div>
          <div className="min-w-0 group-data-[collapsible=icon]:hidden">
            <div className="text-sm font-bold tracking-tight text-foreground leading-tight">
              Kanti Diagnostic Centre
            </div>
            <div className="text-[11px] text-muted-foreground font-medium">Since 1996</div>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className="py-3 px-2">
        {/* Workflow Group */}
        {workflowVisible.length > 0 && (
          <SidebarGroup className="mb-1">
            <SidebarGroupLabel className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/60 px-2 mb-1">
              Workflow
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="space-y-0.5">
                {workflowVisible.map((it) => {
                  const active = path === it.to || path.startsWith(it.to + "/");
                  return (
                    <SidebarMenuItem key={it.to}>
                      <SidebarMenuButton asChild isActive={active} className="p-0 h-auto">
                        <Link
                          to={it.to}
                          className={cn(
                            "group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150",
                            active
                              ? "bg-primary text-primary-foreground shadow-sm"
                              : "text-foreground/70 hover:bg-secondary hover:text-foreground",
                          )}
                        >
                          {active && (
                            <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-white/50 rounded-full" />
                          )}
                          <it.icon
                            className={cn(
                              "h-4 w-4 flex-shrink-0",
                              active
                                ? "text-white"
                                : "text-muted-foreground group-hover:text-foreground",
                            )}
                          />
                          <span className="group-data-[collapsible=icon]:hidden">{it.title}</span>
                          {active && (
                            <ChevronRight className="h-3 w-3 ml-auto opacity-60 group-data-[collapsible=icon]:hidden" />
                          )}
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {/* Admin Group */}
        {adminVisible.length > 0 && (
          <SidebarGroup>
            <SidebarGroupLabel className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/60 px-2 mb-1">
              Administration
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="space-y-0.5">
                {adminVisible.map((it) => {
                  const active = path === it.to || path.startsWith(it.to + "/");
                  return (
                    <SidebarMenuItem key={it.to}>
                      <SidebarMenuButton asChild isActive={active} className="p-0 h-auto">
                        <Link
                          to={it.to}
                          className={cn(
                            "group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150",
                            active
                              ? "bg-primary text-primary-foreground shadow-sm"
                              : "text-foreground/70 hover:bg-secondary hover:text-foreground",
                          )}
                        >
                          {active && (
                            <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-white/50 rounded-full" />
                          )}
                          <it.icon
                            className={cn(
                              "h-4 w-4 flex-shrink-0",
                              active
                                ? "text-white"
                                : "text-muted-foreground group-hover:text-foreground",
                            )}
                          />
                          <span className="group-data-[collapsible=icon]:hidden">{it.title}</span>
                          {active && (
                            <ChevronRight className="h-3 w-3 ml-auto opacity-60 group-data-[collapsible=icon]:hidden" />
                          )}
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      {/* User Footer */}
      <SidebarFooter className="border-t border-border/60 p-3">
        <div className="flex items-center gap-3 group-data-[collapsible=icon]:justify-center">
          {/* Avatar */}
          <div className="h-8 w-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold flex-shrink-0">
            {initials}
          </div>
          <div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
            <div className="text-xs font-semibold truncate text-foreground">
              {data?.name || data?.email}
            </div>
            <div className="text-[10px] text-muted-foreground truncate">{data?.email}</div>
          </div>
          <button
            onClick={() => signOutAndRedirect()}
            title="Sign out"
            className="group-data-[collapsible=icon]:hidden flex-shrink-0 h-7 w-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors duration-150"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
        {/* Role badge */}
        <div className="mt-2 group-data-[collapsible=icon]:hidden">
          <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 text-primary px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide">
            <span className="h-1.5 w-1.5 rounded-full bg-primary inline-block" />
            {role === "super_admin" ? "Super Admin" : "Receptionist"}
          </span>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
