import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from 'src/environments/environment';
import {
  EmergencyInfrastructureHistoryRow,
  EmergencyInfrastructureReportDto,
  EmergencyInfrastructureResourceDto,
  EmergencyResourceKey,
  emptyInfrastructureResource,
} from './emergency-infrastructure.models';

const RESOURCE_KEYS: EmergencyResourceKey[] = [
  'Oxygen',
  'Diesel',
  'Water',
  'Medication',
  'DryFood',
  'MedicalFood',
  'Ventilators',
  'PortableRO',
];

const BASE_URL = (environment.url || '').replace(/\/?$/, '/');

const JSON_HEADERS = new HttpHeaders({
  Accept: 'application/json; charset=utf-8',
  'Content-Type': 'application/json; charset=utf-8',
});

function unwrap<T>(res: unknown): T {
  let value: unknown = res;
  if (value != null && typeof value === 'object' && 'd' in (value as object)) {
    value = (value as { d: unknown }).d;
  }
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value);
    } catch {
      /* ASMX sometimes returns a plain string. */
    }
  }
  return value as T;
}

function asmxError(error: any) {
  const message = error?.error?.Message || error?.message || 'שגיאת שרת';
  return throwError(new Error(typeof message === 'string' ? message : 'שגיאת שרת'));
}

function text(value: unknown): string {
  return value == null ? '' : String(value);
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

function field(raw: any, name: string): unknown {
  if (raw == null || typeof raw !== 'object') {
    return undefined;
  }
  if (raw[name] != null) {
    return raw[name];
  }
  const lower = name.toLowerCase();
  const key = Object.keys(raw).find((item) => item.toLowerCase() === lower);
  return key ? raw[key] : undefined;
}

function mapResource(raw: unknown): EmergencyInfrastructureResourceDto {
  const row = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const shortage = field(row, 'Shortage');
  return {
    ActualQty: numField(field(row, 'ActualQty')),
    AvgDailyCons: numField(field(row, 'AvgDailyCons')),
    Shortage: shortage === true || shortage === 'true' || shortage === 1 || shortage === '1'
      ? true
      : shortage === false || shortage === 'false' || shortage === 0 || shortage === '0'
        ? false
        : null,
    Remarks: text(field(row, 'Remarks')),
  };
}

function numField(value: unknown): number | null {
  if (value == null || value === '') {
    return null;
  }
  const n = Number(value);
  return isFinite(n) ? n : null;
}

function mapReport(raw: unknown): EmergencyInfrastructureReportDto {
  const row = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const dto: EmergencyInfrastructureReportDto = {
    ReportID: Number(field(row, 'ReportID')) || undefined,
    ReportDateTime: text(field(row, 'ReportDateTime')),
    InstituteID: text(field(row, 'InstituteID')) || text(field(row, 'InstituteId')),
    InstituteDesc: text(field(row, 'InstituteDesc')),
    CreatedBy: text(field(row, 'CreatedBy')),
    Oxygen: emptyInfrastructureResource(),
    Diesel: emptyInfrastructureResource(),
    Water: emptyInfrastructureResource(),
    Medication: emptyInfrastructureResource(),
    DryFood: emptyInfrastructureResource(),
    MedicalFood: emptyInfrastructureResource(),
    Ventilators: emptyInfrastructureResource(),
    PortableRO: emptyInfrastructureResource(),
  };
  RESOURCE_KEYS.forEach((key) => {
    const nested = field(row, key);
    if (nested != null) {
      dto[key] = mapResource(nested);
    }
  });
  return dto;
}

function mapHistory(raw: any): EmergencyInfrastructureHistoryRow {
  const rawDate = text(field(raw, 'ReportDateTime'));
  const when = parseAsmxDate(field(raw, 'ReportDateTime'));
  return {
    ReportID: Number(field(raw, 'ReportID')) || 0,
    InstituteID: text(field(raw, 'InstituteID')),
    InstituteDesc: text(field(raw, 'InstituteDesc')),
    ReportDateTime: rawDate,
    CreatedBy: text(field(raw, 'CreatedBy')),
    displayDate: when ? formatDate(when) : rawDate,
  };
}

function asRows(payload: unknown): any[] {
  const value = unwrap<unknown>(payload);
  if (Array.isArray(value)) {
    return value;
  }
  if (value && typeof value === 'object') {
    const nested = Object.keys(value as object)
      .map((key) => (value as any)[key])
      .find((item) => Array.isArray(item));
    if (nested) {
      return nested;
    }
  }
  return [];
}

@Injectable({ providedIn: 'root' })
export class EmergencyInfrastructureService {
  constructor(private http: HttpClient) {}

  saveReport(report: EmergencyInfrastructureReportDto): Observable<number> {
    return this.http
      .post(`${BASE_URL}SaveEmergencyInfrastructureReport`, { report }, { headers: JSON_HEADERS })
      .pipe(
        map((response) => Number(unwrap<unknown>(response))),
        catchError(asmxError),
      );
  }

  saveResource(
    instituteId: string,
    instituteDesc: string,
    createdBy: string,
    resourceKey: EmergencyResourceKey,
    resource: EmergencyInfrastructureResourceDto,
  ): Observable<number> {
    return this.http
      .post(`${BASE_URL}SaveEmergencyInfrastructureResource`, {
        instituteId,
        instituteDesc,
        createdBy,
        resourceKey,
        resource,
      }, { headers: JSON_HEADERS })
      .pipe(
        map((response) => Number(unwrap<unknown>(response))),
        catchError(asmxError),
      );
  }

  fetchHistory(instituteId?: string): Observable<EmergencyInfrastructureHistoryRow[]> {
    return this.http
      .post(`${BASE_URL}FetchEmergencyInfrastructureReportHistory`, {}, { headers: JSON_HEADERS })
      .pipe(
        map((response) => {
          let rows = asRows(response).map(mapHistory).sort((a, b) => b.ReportID - a.ReportID);
          if (instituteId) {
            rows = rows.filter((row) => !row.InstituteID || row.InstituteID === instituteId);
          }
          return rows;
        }),
        catchError(asmxError),
      );
  }

  fetchById(reportId: number): Observable<EmergencyInfrastructureReportDto> {
    return this.http
      .post(`${BASE_URL}FetchEmergencyInfrastructureReportById`, { reportId }, { headers: JSON_HEADERS })
      .pipe(
        map((response) => mapReport(unwrap<unknown>(response))),
        catchError(asmxError),
      );
  }
}
