import { Component, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ValidationErrors, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Observable, of } from 'rxjs';
import { map } from 'rxjs/operators';
import {
  EmergencyInfrastructureHistoryRow,
  EmergencyInfrastructureReportDto,
  EmergencyInfrastructureResourceDto,
  EmergencyResourceItem,
  EmergencyResourceKey,
  emptyInfrastructureResource,
} from './emergency-infrastructure.models';
import { EmergencyInfrastructureService } from './emergency-infrastructure.service';
import { buildEmergencyInfrastructureXml, emergencyInfrastructureFileName } from './emergency-infrastructure-xml';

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

const INSTITUTE_ID = '1109';
const INSTITUTE_NAME = 'מרכז רפואי צפון פדה';

/** Temporary investigation logs — remove after XML export issue is resolved. */
const EI_XML_DEBUG = true;

function eiXmlDebug(message: string, data?: unknown): void {
  if (!EI_XML_DEBUG) {
    return;
  }
  if (data === undefined) {
    console.log('[EI-XML-DEBUG]', message);
  } else {
    console.log('[EI-XML-DEBUG]', message, data);
  }
}

function eiXmlDebugResources(label: string, report: EmergencyInfrastructureReportDto | null | undefined): void {
  if (!EI_XML_DEBUG || !report) {
    return;
  }
  const snapshot: Record<string, EmergencyInfrastructureResourceDto> = {};
  RESOURCE_KEYS.forEach((key) => {
    snapshot[key] = report[key];
  });
  eiXmlDebug(label, snapshot);
}

function stored(key: string): string {
  try {
    return localStorage.getItem(key) || '';
  } catch {
    return '';
  }
}

function qtyOrUnavailable(control: AbstractControl): ValidationErrors | null {
  const value = control.value;
  if (value === null || value === undefined || value === '') {
    return { required: true };
  }
  const qty = Number(value);
  if (!isFinite(qty)) {
    return { qty: true };
  }
  if (qty === -9999 || qty >= 0) {
    return null;
  }
  return { qty: true };
}

function optionalQtyOrUnavailable(control: AbstractControl): ValidationErrors | null {
  const value = control.value;
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const qty = Number(value);
  if (!isFinite(qty)) {
    return { qty: true };
  }
  if (qty === -9999 || qty >= 0) {
    return null;
  }
  return { qty: true };
}

@Component({
  selector: 'app-emergency-infrastructure-dashboard',
  templateUrl: './emergency-infrastructure-dashboard.component.html',
  styleUrls: ['./emergency-infrastructure-dashboard.component.scss'],
})
export class EmergencyInfrastructureDashboardComponent implements OnInit {
  readonly supplyItems: EmergencyResourceItem[] = [
    { key: 'Oxygen', label: 'חמצן' },
    { key: 'Diesel', label: 'סולר' },
    { key: 'Water', label: 'מים' },
    { key: 'Medication', label: 'תרופות' },
    { key: 'DryFood', label: 'מזון יבש' },
    { key: 'MedicalFood', label: 'מזון רפואי' },
  ];

  readonly equipmentItems: EmergencyResourceItem[] = [
    { key: 'Ventilators', label: 'מנשמים' },
    { key: 'PortableRO', label: 'מכשירי RO ניידים לדיאליזה' },
  ];

  readonly historyColumns = ['ReportID', 'InstituteDesc', 'ReportDateTime', 'CreatedBy'];

  form: FormGroup;
  history: EmergencyInfrastructureHistoryRow[] = [];
  selected: EmergencyInfrastructureHistoryRow | null = null;
  selectedReport: EmergencyInfrastructureReportDto | null = null;
  savingKey: EmergencyResourceKey | null = null;
  historyLoading = false;
  detailLoading = false;
  private lastSavedReport: EmergencyInfrastructureReportDto | null = null;
  private readonly reportCache = new Map<number, EmergencyInfrastructureReportDto>();
  private readonly resourceHistoryLatest = this.emptyResourceMap();
  private historyIndexReady = false;
  private historyIndexLoading = false;

  constructor(
    private fb: FormBuilder,
    private api: EmergencyInfrastructureService,
    private snackBar: MatSnackBar,
  ) {
    const resources: Record<string, FormGroup> = {};
    RESOURCE_KEYS.forEach((key) => {
      resources[key] = this.resourceGroup();
    });
    this.form = this.fb.group(resources);
  }

  ngOnInit(): void {
    this.loadHistory();
  }

