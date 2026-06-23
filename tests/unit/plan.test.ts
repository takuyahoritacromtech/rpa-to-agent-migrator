import { describe, expect, it } from 'vitest';
import { parseWorkflow } from '../../src/domain/parse';
import { analyzeWorkflow, buildMigrationPlan } from '../../src/domain/plan';

const raw = {
  source: 'power-automate',
  name: 'mix',
  actions: {
    read: { type: 'Get_file_content', runAfter: {} },
    ui: { type: 'UIFlow_Desktop', runAfter: { read: ['Succeeded'] } },
    sap: { type: 'SAP_GuiScripting', runAfter: { ui: ['Succeeded'] } },
  },
};

describe('plan', () => {
  it('analyzeWorkflow returns ordering and step count', () => {
    const result = analyzeWorkflow(parseWorkflow(raw));
    expect(result.stepCount).toBe(3);
    expect(result.order).toEqual(['read', 'ui', 'sap']);
  });

  it('buildMigrationPlan separates auto-mappable steps from review warnings', () => {
    const plan = buildMigrationPlan(parseWorkflow(raw));
    expect(plan.steps.map((s) => s.id)).toEqual(['read']); // only Get_file_content is auto
    expect(plan.warnings.map((w) => w.reason).sort()).toEqual(['UI_COORDINATE_DEPENDENT', 'UNMAPPED']);
    expect(plan.summary).toEqual({ total: 3, automatable: 1, manualOrUnmapped: 2 });
  });
});
