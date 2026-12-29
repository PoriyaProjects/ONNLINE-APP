import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from 'src/environments/environment';
import { DepartmentOccupancyRow, DepartmentOccupancySnapshot } from './department-occupancy.models';

const BASE_URL = (environment.url || '').replace(/\/?$/, '/');
const JSON_HEADERS = new HttpHeaders({
  Accept: 'application/json; charset=utf-8',
  'Content-Type': 'application/json; charset=utf-8',
});

@Injectable({ providedIn: 'root' })
export class DepartmentOccupancyService {
  constructor(private http: HttpClient) {}

  fetch(): Observable<DepartmentOccupancySnapshot> {
    return this.http.post(`${BASE_URL}FetchDepartmentOccupancyData`, {}, { headers: JSON_HEADERS }).pipe(
      map((response) => normalizeSnapshot(unwrap(response))),
      catchError(asmxError),
    );
  }
}

function unwrap(res: unknown): unknown {
  let payload: unknown = res;
  if (payload != null && typeof payload === 'object' && 'd' in (payload as object)) {
    payload = (payload as { d: unknown }).d;
  }
  if (typeof payload === 'string') {
    try {
      payload = JSON.parse(payload);
    } catch {
      /* plain ASMX string */
    }
  }
  return payload;
}

function asmxError(error: unknown): Observable<never> {
  const err = error as { error?: { Message?: string }; message?: string };
  const message = err?.error?.Message || err?.message || 'שגיאת שרת';
  return throwError(new Error(typeof message === 'string' ? message : 'שגיאת שרת'));
}

function normalizeSnapshot(payload: unknown): DepartmentOccupancySnapshot {
  const rows = extractRows(payload);
  const departments = rows.map(mapRow);
  const root = payload && typeof payload === 'object' ? (payload as Record<string, unknown>) : {};
  const reportDateTime =
    text(field(root, 'report_datetime', 'ReportDateTime', 'reportDateTime')) ||
    departments.map((row) => row.report_datetime).find((value) => !!value) ||
    '';
  return { reportDateTime, departments };
}

function extractRows(payload: unknown): Record<string, unknown>[] {
  if (payload == null) {
    return [];
  }
  if (Array.isArray(payload)) {
    return payload.filter((item) => item != null && typeof item === 'object') as Record<string, unknown>[];
  }
  if (typeof payload !== 'object') {
    return [];
  }
  const root = payload as Record<string, unknown>;
  const keys = ['departments', 'Departments', 'Items', 'items', 'Rows', 'rows'];
  for (const key of keys) {
    const value = root[key];
    if (Array.isArray(value)) {
      return value.filter((item) => item != null && typeof item === 'object') as Record<string, unknown>[];
    }
  }
  const nested = Object.keys(root)
    .map((key) => root[key])
    .find((value) => Array.isArray(value));
  if (Array.isArray(nested)) {
    return nested.filter((item) => item != null && typeof item === 'object') as Record<string, unknown>[];
  }
  return [root];
}

function mapRow(raw: Record<string, unknown>): DepartmentOccupancyRow {
  return {
    report_datetime: text(field(raw, 'report_datetime', 'ReportDateTime', 'reportDateTime')),
    department_name: text(field(raw, 'department_name', 'DepartmentName', 'dept_name', 'Name')),
    department_code: text(field(raw, 'department_code', 'DepartmentCode', 'dept_code', 'Code')),
    department_type: text(field(raw, 'department_type', 'DepartmentType', 'dept_type', 'Type')),
    department_description: text(
      field(raw, 'department_description', 'DepartmentDescription', 'dept_description', 'Description'),
    ),
    daily_bed_count: num(field(raw, 'daily_bed_count', 'DailyBedCount')),
    daily_present_situation: num(field(raw, 'daily_present_situation', 'DailyPresentSituation')),
    daily_danger_cases: num(field(raw, 'daily_danger_cases', 'DailyDangerCases')),
    daily_discharged_today: num(field(raw, 'daily_discharged_today', 'DailyDischargedToday')),
    daily_in_regular: num(field(raw, 'daily_in_regular', 'DailyInRegular')),
    daily_in_transfer: num(field(raw, 'daily_in_transfer', 'DailyInTransfer')),
    daily_in_urgent: num(field(raw, 'daily_in_urgent', 'DailyInUrgent')),
    daily_out_deceased: num(field(raw, 'daily_out_deceased', 'DailyOutDeceased')),
    daily_out_regular: num(field(raw, 'daily_out_regular', 'DailyOutRegular')),
    daily_out_transfer: num(field(raw, 'daily_out_transfer', 'DailyOutTransfer')),
    actual_critical_enhanced_beds: num(
      field(raw, 'actual_critical_enhanced_beds', 'ActualCriticalEnhancedBeds', 'actual_critical_beds'),
    ),
    occupied_critical_enhanced_beds: num(
      field(raw, 'occupied_critical_enhanced_beds', 'OccupiedCriticalEnhancedBeds', 'occupied_critical_beds'),
    ),
    daily_hospital_days: num(field(raw, 'daily_hospital_days', 'DailyHospitalDays')),
    daily_incoming_patients: num(field(raw, 'daily_incoming_patients', 'DailyIncomingPatients')),
    daily_outgoing_patients: num(field(raw, 'daily_outgoing_patients', 'DailyOutgoingPatients')),
    daily_released_days: num(field(raw, 'daily_released_days', 'DailyReleasedDays')),
    previous_day_occupancy: num(field(raw, 'previous_day_occupancy', 'PreviousDayOccupancy')),
    comments: text(field(raw, 'comments', 'Comments', 'remarks', 'Remarks')),
  };
}

function field(raw: Record<string, unknown>, ...names: string[]): unknown {
  for (const name of names) {
    if (raw[name] != null && raw[name] !== '') {
      return raw[name];
    }
  }
  const map: Record<string, unknown> = {};
  Object.keys(raw).forEach((key) => {
    map[key.toLowerCase().replace(/[\s_]/g, '')] = raw[key];
  });
  for (const name of names) {
    const compact = name.toLowerCase().replace(/[\s_]/g, '');
    if (map[compact] != null && map[compact] !== '') {
      return map[compact];
    }
  }
  return undefined;
}

function text(value: unknown): string {
  return value == null ? '' : String(value).trim();
}

function num(value: unknown): number {
  if (value == null || value === '') {
    return 0;
  }
  const n = Number(String(value).replace(',', ''));
  return isFinite(n) ? n : 0;
}