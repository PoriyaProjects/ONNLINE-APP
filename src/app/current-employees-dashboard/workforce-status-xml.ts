import { CurrentEmployeesSnapshot } from './current-employees.service';

/**
 * Ministry of Health workforce XML header.
 * instituteId 1100 and instituteDesc are placeholders.
 * The official hospital name is not defined in this project — replace both before submission.
 */
export const WORKFORCE_XML_CONFIG = {
  instituteId: '1100',
  instituteDesc: 'Hospital Name',
};

export function workforceStatusFileName(reportDate: Date): string {
  return `Workforce_Status_${pad(reportDate.getFullYear(), 4)}${pad(reportDate.getMonth() + 1)}${pad(reportDate.getDate())}.xml`;
}

export function buildWorkforceStatusXml(
  data: CurrentEmployeesSnapshot,
  reportDate: Date,
  config = WORKFORCE_XML_CONFIG,
): string {
  const when = formatReportDateTime(reportDate);
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<workforce_status>',
    '    <report_header>',
    `        <institute_id>${escapeXml(config.instituteId)}</institute_id>`,
    `        <institute_desc>${escapeXml(config.instituteDesc)}</institute_desc>`,
    `        <report_date_time>${when}</report_date_time>`,
    '    </report_header>',
    '',
    '    <organization_profile_report>',
    `        <total_employee_count>${xmlCount(data.TotalEmployeesNow)}</total_employee_count>`,
    `        <medicine_count>${xmlCount(data.MedicalSector)}</medicine_count>`,
    `        <nursing_count>${xmlCount(data.NursesSector)}</nursing_count>`,
    `        <health_professions_count>${xmlCount(data.HealthProfessionsSector)}</health_professions_count>`,
    `        <auxiliary_count>${xmlCount(data.MaintenanceAndSupportSector)}</auxiliary_count>`,
    '    </organization_profile_report>',
    '</workforce_status>',
    '',
  ].join('\n');
}

export function formatReportDateTime(date: Date): string {
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function escapeXml(value: string): string {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function xmlCount(value: number): string {
  const n = Number(value);
  return isFinite(n) ? String(Math.round(n)) : '0';
}

function pad(value: number, width = 2): string {
  return String(value).padStart(width, '0');
}
