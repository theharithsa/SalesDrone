import { subscriptionChange } from '../functions/src/calendar-subscription.js';
import { leadAvatarIds } from '../functions/src/lead-avatars.js';
import { ResearchSettingsPatch } from '../functions/src/lead-research-settings.js';
import { ScanInput, ResearchVersion } from '../functions/src/lead-hygiene.js';
import { ConversationInput, QuestionInput } from '../functions/src/lead-assistant.js';
import {
  ImportVersion,
  ImportDecision,
  ImportDelete,
} from '../functions/src/import-review.js';
import {
  ResetConfirmation,
  ResetResume,
} from '../functions/src/lead-data-reset.js';
import { BulkLeadInput } from '../functions/src/bulk-leads.js';
import {
  AttachmentInput,
  AttachmentDelete,
} from '../functions/src/attachments.js';
import { WorkspaceSettingsPatch } from '../functions/src/workspace-settings.js';
import { LeadExportInput } from '../functions/src/lead-reports.js';
import { AISettingsPatch } from '../functions/src/ai-settings.js';
import {
  TokenInput,
  TOKEN_SCOPES,
  PAT_ROUTES,
} from '../functions/src/personal-access-tokens.js';
import { ScoringPatch } from '../functions/src/scoring.js';
import { FieldOptionsPatch } from '../functions/src/field-options.js';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { z } from 'zod';
import { LeadFilters } from '../functions/src/lead-filters.js';
import { replayDays } from '../functions/src/request-replay.js';
import * as contracts from '../functions/src/contracts.js';
import { BetaSettings, BetaCompose, BetaReply, BetaLink, BetaRead, BetaDelete } from '../functions/src/email-beta.js';
import { EmailSettingsPatch, EmailPreferencesPatch, EmailInvitationResend, EmailPreview, EmailTest } from '../functions/src/email-policy.js';
const names = [
  'LeadInput',
  'LeadCreateInput',
  'LeadPatch',
  'ArchiveInput',
  'AssignmentPatch',
  'NotificationPatch',
  'TaskInput',
  'SharedTaskInput',
  'TaskAssignment',
  'TaskPatch',
  'SharedTaskPatch',
  'TaskDelete',
  'ActivityInput',
  'AutomaticReminderAction',
  'GrantInput',
  'MemberPatch',
  'Preferences',
  'DeviceInput',
  'ImportInput',
  'ImportComment',
];
const schemas = Object.fromEntries(
  names.map((n) => [
    n,
    z.toJSONSchema(contracts[n], { target: 'draft-2020-12', io: 'input' }),
  ]),
);
for (const [name, schema] of Object.entries({
  ImportVersion,
  ImportDecision,
  ImportDelete,
  BetaSettings, BetaCompose, BetaReply, BetaLink, BetaRead, BetaDelete,
  EmailSettingsPatch, EmailPreferencesPatch, EmailInvitationResend, EmailPreview, EmailTest,
}))
  schemas[name] = z.toJSONSchema(schema, { io: 'input' });
for (const name of ['EmailSettings', 'EmailPreferences']) {
  const { expectedVersion, ...properties } = schemas[name + 'Patch'].properties;
  schemas[name] = {
    type: 'object', additionalProperties: false,
    properties: { ...properties, version: expectedVersion, ...(name === 'EmailSettings' ? { deliveryReady: { type: 'boolean' } } : {}) },
    required: [...Object.keys(properties), 'version', ...(name === 'EmailSettings' ? ['deliveryReady'] : [])],
  };
}
schemas.EmailPreferences.properties.releaseUpdates.description = 'Personal release announcement preference. Defaults to true until explicitly disabled.';
schemas.EmailPreferencesPatch.properties.releaseUpdates.description = 'Omit to retain the saved release announcement choice.';
schemas.ImportInput.properties.statusField.description =
  'Reviewed imports only. New browser uploads default to legacyStatus (Enquiry status): retain workbook text unless explicitly remapped. Choose none, an available built-in category or custom text/select field. Hidden/retired targets and targets already supplied by another mapped column are rejected. Non-text categories require configured values. Omission preserves legacy stage mapping for old API clients. Original sourceStatus remains in permission-filtered import row details.';
schemas.ImportCommit = {
  anyOf: [
    schemas.ImportVersion,
    { type: 'object', additionalProperties: false },
  ],
  description:
    'Reviewed jobs require expectedVersion. Legacy jobs accept an empty body.',
};
schemas.Preferences.properties.dashboardField.description =
  'Personal pipeline visualization category. Default auto chooses the first available field: stage, enquiry status, source, sector, location, then custom text/dropdown fields. Active members edit only their own preference; hidden/retired fields are rejected on save and existing unavailable choices fall back without rewriting the preference. PATCH supports partial preferences; omitted keys are preserved. PAT writes are denied.';
schemas.Preferences.properties.bookMode.description =
  'Personal reading style, default false. Omission preserves the stored value; does not alter theme, timezone or permissions.';
schemas.Preferences.properties.accentPalette.description =
  'Personal Material 3 palette; blue is the default, and monochrome works in light and dark schemes. Omitted values are preserved.';
schemas.Preferences.properties.fontStyle.description =
  'Personal interface font from the supported enum. Standard is the default. Omission preserves the saved value. Book mode applies its own handwriting and restores this preference when turned off. Google sign-in/App Check only; PAT writes denied.';
schemas.Preferences.properties.displayScale.description =
  'Personal display zoom percentage: 85, 90, 100 (default), 110 or 125. Omission preserves the saved value. The current UI applies it on phones, tablets and desktops after saving, retaining usable touch targets. Browser zoom is unrestricted. Self-service Google/App Check only; PAT writes denied.';
schemas.ImportInput.properties.rows.items.properties = {
  importComments: {
    type: 'array',
    maxItems: 40,
    items: { $ref: '#/components/schemas/ImportComment' },
    description:
      'Each nonempty selected spreadsheet cell becomes a separate historical note. Other keys are standard lead fields.',
  },
};
schemas.ResetConfirmation = z.toJSONSchema(ResetConfirmation, { io: 'input' });
schemas.ResetResume = z.toJSONSchema(ResetResume, { io: 'input' });
schemas.ResetJob = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    status: {
      type: 'string',
      enum: ['Waiting', 'Running', 'Blocked', 'Completed'],
    },
    phase: { type: 'string' },
    version: { type: 'integer' },
    createdAt: { type: 'string', format: 'date-time' },
    readyAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
    completedAt: { type: ['string', 'null'] },
    deletedRecords: { type: 'integer' },
    deletedFiles: { type: 'integer' },
    redactedRequests: { type: 'integer' },
    lastError: { type: ['string', 'null'] },
  },
  required: [
    'id',
    'status',
    'phase',
    'version',
    'deletedRecords',
    'deletedFiles',
    'redactedRequests',
  ],
};
schemas.ResetStatus = {
  type: 'object',
  properties: {
    active: { type: 'boolean' },
    job: {
      anyOf: [{ type: 'null' }, { $ref: '#/components/schemas/ResetJob' }],
    },
  },
  required: ['active', 'job'],
};
schemas.ResetPreview = {
  type: 'object',
  properties: {
    previewId: { type: 'string', format: 'uuid' },
    expiresAt: { type: 'string', format: 'date-time' },
    counts: {
      type: 'object',
      properties: { leads: { type: 'integer' }, archived: { type: 'integer' } },
      required: ['leads', 'archived'],
    },
  },
  required: ['previewId', 'expiresAt', 'counts'],
};
schemas.BulkLeadInput = z.toJSONSchema(BulkLeadInput, { io: 'input' });
schemas.AttachmentInput = z.toJSONSchema(AttachmentInput, { io: 'input' });
schemas.AttachmentDelete = z.toJSONSchema(AttachmentDelete, { io: 'input' });
schemas.Attachment = {
  type: 'object',
  required: ['id', 'leadId', 'name', 'size', 'contentType', 'state', 'version'],
  properties: {
    id: { type: 'string' },
    leadId: { type: 'string' },
    name: { type: 'string' },
    category: {type:'string', enum:['document','kyc','billing','photo']},
    size: { type: 'integer', maximum: 8388608 },
    contentType: { type: 'string' },
    state: { type: 'string', enum: ['Pending', 'Ready'] },
    version: { type: 'integer' },
    createdAt: { type: 'string', format: 'date-time' },
    createdByUid: { type: 'string' },
  },
};
schemas.BulkLeadResult = {
  type: 'object',
  required: ['count', 'changedCount', 'items'],
  properties: {
    count: { type: 'integer', maximum: 25 },
    changedCount: { type: 'integer' },
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          version: { type: 'integer' },
          changed: { type: 'boolean' },
          before: { type: 'object' },
          after: { type: 'object' },
        },
      },
    },
  },
};
schemas.ScoringPatch = z.toJSONSchema(ScoringPatch, { io: 'input' });
schemas.TokenInput = z.toJSONSchema(TokenInput, { io: 'input' });
schemas.TokenInput.properties.scopes.uniqueItems = true;
schemas.TokenInput.description =
  'Google-authenticated administrators only. Choose at least one unique permission scope. The raw token is returned once and is never stored in an idempotency response.';
