import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { CheckCircle2, ClipboardList, Plus, SearchX, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";

import { useTaskActions } from "@/components/task-actions";
import { TaskTable } from "@/components/task-table";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useSessionUser } from "@/hooks/use-session-user";
import { tasksQueryOptions, useUpdateTasks } from "@/lib/task-queries";
import {
  PRIORITIES,
  PRIORITY_LABELS,
  SORTS,
  SORT_LABELS,
  STATUSES,
  STATUS_LABELS,
  VIEWS,
  VIEW_LABELS,
  filterTasks,
  sortTasks,
  toISODate,
  toSort,
  toView,
} from "@/lib/tasks";
import { cn } from "@/lib/utils";

const searchSchema = z.object({
  view: z.string().optional(),
  q: z.string().optional(),
  priority: z.string().optional(),
  status: z.string().optional(),
  category: z.string().optional(),
  sort: z.string().optional(),
});
type Search = z.infer<typeof searchSchema>;

export const Route = createFileRoute("/_authenticated/tasks")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Tasks — TaskFlow" },
      { name: "description", content: "View, filter and manage all of your tasks in TaskFlow." },
      { property: "og:title", content: "Tasks — TaskFlow" },
      { property: "og:description", content: "View, filter and manage all of your tasks in TaskFlow." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: TasksPage,
});

const ALL = "all";

function FilterSelect({
  label,
  value,
  onChange,
  options,
  allLabel,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  allLabel?: string;
}) {
  return (
    <Select value={value || ALL} onValueChange={(v) => onChange(v === ALL ? "" : v)}>
      <SelectTrigger aria-label={label} className="h-9 w-full bg-card sm:w-40">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {allLabel && <SelectItem value={ALL}>{allLabel}</SelectItem>}
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function TasksPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: tasks } = useSuspenseQuery(tasksQueryOptions);
  const user = useSessionUser();
  const { openCreate, requestDelete } = useTaskActions();
  const update = useUpdateTasks();
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const today = toISODate(new Date());
  const view = toView(search.view);
  const sort = toSort(search.sort);
  const filters = {
    view,
    q: search.q ?? "",
    priority: search.priority ?? "",
    status: search.status ?? "",
    category: search.category ?? "",
  };
  const categories = useMemo(
    () => [...new Set(tasks.map((t) => t.category).filter(Boolean))].sort(),
    [tasks],
  );
  const visible = sortTasks(filterTasks(tasks, filters, today), sort);
  const selectedTasks = visible.filter((t) => selected.has(t.id));
  const hasFilters = Boolean(filters.q || filters.priority || filters.status || filters.category);

  const patchSearch = (patch: Search) => {
    void navigate({
      to: ".",
      replace: true,
      search: (prev) => {
        const next: Record<string, string> = {};
        for (const [k, v] of Object.entries({ ...prev, ...patch })) {
          if (v && !(k === "view" && v === "all") && !(k === "sort" && v === "newest")) next[k] = v;
        }
        return next;
      },
    });
  };

  const toggle = (id: string) =>
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const toggleAll = (checked: boolean) =>
    setSelected(checked ? new Set(visible.map((t) => t.id)) : new Set());

  const completeSelected = () => {
    const ids = selectedTasks.filter((t) => t.status !== "completed").map((t) => t.id);
    if (ids.length === 0) {
      setSelected(new Set());
      return;
    }
    update.mutate(
      { ids, patch: { status: "completed" } },
      {
        onSuccess: () => {
          toast.success(ids.length === 1 ? "Task marked as completed" : `${ids.length} tasks marked as completed`);
          setSelected(new Set());
        },
      },
    );
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-xl font-semibold tracking-tight">{VIEW_LABELS[view]}</h2>
          <p className="text-sm text-muted-foreground">
            {visible.length} {visible.length === 1 ? "task" : "tasks"}
            {hasFilters ? " match your filters" : ""}
          </p>
        </div>
        <Button onClick={openCreate} className="shadow-pop">
          <Plus />
          <span className="hidden sm:inline">Create New Task</span>
          <span className="sm:hidden">New</span>
        </Button>
      </div>

      <div className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
        <div role="tablist" aria-label="Task views" className="inline-flex gap-1 rounded-lg bg-muted p-1">
          {VIEWS.map((v) => (
            <button
              key={v}
              role="tab"
              type="button"
              aria-selected={view === v}
              onClick={() => {
                setSelected(new Set());
                patchSearch({ view: v });
              }}
              className={cn(
                "whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium outline-hidden transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                view === v
                  ? "bg-card text-foreground shadow-card"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {VIEW_LABELS[v]}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
        <FilterSelect
          label="Filter by priority"
          allLabel="All priorities"
          value={filters.priority}
          onChange={(v) => patchSearch({ priority: v })}
          options={PRIORITIES.map((p) => ({ value: p, label: PRIORITY_LABELS[p] }))}
        />
        <FilterSelect
          label="Filter by status"
          allLabel="All statuses"
          value={filters.status}
          onChange={(v) => patchSearch({ status: v })}
          options={STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] }))}
        />
        <FilterSelect
          label="Filter by category"
          allLabel="All categories"
          value={categories.includes(filters.category) ? filters.category : ""}
          onChange={(v) => patchSearch({ category: v })}
          options={categories.map((c) => ({ value: c, label: c }))}
        />
        <FilterSelect
          label="Sort tasks"
          value={sort}
          onChange={(v) => patchSearch({ sort: v })}
          options={SORTS.map((s) => ({ value: s, label: SORT_LABELS[s] }))}
        />
        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            className="col-span-2 text-muted-foreground sm:col-span-1"
            onClick={() => patchSearch({ q: "", priority: "", status: "", category: "" })}
          >
            <X />
            Clear filters
          </Button>
        )}
      </div>

      {selectedTasks.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/20 bg-primary-soft px-4 py-2.5">
          <p className="text-sm font-medium text-primary-strong">{selectedTasks.length} selected</p>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={completeSelected} disabled={update.isPending}>
              <CheckCircle2 />
              Mark completed
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={() => requestDelete(selectedTasks, () => setSelected(new Set()))}
            >
              <Trash2 />
              Delete
            </Button>
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border bg-card shadow-card">
        {visible.length > 0 ? (
          <TaskTable
            tasks={visible}
            today={today}
            me={user.displayName}
            selected={selected}
            onToggle={toggle}
            onToggleAll={toggleAll}
          />
        ) : (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
              {tasks.length === 0 ? <ClipboardList className="size-6" /> : <SearchX className="size-6" />}
            </span>
            <h3 className="mt-4 text-base font-semibold">
              {tasks.length === 0 ? "No tasks yet" : "No tasks here"}
            </h3>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              {tasks.length === 0
                ? "Create your first task to start organising your work."
                : hasFilters
                  ? "Nothing matches your search and filters. Try changing or clearing them."
                  : `You have no tasks in ${VIEW_LABELS[view]} right now.`}
            </p>
            <Button className="mt-5" onClick={openCreate}>
              <Plus />
              Create New Task
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
