import { Task, TaskEnergy, priorityWeight } from "../tasks/Task";

export interface TimeFitOptions {
  minutes: number;
  energy?: TaskEnergy;
  context?: string;
}

export interface TimeFitResult {
  singleTasks: Task[];
  combination: Task[];
  totalMinutes: number;
}

export class TimeCombinationSolver {
  static solve(tasks: Task[], options: TimeFitOptions): TimeFitResult {
    const candidates = tasks
      .filter((task) => task.duration <= options.minutes)
      .filter((task) => energyFits(task.energy, options.energy))
      .filter((task) => contextFits(task.context, options.context))
      .sort((a, b) => a.duration - b.duration);

    const combination = bestCombination(candidates, options.minutes);
    return {
      singleTasks: candidates,
      combination,
      totalMinutes: combination.reduce((sum, task) => sum + task.duration, 0)
    };
  }
}

function bestCombination(tasks: Task[], capacity: number): Task[] {
  const dp: { score: number; tasks: Task[] }[] = Array.from({ length: capacity + 1 }, () => ({
    score: 0,
    tasks: []
  }));

  for (const task of tasks) {
    for (let minutes = capacity; minutes >= task.duration; minutes--) {
      const previous = dp[minutes - task.duration];
      const score = previous.score + task.duration * 10 + priorityWeight(task.priority);
      if (score > dp[minutes].score) {
        dp[minutes] = {
          score,
          tasks: [...previous.tasks, task]
        };
      }
    }
  }

  return dp.reduce((best, current) => (current.score > best.score ? current : best)).tasks;
}

function energyFits(taskEnergy?: TaskEnergy, available?: TaskEnergy): boolean {
  if (!available || !taskEnergy) return true;
  const order: Record<TaskEnergy, number> = { low: 1, medium: 2, high: 3 };
  return order[taskEnergy] <= order[available];
}

function contextFits(taskContext?: string, available?: string): boolean {
  if (!available || !taskContext) return true;
  return taskContext.trim().toLowerCase() === available.trim().toLowerCase();
}