schemas.EmptyInput = { type: 'object', additionalProperties: false };
schemas.ScoringConfig = {
  type: 'object',
  required: ['version', 'enabled', 'factors'],
  properties: {
    version: { type: 'integer' },
    enabled: { type: 'boolean' },
    factors: schemas.ScoringPatch.properties.factors,
  },
};
schemas.LeadScore = {
  type: 'object',
  required: ['status', 'score'],
  properties: {
    leadId: { type: 'string' },
    status: {
      type: 'string',
      enum: ['Ready', 'Pending', 'Processing', 'Stale', 'Failed', 'Disabled'],
    },
    score: { type: ['integer', 'null'], minimum: 0, maximum: 100 },
    factors: { type: 'array', items: { type: 'object' } },
    coverage: { type: 'integer' },
    knownFactors: { type: 'integer' },
    totalFactors: { type: 'integer' },
    scoredAt: { type: 'string' },
    band: { type: 'string' },
  },
};
const photoId = { type: ['string', 'null'], description: 'Private lead photo attachment. Retrieve through authenticated attachment content.' };
const avatarId = {
  type: ['string', 'null'],
  enum: [...leadAvatarIds, null],
  description: 'Workspace-shared SalesDrone v1 icon. Null selects the deterministic default.',
};
schemas.Dashboard = {
  type: 'object',
  required: [
    'asOf',
    'facts',
    'coverage',
    'trend',
    'stages',
    'tasks',
    'priority',
  ],
  properties: {
    asOf: { type: 'string' },
    visualization: {type:'object',description:'Personal grouping over authorized scanned leads only. Includes requested/effective field, label, unavailable fallback flag, availableFields and groups. At most 20 displayed groups plus Other values; group keys distinguish missing values. Normalized equality and Is empty support drill-through; aggregate/overlong-label groups are not direct filters.'},
    intelligenceEnabled: { type: 'boolean', description: 'Effective workspace feature access for the caller.' },
    insightMode: {
      type: 'string',
      enum: ['manual', 'automatic'],
      description:
        'Workspace dashboard mode only; custom AI instructions are not exposed.',
    },
    timezone: { type: 'string' },
    facts: { type: 'object', additionalProperties: { type: 'number' } },
    coverage: { type: 'object' },
    trend: { type: 'array', items: { type: 'object' } },
    stages: { type: 'array', items: { type: 'object' } },
    tasks: { type: 'array', items: { type: 'object', properties: { leadId: { type: ['string', 'null'] }, avatarId, photoId } } },
    priority: { type: 'array', items: { type: 'object', properties: { leadId: { type: 'string' }, avatarId, photoId } } },
  },
};
schemas.DashboardBrief = {
  type: 'object',
  required: ['status'],
  properties: {
    status: { type: 'string', enum: ['Ready', 'Processing', 'Unavailable'] },
    brief: {
      type: 'object',
      properties: {
        headline: { type: 'string' },
        summary: { type: 'string' },
        insights: { type: 'array', items: { type: 'object' } },
      },
    },
    generatedAt: { type: 'string' },
    expiresAt: { type: 'string' },
  },
};
schemas.LeadFilters = z.toJSONSchema(LeadFilters, { io: 'input' });
schemas.WorkspaceSettingsPatch = z.toJSONSchema(WorkspaceSettingsPatch, {
  io: 'input',
});
schemas.LeadExportInput = z.toJSONSchema(LeadExportInput, { io: 'input' });
schemas.LeadExportInput.properties.columns.uniqueItems = true;
schemas.WorkspaceSettings = {
  type: 'object',
  required: ['version', 'exportsEnabled', 'assignedOnly', 'memberExportsEnabled', 'memberIntelligenceEnabled'],
  properties: {
    version: { type: 'integer', minimum: 1 },
    exportsEnabled: { type: 'boolean' },
    assignedOnly: { type: 'boolean' },
    memberExportsEnabled: { type: 'boolean', default: true },
    memberIntelligenceEnabled: { type: 'boolean', default: true },
  },
};
schemas.LeadExportPage = {
  type: 'object',
  required: ['columns', 'rows', 'nextCursor', 'policyVersion', 'asOf'],
  properties: {
    columns: {
      type: 'array',
      items: {
        type: 'object',
        required: ['key', 'label'],
        properties: { key: { type: 'string' }, label: { type: 'string' } },
      },
    },
    rows: {
      type: 'array',
      maxItems: 100,
      items: {
        type: 'object',
        required: ['id', 'values'],
        properties: {
          id: { type: 'string' },
          version: { type: 'integer', minimum: 1, description: 'Lead version when this row was exported.' },
          avatarId,
          values: { type: 'array', items: { type: ['string', 'number'] } },
        },
      },
    },
    nextCursor: { type: ['string', 'null'] },
    comments: {
      type: 'array', maxItems: 2000,
      description: 'Present only when includeComments is true. Notes belong to the authorized lead rows on this page.',
      items: {type: 'object', required: ['leadId', 'leadName', 'createdAt', 'text'], properties: {
        leadId: {type: 'string'}, avatarId, leadName: {type: 'string'}, createdAt: {type: 'string', format: 'date-time'}, text: {type: 'string'},
      }},
    },
    scanLimited: { type: 'boolean' },
    policyVersion: { type: 'integer' },
    asOf: { type: 'string', format: 'date-time' },
  },
};
schemas.AISettingsPatch = z.toJSONSchema(AISettingsPatch, { io: 'input' });
schemas.AISettings = {
  type: 'object',
  required: [
    'version',
    'instructions',
    'defaultInstructions',
    'usingDefault',
    'insightMode',
  ],
  properties: {
    version: { type: 'integer', minimum: 1 },
    instructions: { type: 'string', maxLength: 4000 },
    insightMode: { type: 'string', enum: ['manual', 'automatic'] },
    defaultInstructions: { type: 'string' },
    usingDefault: { type: 'boolean' },
  },
};
schemas.FieldOptionsPatch = z.toJSONSchema(FieldOptionsPatch, { io: 'input' });
schemas.FieldOptions = {
  type: 'object',
  required: ['version', 'values'],
  properties: {
    version: { type: 'integer', minimum: 1 },
    values: schemas.FieldOptionsPatch.properties.values,
    labels: schemas.FieldOptionsPatch.properties.labels,
    fieldOrder: schemas.FieldOptionsPatch.properties.fieldOrder,
    headerFields: schemas.FieldOptionsPatch.properties.headerFields,
    customFields: schemas.FieldOptionsPatch.properties.customFields,
    choiceRename: {
      type: 'object',
      description: 'Admin-only progress for the last explicit choice rename, when available.',
      required: ['status', 'updatedLeads'],
      properties: { status: { enum: ['Pending', 'Completed'] }, updatedLeads: { type: 'integer', minimum: 0 } },
    },
    hiddenFields: {
      ...schemas.FieldOptionsPatch.properties.hiddenFields,
      description:
        'Fields removed from enquiry entry, configurable columns, filters and new reports where applicable. Enquiry date stays visible. The manual new enquiry form always shows phone, including for legacy layouts with phone hidden. This is presentation configuration, not data erasure, authorization or removal of workflow/suppression controls.',
    },
  },
};
schemas.Error = {
  type: 'object',
  required: ['error'],
  properties: {
    error: {
      type: 'object',
      required: ['code', 'message', 'requestId'],
      properties: {
        code: { type: 'string' },
        message: { type: 'string' },
        requestId: { type: 'string' },
        details: {},
      },
    },
  },
};
schemas.Page = {
  type: 'object',
  required: ['items', 'nextCursor'],
  properties: {
    items: { type: 'array', items: { type: 'object' } },
    nextCursor: { type: ['string', 'null'] },
    scanLimited: { type: 'boolean' },
  },
};
const string = { type: 'string' };
const integer = { type: 'integer', minimum: 0 };
const instant = { type: 'string', format: 'date-time' };
const nullableInstant = { type: ['string', 'null'], format: 'date-time' };
const object = (properties, required = Object.keys(properties)) => ({
  type: 'object',
  properties,
  required,
});
const ref = (name) => ({ $ref: '#/components/schemas/' + name });
const pageOf = (name) =>
  object({
    items: { type: 'array', items: ref(name) },
    nextCursor: { type: ['string', 'null'] },
  });
