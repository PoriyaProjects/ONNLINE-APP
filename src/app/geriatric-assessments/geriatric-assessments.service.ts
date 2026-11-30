import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, throwError } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { AssessmentQuery, AssessmentRecord, UnitOption } from './models';

@Injectable({ providedIn: 'root' })
export class GeriatricAssessmentsService {
  private readonly unitsSubject = new BehaviorSubject<UnitOption[]>([]);
  readonly units$ = this.unitsSubject.asObservable();

  constructor(private http: HttpClient) {}

  load(query: AssessmentQuery): Observable<AssessmentRecord[]> {
    return this.http.post<{ d: AssessmentRecord[] }>(environment.url + 'GetGeriatricAssessments', {
      startDate: query.startDate || '2024-01-01',
      endDate: query.endDate || '',
      unitIds: query.unitIds || '',
      measureType: query.measureType || 'ALL',
      onlyGraded: !!query.onlyGraded
    }).pipe(
      map(res => (res && res.d) || []),
      tap(rows => this.captureUnits(query, rows)),
      catchError(() => throwError('לא ניתן לטעון את נתוני ההערכה.'))
    );
  }

  private captureUnits(query: AssessmentQuery, rows: AssessmentRecord[]): void {
    if (this.unitsSubject.value.length) return;
    if (query.unitIds || query.onlyGraded) return;
    const names: { [id: number]: string } = {};
    (rows || []).forEach(row => {
      if (row && row.UnitId != null && names[row.UnitId] == null) names[row.UnitId] = row.Name;
    });
    const units = Object.keys(names)
      .map(id => ({ UnitId: +id, Name: names[+id] }))
      .sort((a, b) => (a.Name || '').localeCompare(b.Name || '', 'he'));
    if (units.length) this.unitsSubject.next(units);
  }
}
