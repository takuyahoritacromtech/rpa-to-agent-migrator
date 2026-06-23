import { describe, expect, it } from 'vitest';
import { isManual, lookupAction } from '../../src/domain/catalog';

describe('lookupAction', () => {
  it('maps a known automatable action to an agent tool', () => {
    const entry = lookupAction('Get_file_content');
    expect(entry?.kind).toBe('auto');
    expect(entry && entry.kind === 'auto' && entry.agentTool).toBe('read_file');
  });

  it('flags desktop UI automation as manual (coordinate-dependent)', () => {
    const entry = lookupAction('UIFlow_Desktop');
    expect(entry && isManual(entry) && entry.reason).toBe('UI_COORDINATE_DEPENDENT');
  });

  it('flags an approval as a human decision', () => {
    const entry = lookupAction('Start_and_wait_for_an_approval');
    expect(entry && isManual(entry) && entry.reason).toBe('HUMAN_DECISION');
  });

  it('uses keyword heuristics for unlisted types', () => {
    expect(lookupAction('Custom_UI_Click') && isManual(lookupAction('Custom_UI_Click')!)).toBe(true);
    const ocr = lookupAction('Legacy_OCR_Read');
    expect(ocr?.kind).toBe('auto');
  });

  it('returns undefined for an unknown type (UNMAPPED)', () => {
    expect(lookupAction('SAP_GuiScripting')).toBeUndefined();
  });
});
