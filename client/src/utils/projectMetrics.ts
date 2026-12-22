import type { Project, Task } from "../types/models";

export type ProjectWithTaskCount = Project & {
  taskCount: number;
};

export const buildProjectWithTaskCount = (
  projects: Project[],
  tasks: Task[],
): ProjectWithTaskCount[] => {
  const taskCounts = new Map<string, number>();

  for (const task of tasks) {
    taskCounts.set(task.projectId, (taskCounts.get(task.projectId) ?? 0) + 1);
  }

  return projects.map((project) => ({
    ...project,
    taskCount: taskCounts.get(project._id) ?? 0,
  }));
};
