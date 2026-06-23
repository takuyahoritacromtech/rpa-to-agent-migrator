import { z } from 'zod';

/**
 * The *normalized* internal workflow model — the single source of truth that
 * both input dialects (Power Automate-style, WinActor-style) are mapped into.
 * Everything downstream (graph, catalog, plan) works on this shape only.
 */

export const TriggerSchema = z.object({
  id: z.string(),
  type: z.string(),
});
export type Trigger = z.infer<typeof TriggerSchema>;

export const ActionSchema = z.object({
  id: z.string(),
  /** The RPA action type, e.g. "AI_Builder_ExtractInvoice" or "UIFlow_Desktop". */
  type: z.string(),
  inputs: z.record(z.string(), z.unknown()).default({}),
  /** Ids of the actions this one runs after. */
  dependsOn: z.array(z.string()).default([]),
});
export type Action = z.infer<typeof ActionSchema>;

export const WorkflowSchema = z.object({
  name: z.string(),
  source: z.enum(['power-automate', 'winactor', 'generic']),
  trigger: TriggerSchema.nullable().default(null),
  actions: z.array(ActionSchema),
});
export type Workflow = z.infer<typeof WorkflowSchema>;
