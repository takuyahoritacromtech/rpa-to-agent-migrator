import { describe, expect, it } from 'vitest';
import { parseWorkflow } from '../../src/domain/parse';
import { analyzeWorkflow, buildMigrationPlan } from '../../src/domain/plan';
import { analyzeToMermaid, planToMarkdown } from '../../src/infrastructure/writers';

const wf = parseWorkflow({
  source: 'winactor',
  name: 'report flow',
  steps: [
    { id: 'A', type: 'Get_file_content', dependsOn: [] },
    { id: 'B', type: 'UIFlow_Desktop', dependsOn: ['A'] },
  ],
});

describe('writers', () => {
  it('planToMarkdown renders a step table and a review section', () => {
    const md = planToMarkdown(buildMigrationPlan(wf));
    expect(md).toContain('# Migration plan: report flow');
    expect(md).toContain('| A |');
    expect(md).toContain('## Needs review');
  });

  it('analyzeToMermaid renders a graph with edges', () => {
    const mermaid = analyzeToMermaid(analyzeWorkflow(wf));
    expect(mermaid).toContain('graph TD');
    expect(mermaid).toContain('A --> B');
  });
});
