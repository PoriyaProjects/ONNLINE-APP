import { AfterViewInit, Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { EMPTY, Subject, merge, timer } from 'rxjs';
import { catchError, exhaustMap, finalize, takeUntil, tap } from 'rxjs/operators';
import {
  DepartmentOccupancyRow,
  DepartmentOccupancySnapshot,
  DepartmentOccupancySummary,
  computeSummary,
  emptySnapshot,
} from './department-occupancy.models';
import { DepartmentOccupancyService } from './department-occupancy.service';
import { buildDepartmentOccupancyXml, departmentOccupancyFileName } from './department-occupancy-xml';

@Component({
  selector: 'app-department-occupancy-dashboard',
  templateUrl: './department-occupancy-dashboard.component.html',
  styleUrls: ['./department-occupancy-dashboard.component.scss'],
})
export class DepartmentOccupancyDashboardComponent implements OnInit, OnDestroy, AfterViewInit {
  @ViewChild(MatSort) sort: MatSort | null = null;

  readonly displayedColumns = [
    'department_name',
    'department_code',
    'department_type',
    'department_description',
    'daily_bed_count',
    'daily_present_situation',
    'daily_danger_cases',
    'daily_discharged_today',
    'daily_in_regular',
    'daily_in_transfer',
    'daily_in_urgent',
    'daily_out_deceased',
    'daily_out_regular',
    'daily_out_transfer',
  ];

  data: DepartmentOccupancySnapshot = emptySnapshot();
  summary: DepartmentOccupancySummary = computeSummary([]);
  dataSource = new MatTableDataSource<DepartmentOccupancyRow>([]);
  loading = false;
  errorMessage = '';
  lastUpdated: Date | null = null;

  searchText = '';
  selectedDepartmentType = '';
  onlyWithPatients = false;
  onlyWithRisk = false;
  selectedRow: DepartmentOccupancyRow | null = null;
  detailsOpen = false;

  private readonly refreshMs = 60000;
  private readonly destroy$ = new Subject<void>();
  private readonly refresh$ = new Subject<void>();

  constructor(
    private api: DepartmentOccupancyService,
    private snackBar: MatSnackBar,
  ) {}

  ngOnInit(): void {
    this.dataSource.filterPredicate = (row, filterJson) => {
      const filter = JSON.parse(filterJson) as {
        text: string;
        type: string;
        onlyWithPatients: boolean;
        onlyWithRisk: boolean;
      };
      if (filter.onlyWithPatients && row.daily_present_situation <= 0) {
        return false;
      }
      if (filter.onlyWithRisk && row.daily_danger_cases <= 0) {
        return false;
      }
      if (filter.type && row.department_type !== filter.type) {
        return false;
      }
      if (filter.text) {
        const hay = `${row.department_name} ${row.department_code} ${row.department_description}`.toLowerCase();
        if (hay.indexOf(filter.text) < 0) {
          return false;
        }
      }
      return true;
    };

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

  ngAfterViewInit(): void {
    if (this.sort) {
      this.dataSource.sort = this.sort;
    }
  }

  get departmentTypes(): string[] {
    const set = new Set<string>();
    this.data.departments.forEach((row) => {
      const value = (row.department_type || '').trim();
      if (value) {
        set.add(value);
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'he', { sensitivity: 'base' }));
  }

  get filteredCount(): number {
    return this.dataSource.filteredData.length;
  }

  refresh(): void {
    if (!this.loading) {
      this.refresh$.next();
    }
  }

  exportXml(): void {
    if (!this.data.departments.length || this.loading) {
      this.snackBar.open('אין נתונים לייצוא', 'סגור', { duration: 3000 });
      return;
    }
    const now = new Date();
    const xml = buildDepartmentOccupancyXml(this.data, now);
    this.downloadXml(xml, departmentOccupancyFileName(now));
    this.snackBar.open('קובץ ה-XML הורד', 'סגור', { duration: 3000 });
  }

  applyFilters(): void {
    this.dataSource.filter = JSON.stringify({
      text: this.searchText.trim().toLowerCase(),
      type: this.selectedDepartmentType.trim(),
      onlyWithPatients: this.onlyWithPatients,
      onlyWithRisk: this.onlyWithRisk,
    });
  }

  resetFilters(): void {
    this.searchText = '';
    this.selectedDepartmentType = '';
    this.onlyWithPatients = false;
    this.onlyWithRisk = false;
    this.applyFilters();
  }

  openDetails(row: DepartmentOccupancyRow): void {
    this.selectedRow = row;
    this.detailsOpen = true;
  }

  closeDetails(): void {
    this.detailsOpen = false;
    this.selectedRow = null;
  }

  formatReportDateTime(value: string): string {
    if (!value) {
      return '—';
    }
    const asmx = /\/Date\((-?\d+)/.exec(value);
    const date = asmx ? new Date(Number(asmx[1])) : new Date(value);
    return isNaN(date.getTime()) ? value : date.toLocaleString('he-IL');
  }

  admissionsToday(row: DepartmentOccupancyRow): number {
    return row.daily_incoming_patients > 0
      ? row.daily_incoming_patients
      : row.daily_in_regular + row.daily_in_transfer + row.daily_in_urgent;
  }

  dischargesToday(row: DepartmentOccupancyRow): number {
    return row.daily_outgoing_patients > 0
      ? row.daily_outgoing_patients
      : row.daily_out_deceased + row.daily_out_regular + row.daily_out_transfer;
  }

  private load() {
    this.loading = true;
    return this.api.fetch().pipe(
      tap((snapshot) => {
        this.data = snapshot;
        this.summary = computeSummary(snapshot.departments);
        this.dataSource.data = snapshot.departments;
        if (this.sort) {
          this.dataSource.sort = this.sort;
        }
        this.applyFilters();
        this.lastUpdated = new Date();
        this.errorMessage = '';
        if (this.selectedRow) {
          this.selectedRow =
            snapshot.departments.find(
              (row) =>
                row.department_code === this.selectedRow?.department_code &&
                row.department_name === this.selectedRow?.department_name,
            ) || null;
          if (!this.selectedRow) {
            this.detailsOpen = false;
          }
        }
      }),
      catchError((err) => {
        this.errorMessage = err?.message || 'טעינת נתוני תפוסת מחלקות נכשלה — יש לבדוק את החיבור לשרת';
        return EMPTY;
      }),
      finalize(() => {
        this.loading = false;
      }),
    );
  }

  private downloadXml(xml: string, fileName: string): void {
    const blob = new Blob(['\uFEFF' + xml], { type: 'application/xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}