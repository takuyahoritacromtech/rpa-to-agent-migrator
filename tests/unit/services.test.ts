import { describe, expect, it } from 'vitest';
import {
  AnalyzeWorkflowService,
  MigrateWorkflowService,
  type WorkflowLoader,
} from '../../src/application/services';

const raw = {
  source: 'winactor',
  name: 'svc',
  steps: [
    { id: 'A', type: 'Get_file_content', dependsOn: [] },
    { id: 'B', type: 'UIFlow_Desktop', dependsOn: ['A'] },
  ],
};
const loader: WorkflowLoader = { load: () => Promise.resolve(raw) };

describe('services', () => {
  it('AnalyzeWorkflowService loads, parses, and orders', async () => {
    const result = await new AnalyzeWorkflowService({ loader }).run('whatever.json');
    expect(result.order).toEqual(['A', 'B']);
    expect(result.stepCount).toBe(2);
  });

  it('MigrateWorkflowService produces a plan with steps and warnings', async () => {
    const plan = await new MigrateWorkflowService({ loader }).run('whatever.json');
    expect(plan.steps.map((s) => s.id)).toEqual(['A']);
    expect(plan.warnings).toHaveLength(1);
    expect(plan.warnings[0]?.reason).toBe('UI_COORDINATE_DEPENDENT');
  });
});
