#!/usr/bin/env node
import { writeFile } from 'node:fs/promises';
import { Command } from 'commander';
import { AnalyzeWorkflowService, MigrateWorkflowService } from '../application/services';
import { FsWorkflowLoader } from '../infrastructure/file-loader';
import { analyzeToMermaid, planToMarkdown, toJson } from '../infrastructure/writers';
import { isMigrationError } from '../domain/errors';

interface AnalyzeOptions {
  format: string;
  out?: string;
}
interface PlanOptions {
  format: string;
  out?: string;
  strict?: boolean;
}

async function emit(output: string, outFile: string | undefined): Promise<void> {
  if (outFile) await writeFile(outFile, `${output}\n`, 'utf8');
  else process.stdout.write(`${output}\n`);
}

const program = new Command();
program
  .name('rpa-migrate')
  .description('Analyze an RPA workflow and plan its migration to an AI-agent design.')
  .version('0.1.0');

program
  .command('analyze')
  .description('Validate and show the dependency-ordered structure of a workflow.')
  .argument('<file>', 'workflow JSON (.json)')
  .option('-f, --format <format>', 'json | md | mermaid', 'json')
  .option('-o, --out <file>', 'write output to a file instead of stdout')
  .action(async (file: string, options: AnalyzeOptions) => {
    const result = await new AnalyzeWorkflowService({ loader: new FsWorkflowLoader() }).run(file);
    const output =
      options.format === 'mermaid'
        ? analyzeToMermaid(result)
        : options.format === 'md'
          ? `# ${result.workflowName}\n\nExecution order: ${result.order.join(' → ')}\n\nOrphans: ${result.orphans.join(', ') || 'none'}`
          : toJson(result);
    await emit(output, options.out);
  });

program
  .command('plan')
  .description('Map each step to an AI-agent tool and flag steps needing review.')
  .argument('<file>', 'workflow JSON (.json)')
  .option('-f, --format <format>', 'json | md', 'json')
  .option('-o, --out <file>', 'write output to a file instead of stdout')
  .option('--strict', 'exit non-zero if any step needs review', false)
  .action(async (file: string, options: PlanOptions) => {
    const plan = await new MigrateWorkflowService({ loader: new FsWorkflowLoader() }).run(file);
    const output = options.format === 'md' ? planToMarkdown(plan) : toJson(plan);
    await emit(output, options.out);
    if (options.strict && plan.warnings.length > 0) {
      process.stderr.write(`\n⚠ ${plan.warnings.length} step(s) need review (strict mode).\n`);
      process.exitCode = 1;
    }
  });

async function main(): Promise<void> {
  try {
    await program.parseAsync(process.argv);
  } catch (error) {
    if (isMigrationError(error)) {
      process.stderr.write(`\n✖ ${error.displayMessage}\n`);
    } else {
      const message = error instanceof Error ? error.message : String(error);
      process.stderr.write(`\n✖ Unexpected error: ${message}\n`);
    }
    process.exitCode = 1;
  }
}

void main();
