// Type-only import: this module is bundled into client components (the
// board), and `@prisma/client`'s runtime (Node-only, pulls in `fs`/query
// engine binaries) must never end up in a browser bundle. `import type` is
// erased entirely at compile time, so it's safe. Values below are plain
// string literals that match the `Stage` enum's member names exactly.
import type { Stage } from '@prisma/client';

// Column order, left to right, on the CRM board.
export const STAGE_ORDER = [
  'QUESTIONNAIRE_NOT_RECEIVED',
  'QUESTIONNAIRE_RECEIVED',
  'DRAFTING_IN_PROCESS',
  'DRAFT_READY',
  'SENT_TO_CLIENTS',
  'CHANGES_REQUIRED',
  'READY_FOR_PUBLISHING',
  'PUBLISHED',
] as Stage[];

export const STAGE_LABELS: Record<Stage, string> = {
  QUESTIONNAIRE_RECEIVED: 'Questionnaire Received',
  QUESTIONNAIRE_NOT_RECEIVED: 'Questionnaire Not Received',
  DRAFTING_IN_PROCESS: 'Drafting In Process',
  DRAFT_READY: 'Draft Ready',
  SENT_TO_CLIENTS: 'Sent To Clients',
  CHANGES_REQUIRED: 'Changes Required',
  READY_FOR_PUBLISHING: 'Ready For Publishing',
  PUBLISHED: 'Published',
};

// The two questionnaire-intake columns get an extra border treatment to set
// them apart as the entry point to the pipeline.
export const STAGES_WITH_EXTRA_BORDER: Stage[] = [
  'QUESTIONNAIRE_RECEIVED',
  'QUESTIONNAIRE_NOT_RECEIVED',
] as Stage[];

// Changes Required is always rendered in red — a fixed semantic color,
// independent of whichever board theme is selected.
export const RED_STAGE: Stage = 'CHANGES_REQUIRED' as Stage;
