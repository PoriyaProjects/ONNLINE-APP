import { escapeXml, formatReportDateTime } from '../current-employees-dashboard/workforce-status-xml';
import { DepartmentOccupancyRow, DepartmentOccupancySnapshot } from './department-occupancy.models';

const INSTITUTE_ID = '1109';
const INSTITUTE_NAME = 'מרכז רפואי צפון פדה';

export function departmentOccupancyFileName(when: Date): string {
  const stamp = formatReportDateTime(when).replace(/[-:]/g, '').replace('T', '_');
  return `Department_Occupancy_${INSTITUTE_ID}_${stamp}.xml`;
}

export function buildDepartmentOccupancyXml(snapshot: DepartmentOccupancySnapshot, exportDate: Date): string {
  const reportWhen = parseReportDate(snapshot.reportDateTime) || exportDate;
  const departments = snapshot.departments
    .map((row) => departmentXml(row))
    .join('\n');
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<department_occupancy>',
    '    <report_header>',
    `        <institute_id>${escapeXml(INSTITUTE_ID)}</institute_id>`,
    `        <institute_desc>${escapeXml(INSTITUTE_NAME)}</institute_desc>`,
    `        <report_date_time>${formatReportDateTime(reportWhen)}</report_date_time>`,
    '    </report_header>',
    '    <departments>',
    departments,
    '    </departments>',
    '</department_occupancy>',
    '',
  ].join('\n');
}

function departmentXml(row: DepartmentOccupancyRow): string {
  return [
    '        <department>',
    `            <department_code>${escapeXml(row.department_code)}</department_code>`,
    `            <department_name>${escapeXml(row.department_name)}</department_name>`,
    `            <department_type>${escapeXml(row.department_type)}</department_type>`,
    `            <department_description>${escapeXml(row.department_description)}</department_description>`,
    `            <daily_bed_count>${xmlNumber(row.daily_bed_count)}</daily_bed_count>`,
    `            <daily_present_situation>${xmlNumber(row.daily_present_situation)}</daily_present_situation>`,
    `            <daily_danger_cases>${xmlNumber(row.daily_danger_cases)}</daily_danger_cases>`,
    `            <daily_discharged_today>${xmlNumber(row.daily_discharged_today)}</daily_discharged_today>`,
    `            <daily_in_regular>${xmlNumber(row.daily_in_regular)}</daily_in_regular>`,
    `            <daily_in_transfer>${xmlNumber(row.daily_in_transfer)}</daily_in_transfer>`,
    `            <daily_in_urgent>${xmlNumber(row.daily_in_urgent)}</daily_in_urgent>`,
    `            <daily_out_deceased>${xmlNumber(row.daily_out_deceased)}</daily_out_deceased>`,
    `            <daily_out_regular>${xmlNumber(row.daily_out_regular)}</daily_out_regular>`,
    `            <daily_out_transfer>${xmlNumber(row.daily_out_transfer)}</daily_out_transfer>`,
    `            <actual_critical_enhanced_beds>${xmlNumber(row.actual_critical_enhanced_beds)}</actual_critical_enhanced_beds>`,
    `            <occupied_critical_enhanced_beds>${xmlNumber(row.occupied_critical_enhanced_beds)}</occupied_critical_enhanced_beds>`,
    `            <daily_hospital_days>${xmlNumber(row.daily_hospital_days)}</daily_hospital_days>`,
    `            <daily_incoming_patients>${xmlNumber(row.daily_incoming_patients)}</daily_incoming_patients>`,
    `            <daily_outgoing_patients>${xmlNumber(row.daily_outgoing_patients)}</daily_outgoing_patients>`,
    `            <daily_released_days>${xmlNumber(row.daily_released_days)}</daily_released_days>`,
    `            <previous_day_occupancy>${xmlNumber(row.previous_day_occupancy)}</previous_day_occupancy>`,
    `            <comments>${escapeXml(row.comments)}</comments>`,
    '        </department>',
  ].join('\n');
}

function xmlNumber(value: number): string {
  const n = Number(value);
  return isFinite(n) ? String(n) : '0';
}

function parseReportDate(value: string): Date | null {
  if (!value) {
    return null;
  }
  const asmx = /\/Date\((-?\d+)/.exec(value);
  if (asmx) {
    const date = new Date(Number(asmx[1]));
    return isNaN(date.getTime()) ? null : date;
  }
  const date = new Date(value);
  return isNaN(date.getTime()) ? null : date;
}