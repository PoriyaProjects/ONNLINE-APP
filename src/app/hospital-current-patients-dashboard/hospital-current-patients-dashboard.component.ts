import { Component, OnInit, OnDestroy, ViewChild } from '@angular/core';
import { FormControl } from '@angular/forms';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatSort, Sort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatSidenav } from '@angular/material/sidenav';
import { Subject, Observable, BehaviorSubject, of } from 'rxjs';
import { takeUntil, debounceTime, distinctUntilChanged, switchMap, startWith, catchError } from 'rxjs/operators';

import { HospitalCurrentPatientsService } from './services/hospital-current-patients.service';
import {
  CurrentPatientRow,
  DepartmentSummaryRow,
  PatientMoveHistoryRow,
  CurrentPatientsRequest
} from './models/patient-monitoring.models';

@Component({
  selector: 'app-hospital-current-patients-dashboard',
  templateUrl: './hospital-current-patients-dashboard.component.html',
  styleUrls: ['./hospital-current-patients-dashboard.component.scss']
})
export class HospitalCurrentPatientsDashboardComponent implements OnInit, OnDestroy {
  @ViewChild(MatPaginator) paginator: MatPaginator | null = null;
  @ViewChild(MatSort) sort: MatSort | null = null;
  @ViewChild('detailDrawer') detailDrawer: MatSidenav | null = null;

  // View & Filter State
  viewMode$ = new BehaviorSubject<'DEPART' | 'DEPART_SEODE'>('DEPART');
  caseTypeFilter$ = new BehaviorSubject<'ALL' | '1' | '2' | '3'>('ALL');
  onlyDangerCases$ = new BehaviorSubject<boolean>(false);
  onlyAranCases$ = new BehaviorSubject<boolean>(false);
  departmentFilter$ = new BehaviorSubject<string>('');
  pageIndex$ = new BehaviorSubject<number>(0);
  pageSize$ = new BehaviorSubject<number>(10);

  searchControl = new FormControl('');

  // Data
  departmentSummary$ = this.patientService.departmentSummary();
  isLive$ = this.patientService.isLive();
  lastUpdateTime$ = this.patientService.lastUpdateTime();
  highlightedRows$ = this.patientService.highlightedRows();

  // Table
  displayedColumns: string[] = [
    'fullName',
    'patientId',
    'caseNumber',
    'caseType',
    'activeDepart',
    'roomBed',
    'moveType',
    'hospitalizedDay',
    'doctor'
  ];
  dataSource = new MatTableDataSource<CurrentPatientRow>([]);

  // Patient Detail Drawer
  selectedPatient: CurrentPatientRow | null = null;
  caseHistory$ = new BehaviorSubject<PatientMoveHistoryRow[]>([]);
  caseHistoryLoading$ = new BehaviorSubject<boolean>(false);

  // KPI Summary
  kpis$ = new BehaviorSubject<any>(null);

  private destroy$ = new Subject<void>();
  private currentRequest$ = new BehaviorSubject<CurrentPatientsRequest>({
    viewMode: 'DEPART',
    departmentFilter: '',
    caseTypeFilter: 'ALL',
    onlyDangerCases: false,
    onlyAranCases: false,
    freeSearch: '',
    pageIndex: 0,
    pageSize: 10
  });

