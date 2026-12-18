import { format } from "date-fns";
import { z } from "zod";

import type { Database } from "@/integrations/supabase/types";

export const PRIORITIES = ["low", "medium", "high", "urgent"] as const;
export const STATUSES = ["todo", "in_progress", "review", "completed"] as const;
export type Priority = (typeof PRIORITIES)[number];
export type Status = (typeof STATUSES)[number];

export const PRIORITY_LABELS: Record<Priority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  urgent: "Urgent",
};
export const STATUS_LABELS: Record<Status, string> = {
  todo: "To Do",
  in_progress: "In Progress",
  review: "Review",
  completed: "Completed",
};
const PRIORITY_RANK: Record<Priority, number> = { urgent: 0, high: 1, medium: 2, low: 3 };

type TaskRow = Database["public"]["Tables"]["tasks"]["Row"];

export interface Task {
  id: string;
  title: string;
  description: string;
  category: string;
  priority: Priority;
  status: Status;
  startDate: string | null;
  dueDate: string | null;
  /** null means the task belongs to the signed-in person. */
  assignee: string | null;
  tags: string[];
  completedAt: string | null;
  createdAt: string;
}

const isPriority = (v: string): v is Priority => (PRIORITIES as readonly string[]).includes(v);
const isStatus = (v: string): v is Status => (STATUSES as readonly string[]).includes(v);

export function rowToTask(row: TaskRow): Task {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    priority: isPriority(row.priority) ? row.priority : "medium",
    status: isStatus(row.status) ? row.status : "todo",
    startDate: row.start_date,
    dueDate: row.due_date,
    assignee: row.assignee,
    tags: row.tags,
    completedAt: row.completed_at,
    createdAt: row.created_at,
  };
}

const dateField = z
  .string()
  .regex(/^(\d{4}-\d{2}-\d{2})?$/, "Enter a valid date");

export const taskFormSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Task title is required")
      .max(200, "Title must be 200 characters or fewer"),
    description: z.string().trim().max(5000, "Description must be 5,000 characters or fewer"),
    category: z.string().trim().max(60, "Category must be 60 characters or fewer"),
    priority: z.enum(PRIORITIES),
    status: z.enum(STATUSES),
    startDate: dateField,
    dueDate: dateField,
    assignee: z.string().trim().max(80, "Assignee must be 80 characters or fewer"),
    tags: z
      .array(z.string().trim().min(1).max(30, "Each tag must be 30 characters or fewer"))
      .max(10, "Use up to 10 tags"),
  })
  .refine((v) => !v.startDate || !v.dueDate || v.dueDate >= v.startDate, {
    path: ["dueDate"],
    message: "Due date can't be before the start date",
  });

export type TaskFormValues = z.infer<typeof taskFormSchema>;

export const emptyTaskForm: TaskFormValues = {
  title: "",
  description: "",
  category: "",
  priority: "medium",
  status: "todo",
  startDate: "",
  dueDate: "",
  assignee: "",
  tags: [],
};

export function taskToForm(task: Task): TaskFormValues {
  return {
    title: task.title,
    description: task.description,
    category: task.category,
    priority: task.priority,
    status: task.status,
    startDate: task.startDate ?? "",
    dueDate: task.dueDate ?? "",
    assignee: task.assignee ?? "",
    tags: task.tags,
  };
}

export function formToRow(values: TaskFormValues) {
  return {
    title: values.title,
    description: values.description,
    category: values.category,
    priority: values.priority,
    status: values.status,
    start_date: values.startDate || null,
    due_date: values.dueDate || null,
    assignee: values.assignee || null,
    tags: values.tags,
  };
}

/** Local calendar day as yyyy-MM-dd; date-only strings compare correctly as text. */
export const toISODate = (d: Date) => format(d, "yyyy-MM-dd");

export function isOverdue(task: Pick<Task, "dueDate" | "status">, today: string): boolean {
  return task.status !== "completed" && task.dueDate !== null && task.dueDate < today;
}

export interface TaskStats {
  total: number;
  pending: number;
  inProgress: number;
  completed: number;
  overdue: number;
  completionRate: number;
}

/** Pending = not started or waiting for review. */
export function computeStats(tasks: Task[], today: string): TaskStats {
  let pending = 0;
  let inProgress = 0;
  let completed = 0;
  let overdue = 0;
  for (const t of tasks) {
    if (t.status === "completed") completed += 1;
    else if (t.status === "in_progress") inProgress += 1;
    else pending += 1;
    if (isOverdue(t, today)) overdue += 1;
  }
  const total = tasks.length;
  return {
    total,
    pending,
    inProgress,
    completed,
    overdue,
    completionRate: total === 0 ? 0 : Math.round((completed / total) * 100),
  };
}

export const VIEWS = ["all", "mine", "in-progress", "completed", "overdue"] as const;
export type TaskView = (typeof VIEWS)[number];
export const VIEW_LABELS: Record<TaskView, string> = {
  all: "All Tasks",
  mine: "My Tasks",
  "in-progress": "In Progress",
  completed: "Completed",
  overdue: "Overdue",
};
export const toView = (v: string | undefined): TaskView =>
  (VIEWS as readonly string[]).includes(v ?? "") ? (v as TaskView) : "all";

export function matchesView(task: Task, view: TaskView, today: string): boolean {
  switch (view) {
    case "mine":
      return task.assignee === null;
    case "in-progress":
      return task.status === "in_progress";
    case "completed":
      return task.status === "completed";
    case "overdue":
      return isOverdue(task, today);
    default:
      return true;
  }
}

export interface TaskFilters {
  view: TaskView;
  q: string;
  priority: string;
  status: string;
  category: string;
}

export function filterTasks(tasks: Task[], f: TaskFilters, today: string): Task[] {
  const q = f.q.trim().toLowerCase();
  return tasks.filter((t) => {
    if (!matchesView(t, f.view, today)) return false;
    if (f.priority && t.priority !== f.priority) return false;
    if (f.status && t.status !== f.status) return false;
    if (f.category && t.category !== f.category) return false;
    if (!q) return true;
    return [t.title, t.description, t.category, t.assignee ?? "", ...t.tags].some((s) =>
      s.toLowerCase().includes(q),
    );
  });
}

export const SORTS = ["newest", "due", "priority", "title"] as const;
export type TaskSort = (typeof SORTS)[number];
export const SORT_LABELS: Record<TaskSort, string> = {
  newest: "Newest first",
  due: "Due date",
  priority: "Priority",
  title: "Title A–Z",
};
export const toSort = (v: string | undefined): TaskSort =>
  (SORTS as readonly string[]).includes(v ?? "") ? (v as TaskSort) : "newest";

export function sortTasks(tasks: Task[], sort: TaskSort): Task[] {
  const copy = [...tasks];
  switch (sort) {
    case "due":
      // Tasks without a due date go last.
      return copy.sort((a, b) => (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999"));
    case "priority":
      return copy.sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);
    case "title":
      return copy.sort((a, b) => a.title.localeCompare(b.title));
    default:
      return copy.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "";
  const second = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : (parts[0]?.[1] ?? "");
  return (first + second).toUpperCase() || "?";
}
