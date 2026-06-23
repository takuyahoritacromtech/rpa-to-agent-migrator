import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { FsWorkflowLoader } from '../../src/infrastructure/file-loader';
import { ErrorCode } from '../../src/domain/errors';

let dir: string;
beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'rpa-migrate-test-'));
});
afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

const loader = new FsWorkflowLoader();

describe('FsWorkflowLoader', () => {
  it('loads and JSON-parses a .json file', async () => {
    const path = join(dir, 'flow.json');
    await writeFile(path, JSON.stringify({ source: 'winactor', name: 'x', steps: [] }));
    await expect(loader.load(path)).resolves.toMatchObject({ source: 'winactor' });
  });

  it('rejects a non-.json extension', async () => {
    const path = join(dir, 'flow.txt');
    await writeFile(path, '{}');
    await expect(loader.load(path)).rejects.toMatchObject({ code: ErrorCode.UNSUPPORTED_FILE_TYPE });
  });

  it('rejects a missing file', async () => {
    await expect(loader.load(join(dir, 'nope.json'))).rejects.toMatchObject({
      code: ErrorCode.FILE_NOT_FOUND,
    });
  });

  it('rejects malformed JSON', async () => {
    const path = join(dir, 'broken.json');
    await writeFile(path, '{ not json ');
    await expect(loader.load(path)).rejects.toMatchObject({ code: ErrorCode.INVALID_JSON });
  });
});