  constructor(
    private patientService: HospitalCurrentPatientsService,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.setupFilterPipeline();
    this.startPolling();
    this.departmentSummary$
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.publishKpis());
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.patientService.stopPolling();
  }

  /**
   * Setup reactive pipeline for filters and patients fetching
   */
  private setupFilterPipeline(): void {
    this.currentRequest$
      .pipe(
        switchMap(req =>
          this.patientService.fetchCurrentPatients(req).pipe(
            startWith([] as CurrentPatientRow[]),
            catchError(err => {
              this.snackBar.open('שגיאה בטעינת נתוני מטופלים', 'סגור', { duration: 5000 });
              console.error('Error fetching patients:', err);
              return of([] as CurrentPatientRow[]);
            })
          )
        ),
        takeUntil(this.destroy$)
      )
      .subscribe(patients => {
        this.dataSource.data = patients;
        if (this.paginator) {
          this.paginator.length = patients.length > 0 ? patients[0].TotalRows : 0;
        }
      });

    // View switch always reloads patients (via currentRequest$) and the department census.
    // The census request is not gated on FetchMonitoringSyncState.
    this.viewMode$
      .pipe(
        distinctUntilChanged(),
        takeUntil(this.destroy$)
      )
      .subscribe(mode => {
        if (this.departmentFilter$.value) {
          this.departmentFilter$.next('');
        }
        if (this.pageIndex$.value !== 0) {
          this.pageIndex$.next(0);
        }
        this.updateCurrentRequest({ viewMode: mode, departmentFilter: '', pageIndex: 0 });
      });

    this.viewMode$
      .pipe(
        distinctUntilChanged(),
        switchMap(mode => {
          this.patientService.invalidateDepartmentSummary();
          return this.patientService.fetchDepartmentSummary(mode).pipe(
            catchError(err => {
              console.error('Error fetching department summary:', err);
              this.snackBar.open('שגיאה בטעינת סיכום מחלקות', 'סגור', { duration: 4000 });
              return of([] as DepartmentSummaryRow[]);
            })
          );
        }),
        takeUntil(this.destroy$)
      )
      .subscribe();

    // Wire up case type filter
    this.caseTypeFilter$
      .pipe(
        distinctUntilChanged(),
        takeUntil(this.destroy$)
      )
      .subscribe(caseType => {
        this.updateCurrentRequest({ caseTypeFilter: caseType, pageIndex: 0 });
      });

    // Wire up danger cases toggle
    this.onlyDangerCases$
      .pipe(
        distinctUntilChanged(),
        takeUntil(this.destroy$)
      )
      .subscribe(onlyDanger => {
        this.updateCurrentRequest({ onlyDangerCases: onlyDanger, pageIndex: 0 });
        this.publishKpis();
      });

    // Wire up aran cases toggle
    this.onlyAranCases$
      .pipe(
        distinctUntilChanged(),
        takeUntil(this.destroy$)
      )
      .subscribe(onlyAran => {
        this.updateCurrentRequest({ onlyAranCases: onlyAran, pageIndex: 0 });
      });

    // Wire up department filter
    this.departmentFilter$
      .pipe(
        distinctUntilChanged(),
        takeUntil(this.destroy$)
      )
      .subscribe(dept => {
        this.updateCurrentRequest({ departmentFilter: dept, pageIndex: 0 });
        this.publishKpis();
      });

    // Wire up search with debounce
    this.searchControl.valueChanges
      .pipe(
        startWith(''),
        debounceTime(300),
        distinctUntilChanged(),
        takeUntil(this.destroy$)
      )
      .subscribe(search => {
        this.updateCurrentRequest({ freeSearch: search || '', pageIndex: 0 });
      });

    // Wire up pagination
    this.pageIndex$
      .pipe(
        distinctUntilChanged(),
        takeUntil(this.destroy$)
      )
      .subscribe(pageIndex => {
        if (this.currentRequest$.value.pageIndex !== pageIndex) {
          this.updateCurrentRequest({ pageIndex });
        }
      });

    this.pageSize$
      .pipe(
        distinctUntilChanged(),
        takeUntil(this.destroy$)
      )
      .subscribe(pageSize => {
        this.updateCurrentRequest({ pageSize, pageIndex: 0 });
      });
  }

  /**
   * Update current request and fetch
   */
  private updateCurrentRequest(partial: Partial<CurrentPatientsRequest>): void {
    const current = this.currentRequest$.value;
    const next = { ...current, ...partial };
    this.currentRequest$.next(next);
    if (next.pageIndex === 0 && this.paginator && this.paginator.pageIndex !== 0) {
      this.paginator.pageIndex = 0;
    }
    if (next.pageIndex === 0 && this.pageIndex$.value !== 0) {
      this.pageIndex$.next(0);
    }
  }

  /**
   * Start background polling
   */
  private startPolling(): void {
    this.patientService.startPolling(this.currentRequest$.asObservable());
  }

  /**
   * KPI strip follows the active view and the danger-cases filter.
   */
  private publishKpis(): void {
    const kpis = this.patientService.calculateHospitalKpis();
    if (!this.onlyDangerCases$.value) {
      this.kpis$.next(kpis);
      return;
    }

    const selected = this.departmentFilter$.value;
    const depts = this.patientService.getDepartmentSummary() || [];
    const scoped = selected ? depts.filter(d => d.DepartmentKey === selected) : depts;
    const danger = scoped.reduce((sum, d) => sum + (Number(d.DangerCasesCount) || 0), 0);
    this.kpis$.next({
      ...kpis,
      totalPatients: danger,
      dangerCasesCount: danger
    });
  }

  /**
   * Toggle live/pause
   */
  toggleLive(): void {
    this.patientService.isLive()
      .pipe(takeUntil(this.destroy$))
      .subscribe(isLive => {
        this.patientService.setLive(!isLive);
      });
  }

  /**
   * Refresh data immediately
   */
  refreshData(): void {
    const req = this.currentRequest$.value;
    this.patientService.fetchCurrentPatients(req).pipe(takeUntil(this.destroy$)).subscribe({
      error: (err) => {
        this.snackBar.open('שגיאה בעדכון הנתונים', 'סגור', { duration: 3000 });
        console.error('Refresh error:', err);
      }
    });
  }

  /**
   * Clear all filters
   */
  clearFilters(): void {
    this.caseTypeFilter$.next('ALL');
    this.onlyDangerCases$.next(false);
    this.onlyAranCases$.next(false);
    this.departmentFilter$.next('');
    this.searchControl.setValue('');
  }

  /**
   * Check if any filter is active
   */
  hasActiveFilters(): boolean {
    return (
      this.caseTypeFilter$.value !== 'ALL' ||
      this.onlyDangerCases$.value ||
      this.onlyAranCases$.value ||
      this.departmentFilter$.value !== '' ||
      (this.searchControl.value || '').trim() !== ''
    );
  }

  /**
   * Handle view mode change
   */
  onViewModeChange(mode: 'DEPART' | 'DEPART_SEODE'): void {
    if (mode !== 'DEPART' && mode !== 'DEPART_SEODE') {
      return;
    }
    this.viewMode$.next(mode);
  }

  /**
   * Toggle case type filter
   */
  toggleCaseType(caseType: 'ALL' | '1' | '2' | '3'): void {
    if (this.caseTypeFilter$.value === caseType) {
      this.caseTypeFilter$.next('ALL');
    } else {
      this.caseTypeFilter$.next(caseType);
    }
  }

  /**
   * Click department card to filter
   */
  selectDepartment(deptKey: string): void {
    const current = this.departmentFilter$.value;
    if (current === deptKey) {
      this.departmentFilter$.next('');
    } else {
      this.departmentFilter$.next(deptKey);
    }
  }

  /**
   * Click KPI card to apply filter
   */
  applyKpiFilter(filterType: 'DANGER' | 'ARAN' | 'TEMP_LEAVE'): void {
    if (filterType === 'DANGER') {
      this.onlyDangerCases$.next(!this.onlyDangerCases$.value);
    } else if (filterType === 'ARAN') {
      this.onlyAranCases$.next(!this.onlyAranCases$.value);
    } else if (filterType === 'TEMP_LEAVE') {
      this.caseTypeFilter$.next(this.caseTypeFilter$.value === 'ALL' ? '1' : 'ALL');
    }
  }

  /**
   * Toggle danger cases filter
   */
  toggleDangerCases(): void {
    this.onlyDangerCases$.next(!this.onlyDangerCases$.value);
  }

  onTotalKpiClick(): void {
    if (this.onlyDangerCases$.value) {
      this.toggleDangerCases();
    }
  }

  /**
   * Toggle Aran cases filter
   */
  toggleAranCases(): void {
    this.onlyAranCases$.next(!this.onlyAranCases$.value);
  }

  /**
   * Open patient detail drawer
   */
  openPatientDetails(patient: CurrentPatientRow): void {
    this.selectedPatient = patient;
    this.caseHistoryLoading$.next(true);
    this.patientService.fetchCaseMoveHistory(patient.CaseNumber)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (history) => {
          this.caseHistory$.next(history);
          this.caseHistoryLoading$.next(false);
          if (this.detailDrawer) {
            this.detailDrawer.open();
          }
        },
        error: (err) => {
          this.caseHistoryLoading$.next(false);
          this.snackBar.open('שגיאה בטעינת היסטוריית התנועות', 'סגור', { duration: 3000 });
          console.error('Error fetching history:', err);
        }
      });
  }

  /**
   * Close detail drawer
   */
  closeDetails(): void {
    if (this.detailDrawer) {
      this.detailDrawer.close();
    }
    this.selectedPatient = null;
  }

  /**
   * Handle paginator change
   */
  onPageChange(event: PageEvent): void {
    this.pageIndex$.next(event.pageIndex);
    this.pageSize$.next(event.pageSize);
  }

  /**
   * Handle sort change
   */
  onSortChange(sort: Sort): void {
    // Server-side sorting can be implemented here if needed
    console.log('Sort event:', sort);
  }

  /**
   * Format time duration
   */
  formatDuration(hours: number): string {
    const days = Math.floor(hours / 24);
    const remainingHours = hours % 24;
    if (days > 0) {
      return `${days}י' ${remainingHours}ש'`;
    }
    return `${remainingHours}ש'`;
  }

  /**
   * Format date
   */
  formatDate(dateStr: string): string {
    const date = this.parseMoveStart(dateStr, '');
    if (!date) {
      return '';
    }
    const text = date.toLocaleDateString('he-IL');
    return !text || text.toLowerCase() === 'invalid date' ? '' : text;
  }

  /**
   * Get case type label
   */
  getCaseTypeLabel(caseTypeKey: string | number): string {
    switch (String(caseTypeKey == null ? '' : caseTypeKey).trim()) {
      case '1': return 'אשפוז';
      case '2': return 'מרפאות';
      case '3': return 'מיון';
      default: return '';
    }
  }

  displayCaseType(row: CurrentPatientRow): string {
    const name = (row?.CaseTypeName ?? '').trim();
    if (name === 'אשפוז' || name === 'מרפאות' || name === 'מיון') {
      return name;
    }
    return this.getCaseTypeLabel(row?.CaseTypeKey) || this.getCaseTypeLabel(name) || name;
  }

  departmentPatientCount(dept: DepartmentSummaryRow): number {
    if (!dept) {
      return 0;
    }
    if (this.onlyDangerCases$.value) {
      return Number(dept.DangerCasesCount) || 0;
    }
    return Number(dept.TotalPatients) || 0;
  }

  showDepartment(dept: DepartmentSummaryRow): boolean {
    if (!dept) {
      return false;
    }
    if (dept.ViewMode && dept.ViewMode !== this.viewMode$.value) {
      return false;
    }
    if (this.onlyDangerCases$.value) {
      return this.departmentPatientCount(dept) > 0;
    }
    return true;
  }

  showNoDangerDepartments(depts: DepartmentSummaryRow[] | null): boolean {
    if (!this.onlyDangerCases$.value || !depts || depts.length === 0) {
      return false;
    }
    return !depts.some(dept => this.showDepartment(dept));
  }

  /**
   * Elapsed time from arrival (MoveDate + MoveTime) until now.
   * Movement end fields are ignored.
   */
  formatStayDuration(row: CurrentPatientRow): string {
    const start = this.parseMoveStart(row?.MoveDate, row?.MoveTime);
    if (!start) {
      return '—';
    }
    const diffMs = Date.now() - start.getTime();
    if (!isFinite(diffMs) || diffMs < 0) {
      return '—';
    }
    return this.formatElapsed(diffMs);
  }

  /**
   * Get move category color
   */
  getMoveCategoryColor(moveCat: string): string {
    switch (moveCat) {
      case '1': return 'accent'; // admission
      case '2': return 'primary'; // transfer
      case '3': return 'warn'; // discharge
      case '4':
      case '5':
      case '6': return 'accent'; // temp leave
      default: return 'primary';
    }
  }

  /**
   * Check if row should be highlighted
   */
  isRowHighlighted(caseNumber: string): Observable<boolean> {
    return this.highlightedRows$.pipe(
      switchMap((highlighted: Set<string>) => of(highlighted.has(caseNumber)))
    );
  }

  /**
   * Format last update time
   */
  formatLastUpdateTime(date: Date | null): string {
    if (!date) return 'לא עדכן';
    return date.toLocaleTimeString('he-IL');
  }

  private parseMoveStart(dateValue: string, timeValue: string): Date | null {
    if (dateValue == null) {
      return null;
    }
    const raw = String(dateValue).trim();
    if (!raw || raw.toLowerCase() === 'invalid date') {
      return null;
    }

    const asmx = /\/Date\((-?\d+)(?:[+-]\d+)?\)\//.exec(raw);
    if (asmx) {
      return this.applyClock(new Date(Number(asmx[1])), timeValue, true);
    }

    if (/[zZ]|[+-]\d{2}:?\d{2}$/.test(raw)) {
      return this.applyClock(new Date(raw), timeValue, true);
    }

    const compact = /^(\d{4})(\d{2})(\d{2})$/.exec(raw);
    if (compact) {
      return this.applyClock(
        new Date(Number(compact[1]), Number(compact[2]) - 1, Number(compact[3])),
        timeValue,
        false
      );
    }

    const dmy = /^(\d{1,2})[\/.](\d{1,2})[\/.](\d{4})(?:[T\s](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(raw);
    if (dmy) {
      const hasEmbeddedTime = dmy[4] != null;
      return this.applyClock(
        new Date(
          Number(dmy[3]),
          Number(dmy[2]) - 1,
          Number(dmy[1]),
          hasEmbeddedTime ? Number(dmy[4]) : 0,
          hasEmbeddedTime ? Number(dmy[5]) : 0,
          hasEmbeddedTime && dmy[6] != null ? Number(dmy[6]) : 0
        ),
        timeValue,
        hasEmbeddedTime
      );
    }

    const iso = /^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{1,2}):(\d{2})(?::(\d{2}))?)?/.exec(raw);
    if (iso) {
      const hasEmbeddedTime = iso[4] != null;
      return this.applyClock(
        new Date(
          Number(iso[1]),
          Number(iso[2]) - 1,
          Number(iso[3]),
          hasEmbeddedTime ? Number(iso[4]) : 0,
          hasEmbeddedTime ? Number(iso[5]) : 0,
          hasEmbeddedTime && iso[6] != null ? Number(iso[6]) : 0
        ),
        timeValue,
        hasEmbeddedTime
      );
    }

    const parsed = new Date(raw);
    return this.isValidDate(parsed) ? this.applyClock(parsed, timeValue, /[T\s]\d{1,2}:\d{2}/.test(raw)) : null;
  }

  private applyClock(date: Date, timeValue: string, keepEmbeddedTime: boolean): Date | null {
    if (!this.isValidDate(date) || date.getFullYear() < 1900) {
      return null;
    }
    const clock = this.parseClock(timeValue);
    if (clock) {
      date.setHours(clock.hours, clock.minutes, clock.seconds, 0);
      return date;
    }
    if (!keepEmbeddedTime) {
      date.setHours(0, 0, 0, 0);
    }
    return date;
  }

  private parseClock(timeValue: string): { hours: number; minutes: number; seconds: number } | null {
    if (timeValue == null || String(timeValue).trim() === '') {
      return null;
    }
    const match = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(String(timeValue).trim());
    if (!match) {
      return null;
    }
    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    const seconds = match[3] != null ? Number(match[3]) : 0;
    if (hours > 23 || minutes > 59 || seconds > 59) {
      return null;
    }
    return { hours, minutes, seconds };
  }

  private isValidDate(date: Date): boolean {
    return date instanceof Date && !isNaN(date.getTime());
  }

  private joinHebrew(left: string, right: string): string {
    return `${left} ${/^\d/.test(right) ? 'ו-' : 'ו'}${right}`;
  }

  private formatElapsed(diffMs: number): string {
    const totalMinutes = Math.floor(diffMs / 60000);
    if (totalMinutes < 1) {
      return 'פחות מדקה';
    }
    const days = Math.floor(totalMinutes / (60 * 24));
    const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
    const minutes = totalMinutes % 60;
    const dayText = days === 1 ? 'יום' : `${days} ימים`;
    const hourText = hours === 1 ? 'שעה' : `${hours} שעות`;
    const minuteText = minutes === 1 ? 'דקה' : `${minutes} דקות`;

    if (days > 0 && hours > 0) {
      return this.joinHebrew(dayText, hourText);
    }
    if (days > 0) {
      return dayText;
    }
    if (hours > 0 && minutes > 0) {
      return this.joinHebrew(hourText, minuteText);
    }
    if (hours > 0) {
      return hourText;
    }
    return minuteText;
  }
}
