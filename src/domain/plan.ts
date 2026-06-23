import { isManual, lookupAction, type ManualReason } from './catalog';
import { buildDependencyGraph, type DependencyGraph } from './dependencies';
import type { Workflow } from './workflow';

/** A step that can be auto-migrated to an agent tool. */
export interface PlannedStep {
  id: string;
  type: string;
  agentTool: string;
  confidence: number;
  rationale: string;
  dependsOn: string[];
}

export type WarningReason = ManualReason | 'UNMAPPED';

/** A step that needs human attention (manual by nature, or unknown type). */
export interface MigrationWarning {
  stepId: string;
  type: string;
  reason: WarningReason;
  detail: string;
}

export interface MigrationPlan {
  workflowName: string;
  order: string[];
  steps: PlannedStep[];
  warnings: MigrationWarning[];
  summary: { total: number; automatable: number; manualOrUnmapped: number };
}

export interface AnalyzeResult {
  workflowName: string;
  stepCount: number;
  order: string[];
  adjacency: Record<string, string[]>;
  orphans: string[];
}

/** Validate ordering and surface the dependency structure (no mapping yet). */
export function analyzeWorkflow(workflow: Workflow): AnalyzeResult {
  const graph = buildDependencyGraph(workflow);
  return {
    workflowName: workflow.name,
    stepCount: workflow.actions.length,
    order: graph.order,
    adjacency: graph.adjacency,
    orphans: graph.orphans,
  };
}

/**
 * Produce a migration plan: walk the steps in dependency order, map each to an
 * agent tool via the catalog, and collect manual/unmapped steps as warnings.
 */
export function buildMigrationPlan(workflow: Workflow, graph?: DependencyGraph): MigrationPlan {
  const resolved = graph ?? buildDependencyGraph(workflow);
  const byId = new Map(workflow.actions.map((a) => [a.id, a]));
  const steps: PlannedStep[] = [];
  const warnings: MigrationWarning[] = [];

  for (const id of resolved.order) {
    const action = byId.get(id)!;
    const entry = lookupAction(action.type);

    if (!entry) {
      warnings.push({
        stepId: id,
        type: action.type,
        reason: 'UNMAPPED',
        detail: `No mapping for action type "${action.type}". Review and map manually.`,
      });
      continue;
    }
    if (isManual(entry)) {
      warnings.push({ stepId: id, type: action.type, reason: entry.reason, detail: entry.rationale });
      continue;
    }
    steps.push({
      id,
      type: action.type,
      agentTool: entry.agentTool,
      confidence: entry.confidence,
      rationale: entry.rationale,
      dependsOn: action.dependsOn,
    });
  }

  return {
    workflowName: workflow.name,
    order: resolved.order,
    steps,
    warnings,
    summary: {
      total: workflow.actions.length,
      automatable: steps.length,
      manualOrUnmapped: warnings.length,
    },
  };
}
