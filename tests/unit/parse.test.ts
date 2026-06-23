import { describe, expect, it } from 'vitest';
import { parseWorkflow } from '../../src/domain/parse';
import { WorkflowParseError } from '../../src/domain/errors';

const pa = {
  source: 'power-automate',
  name: 'PA',
  actions: {
    A: { type: 'Get_file_content', runAfter: {} },
    B: { type: 'Send_an_email', runAfter: { A: ['Succeeded'] } },
  },
};

const wa = {
  source: 'winactor',
  name: 'WA',
  steps: [
    { id: 'A', type: 'Get_file_content', dependsOn: [] },
    { id: 'B', type: 'Send_an_email', dependsOn: ['A'] },
  ],
};

describe('parseWorkflow', () => {
  it('normalizes a Power Automate-style workflow (runAfter → dependsOn)', () => {
    const wf = parseWorkflow(pa);
    expect(wf.source).toBe('power-automate');
    expect(wf.actions.map((a) => a.id)).toEqual(['A', 'B']);
    expect(wf.actions.find((a) => a.id === 'B')?.dependsOn).toEqual(['A']);
  });

  it('normalizes a WinActor-style workflow into the same internal model', () => {
    const wf = parseWorkflow(wa);
    expect(wf.actions.map((a) => a.id)).toEqual(['A', 'B']);
    expect(wf.actions[1]?.dependsOn).toEqual(['A']);
  });

  it('rejects an unknown source', () => {
    expect(() => parseWorkflow({ source: 'uipath', name: 'x', actions: {} })).toThrowError(
      WorkflowParseError,
    );
  });

  it('rejects a dependency on an unknown id', () => {
    const bad = { source: 'winactor', name: 'x', steps: [{ id: 'A', type: 't', dependsOn: ['ghost'] }] };
    expect(() => parseWorkflow(bad)).toThrowError(WorkflowParseError);
  });

  it('rejects a non-object input', () => {
    expect(() => parseWorkflow(null)).toThrowError(WorkflowParseError);
  });
});