schemas.Lead = object(
  {
    ...schemas.LeadInput.properties,
    avatarId,
    photoId,
    id: string,
    version: integer,
    assignedToUid: { type: ['string', 'null'] },
    createdByUid: { type: ['string', 'null'] },
    createdAt: instant,
    updatedAt: instant,
    lastContactAt: nullableInstant,
    lastCallOutcome: {
      type: ['string', 'null'],
      enum: [...contracts.OUTCOMES, null],
    },
    doNotContact: { type: 'boolean' },
    suppressionReason: string,
    archived: { type: 'boolean' },
    archivedAt: {
      ...instant,
      description:
        'Recorded for new archives; absent on older records. Never inferred from updatedAt.',
    },
  },
  ['id', 'name', 'stage', 'version', 'assignedToUid', 'createdAt', 'updatedAt', 'avatarId'],
);
delete schemas.Lead.properties.allowDuplicate;
schemas.Task = object({
  avatarId,
  responsible: {type:'object',properties:{id:string,name:string},required:['id','name']},
  sharedLeadContext: string,
  canManage: {type:'boolean'},
  canEditOwn: {type:'boolean'},
  changeHistory: {type:'array',maxItems:100,items:{type:'object',properties:{
    action:{type:'string',enum:['Rescheduled','Completed','Reopened']},comment:{type:'string',maxLength:500},actorUid:string,createdAt:instant,
  },required:['action','comment','actorUid','createdAt']}}, updatedAt: instant,
  lead: {type: ['object', 'null'], description: 'Task list only: current authorized linked lead summary, independent of the loaded lead page. Null for personal reminders.', required: ['id', 'name', 'company'], additionalProperties: false, properties: {id: string, name: string, company: string, avatarId, photoId:{type:['string','null']}}},
  ...schemas.TaskInput.properties,
  id: string,
  leadId: { type: ['string', 'null'] },
  creatorUid: string,
  recipientUid: string,
  state: { type: 'string', enum: ['Pending', 'Completed', 'Cancelled'] },
  version: integer,
  createdAt: instant,
  completedAt: nullableInstant,
});
schemas.AutomaticReminder = object(
  {
    id: string,
    status: {
      type: 'string',
      enum: [
        'Pending',
        'Scheduled',
        'NeedsReview',
        'NoAction',
        'Failed',
        'Cancelled',
        'Manual',
        'Disabled',
        'Dismissed',
        'TaskChanged',
      ],
    },
    ownerUid: string,
    taskId: { type: ['string', 'null'] },
    message: string,
    dueAt: instant,
    timezone: string,
    processedAt: instant,
  },
  ['id', 'status', 'ownerUid', 'taskId', 'message'],
);
schemas.Activity = object(
  {
    id: string,
    leadId: string,
    avatarId,
    type: { type: 'string', enum: ['call', 'note', 'change'] },
    outcome: string,
    disposition: string,
    notes: string,
    createdAt: instant,
    actorUid: string,
    revision: integer,
    autoReminder: ref('AutomaticReminder'),
    sourceColumn: string,
    sourceOrder: integer,
    imported: { type: 'boolean' },
    occurredAt: nullableInstant,
  },
  ['id', 'leadId', 'type', 'notes', 'createdAt'],
);
schemas.Member = object({
  id: string,
  uid: string,
  email: { type: 'string', format: 'email' },
  name: string,
  role: { type: 'string', enum: ['Admin', 'Viewer', 'SDR'] },
  scope: { type: 'string', enum: ['all', 'assigned'] },
  capabilities: {
    type: 'array',
    items: { type: 'string', enum: contracts.CAPABILITIES },
  },
  active: { type: 'boolean' },
  version: integer,
});
schemas.Member.properties.leadExportAccess = {
  type: 'string',
  enum: ['inherit', 'allow', 'deny'],
  default: 'inherit',
};
schemas.Member.properties.leadFeatureAccess = object({
  export: { type: 'boolean' },
  intelligence: { type: 'boolean' },
}, ['export', 'intelligence']);
schemas.Invitation = object({
  id: string,
  email: { type: 'string', format: 'email' },
  role: { type: 'string', enum: ['Viewer', 'SDR'] },
  scope: { type: 'string', enum: ['all', 'assigned'] },
  capabilities: { type: 'array', items: { type: 'string' } },
  active: { type: 'boolean' },
  expiresAt: instant,
  version: integer,
});
schemas.Profile = object({
  identity: object({
    uid: string,
    email: { type: 'string', format: 'email' },
    name: string,
  }),
  mode: { type: 'string', enum: ['live', 'demo'] },
  member: { anyOf: [ref('Member'), { type: 'null' }] },
  preferences: ref('Preferences'),
  invitation: {
    anyOf: [
      object({ id: string, role: string, scope: string }),
      { type: 'null' },
    ],
  },
});
schemas.Profile.properties.workspaceSettings = ref('WorkspaceSettings');
schemas.Profile.properties.workspaceRevision = {
  type: 'string', pattern: '^[a-f0-9]{64}$',
  description: 'Opaque equality hint for this active CRM reader. Revalidate after a change. Never use as authorization.',
};
schemas.Profile.properties.identity.properties.photoURL = {
  type: 'string',
  description:
    'Google profile photo URL when available; initials are used otherwise.',
};
schemas.Notification = object(
  {
    id: string,
    taskId: { type: ['string', 'null'] },
    kind: {
      type: 'string',
      enum: ['task_reminder', 'lead_created', 'lead_assigned'],
    },
    body: string,
    leadId: { type: ['string', 'null'] },
    workspaceId: string,
    title: string,
    createdAt: instant,
    readAt: nullableInstant,
  },
  ['id', 'taskId', 'leadId', 'workspaceId', 'title', 'createdAt', 'readAt'],
);
schemas.Device = object(
  {
    id: string,
    label: string,
    enabled: { type: 'boolean' },
    lastSeenAt: instant,
  },
  ['id', 'label', 'enabled'],
);
schemas.ImportError = object({ index: integer, error: string });
schemas.ImportJob = object({
  id: string,
  filename: string,
  sheet: string,
  total: integer,
  valid: integer,
  invalid: integer,
  blank: integer,
  offset: integer,
  imported: integer,
  duplicates: integer,
  failed: integer,
  status: {
    type: 'string',
    enum: [
      'Preparing',
      'Preview',
      'Importing',
      'Blocked',
      'Completed',
      'Deleting',
      'DetailsDeleted',
    ],
  },
  createdByUid: string,
  createdAt: instant,
  expiresAt: instant,
  errors: { type: 'array', items: ref('ImportError') },
});
schemas.ImportJob.properties.commentCount = {
  ...integer,
  description:
    'Nonempty comment entries in valid preview rows, before duplicate-contact skipping.',
};
schemas.ImportJob.properties.chunkSize = {
  type: 'integer',
  minimum: 1,
  description:
    'New previews use 11 rows per commit; older previews may use 25.',
};
schemas.ImportJob.required = schemas.ImportJob.required.filter(
  (k) => k !== 'errors',
);
Object.assign(schemas.ImportJob.properties, {
  version: integer,
  formatVersion: integer,
  datasetId: string,
  sourceImportId: { type: ['string', 'null'] },
  createdByName: string,
  updatedAt: instant,
  completedAt: instant,
  configVersion: integer,
  planOffset: integer,
  reviewOffset: integer,
  pending: integer,
  updated: integer,
  unchanged: integer,
  skipped: integer,
  reviewedByUid: string,
  executedByUid: string,
  lastError: { type: ['string', 'null'] },
  planCounts: { type: 'object', additionalProperties: integer },
  detailsDeletedAt: instant,
});
const boolean = { type: 'boolean' };
schemas.ImportRow = {
  type: 'object',
  properties: {
    index: integer,
    sourceRow: integer,
    classification: {
      type: 'string',
      enum: [
        'New',
        'Update',
        'Unchanged',
        'Conflict',
        'Duplicate',
        'Invalid',
        'Restricted',
      ],
    },
    decision: { type: 'string', enum: ['pending', 'accept', 'skip'] },
    outcome: {
      type: 'string',
      enum: ['Created', 'Updated', 'Unchanged', 'Duplicate', 'Skipped'],
    },
    reason: string,
    error: string,
    leadId: { type: ['string', 'null'] },
    expectedLeadVersion: integer,
    initialComparison: boolean,
    committedAt: instant,
    committedByUid: string,
    reviewedByUid: string,
    row: {
      type: 'object',
      description:
        'Authorized parsed workbook data, including normalized matching fields. Not telemetry.',
    },
    clearFields: { type: 'array', items: string },
    incomingFields: { type: 'array', items: string },
    mapped: { type: 'array', items: string },
    relatedSourceRows: { type: 'array', items: integer },
    candidates: {
      type: 'array',
      items: object({
        id: string,
        name: string,
        phone: string,
        email: string,
        company: string,
        archived: boolean,
      }),
    },
    changes: {
      type: 'array',
      items: object(
        {
          key: string,
          current: {},
          incoming: {},
          conflict: boolean,
          explicitClear: boolean,
        },
        ['key', 'current', 'incoming', 'conflict'],
      ),
    },
    commentChanges: { type: 'array', items: { type: 'object' } },
  },
  required: ['index'],
};
schemas.Summary = object({
  total: integer,
  newLeads: integer,
  due: integer,
  calls: integer,
  connected: integer,
  period: string,
});
schemas.CallSaved = object({ activity: ref('Activity'), lead: ref('Lead') });
schemas.Ok = object({ ok: { type: 'boolean' } });
schemas.PersonalAccessToken = object(
  {
    id: string,
    name: string,
    prefix: string,
    scopes: {
      type: 'array',
      items: { type: 'string', enum: TOKEN_SCOPES.map((s) => s.id) },
    },
    createdAt: instant,
    expiresAt: instant,
    lastUsedAt: nullableInstant,
    revokedAt: nullableInstant,
    active: { type: 'boolean' },
  },
  ['id', 'name', 'prefix', 'scopes', 'createdAt', 'expiresAt', 'active'],
);
schemas.TokenCreated = object(
  {
    token: {
      type: 'string',
      readOnly: true,
      description:
        'One-time raw Bearer credential. Store securely; never put in a URL.',
    },
    personalAccessToken: ref('PersonalAccessToken'),
  },
  ['token', 'personalAccessToken'],
);
schemas.TokenPage = object(
  {
    items: { type: 'array', items: ref('PersonalAccessToken') },
    nextCursor: { type: ['string', 'null'] },
    availableScopes: {
      type: 'array',
      items: object({ id: string, description: string, capability: string }),
    },
    maxActiveTokens: { type: 'integer', const: 20 },
  },
  ['items', 'nextCursor', 'availableScopes', 'maxActiveTokens'],
);
const researchSchemas={ResearchSettingsPatch,ResearchVersion,ScanInput,ConversationInput,QuestionInput};
for(const [name,schema]of Object.entries(researchSchemas))schemas[name]=z.toJSONSchema(schema,{io:'input'});
schemas.ResearchSettings=z.toJSONSchema(z.object(Object.fromEntries(Object.entries(ResearchSettingsPatch.shape).filter(([key])=>key!=='expectedVersion'))).extend({version:z.number().int().positive()}));
const researchTheme={type:'object',required:['label','evidence'],properties:{label:{type:'string'},evidence:{type:'array',items:{type:'object',required:['sourceId','quote'],properties:{sourceId:{type:'string'},quote:{type:'string'}}}}}};
schemas.ResearchScan={type:'object',required:['id','status','version'],properties:{id:{type:'string'},status:{type:'string',enum:['Pending','Running','Completed','Stale','Deleting']},version:{type:'integer'},scanned:{type:['integer','null']},findings:{type:['integer','null']},createdAt:{type:'string'},updatedAt:{type:'string'},summaryStatus:{type:['string','null'],enum:['Pending','Completed','Failed',null]},summary:{type:['object','null'],properties:{themes:{type:'array',items:researchTheme},sampledFindings:{type:'integer'},totalFindings:{type:'integer'}}}}};
schemas.TeamMember={type:'object',required:['id','name','role','active','assigned','comments','calls','leadsWorked','stageChanges','pending','overdue','completed'],properties:{id:{type:'string'},name:{type:'string'},role:{type:'string'},active:{type:'boolean'},...Object.fromEntries(['assigned','comments','calls','connected','leadsWorked','stageChanges','pending','overdue','completed'].map(k=>[k,{type:'integer',minimum:0}])),lastActivityAt:{type:['string','null'],format:'date-time'},stages:{type:'array',items:{type:'object',properties:{label:{type:'string'},value:{type:'integer'}}}}}};
schemas.TeamSnapshot={type:'object',required:['generatedAt','since','until','days','timezone','members','trend','unassigned','unlistedAssigned','limits'],properties:{generatedAt:{type:'string',format:'date-time'},since:{type:'string',format:'date-time'},until:{type:'string',format:'date-time'},days:{type:'integer',minimum:1,maximum:91},timezone:{type:'string',const:'UTC'},members:{type:'array',maxItems:200,items:{$ref:'#/components/schemas/TeamMember'}},unassigned:{type:'integer'},unlistedAssigned:{type:'integer'},trend:{type:'array',maxItems:91,items:{type:'object',properties:{date:{type:'string',format:'date'},comments:{type:'integer'},calls:{type:'integer'}}}},limits:{type:'object',additionalProperties:{type:'integer'}}}};
schemas.TeamActivity={type:'object',required:['id','type','notes','createdAt','lead','revision'],properties:{id:{type:'string'},type:{type:'string',enum:['note','call']},notes:{type:'string',maxLength:4000},outcome:{type:['string','null']},createdAt:{type:'string',format:'date-time'},revision:{type:'integer'},lead:{type:'object',properties:{id:{type:'string'},name:{type:'string'},avatarId,photoId}}}};
schemas.LeadAssignee={type:'object',required:['id','name','active','leadAssignable'],properties:{id:{type:'string'},name:{type:'string'},active:{type:'boolean'},leadAssignable:{type:'boolean'}}};
schemas.ResearchLead={type:'object',required:['id'],properties:{id:{type:'string'},avatarId,photoId,version:{type:'integer'},name:{type:'string'},company:{type:'string'}}};
schemas.ResearchFinding={type:'object',required:['id','kind','count'],properties:{id:{type:'string'},kind:{type:'string',enum:['Review','SharedContact','IndexReview']},count:{type:'integer'},field:{type:'string'},value:{type:'string'},issues:{type:'array',items:{type:'string'}},leadIds:{type:'array',items:{type:'string'}},leads:{type:'array',items:{$ref:'#/components/schemas/ResearchLead'}}}};
schemas.AssistantConversation={type:'object',required:['id','version','status'],properties:{id:{type:'string'},version:{type:'integer'},status:{type:'string',enum:['Active','Stale','Deleting']},createdAt:{type:'string'},updatedAt:{type:'string'}}};
schemas.AssistantAnswer={type:'object',required:['state','text'],properties:{state:{type:'string',enum:['Grounded','Partial','Clarify','Insufficient','OutOfScope','Unavailable']},text:{type:'string'},count:{type:'integer'},hasResults:{type:'boolean'},resultType:{type:'string',enum:['leads','records']},groupOverflow:{type:'integer'},groups:{type:'object',additionalProperties:{type:'integer'}},fields:{type:'array',items:{type:'object',properties:{id:{type:'string'},label:{type:'string'},type:{type:'string'},options:{type:'array',items:{type:'string'}}}}},coverage:{type:'object',properties:{scanned:{type:'integer'},asOf:{type:'string'},timezone:{type:'string'},cohort:{type:'string'},window:{type:'object',properties:{startDate:{type:'string'},endDate:{type:'string'},timezone:{type:'string'}}}}},themes:{type:'array',items:researchTheme},sources:{type:'array',items:{type:'object',properties:{id:{type:'string'},leadId:{type:'string'},name:{type:'string'},text:{type:'string'}}}}}};
schemas.AssistantAnswer.properties.parts={type:'array',minItems:1,maxItems:4,items:{$ref:'#/components/schemas/AssistantAnswer'},description:'Independent grounded answers or focused clarifications for a compound question. Result pagination uses the zero-based part index.'};
schemas.AssistantRequest={type:'object',required:['id','status'],properties:{id:{type:'string'},jobId:{type:'string'},status:{type:'string',enum:['Pending','Completed','Failed','Stale','Cancelled']},version:{type:'integer'},question:{type:'string'},createdAt:{type:'string'},updatedAt:{type:'string'},answer:{$ref:'#/components/schemas/AssistantAnswer'}}};
schemas.ResearchIndex={type:'object',properties:{enabled:{type:'boolean'},status:{type:'string'},scanned:{type:'integer'},pending:{type:'integer'},failed:{type:'integer'},note:{type:'string'}}};

