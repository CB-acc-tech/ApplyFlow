import { STATUS_LABELS, WORK_MODE_LABELS, JOB_TYPE_LABELS } from '@applyflow/shared/constants/application.js';

const FORMULA_PREFIX_REGEX = /^[=+\-@\t\r]/;

/**
 * Escapes a single cell value according to RFC 4180 and neutralizes
 * spreadsheet formula injection by prefixing risky leading characters.
 */
export function escapeCsvCell(rawValue) {
  if (rawValue === null || rawValue === undefined) {
    return '';
  }

  let value = String(rawValue);
  if (FORMULA_PREFIX_REGEX.test(value)) {
    value = `'${value}`;
  }

  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }

  return value;
}

const CSV_COLUMNS = [
  { header: 'Company', getValue: (app) => app.company },
  { header: 'Position', getValue: (app) => app.position },
  { header: 'Status', getValue: (app) => STATUS_LABELS[app.status] || app.status },
  { header: 'Work Mode', getValue: (app) => WORK_MODE_LABELS[app.workMode] || app.workMode },
  { header: 'Job Type', getValue: (app) => JOB_TYPE_LABELS[app.jobType] || app.jobType },
  { header: 'Location', getValue: (app) => app.location ?? '' },
  { header: 'Salary', getValue: (app) => app.salary ?? '' },
  { header: 'Applied Date', getValue: (app) => app.appliedAt ?? '' },
  { header: 'Follow-up Date', getValue: (app) => app.followUpAt ?? '' },
  { header: 'Job URL', getValue: (app) => app.jobUrl ?? '' },
  { header: 'Notes', getValue: (app) => app.notes ?? '' },
];

export function buildApplicationsCsv(applications) {
  const headerRow = CSV_COLUMNS.map((col) => escapeCsvCell(col.header)).join(',');
  const dataRows = applications.map((app) =>
    CSV_COLUMNS.map((col) => escapeCsvCell(col.getValue(app))).join(',')
  );
  return [headerRow, ...dataRows].join('\r\n');
}
