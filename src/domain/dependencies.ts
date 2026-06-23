import { GraphError } from './errors';
import type { Workflow } from './workflow';

export interface DependencyGraph {
  /** Topologically sorted action ids (a valid execution order). */
  order: string[];
  /** dependency id → ids of actions that run after it. */
  adjacency: Record<string, string[]>;
  /** Isolated actions: no dependencies and nothing depends on them. */
  orphans: string[];
}

/**
 * Build the dependency graph and a topological order using Kahn's algorithm.
 * Throws {@link GraphError} if the graph contains a cycle (no valid order).
 */
export function buildDependencyGraph(workflow: Workflow): DependencyGraph {
  const ids = workflow.actions.map((a) => a.id);
  const adjacency: Record<string, string[]> = {};
  const indegree: Record<string, number> = {};
  for (const id of ids) {
    adjacency[id] = [];
    indegree[id] = 0;
  }

  for (const action of workflow.actions) {
    for (const dep of action.dependsOn) {
      adjacency[dep]!.push(action.id);
      indegree[action.id] = (indegree[action.id] ?? 0) + 1;
    }
  }

  // Kahn's algorithm; stable order preserves the declared sequence among ready nodes.
  const ready = ids.filter((id) => indegree[id] === 0);
  const order: string[] = [];
  while (ready.length > 0) {
    const id = ready.shift()!;
    order.push(id);
    for (const dependent of adjacency[id]!) {
      indegree[dependent] = (indegree[dependent] ?? 0) - 1;
      if (indegree[dependent] === 0) ready.push(dependent);
    }
  }

  if (order.length !== ids.length) {
    throw new GraphError('The workflow has a circular dependency.', {
      hint: 'Remove the cycle in runAfter/dependsOn.',
      context: { unresolved: ids.filter((id) => !order.includes(id)) },
    });
  }

  const dependedUpon = new Set<string>();
  for (const action of workflow.actions) {
    for (const dep of action.dependsOn) dependedUpon.add(dep);
  }
  const orphans = workflow.actions
    .filter((a) => a.dependsOn.length === 0 && !dependedUpon.has(a.id))
    .map((a) => a.id);

  return { order, adjacency, orphans };
}
