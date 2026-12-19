import { worksheetColumns } from './lead-fields.ts';
import { labelFor, orderedFields, type FieldOptions } from './field-options.ts';
/** Presentation order only. Import/export mapping and stored field IDs stay stable. */
export function leadTableColumns(config: FieldOptions, all = false): (readonly [string, string])[] {
  const labels = new Map<string, string>(worksheetColumns);
  const order = [
    'name',
    ...(config.hiddenFields.includes('name') ? ['company'] : []),
    'stage',
    'leadScore',
    'phone',
    'location',
    'zone',
    'source',
    'enquiryDate',
    'legacyStatus',
    ...(all
      ? [
          'company',
          'email',
          'assignedToUid',
          'jobTitle',
          'website',
          'initialDiscussion',
          'countryCode',
          'lastCallOutcome',
          'lastContactAt',
          'doNotContact',
          'needsReview',
        ]
      : []),
  ];
  const available = config.fieldOrder?.length
    ? [
        ...new Set([
          ...order,
          ...config.fieldOrder.filter(
            (key) =>
              labels.has(key) ||
              ['company', 'email', 'initialDiscussion', 'countryCode'].includes(key),
          ),
        ]),
      ]
    : [...new Set(order)];
  return orderedFields(
    config,
    [
      ...available
        .filter((key) => !config.hiddenFields.includes(key))
        .map(
          (key) =>
            [
              key,
              key === 'assignedToUid'
                ? 'Assigned to'
                : key === 'jobTitle'
                  ? 'Job title'
                  : key === 'website'
                    ? 'Website'
                    : key === 'leadScore'
                      ? 'Lead score'
                      : labelFor(
                          config,
                          key,
                          key === 'stage' ? 'Sales stage' : labels.get(key) || key,
                        ),
            ] as const,
        ),
      ...config.customFields.filter((f) => !f.deleted).map((f) => [f.id, f.label] as const),
    ],
    ([key]) => key,
  );
}
