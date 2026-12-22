import { describe, expect, it } from "vitest";
import type { Project, Task } from "../types/models";
import { buildProjectWithTaskCount } from "./projectMetrics";

const makeProject = (_id: string): Project => ({
  _id,
  organizationId: "org-1",
  name: `Project ${_id}`,
  description: "",
  createdBy: "user-1",
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
});

const makeTask = (_id: string, projectId: string): Task => ({
  _id,
  organizationId: "org-1",
  projectId,
  title: `Task ${_id}`,
  description: "",
  status: "todo",
  priority: "medium",
  assignedTo: null,
  dueDate: null,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
});

describe("buildProjectWithTaskCount", () => {
  it("counts tasks for each project", () => {
    const projects = [makeProject("p1"), makeProject("p2"), makeProject("p3")];

    const tasks = [
      makeTask("t1", "p1"),
      makeTask("t2", "p1"),
      makeTask("t3", "p2"),
      makeTask("t4", "unknown"),
    ];

    const result = buildProjectWithTaskCount(projects, tasks);

    expect(result.map((project) => project.taskCount)).toEqual([2, 1, 0]);
  });

  it("returns zero when no tasks exist", () => {
    expect(buildProjectWithTaskCount([makeProject("p1")], [])).toEqual([
      { ...makeProject("p1"), taskCount: 0 },
    ]);
  });

  it("handles an empty project list", () => {
    expect(buildProjectWithTaskCount([], [])).toEqual([]);
  });

  it("preserves the original project without mutation", () => {
    const project = makeProject("p1");
    const original = { ...project };

    const result = buildProjectWithTaskCount([project], [makeTask("t1", "p1")]);

    expect(project).toEqual(original);
    expect(result[0]).not.toBe(project);
    expect(result[0]).toEqual({
      ...original,
      taskCount: 1,
    });
  });
});
