import { describe, expect, it } from "vitest";

import {
  computeStats,
  emptyTaskForm,
  filterTasks,
  isOverdue,
  taskFormSchema,
  type Task,
} from "@/lib/tasks";

const TODAY = "2026-12-18";
const task = (over: Partial<Task>): Task => ({
  id: crypto.randomUUID(),
  title: "Task",
  description: "",
  category: "",
  priority: "medium",
  status: "todo",
  startDate: null,
  dueDate: null,
  assignee: null,
  tags: [],
  completedAt: null,
  createdAt: "2026-12-01T00:00:00Z",
  ...over,
});

describe("overdue rule", () => {
  it("is overdue only when the due date has passed and the task is not completed", () => {
    expect(isOverdue(task({ dueDate: "2026-12-17" }), TODAY)).toBe(true);
    expect(isOverdue(task({ dueDate: TODAY }), TODAY)).toBe(false);
    expect(isOverdue(task({ dueDate: "2026-12-17", status: "completed" }), TODAY)).toBe(false);
    expect(isOverdue(task({}), TODAY)).toBe(false);
  });
});

describe("dashboard statistics", () => {
  it("counts total, pending, in progress and completed tasks", () => {
    const stats = computeStats(
      [
        task({ status: "todo" }),
        task({ status: "review", dueDate: "2026-12-01" }),
        task({ status: "in_progress" }),
        task({ status: "completed" }),
      ],
      TODAY,
    );
    expect(stats).toMatchObject({
      total: 4,
      pending: 2,
      inProgress: 1,
      completed: 1,
      overdue: 1,
      completionRate: 25,
    });
  });
});

describe("task form validation", () => {
  it("requires a title", () => {
    const result = taskFormSchema.safeParse({ ...emptyTaskForm, title: "   " });
    expect(result.success).toBe(false);
  });
  it("rejects a due date before the start date", () => {
    const result = taskFormSchema.safeParse({
      ...emptyTaskForm,
      title: "Plan",
      startDate: "2026-12-20",
      dueDate: "2026-12-19",
    });
    expect(result.success).toBe(false);
  });
  it("accepts a task with only a title", () => {
    expect(taskFormSchema.safeParse({ ...emptyTaskForm, title: "Plan" }).success).toBe(true);
  });
});

describe("task views", () => {
  it("My Tasks shows only tasks assigned to me", () => {
    const mine = task({ title: "mine" });
    const theirs = task({ title: "theirs", assignee: "Dana" });
    const out = filterTasks(
      [mine, theirs],
      { view: "mine", q: "", priority: "", status: "", category: "" },
      TODAY,
    );
    expect(out.map((t) => t.title)).toEqual(["mine"]);
  });
});
