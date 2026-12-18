import { useState } from "react";
import { format, parseISO } from "date-fns";
import { CalendarDays, Check, ChevronDown, Pencil, Trash2 } from "lucide-react";

import { useTaskActions } from "@/components/task-actions";
import {
  PRIORITY_DOT,
  PRIORITY_STYLES,
  STATUS_DOT,
  STATUS_STYLES,
} from "@/components/task-badges";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useUpdateTasks } from "@/lib/task-queries";
import {
  PRIORITIES,
  PRIORITY_LABELS,
  STATUSES,
  STATUS_LABELS,
  initials,
  isOverdue,
  toISODate,
  type Priority,
  type Status,
  type Task,
} from "@/lib/tasks";
import { cn } from "@/lib/utils";

const pill =
  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium outline-hidden transition-shadow hover:ring-2 hover:ring-border focus-visible:ring-2 focus-visible:ring-ring";

function StatusMenu({ task }: { task: Task }) {
  const update = useUpdateTasks();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Status: ${STATUS_LABELS[task.status]}. Change status`}
        className={cn(pill, STATUS_STYLES[task.status])}
      >
        <span className={cn("size-1.5 rounded-full", STATUS_DOT[task.status])} />
        {STATUS_LABELS[task.status]}
        <ChevronDown className="size-3 opacity-60" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {STATUSES.map((s: Status) => (
          <DropdownMenuItem
            key={s}
            onSelect={() => s !== task.status && update.mutate({ ids: [task.id], patch: { status: s } })}
          >
            <span className={cn("size-2 rounded-full", STATUS_DOT[s])} />
            {STATUS_LABELS[s]}
            {s === task.status && <Check className="ml-auto" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function PriorityMenu({ task }: { task: Task }) {
  const update = useUpdateTasks();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Priority: ${PRIORITY_LABELS[task.priority]}. Change priority`}
        className={cn(pill, PRIORITY_STYLES[task.priority])}
      >
        <span className={cn("size-1.5 rounded-full", PRIORITY_DOT[task.priority])} />
        {PRIORITY_LABELS[task.priority]}
        <ChevronDown className="size-3 opacity-60" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {PRIORITIES.map((p: Priority) => (
          <DropdownMenuItem
            key={p}
            onSelect={() =>
              p !== task.priority && update.mutate({ ids: [task.id], patch: { priority: p } })
            }
          >
            <span className={cn("size-2 rounded-full", PRIORITY_DOT[p])} />
            {PRIORITY_LABELS[p]}
            {p === task.priority && <Check className="ml-auto" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function DueDateCell({ task, today }: { task: Task; today: string }) {
  const update = useUpdateTasks();
  const [open, setOpen] = useState(false);
  const late = isOverdue(task, today);
  const start = task.startDate ? parseISO(task.startDate) : null;
  const save = (due: string | null) => {
    setOpen(false);
    if (due !== task.dueDate) update.mutate({ ids: [task.id], patch: { due_date: due } });
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        aria-label={task.dueDate ? "Change due date" : "Set due date"}
        className={cn(
          "inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-1.5 py-1 text-sm outline-hidden transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
          late ? "font-medium text-destructive" : task.dueDate ? "text-foreground" : "text-muted-foreground",
        )}
      >
        <CalendarDays className="size-3.5 opacity-70" />
        {task.dueDate ? format(parseISO(task.dueDate), "MMM d, yyyy") : "No date"}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          mode="single"
          {...(task.dueDate ? { selected: parseISO(task.dueDate), defaultMonth: parseISO(task.dueDate) } : {})}
          {...(start ? { disabled: { before: start } } : {})}
          onSelect={(d) => d && save(toISODate(d))}
        />
        {task.dueDate && (
          <div className="border-t p-2">
            <Button variant="ghost" size="sm" className="w-full" onClick={() => save(null)}>
              Remove due date
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

function Assignee({ task, me }: { task: Task; me: string }) {
  const name = task.assignee ?? me;
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <Avatar className="size-6 shrink-0">
        <AvatarFallback
          className={cn(
            "text-[10px] font-semibold",
            task.assignee === null ? "bg-primary-soft text-primary-strong" : "bg-muted text-muted-foreground",
          )}
        >
          {initials(name)}
        </AvatarFallback>
      </Avatar>
      <span className="truncate text-sm">{task.assignee ?? "You"}</span>
    </span>
  );
}

function RowActions({ task }: { task: Task }) {
  const { openEdit, requestDelete } = useTaskActions();
  return (
    <div className="flex items-center justify-end gap-0.5">
      <Button
        variant="ghost"
        size="icon"
        className="size-8 text-muted-foreground hover:text-foreground"
        aria-label={`Edit ${task.title}`}
        onClick={() => openEdit(task)}
      >
        <Pencil />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="size-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
        aria-label={`Delete ${task.title}`}
        onClick={() => requestDelete([task])}
      >
        <Trash2 />
      </Button>
    </div>
  );
}

function TitleCell({ task }: { task: Task }) {
  const { openEdit } = useTaskActions();
  const done = task.status === "completed";
  return (
    <div className="min-w-0">
      <button
        type="button"
        onClick={() => openEdit(task)}
        className={cn(
          "block max-w-full truncate text-left text-sm font-medium outline-hidden transition-colors hover:text-primary focus-visible:underline",
          done && "text-muted-foreground line-through",
        )}
      >
        {task.title}
      </button>
      {(task.description || task.tags.length > 0) && (
        <div className="mt-0.5 flex min-w-0 items-center gap-1.5">
          {task.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="shrink-0 rounded bg-muted px-1.5 py-px text-[11px] font-medium text-muted-foreground"
            >
              #{tag}
            </span>
          ))}
          {task.description && (
            <span className="truncate text-xs text-muted-foreground">{task.description}</span>
          )}
        </div>
      )}
    </div>
  );
}

interface Props {
  tasks: Task[];
  today: string;
  me: string;
  selected: Set<string>;
  onToggle: (id: string) => void;
  onToggleAll: (checked: boolean) => void;
}

export function TaskTable({ tasks, today, me, selected, onToggle, onToggleAll }: Props) {
  const allSelected = tasks.length > 0 && tasks.every((t) => selected.has(t.id));
  const someSelected = tasks.some((t) => selected.has(t.id));
  return (
    <>
      {/* Desktop and tablet: table */}
      <div className="hidden md:block">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-10 pl-4">
                <Checkbox
                  aria-label="Select all tasks"
                  checked={allSelected ? true : someSelected ? "indeterminate" : false}
                  onCheckedChange={(c) => onToggleAll(c === true)}
                />
              </TableHead>
              <TableHead>Task Title</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Priority</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Due Date</TableHead>
              <TableHead>Assignee</TableHead>
              <TableHead className="pr-4 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {tasks.map((task) => (
              <TableRow
                key={task.id}
                data-state={selected.has(task.id) ? "selected" : undefined}
                className="group"
              >
                <TableCell className="pl-4">
                  <Checkbox
                    aria-label={`Select ${task.title}`}
                    checked={selected.has(task.id)}
                    onCheckedChange={() => onToggle(task.id)}
                  />
                </TableCell>
                <TableCell className="max-w-[22rem]">
                  <TitleCell task={task} />
                </TableCell>
                <TableCell>
                  {task.category ? (
                    <span className="whitespace-nowrap rounded-md border bg-card px-2 py-0.5 text-xs font-medium text-secondary-foreground">
                      {task.category}
                    </span>
                  ) : (
                    <span className="text-sm text-muted-foreground">—</span>
                  )}
                </TableCell>
                <TableCell>
                  <PriorityMenu task={task} />
                </TableCell>
                <TableCell>
                  <StatusMenu task={task} />
                </TableCell>
                <TableCell>
                  <DueDateCell task={task} today={today} />
                </TableCell>
                <TableCell className="max-w-[10rem]">
                  <Assignee task={task} me={me} />
                </TableCell>
                <TableCell className="pr-4">
                  <RowActions task={task} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Phones: stacked cards */}
      <ul className="divide-y md:hidden">
        {tasks.map((task) => (
          <li key={task.id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 p-4">
            <Checkbox
              className="mt-0.5"
              aria-label={`Select ${task.title}`}
              checked={selected.has(task.id)}
              onCheckedChange={() => onToggle(task.id)}
            />
            <div className="min-w-0 space-y-2.5">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                <TitleCell task={task} />
                <RowActions task={task} />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusMenu task={task} />
                <PriorityMenu task={task} />
                {task.category && (
                  <span className="rounded-md border bg-card px-2 py-0.5 text-xs font-medium text-secondary-foreground">
                    {task.category}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <DueDateCell task={task} today={today} />
                <Assignee task={task} me={me} />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
