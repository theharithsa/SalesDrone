import MemberName from './MemberName';
import { useWorkspaceTable } from './WorkspaceTable';
import { LeadAvatar } from './LeadAvatar';
import BookLeadIndex from './BookLeadIndex';
import { Badge } from './UI';
import LeadStagePicker from './LeadStagePicker';
import { ScoreBadge } from './LeadScore';
import { Lead, displayDate } from '../lib/types';
import {
  defaultFieldOptions,
  displayFieldValue,
  labelFor,
  FieldOptions,
} from '../lib/field-options';
import { leadTableColumns } from '../lib/lead-table';
export default function WorksheetLeads({
  leads,
  assignees = [],
  selectedId,
  onSelect,
  config = defaultFieldOptions,
  scores = {},
  showScores = true,
  bookMode = false,
  returnLeadId,
  onRestoreFocus,
  stageBusy = false,
  onStageChange,
}: {
  stageBusy?: boolean;
  onStageChange?: (lead: Lead, stage: string) => void;
  scores?: Record<string, any>;
  showScores?: boolean;
  bookMode?: boolean;
  returnLeadId?: string | null;
  onRestoreFocus?: () => void;
  leads: Lead[];
  assignees?: { id: string; name: string }[];
  selectedId: string | null;
  onSelect: (lead: Lead) => void;
  config?: FieldOptions;
}) {
  const available = leadTableColumns(config, true).filter(
    ([key]) => showScores || key !== 'leadScore',
  );
  const table = useWorkspaceTable(
    'leads',
    available,
    available.some(([id]) => id === 'name') ? 'name' : available[0]?.[0] || 'phone',
    undefined,
    leadTableColumns(config).map(([k]) => k),
  );
  const columns = table.columns;
  if (bookMode)
    return (
      <BookLeadIndex
        leads={leads}
        scores={scores}
        showScores={showScores}
        hiddenFields={config.hiddenFields}
        onSelect={onSelect}
        returnLeadId={returnLeadId}
        onRestoreFocus={onRestoreFocus}
      />
    );
  const value = (lead: Lead, field: string) => {
    if (field === 'enquiryDate' && lead.enquiryDate) return displayDate(lead.enquiryDate);
    if (field === 'assignedToUid')
      return lead.assignedToUid
        ? assignees.find((person) => person.id === lead.assignedToUid)?.name || 'Assigned'
        : 'Unassigned';
    if (field === 'lastContactAt' && lead.lastContactAt) return displayDate(lead.lastContactAt);
    if (field === 'phone') return displayFieldValue(lead.phone || lead.originalPhone);
    return displayFieldValue(field.startsWith('cf_') ? lead.customFields?.[field] : lead[field]);
  };
  const stageControl = (lead: Lead) =>
    onStageChange ? (
      <LeadStagePicker
        label={labelFor(config, 'stage', 'Sales stage') + ' for ' + (lead.name || 'unnamed lead')}
        stage={lead.stage}
        stages={config.values.stage}
        busy={stageBusy}
        onChange={(stage) => onStageChange(lead, stage)}
      />
    ) : (
      <Badge stage={lead.stage} />
    );
  return (
    <>
      {table.toolbar}
      {table.render(
        table
          .sorted(leads, (l, key) =>
            key === 'leadScore'
              ? scores[l.id]?.score
              : key === 'enquiryDate' || key === 'lastContactAt'
                ? l[key]
                : value(l, key),
          )
          .map((lead) => (
            <tr
              key={lead.id}
              className={selectedId === lead.id ? 'selected' : ''}
              onClick={() => onSelect(lead)}
              tabIndex={config.hiddenFields.includes('name') ? 0 : undefined}
              aria-label={config.hiddenFields.includes('name') ? 'Open lead details' : undefined}
              onKeyDown={(event) => {
                if (
                  event.target === event.currentTarget &&
                  (event.key === 'Enter' || event.key === ' ')
                ) {
                  event.preventDefault();
                  onSelect(lead);
                }
              }}
            >
              {columns.map((field) => (
                <td
                  key={field}
                  data-field={field}
                  onClick={
                    field === 'stage' && onStageChange
                      ? (event) => event.stopPropagation()
                      : undefined
                  }
                >
                  {field === 'leadScore' ? (
                    <ScoreBadge score={scores[lead.id]} />
                  ) : field === 'stage' ? (
                    stageControl(lead)
                  ) : field === 'name' ? (
                    <button
                      className="text-button worksheet-name-button"
                      title={displayFieldValue(lead.name)}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelect(lead);
                      }}
                    >
                      <span className="lead-avatar-inline">
                        <LeadAvatar
                          leadId={lead.id}
                          name={lead.name} avatarId={lead.avatarId}
                          photoId={lead.photoId}
                        />
                        <span>{displayFieldValue(lead.name)}</span>
                      </span>
                    </button>
                  ) : field === 'assignedToUid' && assignees.some(member => member.id === lead.assignedToUid) ? (
                    <MemberName name={value(lead, field)} />
                  ) : field === 'phone' && /^\+?[0-9 ().-]{7,24}$/.test(value(lead, field)) ? (
                    <a
                      className="phone-number"
                      href={'tel:' + value(lead, field).replace(/[^0-9+]/g, '')}
                      onClick={(e) => e.stopPropagation()}
                    >
                      {value(lead, field)}
                    </a>
                  ) : (
                    <span
                      className={'worksheet-cell ' + (field === 'phone' ? 'phone-number' : '')}
                      title={value(lead, field)}
                    >
                      {value(lead, field)}
                    </span>
                  )}
                </td>
              ))}
            </tr>
          )),
      )}
    </>
  );
}