  loadHistory(): void {
    this.historyLoading = true;
    this.api.fetchHistory(INSTITUTE_ID).subscribe(
      (rows) => {
        this.history = rows;
        this.historyLoading = false;
        eiXmlDebug('fetchHistory returned rows', {
          count: rows.length,
          reportIds: rows.map((row) => row.ReportID),
          instituteIds: rows.map((row) => row.InstituteID),
        });
        if (this.selected) {
          this.selected = rows.find((row) => row.ReportID === this.selected.ReportID) || this.selected;
        }
        this.rebuildResourceHistoryIndex();
      },
      (err) => {
        this.historyLoading = false;
        this.notify(this.errorText(err, 'טעינת ההיסטוריה נכשלה'), 5000);
      },
    );
  }

  saveResource(key: EmergencyResourceKey, label: string): void {
    const group = this.form.get(key) as FormGroup;
    if (!group || group.invalid) {
      if (group) {
        group.markAllAsTouched();
      }
      this.notify('יש להשלים כמויות ושאלת מחסור עבור ' + label);
      return;
    }
    const item = group.getRawValue();
    const resource = this.resourceFromFormValues(item);
    this.savingKey = key;
    this.api.saveResource(
      INSTITUTE_ID,
      INSTITUTE_NAME,
      stored('loginUserName') || `${stored('FirstName')} ${stored('LastName')}`.trim(),
      key,
      resource,
    ).subscribe(
      (reportId) => {
        this.savingKey = null;
        if (!isFinite(reportId) || reportId <= 0) {
          this.notify(label + ': השמירה נכשלה', 5000);
          return;
        }
        this.rememberResource(reportId, key, resource);
        eiXmlDebug('saveResource complete', { reportId, key, resource });
        eiXmlDebug('resourceHistoryLatest after save', { ...this.resourceHistoryLatest });
        this.notify(label + ' נשמר. מספר דיווח: ' + reportId);
        this.loadHistory();
      },
      (err) => {
        this.savingKey = null;
        this.notify(label + ': ' + this.errorText(err, 'השמירה נכשלה'), 6000);
      },
    );
  }

  get canExportXml(): boolean {
    return this.assembleExportReport() != null;
  }

  exportXml(): void {
    this.runExportWhenReady(() => {
      const report = this.assembleExportReport();
      if (!report) {
        this.notify('אין נתונים לייצוא');
        return;
      }
      this.downloadReport(report);
      this.notify('קובץ ה-XML הורד');
    });
  }

  exportSelected(): void {
    this.runExportWhenReady(() => {
      const shell = this.selectedReport
        || (this.selected ? this.reportCache.get(this.selected.ReportID) : null)
        || null;
      const report = this.assembleExportReport(shell || undefined);
      if (!report) {
        this.notify('אין נתוני משאבים לדיווח שנבחר');
        return;
      }
      this.downloadReport(report);
      this.notify('קובץ ה-XML הורד');
    });
  }

  get canExportSelected(): boolean {
    if (!this.selected) {
      return false;
    }
    if (this.selectedReport) {
      return this.hasAnyResource(this.selectedReport);
    }
    const cached = this.reportCache.get(this.selected.ReportID);
    return !!cached && this.hasAnyResource(cached);
  }

  selectReport(row: EmergencyInfrastructureHistoryRow): void {
    this.selected = row;
    this.selectedReport = this.reportCache.get(row.ReportID) || null;
    this.detailLoading = true;
    this.api.fetchById(row.ReportID).subscribe(
      (report) => {
        const full = this.normalizeReport({ ...report, ReportID: row.ReportID });
        this.selectedReport = full;
        this.reportCache.set(row.ReportID, full);
        if (this.isInstituteReport(full)) {
          this.applyReportToResourceLatest(full);
        }
        this.detailLoading = false;
      },
      () => {
        this.detailLoading = false;
        if (!this.selectedReport) {
          /* header-only history row; export uses cache when available */
        }
      },
    );
  }

  closeDetails(): void {
    this.selected = null;
    this.selectedReport = null;
  }

  resourceInvalid(key: string, field: string): boolean {
    const control = this.form.get(key + '.' + field);
    return !!control && control.invalid && control.touched;
  }

