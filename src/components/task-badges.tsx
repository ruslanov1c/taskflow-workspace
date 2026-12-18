import { cn } from "@/lib/utils";
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  type Priority,
  type Status,
} from "@/lib/tasks";

export const PRIORITY_STYLES: Record<Priority, string> = {
  low: "bg-muted text-muted-foreground",
  medium: "bg-info/10 text-info",
  high: "bg-warning/12 text-warning",
  urgent: "bg-destructive/10 text-destructive",
};
export const STATUS_STYLES: Record<Status, string> = {
  todo: "bg-muted text-muted-foreground",
  in_progress: "bg-info/10 text-info",
  review: "bg-violet/10 text-violet",
  completed: "bg-success/10 text-success",
};
export const STATUS_DOT: Record<Status, string> = {
  todo: "bg-muted-foreground/60",
  in_progress: "bg-info",
  review: "bg-violet",
  completed: "bg-success",
};
export const PRIORITY_DOT: Record<Priority, string> = {
  low: "bg-muted-foreground/60",
  medium: "bg-info",
  high: "bg-warning",
  urgent: "bg-destructive",
};

const base =
  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium";

export function PriorityBadge({ priority, className }: { priority: Priority; className?: string }) {
  return (
    <span className={cn(base, PRIORITY_STYLES[priority], className)}>
      <span className={cn("size-1.5 rounded-full", PRIORITY_DOT[priority])} />
      {PRIORITY_LABELS[priority]}
    </span>
  );
}

export function StatusBadge({ status, className }: { status: Status; className?: string }) {
  return (
    <span className={cn(base, STATUS_STYLES[status], className)}>
      <span className={cn("size-1.5 rounded-full", STATUS_DOT[status])} />
      {STATUS_LABELS[status]}
    </span>
  );
}
