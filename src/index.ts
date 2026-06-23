/**
 * Public library API.
 *
 * ```ts
 * import { MigrateWorkflowService, FsWorkflowLoader, planToMarkdown } from 'rpa-to-agent-migrator';
 *
 * const plan = await new MigrateWorkflowService({ loader: new FsWorkflowLoader() }).run('flow.json');
 * console.log(planToMarkdown(plan));
 * ```
 *
 * Or use the pure functions directly: `parseWorkflow`, `buildDependencyGraph`,
 * `analyzeWorkflow`, `buildMigrationPlan`, `lookupAction`.
 */

export * from './domain/errors';
export * from './domain/workflow';
export * from './domain/parse';
export * from './domain/dependencies';
export * from './domain/catalog';
export * from './domain/plan';
export * from './application/services';
export * from './infrastructure/file-loader';
export * from './infrastructure/writers';