  private rememberResource(
    reportId: number,
    key: EmergencyResourceKey,
    resource: EmergencyInfrastructureResourceDto,
  ): void {
    if (!this.lastSavedReport) {
      this.lastSavedReport = {
        ReportID: reportId,
        ReportDateTime: new Date().toISOString(),
        InstituteID: INSTITUTE_ID,
        InstituteDesc: INSTITUTE_NAME,
        CreatedBy: stored('loginUserName') || `${stored('FirstName')} ${stored('LastName')}`.trim(),
        Oxygen: emptyInfrastructureResource(),
        Diesel: emptyInfrastructureResource(),
        Water: emptyInfrastructureResource(),
        Medication: emptyInfrastructureResource(),
        DryFood: emptyInfrastructureResource(),
        MedicalFood: emptyInfrastructureResource(),
        Ventilators: emptyInfrastructureResource(),
        PortableRO: emptyInfrastructureResource(),
      };
    }
    this.lastSavedReport.ReportID = reportId;
    if (!this.lastSavedReport.ReportDateTime) {
      this.lastSavedReport.ReportDateTime = new Date().toISOString();
    }
    const priorLatest = this.resourceHistoryLatest[key];
    const mergedResource = this.mergeResourceFields(priorLatest, resource);
    this.resourceHistoryLatest[key] = { ...mergedResource };
    this.lastSavedReport[key] = mergedResource;
    const snapshot = this.normalizeReport({ ...this.lastSavedReport });
    this.lastSavedReport = snapshot;
    this.reportCache.set(reportId, snapshot);
    if (this.selected?.ReportID === reportId) {
      this.selectedReport = snapshot;
    } else if (this.selected && this.selected.ReportID !== reportId) {
      this.selected = null;
      this.selectedReport = null;
    }
  }

  private runExportWhenReady(action: () => void): void {
    eiXmlDebug('runExportWhenReady', {
      historyIndexReady: this.historyIndexReady,
      historyIndexLoading: this.historyIndexLoading,
    });
    if (this.historyIndexReady) {
      action();
      return;
    }
    if (this.historyIndexLoading) {
      eiXmlDebug('export blocked: history index still loading');
      this.notify('טוען נתוני היסטוריה לייצוא…', 3000);
      return;
    }
    this.rebuildResourceHistoryIndex(action);
  }

  private assembleExportReport(shell?: EmergencyInfrastructureReportDto): EmergencyInfrastructureReportDto | null {
    const base = this.normalizeReport({
      ReportID: shell?.ReportID || this.lastSavedReport?.ReportID,
      ReportDateTime: shell?.ReportDateTime || this.lastSavedReport?.ReportDateTime || new Date().toISOString(),
      InstituteID: INSTITUTE_ID,
      InstituteDesc: INSTITUTE_NAME,
      CreatedBy: shell?.CreatedBy
        || this.lastSavedReport?.CreatedBy
        || stored('loginUserName')
        || `${stored('FirstName')} ${stored('LastName')}`.trim(),
      Oxygen: emptyInfrastructureResource(),
      Diesel: emptyInfrastructureResource(),
      Water: emptyInfrastructureResource(),
      Medication: emptyInfrastructureResource(),
      DryFood: emptyInfrastructureResource(),
      MedicalFood: emptyInfrastructureResource(),
      Ventilators: emptyInfrastructureResource(),
      PortableRO: emptyInfrastructureResource(),
    });
    RESOURCE_KEYS.forEach((key) => {
      let resource = this.copyResource(this.resourceHistoryLatest[key]);
      if (shell && this.isFilledResource(shell[key])) {
        resource = this.mergeResourceFields(resource, shell[key]);
      }
      if (this.lastSavedReport && this.isFilledResource(this.lastSavedReport[key])) {
        resource = this.mergeResourceFields(resource, this.lastSavedReport[key]);
      }
      const group = this.form.get(key) as FormGroup;
      if (group) {
        resource = this.mergeResourceFromGroup(group, resource);
      }
      base[key] = resource;
    });
    eiXmlDebugResources('assembleExportReport result', base);
    return this.hasAnyResource(base) ? base : null;
  }

