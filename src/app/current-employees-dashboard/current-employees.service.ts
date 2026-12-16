import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from 'src/environments/environment';

export interface CurrentEmployeesSnapshot {
  TotalEmployeesNow: number;
  MedicalSector: number;
  NursesSector: number;
  HealthProfessionsSector: number;
  MaintenanceAndSupportSector: number;
  WorkDate: string;
}

const BASE_URL = (environment.url || '').replace(/\/?$/, '/');
const JSON_HEADERS = new HttpHeaders({
  Accept: 'application/json; charset=utf-8',
  'Content-Type': 'application/json; charset=utf-8',
});

@Injectable({ providedIn: 'root' })
export class CurrentEmployeesService {
  constructor(private http: HttpClient) {}

  fetch(): Observable<CurrentEmployeesSnapshot> {
    return this.http
      .post(`${BASE_URL}FetchCurrentEmployeesDashboard`, {}, { headers: JSON_HEADERS })
      .pipe(
        map((response) => normalize(unwrap(response))),
        catchError((err) => throwError(err)),
      );
  }
}

function unwrap(res: any): any {
  let payload = res && res.d !== undefined ? res.d : res;
  if (typeof payload === 'string') {
    payload = parseJson(payload);
  }
  if (payload && typeof payload.d === 'string') {
    payload = parseJson(payload.d);
  }
  if (Array.isArray(payload)) {
    payload = payload[0];
  }
  return payload || {};
}

function parseJson(value: string): any {
  try {
    return JSON.parse(value);
  } catch (e) {
    return value;
  }
}

function normalize(raw: any): CurrentEmployeesSnapshot {
  const row = raw && typeof raw === 'object' ? raw : {};
  return {
    TotalEmployeesNow: num(row.TotalEmployeesNow),
    MedicalSector: num(row.MedicalSector),
    NursesSector: num(row.NursesSector),
    HealthProfessionsSector: num(row.HealthProfessionsSector),
    MaintenanceAndSupportSector: num(row.MaintenanceAndSupportSector),
    WorkDate: row.WorkDate == null ? '' : String(row.WorkDate),
  };
}

function num(value: unknown): number {
  const n = Number(value);
  return isFinite(n) ? n : 0;
}
