import { EmergencyInfrastructureReportDto, EmergencyInfrastructureResourceDto } from './emergency-infrastructure.models';
import { escapeXml, formatReportDateTime } from '../current-employees-dashboard/workforce-status-xml';

const INSTITUTE_ID = '1109';
const INSTITUTE_NAME = 'מרכז רפואי צפון פדה';

const SUPPLIES: Array<[keyof EmergencyInfrastructureReportDto, string]> = [
  ['Oxygen', 'Oxygen'],
  ['Diesel', 'Diesel'],
  ['Water', 'Water'],
  ['Medication', 'Medication'],
  ['DryFood', 'Dry_food'],
  ['MedicalFood', 'Medical_food'],
];

const EQUIPMENT: Array<[keyof EmergencyInfrastructureReportDto, string]> = [
  ['Ventilators', 'Ventilators'],
  ['PortableRO', 'Portable_RO_Devices'],
];

export function emergencyInfrastructureFileName(when: Date): string {
  const stamp = formatReportDateTime(when).replace(/[-:]/g, '').replace('T', '_');
  return `EmergencyInfrastructure_${INSTITUTE_ID}_${stamp}.xml`;
}

export function buildEmergencyInfrastructureXml(report: EmergencyInfrastructureReportDto, when: Date): string {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<emergency_infrastructure>',
    '    <report_header>',
    `        <institute_id>${escapeXml(INSTITUTE_ID)}</institute_id>`,
    `        <institute_desc>${escapeXml(INSTITUTE_NAME)}</institute_desc>`,
    `        <report_date_time>${formatReportDateTime(when)}</report_date_time>`,
    '    </report_header>',
    '    <supplies>',
    SUPPLIES.map(([key, tag]) => resourceXml(tag, report[key] as EmergencyInfrastructureResourceDto, 8)).join('\n'),
    '    </supplies>',
    '    <medical_equipment>',
    EQUIPMENT.map(([key, tag]) => resourceXml(tag, report[key] as EmergencyInfrastructureResourceDto, 8)).join('\n'),
    '    </medical_equipment>',
    '</emergency_infrastructure>',
    '',
  ].join('\n');
}

function resourceXml(tag: string, item: EmergencyInfrastructureResourceDto | undefined, indent: number): string {
  const safe = item || { ActualQty: null, AvgDailyCons: null, Shortage: null, Remarks: '' };
  const pad = ' '.repeat(indent);
  const inner = ' '.repeat(indent + 4);
  return [
    `${pad}<${tag}>`,
    `${inner}<ActualQty>${xmlNumber(safe.ActualQty)}</ActualQty>`,
    `${inner}<AvgDailyCons>${xmlNumber(safe.AvgDailyCons)}</AvgDailyCons>`,
    `${inner}<Shortage>${safe.Shortage === true ? 'Yes' : 'No'}</Shortage>`,
    `${inner}<Remarks>${escapeXml(safe.Remarks || '')}</Remarks>`,
    `${pad}</${tag}>`,
  ].join('\n');
}

function xmlNumber(value: number | null | undefined): string {
  if (value === null || value === undefined) {
    return '';
  }
  const n = Number(value);
  return isFinite(n) ? String(n) : '';
}
