import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from 'src/environments/environment';
import { formatReportDateTime } from '../current-employees-dashboard/workforce-status-xml';
import {
  buildSaveReportJson,
  EmergencyProtectionHistoryRow,
  EmergencyProtectionReport,
  ProtectionLevelFields,
  PROTECTION_LEVEL_KEYS,
  emptyLevelFields,
} from './emergency-protection-levels.models';

const BASE_URL = (environment.url || '').replace(/\/?$/, '/');
const JSON_HEADERS = new HttpHeaders({
  Accept: 'application/json; charset=utf-8',
  'Content-Type': 'application/json; charset=utf-8',
});

@Injectable({ providedIn: 'root' })
export class EmergencyProtectionLevelsService {
  constructor(private http: HttpClient) {}

  saveReport(report: EmergencyProtectionReport): Observable<number> {
    const reportDateTime = report.ReportDateTime
      ? formatReportDateTime(new Date(report.ReportDateTime))
      : formatReportDateTime(new Date());
    return this.http
      .post(
        `${BASE_URL}SaveEmergencyProtectionReport`,
        { reportJson: buildSaveReportJson(report, reportDateTime) },
        { headers: JSON_HEADERS },
      )
      .pipe(
        map((response) => Number(unwrap<unknown>(response))),
        catchError(asmxError),
      );
  }

  fetchHistory(): Observable<EmergencyProtectionHistoryRow[]> {
    return this.http
      .post(`${BASE_URL}FetchEmergencyProtectionReportHistory`, {}, { headers: JSON_HEADERS })
      .pipe(
        map((response) => asRows(response).map(mapHistory).sort((a, b) => b.ReportID - a.ReportID)),
        catchError(asmxError),
      );
  }

  fetchById(reportId: number): Observable<EmergencyProtectionReport> {
    return this.http
      .post(`${BASE_URL}FetchEmergencyProtectionReportById`, { reportId }, { headers: JSON_HEADERS })
      .pipe(
        map((response) => mapReport(unwrap<any>(response))),
        catchError(asmxError),
      );
  }
}

function unwrap<T>(res: unknown): T {
  let value: unknown = res;
  if (value != null && typeof value === 'object' && 'd' in (value as object)) {
    value = (value as { d: unknown }).d;
  }
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value);
    } catch {
      /* plain ASMX string */
    }
  }
  return value as T;
}

function asmxError(error: unknown): Observable<never> {
  const err = error as { error?: { Message?: string }; message?: string };
  const message = err?.error?.Message || err?.message || 'שגיאת שרת';
  return throwError(new Error(typeof message === 'string' ? message : 'שגיאת שרת'));
}

function asRows(payload: unknown): unknown[] {
  const value = unwrap<unknown>(payload);
  if (Array.isArray(value)) {
    return value;
  }
  if (value && typeof value === 'object') {
    const nested = Object.keys(value as object)
      .map((key) => (value as Record<string, unknown>)[key])
      .find((item) => Array.isArray(item)) as unknown[] | undefined;
    if (nested) {
      return nested;
    }
  }
  return [];
}

function field(raw: Record<string, unknown>, name: string): unknown {
  if (raw[name] != null && raw[name] !== '') {
    return raw[name];
  }
  const lower = name.toLowerCase();
  const key = Object.keys(raw).find((item) => item.toLowerCase() === lower);
  return key ? raw[key] : undefined;
}

function text(value: unknown): string {
  return value == null ? '' : String(value).trim();
}

function numNullable(value: unknown): number | null {
  if (value == null || value === '') {
    return null;
  }
  const n = Number(value);
  if (!isFinite(n)) {
    return null;
  }
  return Math.trunc(n);
}

