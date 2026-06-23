/**
 * No-API-key demo: run the bundled sample workflow through the migration
 * planner and print a Markdown report. Run: `npm run demo`.
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MigrateWorkflowService } from '../src/application/services';
import { FsWorkflowLoader } from '../src/infrastructure/file-loader';
import { planToMarkdown } from '../src/infrastructure/writers';

const here = dirname(fileURLToPath(import.meta.url));
const samplePath = join(here, '..', 'examples', 'power-automate-flow.json');

const plan = await new MigrateWorkflowService({ loader: new FsWorkflowLoader() }).run(samplePath);
process.stdout.write(`${planToMarkdown(plan)}\n`);