  private rebuildResourceHistoryIndex(onReady?: () => void): void {
    eiXmlDebug('rebuildResourceHistoryIndex START', {
      historyRowCount: this.history.length,
      cacheReportIds: Array.from(this.reportCache.keys()),
    });
    this.historyIndexLoading = true;
    this.historyIndexReady = false;
    RESOURCE_KEYS.forEach((key) => {
      this.resourceHistoryLatest[key] = emptyInfrastructureResource();
    });
    const rows = this.history;
    const pending = new Set(RESOURCE_KEYS);
    const process = (index: number) => {
      if (index >= rows.length || pending.size === 0) {
        this.historyIndexLoading = false;
        this.historyIndexReady = true;
        eiXmlDebug('rebuildResourceHistoryIndex END', {
          pendingKeys: Array.from(pending),
          resourceHistoryLatest: this.resourceHistoryLatest,
        });
        if (onReady) {
          onReady();
        }
        return;
      }
      const row = rows[index];
      if (row.InstituteID && row.InstituteID !== INSTITUTE_ID) {
        eiXmlDebug('skip history row (institute mismatch)', row);
        process(index + 1);
        return;
      }
      eiXmlDebug('fetching report for history index', {
        reportId: row.ReportID,
        index,
        pendingKeys: Array.from(pending),
        fromCache: this.reportCache.has(row.ReportID),
      });
      this.ensureReportLoaded(row.ReportID).subscribe(
        (report) => {
          eiXmlDebugResources(`FetchEmergencyInfrastructureReportById #${row.ReportID}`, report);
          if (this.isInstituteReport(report)) {
            RESOURCE_KEYS.forEach((key) => {
              if (pending.has(key) && this.isFilledResource(report[key])) {
                this.resourceHistoryLatest[key] = { ...report[key] };
                pending.delete(key);
                eiXmlDebug(`resourceHistoryLatest set from report ${row.ReportID}`, { key, value: report[key] });
              }
            });
          } else {
            eiXmlDebug('skip report (institute mismatch on payload)', {
              reportId: row.ReportID,
              instituteId: report.InstituteID,
            });
          }
          process(index + 1);
        },
        (err) => {
          eiXmlDebug(`FetchEmergencyInfrastructureReportById FAILED #${row.ReportID}`, err);
          process(index + 1);
        },
      );
    };
    if (!rows.length) {
      this.historyIndexLoading = false;
      this.historyIndexReady = true;
      eiXmlDebug('rebuildResourceHistoryIndex END (no history rows)');
      if (onReady) {
        onReady();
      }
      return;
    }
    process(0);
  }

  private ensureReportLoaded(reportId: number): Observable<EmergencyInfrastructureReportDto> {
    const cached = this.reportCache.get(reportId);
    if (cached) {
      eiXmlDebug(`ensureReportLoaded cache HIT #${reportId}`);
      return of(cached);
    }
    eiXmlDebug(`ensureReportLoaded cache MISS #${reportId} — calling API`);
    return this.api.fetchById(reportId).pipe(
      map((report) => {
        const full = this.normalizeReport({ ...report, ReportID: reportId });
        this.reportCache.set(reportId, full);
        return full;
      }),
    );
  }

  private isInstituteReport(report: EmergencyInfrastructureReportDto): boolean {
    return !report.InstituteID || report.InstituteID === INSTITUTE_ID;
  }

  private emptyResourceMap(): Record<EmergencyResourceKey, EmergencyInfrastructureResourceDto> {
    const map = {} as Record<EmergencyResourceKey, EmergencyInfrastructureResourceDto>;
    RESOURCE_KEYS.forEach((key) => {
      map[key] = emptyInfrastructureResource();
    });
    return map;
  }

  private copyResource(resource: EmergencyInfrastructureResourceDto | undefined): EmergencyInfrastructureResourceDto {
    if (!resource) {
      return emptyInfrastructureResource();
    }
    return { ...resource };
  }

  private mergeResourceFields(
    base: EmergencyInfrastructureResourceDto,
    overlay: EmergencyInfrastructureResourceDto,
  ): EmergencyInfrastructureResourceDto {
    return {
      ActualQty: overlay.ActualQty != null ? overlay.ActualQty : base.ActualQty,
      AvgDailyCons: overlay.AvgDailyCons != null ? overlay.AvgDailyCons : base.AvgDailyCons,
      Shortage:
        overlay.Shortage === true || overlay.Shortage === false ? overlay.Shortage : base.Shortage,
      Remarks: overlay.Remarks != null && overlay.Remarks !== '' ? overlay.Remarks : base.Remarks,
    };
  }

  private hasAnyResource(report: EmergencyInfrastructureReportDto): boolean {
    return RESOURCE_KEYS.some((key) => this.isFilledResource(report[key]));
  }

  private isFilledResource(resource: EmergencyInfrastructureResourceDto | undefined): boolean {
    if (!resource) {
      return false;
    }
    return resource.ActualQty != null
      || resource.AvgDailyCons != null
      || resource.Shortage != null
      || (resource.Remarks != null && resource.Remarks !== '');
  }

