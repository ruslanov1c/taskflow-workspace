import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { differenceInCalendarDays, format, parseISO, subDays } from "date-fns";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  CircleDashed,
  ClipboardList,
  ListTodo,
  Loader2,
  Plus,
  Sparkles,
  Timer,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";

import { useTaskActions } from "@/components/task-actions";
import { PRIORITY_DOT, PriorityBadge, StatusBadge } from "@/components/task-badges";
import { Button } from "@/components/ui/button";
import { useSessionUser } from "@/hooks/use-session-user";
import { tasksQueryOptions, useAddSampleTasks } from "@/lib/task-queries";
import {
  PRIORITIES,
  PRIORITY_LABELS,
  STATUSES,
  STATUS_LABELS,
  computeStats,
  isOverdue,
  toISODate,
  type Status,
  type Task,
} from "@/lib/tasks";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — TaskFlow" },
      { name: "description", content: "Your TaskFlow overview: task totals, progress, priorities and upcoming deadlines." },
      { property: "og:title", content: "Dashboard — TaskFlow" },
      { property: "og:description", content: "Your TaskFlow overview: task totals, progress, priorities and upcoming deadlines." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Dashboard,
});

const STATUS_FILL: Record<Status, string> = {
  todo: "var(--chart-1)",
  in_progress: "var(--chart-2)",
  review: "var(--chart-3)",
  completed: "var(--chart-4)",
};

function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return <section className={cn("rounded-xl border bg-card shadow-card", className)}>{children}</section>;
}

function CardHead({ title, hint, action }: { title: string; hint?: string; action?: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b px-5 py-4">
      <div className="min-w-0">
        <h3 className="truncate text-sm font-semibold">{title}</h3>
        {hint && <p className="truncate text-xs text-muted-foreground">{hint}</p>}
      </div>
      {action}
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  note,
  tone,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  note: string;
  tone: string;
}) {
  return (
    <div className="rounded-xl border bg-card p-5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-pop">
      <div className="flex items-start justify-between gap-3">
        <span className={cn("flex size-10 items-center justify-center rounded-lg", tone)}>
          <Icon className="size-5" />
        </span>
        <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium", tone)}>
          <TrendingUp className="size-3" />
          {note}
        </span>
      </div>
      <p className="mt-4 text-3xl font-semibold tracking-tight tabular-nums">{value}</p>
      <p className="mt-0.5 text-sm text-muted-foreground">{label}</p>
    </div>
  );
}

function dueLabel(due: string, today: string): string {
  const days = differenceInCalendarDays(parseISO(due), parseISO(today));
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  return `In ${days} days`;
}

