import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from 'src/environments/environment';
import {
  BACKEND_PRODUCT_CODE,
  BackendProductCode,
  BloodProductLine,
  BloodProductsHistoryRow,
  BloodProductsReport,
  FrontendProductCode,
} from './emergency-blood-products.models';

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
      /* plain ASMX string */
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

function asRows(payload: unknown): any[] {
  const value = unwrap<unknown>(payload);
  if (Array.isArray(value)) {
    return value;
  }
  if (value && typeof value === 'object') {
    const nested = Object.keys(value as object).map((key) => (value as any)[key]).find((item) => Array.isArray(item));
    if (nested) {
      return nested;
    }
  }
  return [];
}

function toBackendProductCode(code: string): BackendProductCode {
  const mapped = BACKEND_PRODUCT_CODE[code as FrontendProductCode];
  if (!mapped) {
    throw new Error('קוד מוצר לא מוכר ולא נשלח לשרת: ' + code);
  }
  return mapped;
}

function mapLine(raw: any): BloodProductLine {
  const cons = Number(field(raw, 'AvgDailyCons'));
  return {
    ProductCode: text(field(raw, 'ProductCode')),
    ActualQty: Number(field(raw, 'ActualQty')) || 0,
    AvgDailyCons: isFinite(cons) ? cons : -9999,
  };
}

function mapReport(raw: any): BloodProductsReport {
  const source = raw || {};
  const when = parseAsmxDate(field(source, 'ReportDateTime'));
  const products = asRows({ d: field(source, 'Products') }).map(mapLine);
  return {
    ReportID: Number(field(source, 'ReportID')) || 0,
    InstituteID: text(field(source, 'InstituteID')),
    InstituteName: text(field(source, 'InstituteName')),
    ReportDateTime: when ? when.toISOString() : text(field(source, 'ReportDateTime')),
    CreatedBy: text(field(source, 'CreatedBy')),
    Products: products,
  };
}

function mapHistory(raw: any): BloodProductsHistoryRow {
  const when = parseAsmxDate(field(raw, 'ReportDateTime'));
  const rawDate = text(field(raw, 'ReportDateTime'));
  return {
    ReportID: Number(field(raw, 'ReportID')) || 0,
    InstituteID: text(field(raw, 'InstituteID')),
    InstituteName: text(field(raw, 'InstituteName')),
    ReportDateTime: rawDate,
    CreatedBy: text(field(raw, 'CreatedBy')),
    displayDate: when ? formatDate(when) : rawDate,
  };
}

@Injectable({ providedIn: 'root' })
export class EmergencyBloodProductsService {
  constructor(private http: HttpClient) {}


  saveReport(report: BloodProductsReport): Observable<number> {
    let products: Array<{ ProductCode: BackendProductCode; ActualQty: number; AvgDailyCons: number }>;
    try {
      products = report.Products.map((line) => ({
        ProductCode: toBackendProductCode(line.ProductCode),
        ActualQty: line.ActualQty,
        AvgDailyCons: line.AvgDailyCons,
      }));
    } catch (error) {
      return throwError(error instanceof Error ? error : new Error(String(error)));
    }
    return this.http.post(
      `${BASE_URL}SaveEmergencyBloodProductsReport`,
      {
        reportJson: JSON.stringify({
          ReportID: 0,
          InstituteID: report.InstituteID,
          InstituteName: report.InstituteName,
          CreatedBy: report.CreatedBy,
          Products: products,
        }),
      },
      { headers: JSON_HEADERS }
    ).pipe(
      map((response) => Number(unwrap<unknown>(response))),
      catchError(asmxError),
    );
  }
  

  fetchHistory(): Observable<BloodProductsHistoryRow[]> {
    return this.http.post(`${BASE_URL}FetchEmergencyBloodProductsHistory`, {}, { headers: JSON_HEADERS }).pipe(
      map((response) => asRows(response).map(mapHistory).sort((a, b) => b.ReportID - a.ReportID)),
      catchError(asmxError),
    );
  }

  fetchById(reportId: number): Observable<BloodProductsReport> {
    return this.http.post(`${BASE_URL}FetchEmergencyBloodProductsReportById`, { reportId }, { headers: JSON_HEADERS }).pipe(
      map((response) => mapReport(unwrap<any>(response))),
      catchError(asmxError),
    );
  }
}
