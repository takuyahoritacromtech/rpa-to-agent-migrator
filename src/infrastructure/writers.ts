import type { AnalyzeResult, MigrationPlan } from '../domain/plan';

/** Pretty JSON of any result. */
export function toJson(value: unknown): string {
  return JSON.stringify(value, null, 2);
}

/** A human-readable migration report: a step table plus a "needs review" section. */
export function planToMarkdown(plan: MigrationPlan): string {
  const lines: string[] = [
    `# Migration plan: ${plan.workflowName}`,
    '',
    `**${plan.summary.automatable}/${plan.summary.total}** steps auto-mappable; ` +
      `**${plan.summary.manualOrUnmapped}** need review.`,
    '',
    '## Auto-mappable steps',
    '',
    '| Step | RPA type | Agent tool | Confidence |',
    '| --- | --- | --- | --- |',
  ];
  for (const step of plan.steps) {
    lines.push(`| ${step.id} | ${step.type} | ${step.agentTool} | ${Math.round(step.confidence * 100)}% |`);
  }
  if (plan.warnings.length > 0) {
    lines.push('', '## Needs review', '');
    for (const w of plan.warnings) lines.push(`- **${w.stepId}** (${w.type}) — ${w.reason}: ${w.detail}`);
  }
  return lines.join('\n');
}

const safeId = (id: string): string => id.replace(/[^A-Za-z0-9_]/g, '_');

/** Render the dependency graph as a Mermaid `graph TD` diagram. */
export function analyzeToMermaid(result: AnalyzeResult): string {
  const { adjacency } = result;
  const lines = ['graph TD'];
  const hasIncoming = (node: string): boolean =>
    Object.values(adjacency).some((dependents) => dependents.includes(node));

  for (const node of Object.keys(adjacency)) {
    const dependents = adjacency[node] ?? [];
    if (dependents.length === 0 && !hasIncoming(node)) {
      lines.push(`  ${safeId(node)}`); // isolated node
    }
    for (const dependent of dependents) {
      lines.push(`  ${safeId(node)} --> ${safeId(dependent)}`);
    }
  }
  return lines.join('\n');
}