const responseFor = (method, url) => {
  if(url==='/lead-research-settings')return ref('ResearchSettings');
  if(url==='/lead-assistant/index')return ref('ResearchIndex');
  if(url.startsWith('/lead-hygiene/')) {
    if(method==='delete')return ref('Ok');
    if(url.endsWith('/leads'))return pageOf('ResearchLead');
    if(url.endsWith('/findings'))return pageOf('ResearchFinding');
    if(url==='/lead-hygiene/scans'&&method==='get')return pageOf('ResearchScan');
    return ref('ResearchScan');
  }
  if(url.startsWith('/lead-assistant/')) {
    if(method==='delete')return ref('Ok');
    if(url.endsWith('/messages'))return {...pageOf('AssistantRequest'),properties:{...pageOf('AssistantRequest').properties,conversation:ref('AssistantConversation')}};
    if(url.endsWith('/leads'))return {type:'object',properties:{items:{type:'array',items:{type:'object',properties:{id:{type:'string'},name:{type:'string'},company:{type:'string'},stage:{type:'string'},detail:{type:'string'},href:{type:'string',description:'Server-owned app detail path for the authorized source record.'}}}},nextCursor:{type:['string','null']}}};
    if(url.endsWith('/questions')||url.includes('/requests/'))return ref('AssistantRequest');
    if(url==='/lead-assistant/conversations'&&method==='get')return pageOf('AssistantConversation');
    return ref('AssistantConversation');
  }
  if (url === '/companies') {
    const names = { key: string, name: string };
    const summary = object({
      ...names, leadCount: integer, openTaskCount: { ...integer, description: 'Pending shared lead tasks only.' },
      assignedToUid: { type: ['string','null'], description: 'Common assignee, null when mixed or unassigned.' },
      multipleOwners: { type: 'boolean' }, hasMoreLeads: { type: 'boolean' },
      contactName: { type: ['string','null'], description: 'Most recent call contact, otherwise first named lead. Null when hidden or unavailable.' },
      lastContactAt: nullableInstant,
    });
    return object({
      items: { type: 'array', items: { oneOf: [{ ...object(names), additionalProperties: false }, summary] } },
      nextCursor: { type: ['string', 'null'] },
    });
  }
  if (url === '/personal-access-tokens')
    return ref(method === 'get' ? 'TokenPage' : 'TokenCreated');
  if (url.startsWith('/personal-access-tokens/')) return ref('Ok');
  if (url.endsWith('/journey'))
    return {
      type: 'object',
      required: ['items', 'nextCursor', 'currentStage', 'historyComplete'],
      properties: {
        items: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              leadId: { type: 'string' },
              from: { type: ['string', 'null'] },
              to: { type: 'string' },
              leadVersion: { type: 'integer' },
              createdAt: { type: 'string', format: 'date-time' },
              reason: { type: 'string' },
            },
          },
        },
        nextCursor: { type: ['string', 'null'] },
        currentStage: { type: 'string' },
        historyComplete: {
          type: 'boolean',
          description:
            'Whether an app-creation transition is recorded; never fabricated for legacy leads.',
        },
      },
    };
  if (url === '/lead-data-reset/preview') return ref('ResetPreview');
  if (url === '/lead-data-reset' && method === 'get') return ref('ResetStatus');
  if (url.startsWith('/lead-data-reset')) return ref('ResetJob');
  if (url.startsWith('/leads/batch')) return ref('BulkLeadResult');
  if (url.includes('/attachments'))
    return method === 'delete'
      ? ref('Ok')
      : url.endsWith('/attachments') && method === 'get'
        ? pageOf('Attachment')
        : ref('Attachment');
  if (url === '/workspace-settings') return ref('WorkspaceSettings');
  if (url === '/leads/export') return ref('LeadExportPage');
  if (url === '/ai-settings') return ref('AISettings');
  if (url === '/scoring-settings') return ref('ScoringConfig');
  if (url === '/lead-scores')
    return {
      type: 'object',
      properties: { items: { type: 'array', items: ref('LeadScore') } },
    };
  if (url.includes('/score')) return ref('LeadScore');
  if (url === '/dashboard') return ref('Dashboard');
  if (url === '/dashboard/insights') return ref('DashboardBrief');
  if (url === '/field-options') return ref('FieldOptions');
  if (method === 'delete' && url.startsWith('/tasks/')) return ref('Ok');
  if (url === '/me') return ref(method === 'get' ? 'Profile' : 'Preferences');
  if (url === '/summary') return ref('Summary');
  if (url.includes('/imports/') && url.endsWith('/errors'))
    return pageOf('ImportError');
  if (url === '/imports') return pageOf('ImportJob');
  if (url.endsWith('/rows') || url.endsWith('/report'))
    return pageOf('ImportRow');
  if (url.startsWith('/imports')) return ref('ImportJob');
  if (url.endsWith('/automatic-reminder') || url.includes('/corrections'))
    return ref('Activity');
  if (url.includes('/activities'))
    return method === 'get' ? pageOf('Activity') : ref('CallSaved');
  if (url.includes('/corrections')) return ref('Activity');
  if (url === '/members') return pageOf('Member');
  if (url.startsWith('/members/')) return ref('Member');
  if (url === '/invitations')
    return method === 'get' ? pageOf('Invitation') : ref('Invitation');
  if (url.includes('/invitations/')) return ref('Ok');
  if ((url === '/leads' || url === '/archived-leads') && method === 'get')
    return pageOf('Lead');
  if (url.endsWith('/archive')) return ref('Ok');
  if (url.endsWith('/restore')) return ref('Lead');
  if(url==='/leads/:id/tasks')return pageOf('Task');
  if(url==='/leads/:id/tasks/:taskId')return ref('Task');
  if (url.startsWith('/leads')) return ref('Lead');
  if (url === '/tasks' && method === 'get') return pageOf('Task');
  if (url.startsWith('/tasks')) return ref('Task');
  if (url === '/notifications' && method === 'get')
    return pageOf('Notification');
  if (url === '/devices')
    return method === 'get' ? pageOf('Device') : ref('Device');
  return ref('Ok');
};
const source = await readFile(
  new URL('../functions/src/app.js', import.meta.url),
  'utf8',
);
schemas.EmailDelivery = object({
  id: string,
  event: schemas.EmailPreview.properties.template,
  createdAt: instant,
  state: { type: 'string', enum: ['Queued','Accepted','Delivered','Delayed','Failed','Suppressed'] },
  attempts: { type: 'integer', minimum: 0, maximum: 4 },
  reason: { type: ['string', 'null'] },
}, ['id', 'event', 'createdAt', 'state', 'attempts', 'reason']);
schemas.EmailBetaLead = object({ id: string, name: string, avatarId, photoId });
schemas.EmailBetaThread = object({
  id: string, subject: string, correspondent: string, updatedAt: string, latestMessageId: string,
  lastDirection: { type: 'string', enum: ['inbound','outbound'] },
  version: { type: 'integer' }, unread: { type: 'boolean' }, canSend: { type: 'boolean' },
  lead: { anyOf: [ref('EmailBetaLead'), { type: 'null' }] }, preview: { type: 'string', maxLength: 160 },
}, ['id','subject','correspondent','updatedAt','latestMessageId','lastDirection','version','unread','canSend','lead']);
schemas.EmailBetaMessage = object({
  id: string, direction: { type: 'string', enum: ['inbound','outbound'] }, body: string, createdAt: string, state: string,
  attachments: { type: 'boolean' }, truncated: { type: 'boolean' }, formatVersion: { type: 'integer', enum: [1, 2] }, html: { type: 'string', maxLength: 48000 },
}, ['id','direction','body','createdAt','state','attachments','truncated']);
schemas.EmailBetaThreadDetail = {
  allOf: [ref('EmailBetaThread'), object({ messages: { type: 'array', maxItems: 25, items: ref('EmailBetaMessage') },
    nextCursor: { type: ['string','null'] } })],
};
schemas.CalendarSubscriptionChange = z.toJSONSchema(subscriptionChange);
schemas.CalendarSubscription = object({
  enabled: { type: 'boolean' }, active: { type: 'boolean' }, version: { type: 'integer', minimum: 0 },
}, ['enabled','active','version']);
const endpoints = [
  ...source.matchAll(
    /route\(\s*['"](get|post|put|patch|delete)['"]\s*,\s*['"]([^'"]+)['"]\s*,\s*([^,]+),/g,
  ),
].map((m) => ({
  method: m[1],
  url: m[2],
  capability:
    m[3].trim() === 'null'
      ? 'Active workspace membership'
      : m[3].replaceAll("'", '').replaceAll('"', '').trim(),
}));
endpoints.push(
  { method: 'get', url: '/me', capability: 'Google sign-in' },
  {
    method: 'post',
    url: '/invitations/:id/accept',
    capability: 'Matching verified Google identity',
  },
  { method: 'post', url: '/email/receipts/resend', capability: 'Resend webhook signature' },
  { method: 'post', url: '/email/beta/receipts/resend', capability: 'Resend webhook signature' },
);
const bodyFor = (m, u) =>
  u === '/calendar/subscription' && m === 'post' ? 'CalendarSubscriptionChange' :
  u === '/email/beta/settings' ? 'BetaSettings' :
  u === '/email/threads' && m === 'post' ? 'BetaCompose' :
  u === '/email/threads/:id/replies' ? 'BetaReply' :
  u === '/email/threads/:id/lead' ? 'BetaLink' :
  u === '/email/threads/:id/read' ? 'BetaRead' :
  u === '/email/threads/:id' && m === 'delete' ? 'BetaDelete' :
  u === '/email/settings' ? 'EmailSettingsPatch' :
  u === '/email/preferences' ? 'EmailPreferencesPatch' :
  u === '/email/test' ? 'EmailTest' :
  u === '/email/preview' ? 'EmailPreview' :
  u === '/email/invitations/:id/resend' ? 'EmailInvitationResend' :
  u === '/leads/:id/tasks/:taskId/assignment' ? 'TaskAssignment' :
  u==='/lead-research-settings' ? 'ResearchSettingsPatch' :
  u.startsWith('/lead-hygiene/') || u.startsWith('/lead-assistant/') ?
    (m==='delete'||u.endsWith('/summary')?'ResearchVersion':u.endsWith('/questions')?'QuestionInput':u==='/lead-hygiene/scans'?'ScanInput':'ConversationInput') :
  u === '/lead-data-reset/preview'
    ? 'EmptyInput'
    : u === '/lead-data-reset' && m === 'post'
      ? 'ResetConfirmation'
      : u === '/lead-data-reset/:id/resume'
        ? 'ResetResume'
        : u.startsWith('/leads/batch')
          ? 'BulkLeadInput'
          : u === '/leads/:id/attachments' && m === 'post'
            ? 'AttachmentInput'
            : u === '/leads/:id/attachments/:attachmentId' && m === 'delete'
              ? 'AttachmentDelete'
              : u === '/workspace-settings'
                ? 'WorkspaceSettingsPatch'
                : u === '/leads/export'
                  ? 'LeadExportInput'
                  : u === '/personal-access-tokens' && m === 'post'
                    ? 'TokenInput'
                    : u === '/ai-settings'
                      ? 'AISettingsPatch'
                      : u === '/scoring-settings'
                        ? 'ScoringPatch'
                        : u.endsWith('/score/refresh') ||
                            u === '/dashboard/insights'
                          ? 'EmptyInput'
                          : u === '/field-options'
                            ? 'FieldOptionsPatch'
                            : u.endsWith('/assignment')
                              ? 'AssignmentPatch'
                              : u === '/notifications/:id'
                                ? 'NotificationPatch'
                                : u === '/me'
                                  ? 'Preferences'
                                  : u.endsWith('/automatic-reminder')
                                    ? 'AutomaticReminderAction'
                                    : u === '/leads'
                                      ? 'LeadCreateInput'
                                      : u === '/leads/:id'
                                        ? 'LeadPatch'
                                        : u==='/leads/:id/tasks/:taskId' ? 'SharedTaskPatch'
                                        : u.endsWith('/activities')
                                          ? 'ActivityInput'
                                          : u === '/tasks'
                                            ? 'SharedTaskInput'
                                            : u === '/tasks/:id'
                                              ? m === 'delete'
                                                ? 'TaskDelete'
                                                : 'TaskPatch'
                                              : u === '/invitations'
                                                ? 'GrantInput'
                                                : u === '/members/:uid'
                                                  ? 'MemberPatch'
                                                  : u === '/devices'
                                                    ? 'DeviceInput'
                                                    : u === '/imports/:id' &&
                                                        m === 'delete'
                                                      ? 'ImportDelete'
                                                      : u ===
                                                          '/imports/:id/rows/:index'
                                                        ? 'ImportDecision'
                                                        : [
                                                              '/imports/:id/plan',
                                                              '/imports/:id/review',
                                                              '/imports/:id/refresh',
                                                            ].includes(u)
                                                          ? 'ImportVersion'
                                                          : u ===
                                                              '/imports/:id/commit'
                                                            ? 'ImportCommit'
                                                            : u ===
                                                                '/imports/preview'
                                                              ? 'ImportInput'
                                                              : null;
const savedReplayRoutes = new Set([
  'post /lead-hygiene/scans',
  'post /lead-assistant/conversations',
  'post /lead-assistant/conversations/:id/questions',
  'post /leads',
  'post /leads/:id/attachments',
  'post /leads/batch',
  'post /leads/:id/activities',
  'post /activities/:id/corrections',
  'post /tasks',
  'post /email/test',
  'post /email/invitations/:id/resend',
  'patch /leads/:id/tasks/:taskId/assignment',
  'patch /leads/:id/tasks/:taskId',
  'post /invitations',
  'post /imports/preview',
  'post /imports/:id/commit',
]);
const paths = {};
for (const e of endpoints) {
  const url = '/api/v1' + e.url.replace(/:([a-zA-Z]+)/g, '{$1}');
  const operation = {
    operationId: e.method + e.url.replace(/[^a-zA-Z]/g, '_'),
    summary: e.method.toUpperCase() + ' ' + e.url,
    description: `Requires: ${e.capability}.${e.url === '/ai-settings' ? ' Admin-only workspace AI preferences; blank instructions restore defaults. Changes invalidate summary caches and stale generation cannot publish.' : ''} ${PAT_ROUTES[e.method + ' ' + e.url] ? 'Personal access token scope: ' + PAT_ROUTES[e.method + ' ' + e.url] + '.' : 'Google sign-in and App Check required; personal access tokens are not accepted.'} Server verifies current membership and assigned/all lead scope. Private responses use Cache-Control: no-store.${e.url === '/leads/export' ? ' Paged report data, not a binary file. Export must be enabled. Uses all supplied lead filters; selected available columns only. Follow nextCursor, including sparse pages, until null. Cursors bind filters, column order, field configuration and workspace policy. Audit records contain counts only. Maximum 120 pages per user per minute. Rows reflect current values while paging, not a transactional snapshot.' : ''}${e.url === '/workspace-settings' ? ' PATCH requires Admin role and members:write. assignedOnly defaults true and caps non-admin scope; false restores each member’s configured scope. exportsEnabled is the workspace-wide report switch and defaults true. memberExportsEnabled and memberIntelligenceEnabled apply only to non-Admins, default true, and preserve saved values when omitted. Reads are allowed to active workspace members.' : ''}${e.url === '/leads/:id/activities' && e.method === 'post' ? ' Including stage requires leads:edit; including a manual followUp requires tasks:write. Notes may trigger automatic reminder analysis according to owner preferences.' : ''}${e.url === '/personal-access-tokens' && e.method === 'post' ? ' Admin-only. Do not send Idempotency-Key. Token is shown once; list and delete metadata never include the credential or its hash.' : ''}`,
    tags: [e.url.split('/')[1]],
    security: PAT_ROUTES[e.method + ' ' + e.url]
      ? [{ personalAccessToken: [] }, { firebaseIdToken: [], appCheck: [] }]
      : [{ firebaseIdToken: [], appCheck: [] }],
    'x-personal-access-token-scope': PAT_ROUTES[e.method + ' ' + e.url] || null,
    parameters: [],
    responses: {
      200: {
        description: 'Successful response',
        content: { 'application/json': { schema: { type: 'object' } } },
      },
      ...Object.fromEntries(
        [400, 401, 403, 404, 409, 413, 429, 500, 502, 503].map((status) => [
          status,
          {
            description: {
              400: 'Validation failure or BAD_JSON for malformed JSON; parser errors never echo request content',
              401: 'Missing, invalid, expired or revoked credential',
              403: 'Permission denied',
              404: 'Resource unavailable',
              409: 'Duplicate, stale version or conflict',
              413: 'PAYLOAD_TOO_LARGE: request exceeds the endpoint body limit',
              429: 'Rate limited',
              500: 'Internal failure',
              502: 'AI response could not be grounded',
              503: 'Dependency or account verification temporarily unavailable',
            }[status],
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Error' },
              },
            },
          },
        ]),
      ),
    },
  };
  if (e.method === 'get' && e.url === '/me')
    operation.parameters.push({
      in: 'query', name: 'includeCacheRevision', required: false,
      schema: { type: 'string', enum: ['1'] },
      description: 'Request a workspace revision for an active Google member with leads:read.',
    });
  if (e.url === '/imports')
    for (const name of ['status', 'uploader', 'from', 'to'])
      operation.parameters.push({
        in: 'query',
        name,
        required: false,
        schema: { type: 'string' },
        description:
          name === 'uploader'
            ? 'Creator UID; shared access is required to select another member'
            : name === 'from' || name === 'to'
              ? 'ISO date-time, inclusive'
              : 'Import lifecycle status',
      });
  for (const [, name] of e.url.matchAll(/:([a-zA-Z]+)/g))
    operation.parameters.push({
      in: 'path',
      name,
      required: true,
      schema: { type: 'string' },
    });
  if (
    e.method === 'get' &&
    !e.url.includes('/:') &&
    e.url !== '/me' &&
    e.url !== '/summary' &&
    ![
      '/lead-data-reset',
      '/lead-scores',
      '/tasks',
      '/calendar/snapshot',
      '/calendar/subscription',
      '/me/activity',
      '/ai-settings',
      '/workspace-settings',
      '/scoring-settings',
      '/dashboard',
      '/team',
      '/field-options',
      '/email/settings',
      '/email/beta/settings',
      '/email/threads',
      '/email/preferences',
    ].includes(e.url)
  ) {
    operation.parameters.push(
      {
        in: 'query',
        name: 'limit',
        schema: { type: 'integer', minimum: 1, maximum: 100, default: 30 },
      },
      {
        in: 'query',
        name: 'cursor',
        schema: { type: 'string' },
        description:
          'Opaque signed cursor bound to filters, identity and membership version.',
      },
    );
    operation.responses[200].content['application/json'].schema = {
      $ref: '#/components/schemas/Page',
    };
  }
  if(e.method==='post'&&e.url==='/leads')
    operation.description+=' Customer name is optional. Manual browser entries need a phone number and enquiry date. Approved legacy-review and scoped PAT inputs retain their contact compatibility. Omit assignedToUid to assign the lead to the creator. Only Admins with assignments:write can supply an active member with lead access. PATs also require the assignments:write scope when this field is supplied.';
  if (e.method === 'patch' && e.url === '/leads/:id') {
    operation.description += ' Admins with assignments:write and leads:edit can include assignedToUid to change ownership with other fields in one transaction. Tokens require both scopes. Use an eligible member ID, null to unassign, or omit to keep the owner. Reassignment cancels pending outreach. Archived leads cannot be reassigned.';
    operation.description += ' Set avatarId to sd-01 through sd-25, send null for automatic selection, or omit it to preserve the choice. Avatar edits require current lead edit access and an active lead. Send a UUID Idempotency-Key for safe replay. After an uncertain response, read fresh lead detail before retrying.';
    operation.parameters.push({ in: 'header', name: 'Idempotency-Key', required: false,
      schema: { type: 'string', format: 'uuid' }, description: 'Optional for avatar or assignment edits. Reuse the key with the same body after reconciliation. Existing clients may omit it.' });
  }
  if(e.method==='patch'&&['/tasks/:id','/leads/:id/tasks/:taskId'].includes(e.url))
    operation.description+=' In the browser workspace, task completion, changed due times and reopening require a nonblank comment (up to 500 characters). Reopen completed tasks with state Pending and a future dueAt. Recheck current lead access, recipient eligibility and outreach suppression. Supported personal-access-token task updates retain their previous validation.';
  if (e.url === '/tasks' && e.method === 'get') {
    operation.description += ' A digest may supply from, until and tz together with state=Completed and view=accessible to read your own shared completions for one local week.';
    for (const name of ['from', 'until', 'tz'])
      operation.parameters.push({ in: 'query', name, schema: { type: 'string', ...(name !== 'tz' ? { format: 'date' } : {}) }, description: name === 'tz' ? 'IANA reporting timezone' : name === 'from' ? 'Inclusive local start date' : 'Exclusive local end date seven days after from' });
  }
  if (e.url === '/tasks' && e.method === 'post' || e.url === '/leads/:id/tasks/:taskId/assignment')
    operation.description += ' Assigning a shared task needs Google sign-in, assignments:write and leads:edit. The recipient must be an active member who can view that lead; private reminders cannot be reassigned.';
  if (e.url.startsWith('/email/') && !e.url.startsWith('/email/beta/') && !e.url.startsWith('/email/threads') && !e.url.endsWith('/resend') || e.url.includes('/invitations/:id/resend')) {
    operation.description += e.url.endsWith('/preferences')
      ? ' Reads and updates only your email preferences. Opt-ins default off. Schedules use local time and an IANA timezone. PATCH requires expectedVersion.'
      : ' Admin only. Settings start paused. Test sends use a controlled destination, are independently rate limited and return a queued result. Delivery history omits addresses and external identifiers.';
  }
  if (e.url === '/email/receipts/resend' || e.url === '/email/beta/receipts/resend') {
    operation.security = [{ resendSignature: [] }];
    operation.description = 'Provider-only callback. Verifies Resend headers and the original uncompressed JSON bytes, up to 32 KiB. Per-instance limit of 120 requests per minute. Duplicate, unrelated and out-of-order callbacks are safe to retry.';
    operation.requestBody = { required: true, content: { 'application/json': { schema: { type: 'object' } } } };
    for (const name of ['svix-id', 'svix-timestamp'])
      operation.parameters.push({ in: 'header', name, required: true, schema: { type: 'string' } });
  }
  if(e.method==='post'&&e.url==='/leads/export')
    operation.description+=' Non-Admin members need an individual Allow or an enabled memberExportsEnabled default if they inherit it. Individual Block overrides the default. The workspace exportsEnabled switch applies to everyone. Denied reports return 403 EXPORT_DISABLED. Set includeComments=true to include scoped recorded notes. Pages are then capped at ten lead rows and 200 notes per lead. More notes cause an explicit limit error.';
  if (e.method === 'patch' && e.url === '/members/:uid') {
    operation.description += ' Admin only. Set leadExportAccess to inherit, allow, or deny for a non-Admin. Omitting it preserves the saved choice. Requires the current expectedVersion.';
    operation.responses[200].content['application/json'].schema = ref('Member');
  }
  if (['/dashboard/insights', '/lead-scores', '/leads/:id/score', '/leads/:id/score/refresh'].includes(e.url))
    operation.description += ' Non-Admins require AvinyaIntelligence access. A disabled feature returns 403 INTELLIGENCE_DISABLED.';
  if (e.url === '/activities/:id/automatic-reminder')
    operation.description += ' Retrying note analysis requires AvinyaIntelligence access. Manual reminder actions retain their existing permissions.';
  if (e.url === '/dashboard')
    operation.description += ' Score data is excluded for members without AvinyaIntelligence access.';
  if(e.url==='/team'||e.url==='/team/members/:uid/activities'){
    operation.description+=' Admin role is always required; Google sessions also require members:write. PATs require explicit team:read scope. Recorded activity uses UTC calendar days (7/30/90; default 30), bounded scans and current lead scope. Imported text, deleted-source activities and personal reminders are excluded. No employee rating or online status. Counts are current reads, not a transactional snapshot. Access is rechecked before publication. 413 TEAM_LIMIT rejects oversized reports rather than partial totals; 409 TEAM_STALE requires refresh.';
    operation.parameters.push({in:'query',name:'days',schema:{type:'integer',enum:[7,30,90],default:30}});
    for (const name of ['from','to']) operation.parameters.push({in:'query',name,schema:{type:'string',format:'date-time'},description:'Both bounds are required together and replace days. Inclusive UTC instants with milliseconds. Maximum 90 days. Reuse the exact bounds with a cursor.'});
    operation.responses[200].content['application/json'].schema=e.url==='/team'?ref('TeamSnapshot'):pageOf('TeamActivity');
    if(e.url!=='/team')operation.parameters.push({in:'query',name:'limit',schema:{type:'integer',minimum:1,maximum:100,default:30}},{in:'query',name:'cursor',schema:{type:'string'},description:'Encrypted continuation bound to member, period, requester and current access. Sparse pages can continue.'});
  }
  if (e.url === '/companies') {
    operation.description += ' Distinct company names from accessible active leads. The company field must be visible. Results group by trimmed lowercase name, using one bounded lead index page. Follow nextCursor for more companies.';
    operation.parameters.push({ in: 'query', name: 'search', schema: { type: 'string', maxLength: 200 }, description: 'Case-insensitive company name prefix.' });
    operation.parameters.push({ in: 'query', name: 'view', schema: { type: 'string', enum: ['summary'] },
      description: 'Google member and App Check only. Omit for names only. Summary totals count this page of leads. Merge repeated keys across pages until hasMoreLeads is false.' });
  }
  if (e.url === '/imports/preview') operation.description += ' Reviewed spreadsheet rows can include leadId and leadVersion. In update mode an exact current version permits bulk approval of changed fields. Stale differences require row review. Blank values preserve existing fields. Sales stages must resolve to an active workspace choice.';
  if(e.url==='/lead-assignees'){operation.description+=' Admin-only minimal assignee directory, including inactive members. leadAssignable identifies active recipients with lead access. Google sessions require members:write; PATs require explicit people:read scope. No account email or capabilities are returned.';operation.responses[200].content['application/json'].schema=pageOf('LeadAssignee');}
  if(e.url==='/lead-assistant/requests/:id/leads')operation.parameters.push({in:'query',name:'part',schema:{type:'integer',minimum:0,maximum:3,default:0},description:'Zero-based answer part. The signed cursor is bound to this result set; a different part cannot reuse it.'});
  if (e.method === 'get' && e.url === '/tasks') {
    operation.responses[200].content['application/json'].schema = pageOf('Task');
    operation.description += ' A calendar range requires view=accessible and all three due-range parameters. Maximum 42 calendar days, ordered by stored dueAt then task id. Not combined with the separate from/until/tz completion window. Current membership, lead access and private reminder ownership apply on every request.';
    operation.parameters.push(
      {in:'query', name:'view', schema:{type:'string', enum:['accessible']}, description:'Google/App Check member-only accessible lead work plus own personal reminders. Omit for legacy recipient-only tasks. PAT cannot opt in.'},
      {in:'query', name:'dueFrom', schema:{type:'string', format:'date'}, description:'First visible local calendar day, inclusive.'},
      {in:'query', name:'dueUntil', schema:{type:'string', format:'date'}, description:'Local calendar day immediately after the last visible day, exclusive.'},
      {in:'query', name:'dueTimezone', schema:{type:'string', maxLength:100}, description:'IANA display timezone for both due-range boundaries.'},
      {in:'query', name:'limit', schema:{type:'integer', minimum:1, maximum:100, default:30}},
      {in:'query', name:'cursor', schema:{type:'string'}, description:'Opaque continuation; accessible cursors bind the range, state filter, member and current scope. Follow nextCursor even if a page is empty.'},
    );
  }
  if(e.method==='get'&&e.url==='/leads/:id/tasks')operation.parameters.push(
    {in:'query',name:'limit',schema:{type:'integer',minimum:1,maximum:100,default:30}},
    {in:'query',name:'cursor',schema:{type:'string'},description:'Opaque signed continuation bound to lead, state filter and current membership.'},
  );
  if(e.method==='patch'&&e.url==='/leads/:id/tasks/:taskId')operation.parameters.push({in:'header',name:'Idempotency-Key',required:true,schema:{type:'string',format:'uuid'},description:'Reuse the same UUID and body after an uncertain response. Current lead edit access is rechecked on replay.'});
  if (e.url === '/lead-scores')
    operation.parameters.push({
      in: 'query',
      name: 'ids',
      required: true,
      schema: { type: 'string' },
      description:
        'Comma-separated lead IDs, at most 100. Every ID must be within the caller scope.',
    });
  if (e.method === 'get' && e.url === '/leads')
    for (const name of ['stage', 'source', 'assignedToUid', 'search', 'field'])
      operation.parameters.push({
        in: 'query',
        name,
        schema:
          name === 'stage'
            ? { type: 'string' }
            : name === 'field'
              ? {
                  type: 'string',
                  enum: [
                    'all',
                    'name',
                    'company',
                    'phone',
                    'email',
                    'location',
                    'zone',
                  ],
                }
              : { type: 'string' },
        description:
          name === 'search'
            ? 'Use field=all to search lead text, phone digits and recorded notes. With column filters, case-insensitive contains search; city/sector use the same scanning path. Legacy queries without filters retain name/company prefix and normalized exact contact matching.'
            : undefined,
      });
  if (e.method === 'get' && e.url === '/leads')
    operation.parameters.push({
      in: 'query',
      name: 'filters',
      content: {
        'application/json': { schema: ref('LeadFilters'), example: [] },
      },
      description:
        'AND-combined column filters. Use JSON in the filters query parameter. Case-insensitive contains/equals/startsWith, empty/notEmpty and before/after for dates. The additive exact operator supports company, source, stage and configured custom choices. Company compares normalized names. Source, stage and choice values compare case, spaces and Unicode literally. Multi-select matches an array element or a legacy string in the bounded scoped scan. Indexed exact predicates use document-ID ordering. Existing equals behavior is unchanged. Signed continuation cursors bind all filters and identity. Empty pages may still have nextCursor; continue until null. Use field=all to include historical notes, including imported note rows.',
    });
  if (e.method === 'get' && (e.url === '/tasks'||e.url === '/leads/:id/tasks'))
    for (const name of e.url === '/tasks' ? ['state','leadId'] : ['state'])
      operation.parameters.push({
        in: 'query',
        name,
        schema: { type: 'string' },
      });
  if (
    e.method === 'post' &&
    !e.url.includes('/accept') &&
    !e.url.endsWith('/test') &&
    !e.url.endsWith('/archive') &&
    e.url !== '/dashboard/insights' &&
    e.url !== '/personal-access-tokens' &&
    !e.url.endsWith('/receipts/resend') &&
    e.url !== '/leads/batch/preview' &&
    !e.url.endsWith('/score/refresh') &&
    e.url !== '/lead-data-reset/preview' &&
    e.url !== '/lead-data-reset/:id/resume'
  )
    operation.parameters.push({
      in: 'header',
      name: 'Idempotency-Key',
      required: e.url !== '/devices',
      schema: { type: 'string', format: 'uuid' },
      description: 'Reuse the same key and body after an uncertain response.',
    });
  if (e.url.startsWith('/lead-data-reset'))
    operation.description +=
      ' Google/App Check Admin-only; PAT denied. Clear all active/archived leads and related data, retain users/configuration and standalone reminders. Preview expires after ten minutes; confirmation includes concurrent additions. Cleanup waits five minutes then runs in bounded resumable batches; lead mutations return LEAD_DATA_RESET (503) while active/blocked. Old idempotency receipts are redacted and return RESET_REQUEST_EXPIRED (409). No cancel after acceptance.';
  const body = bodyFor(e.method, e.url);
  if (body && ['post', 'patch', 'delete'].includes(e.method))
    operation.requestBody = {
      required: true,
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/' + body },
        },
      },
    };
  if (e.url === '/field-options') operation.description += ' The active Product dropdown uses multi-select. Legacy single values remain readable. Admins can submit renameChoice with expectedVersion to replace an existing choice on all matching active and archived leads. Renames update a central label. The physical write count can be zero. Only legacy pending jobs run in batches. Another field settings write while a rename is pending returns 409 CHOICE_RENAME_PENDING.';
  if (e.url.endsWith('/restore')) operation.description += ' Restore an accessible archived lead using expectedVersion. Retains suppression, assignment and shared contact ownership. Conflicting newly acquired contacts return DUPLICATE. Atomically records an actor-attributed restore activity and lifecycle event. Cancelled outreach is never rescheduled.';
  if (e.url.endsWith('/archive')) operation.description += ' The first archive transition atomically records an actor-attributed Lead archived activity. Repeating with the current archived version returns OK without another activity. Only Pending outreach tasks are cancelled; administrative tasks retain their state.';
  if (e.url.endsWith('/archive') || e.url.endsWith('/restore'))
    operation.requestBody = {
      required: true,
      content: { 'application/json': { schema: ref('ArchiveInput') } },
    };
  if (e.url.includes('/corrections'))
    operation.requestBody = {
      required: true,
      content: {
        'application/json': {
          schema: z.toJSONSchema(
            contracts.ActivityInput.omit({
              followUp: true,
              stage: true,
              expectedVersion: true,
            }).extend({ expectedRevision: z.number().int().positive() }),
          ),
        },
      },
    };
  operation.responses[200].content['application/json'].schema = responseFor(
    e.method,
    e.url,
  );
  operation.responses[200].headers = {
    'Cache-Control': { schema: { type: 'string', const: 'no-store' } },
    'X-Request-Id': { schema: { type: 'string', format: 'uuid' } },
    'X-App-Version': { schema: { type: 'string' } },
  };
  for (const response of Object.values(operation.responses)) {
    response.headers = { ...operation.responses[200].headers };
  }
  operation.responses[401].headers['WWW-Authenticate'] = {
    schema: { type: 'string' },
    description: 'Bearer authentication challenge',
  };
  operation.responses[429].headers['Retry-After'] = {
    schema: { type: 'string', const: '60' },
    description: 'Wait at least 60 seconds before retrying',
  };

  if (e.url.startsWith('/leads/batch'))
    operation.description +=
      ' Explicit selection of 1–25 unique lead IDs and expected versions. Preview writes nothing; apply is atomic and requires a UUID Idempotency-Key. Current access, all versions, field definitions and assignee are rechecked at commit. Identity/contact/discussion/suppression fields are excluded. Assignment changes cancel pending tasks and notify new owners; PAT reassignment also requires assignments:write.';
  if (e.url.includes('/attachments'))
    operation.description +=
      ' Private lead files in Firebase Storage. 8 MiB per file, 50 active/pending per lead. Metadata reservation requires UUID Idempotency-Key; PUT uploads application/octet-stream after type/size checks. Same bytes can be retried for one hour. Only the reserver can complete an upload. No public download URL is issued; current membership, token and lead scope are rechecked for downloads. Removal hides access immediately and schedules physical cleanup; abandoned pending uploads expire.';
  if (e.url.endsWith('/attachments') && e.method === 'get')
    operation.parameters.push(
      {
        in: 'query',
        name: 'limit',
        schema: { type: 'integer', minimum: 1, maximum: 100, default: 30 },
      },
      { in: 'query', name: 'cursor', schema: { type: 'string' } },
    );
  if (e.url.endsWith('/content') && e.method === 'put')
    operation.requestBody = {
      required: true,
      content: {
        'application/octet-stream': {
          schema: { type: 'string', format: 'binary', maxLength: 8388608 },
        },
      },
    };
  if (e.url.endsWith('/content') && e.method === 'get')
    operation.responses[200] = {
      description:
        'Authenticated forced file download; Cache-Control no-store and nosniff. No redirect or permanent URL.',
      headers: { 'Content-Disposition': { schema: { type: 'string' } } },
      content: {
        'application/octet-stream': {
          schema: { type: 'string', format: 'binary' },
        },
      },
    };

  if (e.url === '/me/activity') {
    operation.description += ' Returns only the active Google member’s own counters for manually logged lead calls and shared tasks they completed after rollout. Counts are grouped by the timezone saved when each action happened. The display covers 13 weeks including the current week. No lead, task or account details are returned.';
    operation.responses[200].content['application/json'].schema = object({
      timezone: string,
      currentStreak: {type:'integer', minimum:0},
      bestStreak: {type:'integer', minimum:0},
      days: {type:'array', maxItems:91, items:object({date:{type:'string', format:'date'}, count:{type:'integer', minimum:0}})},
    });
  }
  if (e.url === '/calendar/subscription') {
    operation.description += ' One private calendar per member. Availability depends on this environment’s privacy gate. When paused, enabled is false, create and rotate return 404 and an existing link can still be revoked. Read status before create, rotate or revoke. The HTTPS URL is a secret returned only on first creation or rotation. Never log or cache it. Recheck status after an uncertain result and rotate if necessary.';
    operation.responses[200].content['application/json'].schema = e.method === 'post'
      ? { allOf: [ref('CalendarSubscription'), { type: 'object', properties: { url: { type: 'string', format: 'uri', readOnly: true } } }] }
      : ref('CalendarSubscription');
  }
  if (e.url === '/calendar/snapshot') {
    operation.description += ' Downloads a one-time iCalendar snapshot of up to 100 eligible personal reminders and assigned lead tasks due in the next 30 days. It contains generic titles, opaque UIDs and due times. Access and suppression are checked again. A snapshot does not refresh automatically.';
    operation.responses[200] = {
      description: 'Private iCalendar download',
      headers: { ...operation.responses[200].headers, 'Content-Disposition': { schema: { type: 'string' } } },
      content: { 'text/calendar': { schema: { type: 'string', format: 'binary' } } },
    };
    operation.responses[204] = { description: 'There are no eligible upcoming tasks.' };
    operation.responses[413] = { ...operation.responses[400], description: 'Calendar snapshot exceeds the bounded task limit.' };
  }

  if (e.url.includes('/attachments'))
    for (const [status, description] of [
      [413, 'File exceeds 8 MiB'],
      [415, 'Binary upload requires application/octet-stream'],
    ])
      operation.responses[status] = {
        ...operation.responses[400],
        description,
      };
  if (e.url.startsWith('/leads/batch')) {
    operation.description +=
      ' Batch task cancellation is bounded to 200 pending tasks and serialized old/new/task data to 2 MiB; reduce selection if rejected.';
    operation.responses[413] = {
      ...operation.responses[400],
      description: 'Batch stored-data budget exceeded; select fewer leads',
    };
  }
  if(e.url.endsWith('/cancel')&&e.url.startsWith('/lead-assistant/')) operation.requestBody={required:true,content:{'application/json':{schema:{type:'object',required:['expectedVersion'],additionalProperties:false,properties:{expectedVersion:{type:'integer',minimum:1}}}}}};
  if(e.url.startsWith('/lead-hygiene')||e.url.startsWith('/lead-assistant')||e.url==='/lead-research-settings') {
    operation.description+=' Lead research is read-only for leads. Admins receive feature access by default; members need explicit grants intersecting current lead scope. Lead Assistant and AI-assisted Hygiene additionally require AvinyaIntelligence access. Histories are creator-private and retained until deletion. Source/policy changes invalidate results. Reports are resumable and full-list; archive candidates require explicit settings. Assistant counts are deterministic; calendar-month conversions count distinct accessible active leads with recorded transitions into configured converted stages. Missing import history is explicitly partial. Qualitative answers use bounded source-verified RAG, never top-k counting. Indexing is disabled by default and must be enabled by an Admin. No PAT, lead mutation or arbitrary query execution.';
  }
  const auditRoutes = new Set([
    'PATCH /me',
    'PATCH /workspace-settings',
    'PATCH /email/settings',
    'PATCH /email/preferences',
    'PATCH /ai-settings',
    'PATCH /lead-research-settings',
    'PATCH /field-options',
    'PATCH /scoring-settings',
    'PATCH /members/:uid',
    'POST /invitations',
    'DELETE /invitations/:id',
    'POST /invitations/:id/accept',
    'POST /personal-access-tokens',
    'DELETE /personal-access-tokens/:id',
    'POST /devices',
    'DELETE /devices/:id',
  ]);
  if (auditRoutes.has(e.method.toUpperCase() + ' ' + e.url)) {
    operation.description +=
      ' Saved net configuration changes create an atomic server-side audit and privacy-safe Dynatrace outbox event. No values are exported; unchanged/failed/denied/replayed saves do not create duplicate success changes. No audit-read endpoint or token scope is granted.';
    operation['x-settings-audit'] = {
      eventType: 'com.avinyatech.salesdrone.settings.audit.committed',
      atomic: true,
      valuesExported: false,
      auditReadScopeAdded: false,
    };
  }
  if(e.method==='post'&&['/lead-hygiene/scans','/lead-assistant/conversations','/lead-assistant/conversations/:id/questions'].includes(e.url)&&!operation.parameters.some(p=>p.name==='Idempotency-Key'))
    operation.parameters.push({in:'header',name:'Idempotency-Key',required:true,schema:{type:'string',format:'uuid'}});
  if (savedReplayRoutes.has(e.method + ' ' + e.url)) {
    let key = operation.parameters.find((p) => p.name === 'Idempotency-Key');
    if (!key) {
      key = { in: 'header', name: 'Idempotency-Key', required: true, schema: { type: 'string', format: 'uuid' } };
      operation.parameters.push(key);
    }
    key.description = `Reuse the same UUID and body for an uncertain response within ${replayDays} days of the original write. A matching key at or after expiry returns IDEMPOTENCY_EXPIRED (409) without running the write again. Check the original outcome before creating another request.`;
    operation.responses[409].description += ' or IDEMPOTENCY_EXPIRED for a saved response past its replay window';
    operation['x-idempotency-replay-days'] = replayDays;
  }
  if (e.url.startsWith('/email/threads')) {
    operation.description += ' Email Beta must be enabled for the caller. Linked conversations use current lead access. Admins manage lead links, deletion and unlinked mail. Pages scan at most 25 rows and may be sparse. Follow nextCursor until null.';
    if (e.url === '/email/threads' && e.method === 'get') {
      operation.parameters.push({ in: 'query', name: 'filter', schema: { type: 'string', enum: ['all','unread','sent','unlinked'], default: 'all' } });
      operation.parameters.push({ in: 'query', name: 'leadId', schema: string, description: 'Use with the all filter.' });
    }
    if (e.method === 'get' && ['/email/threads','/email/threads/:id'].includes(e.url) &&
        !operation.parameters.some(parameter => parameter.name === 'cursor'))
      operation.parameters.push({ in: 'query', name: 'cursor', schema: string });
    if (e.method === 'get') {
      const response = e.url.endsWith('/match')
        ? object({ lead: { anyOf: [ref('EmailBetaLead'), { type: 'null' }] } })
        : e.url === '/email/threads' ? pageOf('EmailBetaThread') : ref('EmailBetaThreadDetail');
      operation.responses[200].content['application/json'].schema = response;
    }
    if (e.method === 'post') {
      const key = operation.parameters.find(parameter => parameter.name === 'Idempotency-Key');
      if (key) key.description = 'Reuse the same UUID and body within seven days. An expired key returns 409 without sending a second email.';
      operation['x-idempotency-replay-days'] = replayDays;
      operation.responses[200].content['application/json'].schema = object({ threadId: string, messageId: string }, ['threadId','messageId']);
    }
  }
  if (e.url === '/email/beta/settings') {
    operation.description += ' Admin only. Email Beta defaults off. A separate environment sender must be configured before activating access. Select up to 50 active members.';
    operation.responses[200].content['application/json'].schema = object({
      enabled: { type: 'boolean' }, memberIds: { type: 'array', items: string, maxItems: 50 }, version: { type: 'integer' }, deliveryReady: { type: 'boolean' },
    }, ['enabled','memberIds','version','deliveryReady']);
  }
  const emailResults = {
    '/email/settings': ref('EmailSettings'),
    '/email/preferences': ref('EmailPreferences'),
    '/email/preview': object({ subject: string, html: string, text: string }, ['subject', 'html', 'text']),
    '/email/deliveries': pageOf('EmailDelivery'),
    '/email/test': object({ id: string, state: { const: 'Queued' } }, ['id', 'state']),
    '/email/invitations/:id/resend': object({ id: string, state: { const: 'Queued' } }, ['id', 'state']),
  };
  if (emailResults[e.url]) operation.responses[200].content['application/json'].schema = emailResults[e.url];
  paths[url] ??= {};
  paths[url][e.method] = operation;
}
const spec = {
  openapi: '3.1.0',
  info: {
    title: 'SalesDrone by AvinyaTech API',
    version: '1.50.0',
    description:
      'Part of Avinya Enterprises. Versioned REST API supporting GET, POST, PUT, PATCH and DELETE. Data operations accept expiring scoped Personal Access Tokens (Authorization: Bearer), or Firebase Google ID token plus App Check. Administration, token management, identity, device management and AI-generation endpoints require Google sign-in and App Check. Tokens inherit the active admin owner’s current capabilities and assigned/all lead scope; revoked or expired tokens fail authorization. Writes may require expectedVersion and Idempotency-Key as documented. Individual lead removal uses archive. The separate Google/Admin-only lead-data reset permanently clears lead data while retaining users and configuration. All responses are no-store; paginate until nextCursor is null. Demo identities cannot read live data.',
  },
  servers: [{ url: '/' }],
  paths,
  components: {
    securitySchemes: {
      personalAccessToken: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'sd_pat_<id>_<secret>',
        description:
          'Generate in Settings → Developer settings → Personal Access Tokens. Enter the raw token, without Bearer. Stored only in memory by this portal. Scope and active owner permissions are rechecked server-side; not accepted for Google-only operations.',
      },
      firebaseIdToken: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'Firebase ID token',
      },
      appCheck: { type: 'apiKey', in: 'header', name: 'X-Firebase-AppCheck' },
      resendSignature: { type: 'apiKey', in: 'header', name: 'svix-signature' },
    },
    schemas,
  },
};
const json = JSON.stringify(spec, null, 2) + '\n';
const outputs = ['docs/openapi.json', 'apps/web/public/openapi.json'];
const checking = process.argv.includes('--check');
if (!checking) {
  await mkdir(new URL('../apps/web/public/', import.meta.url), { recursive: true });
}
for (const filename of outputs) {
  const path = new URL('../' + filename, import.meta.url);
  if (!checking) {
    await writeFile(path, json);
    continue;
  }
  const saved = await readFile(path, 'utf8').catch((error) => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  if (saved !== json) {
    console.error(filename + ' is missing or outdated. Run npm run api:docs.');
    process.exitCode = 1;
  }
}
if (!process.exitCode) {
  console.log(`${checking ? 'Verified' : 'Generated'} ${endpoints.length} API operations.`);
}
