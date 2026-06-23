import { z } from 'zod';
import { WorkflowParseError } from './errors';
import { WorkflowSchema, type Workflow } from './workflow';

/**
 * Raw input dialects. Both are normalized into the single internal
 * {@link Workflow} model so the rest of the pipeline has one shape to reason about.
 */

// Power Automate-style: actions keyed by name, dependencies expressed via `runAfter`.
const PaAction = z.object({
  type: z.string(),
  inputs: z.record(z.string(), z.unknown()).optional(),
  runAfter: z.record(z.string(), z.array(z.string())).optional(),
});
const PaWorkflow = z.object({
  source: z.literal('power-automate'),
  name: z.string(),
  trigger: z.object({ id: z.string(), type: z.string(), inputs: z.record(z.string(), z.unknown()).optional() }).optional(),
  actions: z.record(z.string(), PaAction),
});

// WinActor-style: an ordered list of steps with explicit `dependsOn`.
const WaStep = z.object({
  id: z.string(),
  type: z.string(),
  inputs: z.record(z.string(), z.unknown()).optional(),
  dependsOn: z.array(z.string()).optional(),
});
const WaWorkflow = z.object({
  source: z.literal('winactor'),
  name: z.string(),
  trigger: z.object({ id: z.string(), type: z.string() }).optional(),
  steps: z.array(WaStep),
});

const issuesOf = (error: z.ZodError): string[] =>
  error.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`);

/** Validate raw JSON in either dialect and normalize it into a {@link Workflow}. */
export function parseWorkflow(raw: unknown): Workflow {
  if (typeof raw !== 'object' || raw === null || !('source' in raw)) {
    throw new WorkflowParseError('Input is not a workflow object with a "source" field.', [
      'expected an object with source "power-automate" or "winactor"',
    ]);
  }

  const source = (raw as { source: unknown }).source;
  let normalized: Workflow;

  if (source === 'power-automate') {
    const parsed = PaWorkflow.safeParse(raw);
    if (!parsed.success) {
      throw new WorkflowParseError('Invalid Power Automate-style workflow.', issuesOf(parsed.error));
    }
    const data = parsed.data;
    normalized = WorkflowSchema.parse({
      name: data.name,
      source: 'power-automate',
      trigger: data.trigger ? { id: data.trigger.id, type: data.trigger.type } : null,
      actions: Object.entries(data.actions).map(([id, action]) => ({
        id,
        type: action.type,
        inputs: action.inputs ?? {},
        dependsOn: action.runAfter ? Object.keys(action.runAfter) : [],
      })),
    });
  } else if (source === 'winactor') {
    const parsed = WaWorkflow.safeParse(raw);
    if (!parsed.success) {
      throw new WorkflowParseError('Invalid WinActor-style workflow.', issuesOf(parsed.error));
    }
    const data = parsed.data;
    normalized = WorkflowSchema.parse({
      name: data.name,
      source: 'winactor',
      trigger: data.trigger ? { id: data.trigger.id, type: data.trigger.type } : null,
      actions: data.steps.map((step) => ({
        id: step.id,
        type: step.type,
        inputs: step.inputs ?? {},
        dependsOn: step.dependsOn ?? [],
      })),
    });
  } else {
    throw new WorkflowParseError(`Unknown workflow source "${String(source)}".`, [
      'source must be "power-automate" or "winactor"',
    ]);
  }

  assertIntegrity(normalized);
  return normalized;
}

/** Reject duplicate ids and dependencies that point at non-existent actions. */
function assertIntegrity(workflow: Workflow): void {
  const ids = workflow.actions.map((a) => a.id);
  const idSet = new Set(ids);
  if (idSet.size !== ids.length) {
    const dups = [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))];
    throw new WorkflowParseError('Duplicate action id(s).', dups);
  }
  for (const action of workflow.actions) {
    for (const dep of action.dependsOn) {
      if (!idSet.has(dep)) {
        throw new WorkflowParseError(`Action "${action.id}" depends on unknown id "${dep}".`, [
          `${action.id}.dependsOn references missing "${dep}"`,
        ]);
      }
    }
  }
}
