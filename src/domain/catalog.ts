/**
 * The mapping catalog — the core of this tool.
 *
 * It maps an RPA action type to either an AI-agent tool/action candidate
 * (`auto`, with a confidence and rationale) or a `manual` verdict with a reason
 * the step can't be auto-migrated. This is deliberately a *static* catalog: no
 * LLM is called at runtime, so results are deterministic and testable. It does
 * NOT claim to be exhaustive — unknown types fall through to "UNMAPPED".
 */

export type ManualReason = 'UI_COORDINATE_DEPENDENT' | 'HUMAN_DECISION' | 'MANUAL_HANDLING';

export interface AutoMapping {
  kind: 'auto';
  agentTool: string;
  confidence: number;
  rationale: string;
}
export interface ManualMapping {
  kind: 'manual';
  reason: ManualReason;
  rationale: string;
}
export type CatalogEntry = AutoMapping | ManualMapping;

const auto = (agentTool: string, confidence: number, rationale: string): AutoMapping => ({
  kind: 'auto',
  agentTool,
  confidence,
  rationale,
});
const manual = (reason: ManualReason, rationale: string): ManualMapping => ({ kind: 'manual', reason, rationale });

/** Exact RPA action type → mapping. Representative of common Power Automate / WinActor actions. */
const EXACT: Readonly<Record<string, CatalogEntry>> = {
  When_a_file_is_created: auto('file_watcher_trigger', 0.9, 'File-created trigger maps to a file/event watcher.'),
  Get_file_content: auto('read_file', 0.92, 'Reading file content is a direct file-read tool call.'),
  Create_file: auto('write_file', 0.9, 'Creating a file maps to a file-write tool.'),
  AI_Builder_ExtractInvoice: auto('document_extraction', 0.85, 'Invoice extraction maps to a document-extraction tool (e.g. an LLM vision tool).'),
  Send_an_email: auto('send_email', 0.9, 'Email send maps to an email tool.'),
  Office365Outlook_SendEmail: auto('send_email', 0.9, 'Outlook send maps to an email tool.'),
  HTTP: auto('http_request', 0.88, 'HTTP action maps to an http_request tool.'),
  Compose: auto('transform', 0.8, 'Data shaping maps to an in-agent transform step.'),
  Set_variable: auto('set_state', 0.8, 'Variable assignment maps to agent state.'),
  Condition: auto('branch', 0.75, 'Conditional maps to agent control flow (branching).'),
  Excel_RunScript: auto('spreadsheet_script', 0.7, 'Excel script maps to a spreadsheet tool; custom macros may need review.'),
  Start_and_wait_for_an_approval: manual('HUMAN_DECISION', 'Waiting for a human approval cannot be auto-migrated; keep a human-in-the-loop step.'),
  UIFlow_Desktop: manual('UI_COORDINATE_DEPENDENT', 'Desktop UI automation (coordinate clicks) is screen-dependent; re-implement, do not migrate verbatim.'),
  Manual_step: manual('MANUAL_HANDLING', 'An explicitly manual step stays manual.'),
};

/** Keyword heuristics for action types not present in the exact table. */
function heuristic(type: string): CatalogEntry | undefined {
  const t = type.toLowerCase();
  if (/uiflow|desktop|click|screen|coordinate/.test(t))
    return manual('UI_COORDINATE_DEPENDENT', 'Looks like UI/desktop automation; coordinate-dependent and needs re-implementation.');
  if (/approval|approve|manual|sign[- ]?off/.test(t))
    return manual('HUMAN_DECISION', 'Looks like a human approval/decision; keep a human-in-the-loop step.');
  if (/ocr|extract|invoice|recognize/.test(t))
    return auto('document_extraction', 0.7, 'Looks like document/OCR extraction; maps to a document-extraction tool.');
  if (/email|mail|outlook|smtp/.test(t))
    return auto('send_email', 0.75, 'Looks like an email action; maps to an email tool.');
  if (/http|rest|api|request/.test(t))
    return auto('http_request', 0.7, 'Looks like an HTTP/API call; maps to an http_request tool.');
  return undefined;
}

export function lookupAction(type: string): CatalogEntry | undefined {
  return EXACT[type] ?? heuristic(type);
}

export function isManual(entry: CatalogEntry): entry is ManualMapping {
  return entry.kind === 'manual';
}
