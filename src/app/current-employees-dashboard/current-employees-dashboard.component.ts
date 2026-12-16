import { Component, OnDestroy, OnInit } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { EMPTY, merge, Subject, timer } from 'rxjs';
import { catchError, exhaustMap, finalize, takeUntil, tap } from 'rxjs/operators';
import { CurrentEmployeesService, CurrentEmployeesSnapshot } from './current-employees.service';
import { buildWorkforceStatusXml, workforceStatusFileName } from './workforce-status-xml';

@Component({
  selector: 'app-current-employees-dashboard',
  templateUrl: './current-employees-dashboard.component.html',
  styleUrls: ['./current-employees-dashboard.component.scss'],
})
export class CurrentEmployeesDashboardComponent implements OnInit, OnDestroy {
  data: CurrentEmployeesSnapshot | null = null;
  loading = false;
  errorMessage = '';
  lastUpdated: Date | null = null;

  private readonly refreshMs = 30000;
  private readonly destroy$ = new Subject<void>();
  private readonly refresh$ = new Subject<void>();

  constructor(
    private api: CurrentEmployeesService,
    private snackBar: MatSnackBar,
  ) {}

  ngOnInit(): void {
    merge(timer(0, this.refreshMs), this.refresh$)
      .pipe(
        exhaustMap(() => this.load()),
        takeUntil(this.destroy$),
      )
      .subscribe();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  refresh(): void {
    if (this.loading) {
      return;
    }
    this.refresh$.next();
  }

  exportXml(): void {
    if (!this.data || this.loading) {
      this.snackBar.open('אין נתונים לייצוא', 'סגור', { duration: 3000 });
      return;
    }
    try {
      const reportDate = new Date();
      const xml = buildWorkforceStatusXml(this.data, reportDate);
      this.downloadXml(xml, workforceStatusFileName(reportDate));
      this.snackBar.open('קובץ ה-XML הורד', 'סגור', { duration: 3000 });
    } catch (e) {
      this.snackBar.open('יצירת קובץ ה-XML נכשלה', 'סגור', { duration: 4000 });
    }
  }

  private downloadXml(xml: string, fileName: string): void {
    const blob = new Blob([xml], { type: 'application/xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  formatWorkDate(value: string): string {
    if (!value) {
      return '—';
    }
    const asmx = /\/Date\((-?\d+)/.exec(value);
    if (asmx) {
      const date = new Date(Number(asmx[1]));
      return isNaN(date.getTime()) ? value : date.toLocaleDateString('he-IL');
    }
    if (/^\d{4}-\d{2}-\d{2}/.test(value)) {
      const date = new Date(value);
      return isNaN(date.getTime()) ? value : date.toLocaleDateString('he-IL');
    }
    return value;
  }

  private load() {
    this.loading = true;
    return this.api.fetch().pipe(
      tap((row) => {
        this.data = row;
        this.lastUpdated = new Date();
        this.errorMessage = '';
      }),
      catchError((err) => {
        this.errorMessage =
          err?.error?.Message ||
          err?.message ||
          'טעינת נתוני העובדים נכשלה — יש לבדוק את החיבור לשרת';
        return EMPTY;
      }),
      finalize(() => {
        this.loading = false;
      }),
    );
  }
}
