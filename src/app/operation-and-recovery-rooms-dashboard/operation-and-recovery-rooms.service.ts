import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from 'src/environments/environment';

const BASE_URL = (environment.url || '').replace(/\/?$/, '/');

export interface OperationRecoveryRoomsXmlResult {
  xml: string;
  interfaceStatus: string | null;
  saveStatus: string | null;
  saveError: string | null;
}

const REQUEST_HEADERS = new HttpHeaders({
  Accept: 'application/xml, text/xml, */*',
  'Content-Type': 'application/json; charset=utf-8',
});

@Injectable({ providedIn: 'root' })
export class OperationAndRecoveryRoomsService {
  constructor(private http: HttpClient) {}

  generateXml(): Observable<OperationRecoveryRoomsXmlResult> {
    return this.http
    .post(`${BASE_URL}../OperationAndRecoveryRoomsGenerate.ashx`, {}, {
        headers: REQUEST_HEADERS,
        responseType: 'text',
        observe: 'response',
      })
      .pipe(
        map((response) => ({
          xml: response.body || '',
          interfaceStatus: response.headers.get('X-Interface-Status'),
          saveStatus: response.headers.get('X-Save-Status'),
          saveError: response.headers.get('X-Save-Error'),
        })),
        catchError((error: HttpErrorResponse) => throwError(this.mapHttpError(error))),
      );
  }

  private mapHttpError(error: HttpErrorResponse): Error {
    const status = error.status;
    const body = typeof error.error === 'string' ? error.error.trim() : '';
    if (status === 422 && body) {
      return new Error(body);
    }
    if (status === 500) {
      return new Error(body || 'שגיאת שרת בעת יצירת קובץ ה-XML');
    }
    if (body) {
      return new Error(body);
    }
    return new Error('הבקשה נכשלה. נסו שוב מאוחר יותר.');
  }
}