  private normalizeReport(report: EmergencyInfrastructureReportDto): EmergencyInfrastructureReportDto {
    const normalized: EmergencyInfrastructureReportDto = {
      ReportID: report.ReportID,
      ReportDateTime: report.ReportDateTime,
      InstituteID: report.InstituteID || INSTITUTE_ID,
      InstituteDesc: report.InstituteDesc || INSTITUTE_NAME,
      CreatedBy: report.CreatedBy || stored('loginUserName') || `${stored('FirstName')} ${stored('LastName')}`.trim(),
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
      if (report[key]) {
        normalized[key] = { ...report[key] };
      }
    });
    return normalized;
  }

  private resourceGroup(): FormGroup {
    return this.fb.group({
      ActualQty: [null, qtyOrUnavailable],
      AvgDailyCons: [null, optionalQtyOrUnavailable],
      Shortage: [null, Validators.required],
      Remarks: [''],
    });
  }

  private resourceFromFormValues(item: Record<string, unknown>): EmergencyInfrastructureResourceDto {
    return {
      ActualQty: this.parseNullableNumber(item.ActualQty),
      AvgDailyCons: this.parseNullableNumber(item.AvgDailyCons),
      Shortage: item.Shortage === true,
      Remarks: item.Remarks == null ? '' : String(item.Remarks),
    };
  }

  private resourceFromGroup(group: FormGroup): EmergencyInfrastructureResourceDto {
    return this.resourceFromFormValues(group.getRawValue());
  }

  private mergeResourceFromGroup(
    group: FormGroup,
    existing: EmergencyInfrastructureResourceDto,
  ): EmergencyInfrastructureResourceDto {
    const item = group.getRawValue();
    return {
      ActualQty: this.isEmptyNumericInput(item.ActualQty) ? existing.ActualQty : this.parseNullableNumber(item.ActualQty),
      AvgDailyCons: this.isEmptyNumericInput(item.AvgDailyCons)
        ? existing.AvgDailyCons
        : this.parseNullableNumber(item.AvgDailyCons),
      Shortage: item.Shortage === true || item.Shortage === false ? item.Shortage === true : existing.Shortage,
      Remarks: item.Remarks != null && String(item.Remarks) !== '' ? String(item.Remarks) : existing.Remarks,
    };
  }

  private isEmptyNumericInput(value: unknown): boolean {
    return value === null || value === undefined || value === '';
  }

  private parseNullableNumber(value: unknown): number | null {
    if (this.isEmptyNumericInput(value)) {
      return null;
    }
    const n = Number(value);
    if (!isFinite(n)) {
      return null;
    }
    return n;
  }

  private applyReportToResourceLatest(report: EmergencyInfrastructureReportDto): void {
    RESOURCE_KEYS.forEach((key) => {
      if (this.isFilledResource(report[key])) {
        this.resourceHistoryLatest[key] = this.mergeResourceFields(
          this.resourceHistoryLatest[key],
          report[key],
        );
      }
    });
  }

  private downloadReport(report: EmergencyInfrastructureReportDto): void {
    eiXmlDebugResources('FINAL report before XML generation', report);
    const when = this.reportDate(report);
    this.downloadXml(
      buildEmergencyInfrastructureXml(report, when),
      emergencyInfrastructureFileName(when),
    );
  }

  private reportDate(report: EmergencyInfrastructureReportDto): Date {
    if (report.ReportDateTime) {
      const asmx = /\/Date\((-?\d+)/.exec(report.ReportDateTime);
      const date = asmx ? new Date(Number(asmx[1])) : new Date(report.ReportDateTime);
      if (!isNaN(date.getTime())) {
        return date;
      }
    }
    if (this.selected?.ReportDateTime) {
      const asmx = /\/Date\((-?\d+)/.exec(this.selected.ReportDateTime);
      const date = asmx ? new Date(Number(asmx[1])) : new Date(this.selected.ReportDateTime);
      if (!isNaN(date.getTime())) {
        return date;
      }
    }
    return new Date();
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

  private notify(message: string, duration = 4000): void {
    this.snackBar.open(message, 'סגור', { duration, horizontalPosition: 'center', verticalPosition: 'bottom' });
  }

  private errorText(err: unknown, fallback: string): string {
    const message = err && (err as Error).message ? String((err as Error).message) : '';
    const line = message.split('\n')[0].trim();
    if (!line || line === 'Unknown error') {
      return fallback;
    }
    return line.length > 240 ? line.slice(0, 240) : line;
  }
}