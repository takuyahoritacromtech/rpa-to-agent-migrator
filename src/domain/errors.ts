/**
 * Typed error hierarchy (same shape as the author's other repos): every
 * deliberate failure carries a stable `code` and an actionable `hint`, and
 * serialises cleanly for logs.
 */

export const ErrorCode = {
  FILE_NOT_FOUND: 'FILE_NOT_FOUND',
  FILE_TOO_LARGE: 'FILE_TOO_LARGE',
  UNSUPPORTED_FILE_TYPE: 'UNSUPPORTED_FILE_TYPE',
  INVALID_JSON: 'INVALID_JSON',
  WORKFLOW_PARSE_ERROR: 'WORKFLOW_PARSE_ERROR',
  CYCLE_DETECTED: 'CYCLE_DETECTED',
} as const;

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];

export interface MigrationErrorOptions {
  hint?: string;
  context?: Record<string, unknown>;
  cause?: unknown;
}

export class MigrationError extends Error {
  readonly code: ErrorCode;
  readonly hint: string | undefined;
  readonly context: Record<string, unknown> | undefined;

  constructor(code: ErrorCode, message: string, options: MigrationErrorOptions = {}) {
    super(message, options.cause !== undefined ? { cause: options.cause } : undefined);
    this.name = new.target.name;
    this.code = code;
    this.hint = options.hint;
    this.context = options.context;
    Object.setPrototypeOf(this, new.target.prototype);
  }

  get displayMessage(): string {
    return this.hint ? `[${this.code}] ${this.message} Hint: ${this.hint}` : `[${this.code}] ${this.message}`;
  }

  toJSON(): Record<string, unknown> {
    return { name: this.name, code: this.code, message: this.message, hint: this.hint, context: this.context };
  }
}

export type FileErrorCode =
  | typeof ErrorCode.FILE_NOT_FOUND
  | typeof ErrorCode.FILE_TOO_LARGE
  | typeof ErrorCode.UNSUPPORTED_FILE_TYPE
  | typeof ErrorCode.INVALID_JSON;

export class FileError extends MigrationError {
  constructor(code: FileErrorCode, message: string, options?: MigrationErrorOptions) {
    super(code, message, options);
  }
}

/** The input parsed as JSON but is not a valid workflow in either dialect. */
export class WorkflowParseError extends MigrationError {
  readonly issues: readonly string[];
  constructor(message: string, issues: readonly string[], options?: MigrationErrorOptions) {
    super(ErrorCode.WORKFLOW_PARSE_ERROR, message, { ...options, context: { ...options?.context, issues } });
    this.issues = issues;
  }
}

/** The dependency graph could not be ordered (a cycle). */
export class GraphError extends MigrationError {
  constructor(message: string, options?: MigrationErrorOptions) {
    super(ErrorCode.CYCLE_DETECTED, message, options);
  }
}

export function isMigrationError(error: unknown): error is MigrationError {
  return error instanceof MigrationError;
}
