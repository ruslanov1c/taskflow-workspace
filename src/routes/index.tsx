import { useEffect } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight, BarChart3, CalendarClock, Filter, ListChecks } from "lucide-react";

import { Logo } from "@/components/logo";
import { PriorityBadge, StatusBadge } from "@/components/task-badges";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import type { Priority, Status } from "@/lib/tasks";

const DESCRIPTION =
  "TaskFlow is a clean, fast task manager. Create, organise, filter and track your daily tasks from one dashboard.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "TaskFlow — Task management that stays out of your way" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "TaskFlow — Task management that stays out of your way" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const FEATURES = [
  { icon: ListChecks, title: "Everything in one list", text: "Create, edit and complete tasks with priorities, statuses, categories and tags." },
  { icon: Filter, title: "Find anything fast", text: "Search and filter by status, priority or project, or jump straight to what's overdue." },
  { icon: BarChart3, title: "See your progress", text: "A dashboard shows totals, completion rate and where your open work sits." },
  { icon: CalendarClock, title: "Never miss a deadline", text: "Upcoming and overdue tasks are surfaced before they become a problem." },
];

const PREVIEW: { title: string; meta: string; priority: Priority; status: Status }[] = [
  { title: "Draft the product launch announcement", meta: "Marketing · Due tomorrow", priority: "urgent", status: "in_progress" },
  { title: "Review homepage design mockups", meta: "Design · Due Friday", priority: "medium", status: "review" },
  { title: "Prepare the monthly budget report", meta: "Finance · Due next week", priority: "high", status: "todo" },
  { title: "Plan the week's priorities", meta: "Planning · Done", priority: "low", status: "completed" },
];

function Landing() {
  const navigate = useNavigate();
  // People returning from an email link or provider sign-in land here: send them to their dashboard.
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/dashboard", replace: true });
    });
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (session && event === "SIGNED_IN") void navigate({ to: "/dashboard", replace: true });
    });
    return () => data.subscription.unsubscribe();
  }, [navigate]);

  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost">
            <Link to="/auth">Sign in</Link>
          </Button>
          <Button asChild className="hidden sm:inline-flex">
            <Link to="/auth">Get started</Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <section className="grid items-center gap-10 py-12 lg:grid-cols-2 lg:py-20">
          <div>
            <span className="inline-flex rounded-full bg-primary-soft px-3 py-1 text-xs font-medium text-primary-strong">
              Simple task management
            </span>
            <h1 className="mt-5 text-4xl font-semibold leading-[1.1] tracking-tight text-balance sm:text-5xl">
              Plan your day. Track your work. Finish what matters.
            </h1>
            <p className="mt-5 max-w-lg text-lg text-muted-foreground">{DESCRIPTION}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="shadow-pop">
                <Link to="/auth">
                  Get started free
                  <ArrowRight />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/auth">Sign in</Link>
              </Button>
            </div>
          </div>

          <div aria-hidden="true" className="rounded-2xl border bg-card p-2 shadow-pop">
            <div className="flex items-center justify-between border-b px-4 py-3">
              <span className="text-sm font-semibold">Today</span>
              <span className="text-xs text-muted-foreground">4 tasks</span>
            </div>
            <ul className="divide-y">
              {PREVIEW.map((t) => (
                <li key={t.title} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3.5">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{t.title}</span>
                    <span className="block truncate text-xs text-muted-foreground">{t.meta}</span>
                  </span>
                  <span className="flex items-center gap-2">
                    <PriorityBadge priority={t.priority} className="hidden sm:inline-flex" />
                    <StatusBadge status={t.status} />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-xl border bg-card p-5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-pop">
              <span className="flex size-10 items-center justify-center rounded-lg bg-primary-soft text-primary">
                <Icon className="size-5" />
              </span>
              <h2 className="mt-4 text-sm font-semibold">{title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{text}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="border-t py-6 text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()} TaskFlow
      </footer>
    </div>
  );
}
