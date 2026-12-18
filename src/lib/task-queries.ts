import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { addDays } from "date-fns";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { formToRow, rowToTask, toISODate, type Task, type TaskFormValues } from "@/lib/tasks";

const PAGE = 1000;

async function fetchAllTasks(): Promise<Task[]> {
  const all: Task[] = [];
  for (;;) {
    const { data, error } = await supabase
      .from("tasks")
      .select("*")
      .order("created_at", { ascending: false })
      .order("id", { ascending: true })
      .range(all.length, all.length + PAGE - 1);
    if (error) throw new Error(error.message);
    all.push(...data.map(rowToTask));
    if (data.length === 0 || data.length < PAGE) break;
  }
  return all;
}

export const tasksQueryOptions = queryOptions({
  queryKey: ["tasks"],
  queryFn: fetchAllTasks,
  staleTime: 30_000,
});

export const profileQueryOptions = queryOptions({
  queryKey: ["profile"],
  queryFn: async () => {
    const { data, error } = await supabase.from("profiles").select("display_name").maybeSingle();
    if (error) throw new Error(error.message);
    return { displayName: data?.display_name ?? "" };
  },
  staleTime: 5 * 60_000,
});

const failed = (what: string) => () => {
  toast.error(`Couldn't ${what}`, { description: "Please check your connection and try again." });
};

export function useCreateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (values: TaskFormValues) => {
      const { data, error } = await supabase.from("tasks").insert(formToRow(values)).select().single();
      if (error) throw new Error(error.message);
      return rowToTask(data);
    },
    onSuccess: (task) => {
      qc.setQueryData(tasksQueryOptions.queryKey, (old) => [task, ...(old ?? [])]);
    },
    onError: failed("create the task"),
  });
}

export type TaskPatch = Partial<ReturnType<typeof formToRow>>;

export function useUpdateTasks() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ ids, patch }: { ids: string[]; patch: TaskPatch }) => {
      const { data, error } = await supabase.from("tasks").update(patch).in("id", ids).select();
      if (error) throw new Error(error.message);
      return data.map(rowToTask);
    },
    onSuccess: (updated) => {
      const byId = new Map(updated.map((t) => [t.id, t]));
      qc.setQueryData(tasksQueryOptions.queryKey, (old) =>
        (old ?? []).map((t) => byId.get(t.id) ?? t),
      );
    },
    onError: failed("save your changes"),
  });
}

export function useDeleteTasks() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (ids: string[]) => {
      const { error } = await supabase.from("tasks").delete().in("id", ids);
      if (error) throw new Error(error.message);
      return ids;
    },
    onSuccess: (ids) => {
      const gone = new Set(ids);
      qc.setQueryData(tasksQueryOptions.queryKey, (old) => (old ?? []).filter((t) => !gone.has(t.id)));
    },
    onError: failed("delete the task"),
  });
}

/** Example tasks a new person can add from the empty dashboard, dated around today. */
export function useAddSampleTasks() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const d = (n: number) => toISODate(addDays(new Date(), n));
      const rows = [
        { title: "Plan the week's priorities", category: "Planning", priority: "high", status: "completed", start_date: d(-4), due_date: d(-2), tags: ["weekly"] },
        { title: "Draft the product launch announcement", description: "First pass of the blog post and email copy.", category: "Marketing", priority: "urgent", status: "in_progress", start_date: d(-2), due_date: d(1), tags: ["launch", "writing"] },
        { title: "Review homepage design mockups", category: "Design", priority: "medium", status: "review", start_date: d(-1), due_date: d(2), assignee: "Dana Lee", tags: ["website"] },
        { title: "Fix sign-up form validation", description: "Email field accepts addresses without a domain.", category: "Engineering", priority: "high", status: "todo", due_date: d(-1), tags: ["bug"] },
        { title: "Prepare the monthly budget report", category: "Finance", priority: "medium", status: "todo", start_date: d(1), due_date: d(5), tags: ["report"] },
        { title: "Schedule customer interviews", category: "Research", priority: "low", status: "in_progress", due_date: d(7), assignee: "Sam Carter", tags: ["customers"] },
        { title: "Update the onboarding checklist", category: "Operations", priority: "low", status: "completed", start_date: d(-6), due_date: d(-3), tags: [] },
        { title: "Book a venue for the team offsite", category: "Operations", priority: "medium", status: "todo", due_date: d(12), tags: ["team"] },
      ];
      const { error } = await supabase.from("tasks").insert(rows);
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: tasksQueryOptions.queryKey });
      toast.success("Sample tasks added");
    },
    onError: failed("add the sample tasks"),
  });
}
