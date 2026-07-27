import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard, FilePlus, Users, ReceiptText, UserRound, FlaskConical,
  UserCog, Stethoscope, LogOut,
} from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarHeader, SidebarFooter,
} from "@/components/ui/sidebar";
import { useSession, signOutAndRedirect, type AppRole } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { CENTER } from "@/lib/format";

interface Item { title: string; to: string; icon: React.ComponentType<{ className?: string }>; roles: AppRole[] }
const items: Item[] = [
  { title: "Dashboard", to: "/dashboard", icon: LayoutDashboard, roles: ["super_admin"] },
  { title: "New Receipt", to: "/new-receipt", icon: FilePlus, roles: ["super_admin", "receptionist"] },
  { title: "Receipts", to: "/receipts", icon: ReceiptText, roles: ["super_admin", "receptionist"] },
  { title: "Patients", to: "/patients", icon: UserRound, roles: ["super_admin", "receptionist"] },
  { title: "Doctors", to: "/doctors", icon: Stethoscope, roles: ["super_admin"] },
  { title: "Tests", to: "/tests", icon: FlaskConical, roles: ["super_admin"] },
  { title: "Receptionists", to: "/receptionists", icon: UserCog, roles: ["super_admin"] },
];

export function AppSidebar() {
  const path = useRouterState({ select: (r) => r.location.pathname });
  const { data } = useSession();
  const role = (data?.role ?? "receptionist") as AppRole;
  const visible = items.filter((i) => i.roles.includes(role));

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b">
        <div className="flex items-center gap-3 px-2 py-3">
          <div className="h-9 w-9 rounded-lg grid place-items-center text-primary-foreground" style={{ background: "var(--gradient-primary)" }}>
            <Users className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold truncate">MediBill</div>
            <div className="text-[11px] text-muted-foreground truncate">{CENTER.name}</div>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {visible.map((it) => {
                const active = path === it.to || path.startsWith(it.to + "/");
                return (
                  <SidebarMenuItem key={it.to}>
                    <SidebarMenuButton asChild isActive={active}>
                      <Link to={it.to} className="flex items-center gap-2">
                        <it.icon className="h-4 w-4" />
                        <span>{it.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t">
        <div className="px-2 py-2">
          <div className="text-xs font-semibold">{data?.name}</div>
          <div className="text-[11px] text-muted-foreground truncate">{data?.email}</div>
          <div className="text-[10px] mt-1 inline-block rounded-full bg-primary/10 text-primary px-2 py-0.5 font-medium uppercase tracking-wide">
            {role === "super_admin" ? "Super Admin" : "Receptionist"}
          </div>
          <Button size="sm" variant="outline" className="w-full mt-3" onClick={() => signOutAndRedirect()}>
            <LogOut className="h-4 w-4 mr-2" /> Sign out
          </Button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