function parseAsmxDate(value: unknown): Date | null {
  if (value == null || value === '') {
    return null;
  }
  if (value instanceof Date) {
    return isNaN(value.getTime()) ? null : value;
  }
  const raw = String(value);
  const ticks = /\/Date\((-?\d+)/.exec(raw);
  const date = ticks ? new Date(Number(ticks[1])) : new Date(raw);
  return isNaN(date.getTime()) ? null : date;
}

function formatDate(date: Date): string {
  const pad = (n: number) => (n < 10 ? '0' : '') + n;
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function mapLevel(raw: unknown): ProtectionLevelFields {
  const row = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    Actual_Regular_Beds: numNullable(field(row, 'Actual_Regular_Beds')),
    Occupied_Regular_Beds: numNullable(field(row, 'Occupied_Regular_Beds')),
    Actual_ICU_Beds: numNullable(field(row, 'Actual_ICU_Beds')),
    Occupied_ICU_Beds: numNullable(field(row, 'Occupied_ICU_Beds')),
    Actual_Enhanced_Beds: numNullable(field(row, 'Actual_Enhanced_Beds')),
    Occupied_Enhanced_Beds: numNullable(field(row, 'Occupied_Enhanced_Beds')),
    Actual_Pediatric_ICU_Beds: numNullable(field(row, 'Actual_Pediatric_ICU_Beds')),
    Occupied_Pediatric_ICU_Beds: numNullable(field(row, 'Occupied_Pediatric_ICU_Beds')),
    Actual_NICU_Beds: numNullable(field(row, 'Actual_NICU_Beds')),
    Occupied_NICU_Beds: numNullable(field(row, 'Occupied_NICU_Beds')),
    Actual_Delivery_Room_Beds: numNullable(field(row, 'Actual_Delivery_Room_Beds')),
    Occupied_Delivery_Room_Beds: numNullable(field(row, 'Occupied_Delivery_Room_Beds')),
    Actual_Catheterization_Room_Beds: numNullable(field(row, 'Actual_Catheterization_Room_Beds')),
    Occupied_Catheterization_Room_Beds: numNullable(field(row, 'Occupied_Catheterization_Room_Beds')),
    Actual_Dialysis_Stations: numNullable(field(row, 'Actual_Dialysis_Stations')),
    Occupied_Dialysis_Stations: numNullable(field(row, 'Occupied_Dialysis_Stations')),
    Inpatient_Count: numNullable(field(row, 'Inpatient_Count')),
    Mobile_Inpatient_Count: numNullable(field(row, 'Mobile_Inpatient_Count')),
    Non_Ambulatory_Inpatient_Count: numNullable(field(row, 'Non_Ambulatory_Inpatient_Count')),
  };
}

function mapReport(raw: unknown): EmergencyProtectionReport {
  const source = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const rawDate = text(field(source, 'Report_DateTime') || field(source, 'ReportDateTime'));
  const when = parseAsmxDate(rawDate);
  const levelsRoot = field(source, 'Levels');
  const levelsSource =
    levelsRoot && typeof levelsRoot === 'object' ? (levelsRoot as Record<string, unknown>) : source;
  const report: EmergencyProtectionReport = {
    ReportID: Number(field(source, 'ReportID')) || 0,
    Xml_ID:
      text(field(source, 'Xml_ID')) ||
      text(field(source, 'XmlID')) ||
      text(field(source, 'XmlId')) ||
      text(field(source, 'Id')),
    InstituteID: text(field(source, 'Institute_ID') || field(source, 'InstituteID')),
    InstituteName: text(field(source, 'Institute_Desc') || field(source, 'InstituteName')),
    ReportDateTime: when ? when.toISOString() : rawDate,
    CreatedBy: text(field(source, 'CreatedBy')),
    Comments: text(field(source, 'Comments')),
    Blue_Level: emptyLevelFields(),
    Green_Level: emptyLevelFields(),
    Yellow_Level: emptyLevelFields(),
    Red_Level: emptyLevelFields(),
  };
  PROTECTION_LEVEL_KEYS.forEach((key) => {
    report[key] = mapLevel(field(levelsSource, key) ?? field(source, key));
  });
  return report;
}

function mapHistory(raw: unknown): EmergencyProtectionHistoryRow {
  const row = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const rawDate = text(field(row, 'ReportDateTime'));
  const when = parseAsmxDate(field(row, 'ReportDateTime'));
  return {
    ReportID: Number(field(row, 'ReportID')) || 0,
    InstituteID: text(field(row, 'InstituteID')),
    InstituteName: text(field(row, 'InstituteName')),
    ReportDateTime: rawDate,
    CreatedBy: text(field(row, 'CreatedBy')),
    displayDate: when ? formatDate(when) : rawDate,
  };
}
