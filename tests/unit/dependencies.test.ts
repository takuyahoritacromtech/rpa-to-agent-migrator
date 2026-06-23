import { describe, expect, it } from 'vitest';
import { buildDependencyGraph } from '../../src/domain/dependencies';
import { GraphError } from '../../src/domain/errors';
import type { Action, Workflow } from '../../src/domain/workflow';

const act = (id: string, dependsOn: string[] = []): Action => ({ id, type: 'X', inputs: {}, dependsOn });
const wf = (actions: Action[]): Workflow => ({ name: 't', source: 'generic', trigger: null, actions });

describe('buildDependencyGraph', () => {
  it('returns a valid topological order', () => {
    const graph = buildDependencyGraph(wf([act('A'), act('B', ['A']), act('C', ['B'])]));
    expect(graph.order).toEqual(['A', 'B', 'C']);
    expect(graph.adjacency.A).toEqual(['B']);
  });

  it('throws GraphError on a circular dependency', () => {
    expect(() => buildDependencyGraph(wf([act('A', ['B']), act('B', ['A'])]))).toThrowError(GraphError);
  });

  it('lists isolated actions as orphans', () => {
    const graph = buildDependencyGraph(wf([act('X'), act('Y'), act('P'), act('Q', ['P'])]));
    expect(graph.orphans).toEqual(['X', 'Y']); // P→Q are connected, not orphans
  });
});
