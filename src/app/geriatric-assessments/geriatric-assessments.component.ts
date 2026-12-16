import { Component, ElementRef, HostListener, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { of, Subject } from 'rxjs';
import { catchError, switchMap, takeUntil } from 'rxjs/operators';
import { GeriatricAssessmentsService } from './geriatric-assessments.service';
import { emptyKpi, KpiSummary, splitFindings, summarize } from './geriatric-stats';
import { measureLabel } from './measures.config';
import { AssessmentRecord, UnitOption } from './models';
import { maskName } from './privacy.util';

interface ColumnDef {
  id: string;
  label: string;
  combinedOnly?: boolean;
}

@Component({
  selector: 'app-geriatric-assessments',
  templateUrl: './geriatric-assessments.component.html',
  styleUrls: ['./geriatric-assessments.component.scss']
})
export class GeriatricAssessmentsComponent implements OnInit, OnDestroy {
  @ViewChild('unitBox', { static: false }) unitBox: ElementRef<HTMLElement>;
  @ViewChild('columnBox', { static: false }) columnBox: ElementRef<HTMLElement>;

  readonly label237 = measureLabel(237);
  readonly label238 = measureLabel(238);
  startDate = '2024-01-01';
  endDate = '';
  measureType: '237' | '238' | 'ALL' = 'ALL';
  onlyGraded = false;
  gradeFilter: 'all' | 'positive' | 'zero' | 'none' = 'all';
  search = '';
  unitSearch = '';
  selectedUnitIds: number[] = [];
  units: UnitOption[] = [];
  unitsOpen = false;
  columnsOpen = false;
  privacy = false;
  theme: 'light' | 'dark' = 'light';
  loading = false;
  error = '';
  rows: AssessmentRecord[] = [];
  filtered: AssessmentRecord[] = [];
  kpi: KpiSummary = emptyKpi();
  dataSource = new MatTableDataSource<AssessmentRecord>([]);
  displayedColumns: string[] = [];
  hidden: { [id: string]: boolean } = {};

  readonly skeleton = [1, 2, 3, 4];
  readonly columns: ColumnDef[] = [
    { id: 'measure', label: 'הערכה', combinedOnly: true },
    { id: 'name', label: 'מחלקה' },
    { id: 'fullName', label: 'שם מטופל' },
    { id: 'idNum', label: 'ת.ז.' },
    { id: 'admissionNo', label: 'מס׳ אשפוז' },
    { id: 'age', label: 'גיל' },
    { id: 'admission', label: 'מועד קבלה' },
    { id: 'hasGrade', label: 'סטטוס' },
    { id: 'gradeWhen', label: 'מועד הערכה' },
    { id: 'hours', label: 'שעות מקבלה' },
    { id: 'grade', label: 'ציון' },
    { id: 'desc', label: 'ממצאים' }
  ];

  private readonly requests$ = new Subject<void>();
  private readonly destroy$ = new Subject<void>();

  constructor(private api: GeriatricAssessmentsService) {
    this.dataSource.sortingDataAccessor = (row, column) => {
      switch (column) {
        case 'measure': return row.MeasureCode;
        case 'name': return row.Name || '';
        case 'fullName': return row.FullName || '';
        case 'idNum': return row.IdNum || '';
        case 'admissionNo': return row.AdmissionNo;
        case 'age': return row.Age;
        case 'admission': return (row.AdmDate || '') + ' ' + (row.AdmTime || '');
        case 'hasGrade': return row.HasGrade || '';
        case 'gradeWhen': return (row.GradeDate || '') + ' ' + (row.GradeTime || '');
        case 'hours': return row.HoursToGrade == null ? -1 : row.HoursToGrade;
        case 'grade': return row.Grade == null ? -1 : row.Grade;
        case 'desc': return row.Desc || '';
        default: return '';
      }
    };
  }

  @ViewChild(MatPaginator) set paginator(value: MatPaginator) {
    if (value) this.dataSource.paginator = value;
  }

  @ViewChild(MatSort) set sort(value: MatSort) {
    if (value) this.dataSource.sort = value;
  }

  ngOnInit(): void {
    this.theme = this.readStorage('gd-theme') === 'dark' ? 'dark' : 'light';
    this.privacy = this.readStorage('gd-privacy') === '1';
    this.refreshColumns();
    this.api.units$.pipe(takeUntil(this.destroy$)).subscribe(units => {
      this.units = units || [];
    });
    this.requests$.pipe(
      switchMap(() => {
        this.loading = true;
        this.error = '';
        return this.api.load(this.buildQuery()).pipe(
          catchError((message: string) => {
            this.error = message || 'לא ניתן לטעון את נתוני ההערכה.';
            return of([] as AssessmentRecord[]);
          })
        );
      }),
      takeUntil(this.destroy$)
    ).subscribe(rows => {
      this.loading = false;
      if (this.error) {
        this.rows = [];
        this.filtered = [];
        this.kpi = emptyKpi();
        this.dataSource.data = [];
        return;
      }
      this.rows = rows || [];
      this.applyClient(true);
    });
    this.reload();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.requests$.complete();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as Node;
    if (this.unitsOpen && this.unitBox && !this.unitBox.nativeElement.contains(target)) this.unitsOpen = false;
    if (this.columnsOpen && this.columnBox && !this.columnBox.nativeElement.contains(target)) this.columnsOpen = false;
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.unitsOpen = false;
    this.columnsOpen = false;
  }

  get combined(): boolean {
    return this.measureType === 'ALL';
  }

  get activeColumns(): ColumnDef[] {
    return this.columns.filter(column => !column.combinedOnly || this.combined);
  }

  get filteredUnits(): UnitOption[] {
    const query = (this.unitSearch || '').trim();
    if (!query) return this.units;
    return this.units.filter(unit => (unit.Name || '').indexOf(query) >= 0);
  }

  get unitButtonLabel(): string {
    if (!this.selectedUnitIds.length) return 'כל המחלקות';
    return 'נבחרו ' + this.selectedUnitIds.length;
  }

  get medianText(): string {
    if (this.kpi.medianHours == null) return '—';
    return this.kpi.medianHours.toFixed(1) + ' שעות';
  }

  reload(): void {
    this.requests$.next();
  }

  setMeasure(value: '237' | '238' | 'ALL'): void {
    if (this.measureType === value) return;
    this.measureType = value;
    this.refreshColumns();
    this.reload();
  }

  onStart(value: string): void {
    const next = value || '2024-01-01';
    if (next === this.startDate) return;
    this.startDate = next;
    this.reload();
  }

  onEnd(value: string): void {
    const next = value || '';
    if (next === this.endDate) return;
    this.endDate = next;
    this.reload();
  }

  toggleGraded(): void {
    this.onlyGraded = !this.onlyGraded;
    this.reload();
  }

  onGradeFilter(value: string): void {
    if (value === 'positive' || value === 'zero' || value === 'none') this.gradeFilter = value;
    else this.gradeFilter = 'all';
    this.applyClient(true);
  }

  onSearch(value: string): void {
    this.search = value;
    this.applyClient(true);
  }

  togglePrivacy(): void {
    this.privacy = !this.privacy;
    this.writeStorage('gd-privacy', this.privacy ? '1' : '0');
  }

  toggleTheme(): void {
    this.theme = this.theme === 'dark' ? 'light' : 'dark';
    this.writeStorage('gd-theme', this.theme);
  }

  toggleUnits(): void {
    this.unitsOpen = !this.unitsOpen;
    this.columnsOpen = false;
  }

  toggleColumns(): void {
    this.columnsOpen = !this.columnsOpen;
    this.unitsOpen = false;
  }

  isUnitSelected(unitId: number): boolean {
    return this.selectedUnitIds.indexOf(unitId) >= 0;
  }

  toggleUnit(unitId: number): void {
    const index = this.selectedUnitIds.indexOf(unitId);
    if (index >= 0) this.selectedUnitIds.splice(index, 1);
    else this.selectedUnitIds.push(unitId);
    this.selectedUnitIds = this.selectedUnitIds.slice();
    this.reload();
  }

  clearUnits(): void {
    if (!this.selectedUnitIds.length) return;
    this.selectedUnitIds = [];
    this.reload();
  }

  toggleColumn(id: string): void {
    const visible = this.displayedColumns;
    if (!this.hidden[id] && visible.length <= 1) return;
    this.hidden = Object.assign({}, this.hidden, { [id]: !this.hidden[id] });
    this.refreshColumns();
  }

  clearClient(): void {
    this.search = '';
    this.gradeFilter = 'all';
    this.applyClient(true);
  }

  segShift(): string {
    const index = this.measureType === '237' ? 0 : this.measureType === '238' ? 1 : 2;
    return 'translateX(' + (-100 * index) + '%)';
  }

  showName(row: AssessmentRecord): string {
    return this.privacy ? maskName(row.FullName) : (row.FullName || '');
  }

  measureText(row: AssessmentRecord): string {
    return measureLabel(row.MeasureCode);
  }

  findings(row: AssessmentRecord): string[] {
    return splitFindings(row.Desc);
  }

  formatWhen(date: string | null, time: string | null): string {
    if (!date) return '—';
    const clock = time ? time.slice(0, 5) : '';
    return clock ? date + ' ' + clock : date;
  }

  formatHours(value: number | null): string {
    if (value == null) return '—';
    return value.toFixed(1);
  }

  formatGrade(value: number | null): string {
    if (value == null) return '—';
    if (Math.abs(value - Math.round(value)) < 0.001) return String(Math.round(value));
    return value.toFixed(1);
  }

  exportCsv(): void {
    const columns = this.activeColumns.filter(column => this.displayedColumns.indexOf(column.id) >= 0);
    const sorted = this.dataSource.sort
      ? this.dataSource.sortData(this.dataSource.data.slice(), this.dataSource.sort)
      : this.dataSource.data.slice();
    const lines = [columns.map(column => csvCell(column.label)).join(',')];
    sorted.forEach(row => {
      lines.push(columns.map(column => csvCell(this.cellText(row, column.id))).join(','));
    });
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'הערכות-גריאטריות.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  private cellText(row: AssessmentRecord, id: string): string {
    switch (id) {
      case 'measure': return this.measureText(row);
      case 'name': return row.Name || '';
      case 'fullName': return this.showName(row);
      case 'idNum': return row.IdNum || '';
      case 'admissionNo': return row.AdmissionNo || '';
      case 'age': return String(row.Age);
      case 'admission': return this.formatWhen(row.AdmDate, row.AdmTime);
      case 'hasGrade': return row.HasGrade || '';
      case 'gradeWhen': return this.formatWhen(row.GradeDate, row.GradeTime);
      case 'hours': return row.HoursToGrade == null ? '' : this.formatHours(row.HoursToGrade);
      case 'grade': return row.Grade == null ? '' : this.formatGrade(row.Grade);
      case 'desc': return splitFindings(row.Desc).join(', ');
      default: return '';
    }
  }

  private applyClient(resetPage: boolean): void {
    const query = (this.search || '').trim();
    this.filtered = this.rows.filter(row => this.matchesGrade(row) && this.matchesSearch(row, query));
    this.kpi = summarize(this.filtered);
    this.dataSource.data = this.filtered;
    if (resetPage && this.dataSource.paginator) this.dataSource.paginator.firstPage();
  }

  private matchesGrade(row: AssessmentRecord): boolean {
    if (this.gradeFilter === 'positive') return row.Grade != null && row.Grade > 0;
    if (this.gradeFilter === 'zero') return row.Grade === 0;
    if (this.gradeFilter === 'none') return row.HasGrade === 'לא' || row.Grade == null;
    return true;
  }

  private matchesSearch(row: AssessmentRecord, query: string): boolean {
    if (!query) return true;
    const haystack = (row.FullName || '') + ' ' + (row.IdNum || '') + ' ' + (row.AdmissionNo || '');
    return haystack.indexOf(query) >= 0;
  }

  private buildQuery() {
    return {
      startDate: this.startDate || '2024-01-01',
      endDate: this.endDate || '',
      unitIds: this.selectedUnitIds.length ? this.selectedUnitIds.join(',') : '',
      measureType: this.measureType,
      onlyGraded: this.onlyGraded
    };
  }

  private refreshColumns(): void {
    const visible = this.activeColumns.filter(column => !this.hidden[column.id]);
    const columns = visible.length ? visible : this.activeColumns;
    this.displayedColumns = columns.map(column => column.id);
  }

  private readStorage(key: string): string {
    try {
      return localStorage.getItem(key) || '';
    } catch (e) {
      return '';
    }
  }

  private writeStorage(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      return;
    }
  }
}

function csvCell(value: string): string {
  const text = value == null ? '' : String(value);
  if (/[",\r\n]/.test(text)) return '"' + text.replace(/"/g, '""') + '"';
  return text;
}



