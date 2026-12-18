import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { TaskFormDialog } from "@/components/task-form-dialog";
import { tasksQueryOptions, useDeleteTasks } from "@/lib/task-queries";
import type { Task } from "@/lib/tasks";

interface TaskActions {
  openCreate: () => void;
  openEdit: (task: Task) => void;
  requestDelete: (tasks: Task[], onDeleted?: () => void) => void;
}

const Ctx = createContext<TaskActions | null>(null);

export function useTaskActions(): TaskActions {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useTaskActions must be used inside TaskActionsProvider");
  return ctx;
}

export function TaskActionsProvider({ children }: { children: ReactNode }) {
  const { data: tasks } = useSuspenseQuery(tasksQueryOptions);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [pending, setPending] = useState<{ tasks: Task[]; onDeleted?: () => void } | null>(null);
  const del = useDeleteTasks();

  const categories = useMemo(
    () => [...new Set(tasks.map((t) => t.category).filter(Boolean))].sort(),
    [tasks],
  );
  const assignees = useMemo(
    () => [...new Set(tasks.flatMap((t) => (t.assignee ? [t.assignee] : [])))].sort(),
    [tasks],
  );

  const openCreate = useCallback(() => {
    setEditing(null);
    setFormOpen(true);
  }, []);
  const openEdit = useCallback((task: Task) => {
    setEditing(task);
    setFormOpen(true);
  }, []);
  const requestDelete = useCallback((list: Task[], onDeleted?: () => void) => {
    if (list.length > 0) setPending(onDeleted ? { tasks: list, onDeleted } : { tasks: list });
  }, []);
  const value = useMemo(
    () => ({ openCreate, openEdit, requestDelete }),
    [openCreate, openEdit, requestDelete],
  );

  const count = pending?.tasks.length ?? 0;
  const first = pending?.tasks[0];

  return (
    <Ctx.Provider value={value}>
      {children}
      <TaskFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        task={editing}
        categories={categories}
        assignees={assignees}
      />
      <AlertDialog open={pending !== null} onOpenChange={(o) => !o && !del.isPending && setPending(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{count > 1 ? `Delete ${count} tasks?` : "Delete this task?"}</AlertDialogTitle>
            <AlertDialogDescription>
              {count > 1
                ? "These tasks will be permanently removed. This can't be undone."
                : `"${first?.title ?? ""}" will be permanently removed. This can't be undone.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={del.isPending}>Cancel</AlertDialogCancel>
            <Button
              variant="destructive"
              disabled={del.isPending}
              onClick={() => {
                if (!pending) return;
                del.mutate(
                  pending.tasks.map((t) => t.id),
                  {
                    onSuccess: () => {
                      toast.success(count > 1 ? `${count} tasks deleted` : "Task deleted");
                      pending.onDeleted?.();
                      setPending(null);
                    },
                  },
                );
              }}
            >
              {del.isPending && <Loader2 className="animate-spin" />}
              Delete
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Ctx.Provider>
  );
}
