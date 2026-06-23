import { readFile, stat } from 'node:fs/promises';
import { basename, extname } from 'node:path';
import type { WorkflowLoader } from '../application/services';
import { ErrorCode, FileError } from '../domain/errors';

const DEFAULT_MAX_BYTES = 2 * 1024 * 1024;

export interface FsWorkflowLoaderOptions {
  maxFileBytes?: number;
}

/** Loads a workflow JSON file from disk, validating type/size, with JSON.parse guarded. */
export class FsWorkflowLoader implements WorkflowLoader {
  private readonly maxFileBytes: number;

  constructor(options: FsWorkflowLoaderOptions = {}) {
    this.maxFileBytes = options.maxFileBytes ?? DEFAULT_MAX_BYTES;
  }

  async load(filePath: string): Promise<unknown> {
    if (extname(filePath).toLowerCase() !== '.json') {
      throw new FileError(
        ErrorCode.UNSUPPORTED_FILE_TYPE,
        `Expected a .json file, got "${basename(filePath)}".`,
        { hint: 'Provide a workflow exported as JSON.' },
      );
    }

    const info = await stat(filePath).catch((cause: unknown) => {
      throw new FileError(ErrorCode.FILE_NOT_FOUND, `File not found: ${filePath}.`, {
        hint: 'Check the path is correct and readable.',
        cause,
      });
    });
    if (!info.isFile()) {
      throw new FileError(ErrorCode.FILE_NOT_FOUND, `Not a regular file: ${filePath}.`);
    }
    if (info.size > this.maxFileBytes) {
      throw new FileError(
        ErrorCode.FILE_TOO_LARGE,
        `File is ${(info.size / 1024 / 1024).toFixed(2)} MB; the limit is ${(this.maxFileBytes / 1024 / 1024).toFixed(2)} MB.`,
        { hint: 'Split the workflow or raise the limit.' },
      );
    }

    const text = await readFile(filePath, 'utf8');
    try {
      return JSON.parse(text);
    } catch (cause) {
      throw new FileError(ErrorCode.INVALID_JSON, `File is not valid JSON: ${basename(filePath)}.`, {
        hint: 'Ensure the export is well-formed JSON.',
        cause,
      });
    }
  }
}
