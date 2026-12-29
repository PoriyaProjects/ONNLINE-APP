import { escapeXml, formatReportDateTime } from '../current-employees-dashboard/workforce-status-xml';
import {
  EmergencyProtectionReport,
  ProtectionLevelFields,
  ProtectionLevelKey,
  PROTECTION_LEVEL_FIELDS,
  PROTECTION_LEVEL_KEYS,
} from './emergency-protection-levels.models';

export function emergencyProtectionFileName(when: Date): string {
  const stamp = formatReportDateTime(when).replace(/[-:]/g, '').replace('T', '_');
  return `Emergency_infra_organization_protection_status_${stamp}.xml`;
}

export function buildEmergencyProtectionXml(report: EmergencyProtectionReport, when: Date): string {
  const instituteId = report.InstituteID || '1109';
  const instituteDesc = report.InstituteName || 'מרכז רפואי צפון פדה';
  const reportWhen = resolveReportDate(report, when);
  const xmlId = (report.Xml_ID || '').trim() || buildXmlId(instituteId, reportWhen);
  const levels = PROTECTION_LEVEL_KEYS.map((key) => levelXml(key, report[key], 4)).join('\n');
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<Emergency_infra_organization_protection_status>',
    '  <Header>',
    `    <Id>${escapeXml(xmlId)}</Id>`,
    `    <Institute_id>${escapeXml(instituteId)}</Institute_id>`,
    `    <Institute_desc>${escapeXml(instituteDesc)}</Institute_desc>`,
    `    <Report_datetime>${formatReportDateTime(reportWhen)}</Report_datetime>`,
    '  </Header>',
    '  <Organization_protection_status>',
    levels,
    `    <Comments>${escapeXml(report.Comments || '')}</Comments>`,
    '  </Organization_protection_status>',
    '</Emergency_infra_organization_protection_status>',
    '',
  ].join('\n');
}

function levelXml(levelKey: ProtectionLevelKey, level: ProtectionLevelFields, indent: number): string {
  const pad = ' '.repeat(indent);
  const inner = ' '.repeat(indent + 2);
  const lines = PROTECTION_LEVEL_FIELDS.map(
    (field) => `${inner}<${field.key}>${xmlNumber(level[field.key])}</${field.key}>`,
  );
  return [`${pad}<${levelKey}>`, ...lines, `${pad}</${levelKey}>`].join('\n');
}

function xmlNumber(value: number | null): string {
  if (value == null) {
    return '-9999';
  }
  const n = Number(value);
  if (!isFinite(n)) {
    return '-9999';
  }
  return String(Math.trunc(n));
}

function resolveReportDate(report: EmergencyProtectionReport, fallback: Date): Date {
  if (report.ReportDateTime) {
    const asmx = /\/Date\((-?\d+)/.exec(report.ReportDateTime);
    const parsed = asmx ? new Date(Number(asmx[1])) : new Date(report.ReportDateTime);
    if (!isNaN(parsed.getTime())) {
      return parsed;
    }
  }
  return fallback;
}

function buildXmlId(instituteId: string, when: Date): string {
  const stamp = formatReportDateTime(when).replace(/[-:]/g, '').replace('T', '');
  return `ORG-PROTECTION-${instituteId}-${stamp}`;
}