import { describe, expect, it } from 'vitest';
import {
  ErrorCode,
  FileError,
  GraphError,
  MigrationError,
  WorkflowParseError,
  isMigrationError,
} from '../../src/domain/errors';

describe('errors', () => {
  it('renders displayMessage with code and hint', () => {
    const error = new FileError(ErrorCode.FILE_NOT_FOUND, 'Missing.', { hint: 'Check the path.' });
    expect(error.displayMessage).toBe('[FILE_NOT_FOUND] Missing. Hint: Check the path.');
  });

  it('omits the hint when none is given', () => {
    expect(new GraphError('Cycle.').displayMessage).toBe('[CYCLE_DETECTED] Cycle.');
  });

  it('serialises without leaking internals', () => {
    expect(new GraphError('Cycle.').toJSON()).toMatchObject({
      name: 'GraphError',
      code: 'CYCLE_DETECTED',
      message: 'Cycle.',
    });
  });

  it('carries parse issues and keeps instanceof working', () => {
    const error = new WorkflowParseError('Bad.', ['a: required']);
    expect(error).toBeInstanceOf(MigrationError);
    expect(error.issues).toEqual(['a: required']);
    expect(error.context).toMatchObject({ issues: ['a: required'] });
    expect(isMigrationError(error)).toBe(true);
    expect(isMigrationError(new Error('x'))).toBe(false);
  });
});
