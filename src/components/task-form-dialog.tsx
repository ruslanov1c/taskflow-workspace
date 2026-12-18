import { useId, useState, type FormEvent, type KeyboardEvent } from "react";
import { Loader2, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useCreateTask, useUpdateTasks } from "@/lib/task-queries";
import {
  PRIORITIES,
  PRIORITY_LABELS,
  STATUSES,
  STATUS_LABELS,
  emptyTaskForm,
  formToRow,
  taskFormSchema,
  taskToForm,
  type Priority,
  type Status,
  type Task,
  type TaskFormValues,
} from "@/lib/tasks";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task: Task | null;
  categories: string[];
  assignees: string[];
}

export function TaskFormDialog({ open, onOpenChange, task, categories, assignees }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] gap-0 overflow-y-auto p-0 sm:max-w-2xl">
        {open && (
          <TaskForm
            key={task?.id ?? "new"}
            task={task}
            categories={categories}
            assignees={assignees}
            onDone={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

type Errors = Partial<Record<keyof TaskFormValues, string>>;

function TaskForm({
  task,
  categories,
  assignees,
  onDone,
}: Omit<Props, "open" | "onOpenChange"> & { onDone: () => void }) {
  const uid = useId();
  const [values, setValues] = useState<TaskFormValues>(task ? taskToForm(task) : emptyTaskForm);
  const [tagDraft, setTagDraft] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const create = useCreateTask();
  const update = useUpdateTasks();
  const saving = create.isPending || update.isPending;

  const set = <K extends keyof TaskFormValues>(key: K, value: TaskFormValues[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => {
      const { [key]: _removed, ...rest } = e;
      return rest;
    });
  };

  const withDraftTag = (tags: string[]) => {
    const t = tagDraft.trim().replace(/,+$/, "").trim();
    return t && !tags.some((x) => x.toLowerCase() === t.toLowerCase()) ? [...tags, t] : tags;
  };
  const commitTag = () => {
    set("tags", withDraftTag(values.tags));
    setTagDraft("");
  };
  const onTagKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      commitTag();
    } else if (e.key === "Backspace" && !tagDraft && values.tags.length > 0) {
      set("tags", values.tags.slice(0, -1));
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = taskFormSchema.safeParse({ ...values, tags: withDraftTag(values.tags) });
    if (!parsed.success) {
      const next: Errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof TaskFormValues | undefined;
        if (key && !next[key]) next[key] = issue.message;
      }
      setErrors(next);
      return;
    }
    if (task) {
      update.mutate(
        { ids: [task.id], patch: formToRow(parsed.data) },
        {
          onSuccess: () => {
            toast.success("Task updated");
            onDone();
          },
        },
      );
    } else {
      create.mutate(parsed.data, {
        onSuccess: () => {
          toast.success("Task created");
          onDone();
        },
      });
    }
  };

  const id = (name: string) => `${uid}-${name}`;
  const err = (key: keyof TaskFormValues) =>
    errors[key] ? (
      <p id={id(`${key}-error`)} role="alert" className="text-xs font-medium text-destructive">
        {errors[key]}
      </p>
    ) : null;
  const invalid = (key: keyof TaskFormValues) =>
    errors[key]
      ? { "aria-invalid": true as const, "aria-describedby": id(`${key}-error`) }
      : {};
  const invalidCls = (key: keyof TaskFormValues) =>
    errors[key] ? "border-destructive focus-visible:ring-destructive" : "";

  return (
    <form onSubmit={submit} noValidate>
      <DialogHeader className="border-b px-6 py-5 text-left">
        <DialogTitle>{task ? "Edit task" : "Create new task"}</DialogTitle>
        <DialogDescription>
          {task ? "Update the details of this task." : "Add the details now — you can change them any time."}
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-5 px-6 py-5 sm:grid-cols-2">
        <div className="grid gap-1.5 sm:col-span-2">
          <Label htmlFor={id("title")}>
            Task title <span className="text-destructive">*</span>
          </Label>
          <Input
            id={id("title")}
            autoFocus
            value={values.title}
            maxLength={200}
            placeholder="e.g. Prepare the quarterly report"
            onChange={(e) => set("title", e.target.value)}
            className={invalidCls("title")}
            {...invalid("title")}
          />
          {err("title")}
        </div>

        <div className="grid gap-1.5 sm:col-span-2">
          <Label htmlFor={id("description")}>Description</Label>
          <Textarea
            id={id("description")}
            rows={3}
            value={values.description}
            maxLength={5000}
            placeholder="Add more detail, links or notes"
            onChange={(e) => set("description", e.target.value)}
            className={invalidCls("description")}
            {...invalid("description")}
          />
          {err("description")}
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor={id("category")}>Category / Project</Label>
          <Input
            id={id("category")}
            list={id("categories")}
            value={values.category}
            maxLength={60}
            placeholder="e.g. Marketing"
            onChange={(e) => set("category", e.target.value)}
            {...invalid("category")}
          />
          <datalist id={id("categories")}>
            {categories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
          {err("category")}
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor={id("assignee")}>Assignee</Label>
          <Input
            id={id("assignee")}
            list={id("assignees")}
            value={values.assignee}
            maxLength={80}
            placeholder="Me"
            onChange={(e) => set("assignee", e.target.value)}
            {...invalid("assignee")}
          />
          <datalist id={id("assignees")}>
            {assignees.map((a) => (
              <option key={a} value={a} />
            ))}
          </datalist>
          {err("assignee") ?? (
            <p className="text-xs text-muted-foreground">Leave empty to assign it to yourself.</p>
          )}
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor={id("priority")}>Priority</Label>
          <Select value={values.priority} onValueChange={(v) => set("priority", v as Priority)}>
            <SelectTrigger id={id("priority")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PRIORITIES.map((p) => (
                <SelectItem key={p} value={p}>
                  {PRIORITY_LABELS[p]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor={id("status")}>Status</Label>
          <Select value={values.status} onValueChange={(v) => set("status", v as Status)}>
            <SelectTrigger id={id("status")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {STATUS_LABELS[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor={id("startDate")}>Start date</Label>
          <Input
            id={id("startDate")}
            type="date"
            value={values.startDate}
            onChange={(e) => set("startDate", e.target.value)}
            className={invalidCls("startDate")}
            {...invalid("startDate")}
          />
          {err("startDate")}
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor={id("dueDate")}>Due date</Label>
          <Input
            id={id("dueDate")}
            type="date"
            value={values.dueDate}
            min={values.startDate || undefined}
            onChange={(e) => set("dueDate", e.target.value)}
            className={invalidCls("dueDate")}
            {...invalid("dueDate")}
          />
          {err("dueDate")}
        </div>

        <div className="grid gap-1.5 sm:col-span-2">
          <Label htmlFor={id("tags")}>Tags</Label>
          <div
            className={`flex min-h-9 flex-wrap items-center gap-1.5 rounded-md border border-input bg-background px-2 py-1.5 shadow-xs focus-within:ring-1 focus-within:ring-ring ${invalidCls("tags")}`}
          >
            {values.tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 rounded-md bg-primary-soft px-2 py-0.5 text-xs font-medium text-primary-strong"
              >
                {tag}
                <button
                  type="button"
                  aria-label={`Remove tag ${tag}`}
                  onClick={() => set("tags", values.tags.filter((t) => t !== tag))}
                  className="rounded-sm opacity-70 transition-opacity hover:opacity-100"
                >
                  <X className="size-3" />
                </button>
              </span>
            ))}
            <input
              id={id("tags")}
              value={tagDraft}
              maxLength={30}
              onChange={(e) => setTagDraft(e.target.value)}
              onKeyDown={onTagKey}
              onBlur={commitTag}
              placeholder={values.tags.length === 0 ? "Type a tag and press Enter" : ""}
              className="min-w-24 flex-1 bg-transparent text-sm outline-hidden placeholder:text-muted-foreground"
              {...invalid("tags")}
            />
          </div>
          {err("tags")}
        </div>
      </div>

      <DialogFooter className="gap-2 border-t bg-muted/40 px-6 py-4">
        <Button type="button" variant="outline" onClick={onDone} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="animate-spin" />}
          {task ? "Save changes" : "Create task"}
        </Button>
      </DialogFooter>
    </form>
  );
}
