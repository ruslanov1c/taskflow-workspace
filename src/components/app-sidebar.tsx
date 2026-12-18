import { Link, useRouterState, useSearch } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  CheckCircle2,
  LayoutDashboard,
  ListTodo,
  Settings,
  Timer,
  UserRound,
  type LucideIcon,
} from "lucide-react";

import { LogoMark } from "@/components/logo";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { tasksQueryOptions } from "@/lib/task-queries";
import { computeStats, matchesView, toISODate, toView, type TaskView } from "@/lib/tasks";

const TASK_VIEWS: { view: TaskView; title: string; icon: LucideIcon }[] = [
  { view: "all", title: "All Tasks", icon: ListTodo },
  { view: "mine", title: "My Tasks", icon: UserRound },
  { view: "in-progress", title: "In Progress", icon: Timer },
  { view: "completed", title: "Completed", icon: CheckCircle2 },
  { view: "overdue", title: "Overdue", icon: AlertTriangle },
];

export function AppSidebar() {
  const { isMobile, setOpenMobile } = useSidebar();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const search = useSearch({ strict: false });
  const { data: tasks } = useSuspenseQuery(tasksQueryOptions);
  const today = toISODate(new Date());
  const stats = computeStats(tasks, today);
  const currentView = pathname === "/tasks" ? toView(search.view) : null;
  const close = () => {
    if (isMobile) setOpenMobile(false);
  };
  const counts: Record<TaskView, number> = {
    all: stats.total,
    mine: tasks.filter((t) => matchesView(t, "mine", today)).length,
    "in-progress": stats.inProgress,
    completed: stats.completed,
    overdue: stats.overdue,
  };

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-16 justify-center border-b border-sidebar-border px-3">
        <Link to="/dashboard" onClick={close} className="flex items-center gap-2.5 overflow-hidden">
          <LogoMark />
          <span className="truncate text-[17px] font-semibold tracking-tight text-foreground group-data-[collapsible=icon]:hidden">
            TaskFlow
          </span>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Overview</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={pathname === "/dashboard"} tooltip="Dashboard">
                  <Link to="/dashboard" onClick={close}>
                    <LayoutDashboard />
                    <span>Dashboard</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel>Tasks</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {TASK_VIEWS.map(({ view, title, icon: Icon }) => (
                <SidebarMenuItem key={view}>
                  <SidebarMenuButton asChild isActive={currentView === view} tooltip={title}>
                    <Link to="/tasks" search={view === "all" ? {} : { view }} onClick={close}>
                      <Icon />
                      <span>{title}</span>
                    </Link>
                  </SidebarMenuButton>
                  {counts[view] > 0 && (
                    <SidebarMenuBadge
                      className={
                        view === "overdue"
                          ? "rounded-full bg-destructive/10 text-destructive peer-data-[active=true]/menu-button:text-destructive"
                          : "text-muted-foreground"
                      }
                    >
                      {counts[view]}
                    </SidebarMenuBadge>
                  )}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup className="mt-auto">
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={pathname === "/settings"} tooltip="Settings">
                  <Link to="/settings" onClick={close}>
                    <Settings />
                    <span>Settings</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  );
}