function Dashboard() {
  const { data: tasks } = useSuspenseQuery(tasksQueryOptions);
  const user = useSessionUser();
  const { openCreate, openEdit } = useTaskActions();
  const samples = useAddSampleTasks();

  const now = new Date();
  const today = toISODate(now);
  const stats = computeStats(tasks, today);
  const weekAgo = subDays(now, 7).toISOString();
  const addedThisWeek = tasks.filter((t) => t.createdAt >= weekAgo).length;
  const share = (n: number) => `${stats.total === 0 ? 0 : Math.round((n / stats.total) * 100)}%`;

  const recent = [...tasks].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6);
  const upcoming = tasks
    .filter((t) => t.status !== "completed" && t.dueDate !== null && t.dueDate >= today)
    .sort((a, b) => (a.dueDate ?? "").localeCompare(b.dueDate ?? ""))
    .slice(0, 6);
  const byStatus = STATUSES.map((s) => ({
    status: s,
    count: tasks.filter((t) => t.status === s).length,
  }));
  const byPriority = PRIORITIES.map((p) => {
    const list = tasks.filter((t) => t.priority === p);
    return { priority: p, total: list.length, open: list.filter((t) => t.status !== "completed").length };
  }).reverse();
  const maxPriority = Math.max(1, ...byPriority.map((p) => p.total));
  const firstName = user.displayName.split(" ")[0] ?? user.displayName;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-xl font-semibold tracking-tight sm:text-2xl">
            Welcome back, {firstName}
          </h2>
          <p className="text-sm text-muted-foreground">
            {format(now, "EEEE, MMMM d")}
            {stats.overdue > 0 ? ` · ${stats.overdue} overdue` : ""}
          </p>
        </div>
        <Button onClick={openCreate} className="shadow-pop">
          <Plus />
          <span className="hidden sm:inline">Create New Task</span>
          <span className="sm:hidden">New</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={ListTodo} label="Total Tasks" value={stats.total} note={`+${addedThisWeek} this week`} tone="bg-primary-soft text-primary-strong" />
        <StatCard icon={CircleDashed} label="Pending Tasks" value={stats.pending} note={`${share(stats.pending)} of total`} tone="bg-warning/12 text-warning" />
        <StatCard icon={Timer} label="In Progress Tasks" value={stats.inProgress} note={`${share(stats.inProgress)} of total`} tone="bg-info/10 text-info" />
        <StatCard icon={CheckCircle2} label="Completed Tasks" value={stats.completed} note={`${share(stats.completed)} of total`} tone="bg-success/10 text-success" />
      </div>

      {tasks.length === 0 ? (
        <Card className="flex flex-col items-center px-6 py-16 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-primary-soft text-primary">
            <ClipboardList className="size-7" />
          </span>
          <h3 className="mt-4 text-lg font-semibold">Your workspace is ready</h3>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Create your first task, or add a few sample tasks to see how the dashboard works. You can delete them any time.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Button onClick={openCreate}>
              <Plus />
              Create New Task
            </Button>
            <Button variant="outline" onClick={() => samples.mutate()} disabled={samples.isPending}>
              {samples.isPending ? <Loader2 className="animate-spin" /> : <Sparkles />}
              Add sample tasks
            </Button>
          </div>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHead
                title="Recent Tasks"
                hint="The tasks you added most recently"
                action={
                  <Button asChild variant="ghost" size="sm" className="text-primary hover:text-primary">
                    <Link to="/tasks">
                      View all
                      <ArrowRight />
                    </Link>
                  </Button>
                }
              />
              <ul className="divide-y">
                {recent.map((t) => (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => openEdit(t)}
                      className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-3 text-left transition-colors hover:bg-accent/60"
                    >
                      <span className="min-w-0">
                        <span className={cn("block truncate text-sm font-medium", t.status === "completed" && "text-muted-foreground line-through")}>
                          {t.title}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {t.category || "No category"}
                          {t.dueDate ? ` · Due ${format(parseISO(t.dueDate), "MMM d")}` : ""}
                        </span>
                      </span>
                      <span className="flex items-center gap-2">
                        <PriorityBadge priority={t.priority} className="hidden sm:inline-flex" />
                        <StatusBadge status={t.status} />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </Card>

            <Card>
              <CardHead title="Completion Progress" hint="Share of all tasks by status" />
              <div className="p-5">
                <div className="relative mx-auto h-44 w-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={byStatus.filter((s) => s.count > 0)}
                        dataKey="count"
                        nameKey="status"
                        innerRadius={62}
                        outerRadius={84}
                        paddingAngle={3}
                        cornerRadius={5}
                        startAngle={90}
                        endAngle={-270}
                        stroke="none"
                        isAnimationActive={false}
                      >
                        {byStatus
                          .filter((s) => s.count > 0)
                          .map((s) => (
                            <Cell key={s.status} fill={STATUS_FILL[s.status]} />
                          ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-3xl font-semibold tracking-tight tabular-nums">{stats.completionRate}%</span>
                    <span className="text-xs text-muted-foreground">completed</span>
                  </div>
                </div>
                <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2">
                  {byStatus.map((s) => (
                    <li key={s.status} className="flex items-center justify-between gap-2 text-sm">
                      <span className="flex min-w-0 items-center gap-2 text-muted-foreground">
                        <span className="size-2.5 shrink-0 rounded-sm" style={{ backgroundColor: STATUS_FILL[s.status] }} />
                        <span className="truncate">{STATUS_LABELS[s.status]}</span>
                      </span>
                      <span className="font-medium tabular-nums">{s.count}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHead title="Tasks by Priority" hint="Open tasks out of all tasks at each level" />
              <ul className="space-y-4 p-5">
                {byPriority.map((p) => (
                  <li key={p.priority}>
                    <Link
                      to="/tasks"
                      search={{ priority: p.priority }}
                      className="group block rounded-md outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <div className="mb-1.5 flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2 font-medium group-hover:text-primary">
                          <span className={cn("size-2 rounded-full", PRIORITY_DOT[p.priority])} />
                          {PRIORITY_LABELS[p.priority]}
                        </span>
                        <span className="text-muted-foreground tabular-nums">
                          {p.open} open · {p.total} total
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-muted">
                        <div
                          className={cn("h-full rounded-full transition-all duration-500", PRIORITY_DOT[p.priority])}
                          style={{ width: `${(p.total / maxPriority) * 100}%` }}
                        />
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>

            <Card>
              <CardHead title="Upcoming Deadlines" hint="Open tasks due today or later" />
              {upcoming.length === 0 ? (
                <div className="flex flex-col items-center px-6 py-12 text-center">
                  <CalendarClock className="size-8 text-muted-foreground/60" />
                  <p className="mt-3 text-sm text-muted-foreground">No upcoming deadlines.</p>
                </div>
              ) : (
                <ul className="divide-y">
                  {upcoming.map((t: Task) => {
                    const due = t.dueDate ?? today;
                    const d = parseISO(due);
                    return (
                      <li key={t.id}>
                        <button
                          type="button"
                          onClick={() => openEdit(t)}
                          className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-5 py-3 text-left transition-colors hover:bg-accent/60"
                        >
                          <span className="flex size-11 flex-col items-center justify-center rounded-lg bg-primary-soft text-primary-strong">
                            <span className="text-[10px] font-semibold uppercase leading-none">{format(d, "MMM")}</span>
                            <span className="text-base font-semibold leading-tight tabular-nums">{format(d, "d")}</span>
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-medium">{t.title}</span>
                            <span className={cn("text-xs", due === today ? "font-medium text-warning" : "text-muted-foreground")}>
                              {dueLabel(due, today)}
                              {isOverdue(t, today) ? "" : t.category ? ` · ${t.category}` : ""}
                            </span>
                          </span>
                          <PriorityBadge priority={t.priority} />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
