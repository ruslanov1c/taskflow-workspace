import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useRouterState, useSearch } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { Bell, ChevronRight, LogOut, Search, Settings, X } from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { useTaskActions } from "@/components/task-actions";
import { useSessionUser } from "@/hooks/use-session-user";
import { supabase } from "@/integrations/supabase/client";
import { tasksQueryOptions } from "@/lib/task-queries";
import { VIEW_LABELS, initials, isOverdue, toISODate, toView } from "@/lib/tasks";
import { addDays } from "date-fns";

function usePageTitle() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const search = useSearch({ strict: false });
  if (pathname === "/tasks") return VIEW_LABELS[toView(search.view)];
  if (pathname === "/settings") return "Settings";
  return "Dashboard";
}

function SearchBox({ className, autoFocus }: { className?: string; autoFocus?: boolean }) {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const search = useSearch({ strict: false });
  const onTasks = pathname === "/tasks";
  const urlQ = onTasks ? (search.q ?? "") : "";
  const [value, setValue] = useState(urlQ);
  useEffect(() => setValue(urlQ), [urlQ]);

  const go = (q: string, replace: boolean) => {
    const { q: _old, ...rest } = onTasks ? search : {};
    void navigate({ to: "/tasks", search: q ? { ...rest, q } : rest, replace });
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    go(value.trim(), false);
  };

  return (
    <form onSubmit={submit} role="search" className={className}>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          aria-label="Search tasks"
          placeholder="Search tasks…"
          autoFocus={autoFocus}
          value={value}
          maxLength={100}
          onChange={(e) => {
            setValue(e.target.value);
            // On the task list the results follow each keystroke; elsewhere Enter opens the list.
            if (onTasks) go(e.target.value, true);
          }}
          className="h-9 border-transparent bg-muted pl-9 shadow-none transition-colors focus-visible:border-input focus-visible:bg-card"
        />
      </div>
    </form>
  );
}

function Notifications() {
  const { data: tasks } = useSuspenseQuery(tasksQueryOptions);
  const { openEdit } = useTaskActions();
  const [open, setOpen] = useState(false);
  const today = toISODate(new Date());
  const soon = toISODate(addDays(new Date(), 2));
  const items = tasks
    .filter((t) => t.status !== "completed" && t.dueDate !== null && t.dueDate <= soon)
    .sort((a, b) => (a.dueDate ?? "").localeCompare(b.dueDate ?? ""))
    .slice(0, 8);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label="Notifications">
          <Bell />
          {items.length > 0 && (
            <span className="absolute right-2 top-2 size-2 rounded-full bg-destructive ring-2 ring-card" />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="border-b px-4 py-3">
          <p className="text-sm font-semibold">Notifications</p>
          <p className="text-xs text-muted-foreground">Overdue tasks and tasks due in the next 2 days</p>
        </div>
        {items.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">You're all caught up.</p>
        ) : (
          <ul className="max-h-80 overflow-y-auto py-1">
            {items.map((t) => {
              const late = isOverdue(t, today);
              return (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      openEdit(t);
                    }}
                    className="flex w-full items-start gap-3 px-4 py-2.5 text-left transition-colors hover:bg-accent"
                  >
                    <span
                      className={`mt-1.5 size-2 shrink-0 rounded-full ${late ? "bg-destructive" : "bg-warning"}`}
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{t.title}</span>
                      <span className={`text-xs ${late ? "text-destructive" : "text-muted-foreground"}`}>
                        {late ? "Overdue since " : t.dueDate === today ? "Due today, " : "Due "}
                        {t.dueDate ? format(parseISO(t.dueDate), "MMM d") : ""}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}

function UserMenu() {
  const user = useSessionUser();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error("Couldn't sign out. Please try again.");
      return;
    }
    qc.clear();
    await navigate({ to: "/auth" });
  };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Account menu"
          className="rounded-full outline-hidden ring-offset-2 ring-offset-card transition-shadow hover:ring-2 hover:ring-primary/30 focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Avatar className="size-9">
            <AvatarFallback className="bg-primary text-xs font-semibold text-primary-foreground">
              {initials(user.displayName)}
            </AvatarFallback>
          </Avatar>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="font-normal">
          <p className="truncate text-sm font-semibold">{user.displayName}</p>
          <p className="truncate text-xs text-muted-foreground">{user.email}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/settings">
            <Settings />
            Settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void signOut()}>
          <LogOut />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function TopBar() {
  const title = usePageTitle();
  const [mobileSearch, setMobileSearch] = useState(false);
  return (
    <header className="sticky top-0 z-20 border-b bg-card/90 backdrop-blur-md">
      <div className="flex h-16 items-center gap-3 px-4 md:px-6">
        <SidebarTrigger className="shrink-0 text-muted-foreground" />
        <div className="min-w-0 flex-1 md:flex-none">
          <nav aria-label="Breadcrumb" className="hidden items-center gap-1 text-xs text-muted-foreground sm:flex">
            <Link to="/dashboard" className="transition-colors hover:text-foreground">
              TaskFlow
            </Link>
            <ChevronRight className="size-3" />
            <span className="truncate text-foreground">{title}</span>
          </nav>
          <h1 className="truncate text-base font-semibold leading-tight tracking-tight">{title}</h1>
        </div>
        <SearchBox className="mx-auto hidden w-full max-w-md md:block" />
        <div className="flex shrink-0 items-center gap-1.5">
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label={mobileSearch ? "Close search" : "Search"}
            onClick={() => setMobileSearch((v) => !v)}
          >
            {mobileSearch ? <X /> : <Search />}
          </Button>
          <Notifications />
          <UserMenu />
        </div>
      </div>
      {mobileSearch && <SearchBox autoFocus className="border-t px-4 py-2 md:hidden" />}
    </header>
  );
}
