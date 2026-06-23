import { buildDependencyGraph } from '../domain/dependencies';
import { parseWorkflow } from '../domain/parse';
import { analyzeWorkflow, buildMigrationPlan, type AnalyzeResult, type MigrationPlan } from '../domain/plan';

/** Port: how a raw workflow document is loaded (filesystem in prod, fake in tests). */
export interface WorkflowLoader {
  load(filePath: string): Promise<unknown>;
}

/** Load → parse → graph. Returns the dependency-ordered structure (no mapping). */
export class AnalyzeWorkflowService {
  constructor(private readonly deps: { loader: WorkflowLoader }) {}

  async run(filePath: string): Promise<AnalyzeResult> {
    const raw = await this.deps.loader.load(filePath);
    return analyzeWorkflow(parseWorkflow(raw));
  }
}

/** Load → parse → graph → migration plan (steps mapped to agent tools + warnings). */
export class MigrateWorkflowService {
  constructor(private readonly deps: { loader: WorkflowLoader }) {}

  async run(filePath: string): Promise<MigrationPlan> {
    const raw = await this.deps.loader.load(filePath);
    const workflow = parseWorkflow(raw);
    const graph = buildDependencyGraph(workflow);
    return buildMigrationPlan(workflow, graph);
  }
}
