import { Component, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ValidationErrors, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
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
    this.api.fetchHistory().subscribe(
      (rows) => {
        this.history = rows;
        this.historyLoading = false;
        if (this.selected) {
          this.selected = rows.find((row) => row.ReportID === this.selected.ReportID) || this.selected;
        }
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
    const resource = {
      ActualQty: Number(item.ActualQty),
      AvgDailyCons: Number(item.AvgDailyCons),
      Shortage: item.Shortage === true,
      Remarks: item.Remarks == null ? '' : String(item.Remarks),
    };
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
    return this.buildExportReport() != null;
  }

  exportXml(): void {
    const report = this.buildExportReport();
    if (!report) {
      this.notify('אין נתונים לייצוא');
      return;
    }
    this.downloadReport(report);
    this.notify('קובץ ה-XML הורד');
  }

  exportSelected(): void {
    const report = this.selectedReport || (this.selected ? this.reportCache.get(this.selected.ReportID) : null);
    if (!report) {
      this.notify('אין נתוני משאבים לדיווח שנבחר');
      return;
    }
    this.downloadReport(this.normalizeReport(report));
    this.notify('קובץ ה-XML הורד');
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
    this.lastSavedReport[key] = resource;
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

  private buildExportReport(): EmergencyInfrastructureReportDto | null {
    if (this.form.valid) {
      return this.normalizeReport({
        ...this.toDto(),
        ReportID: this.lastSavedReport?.ReportID,
        ReportDateTime: this.lastSavedReport?.ReportDateTime || new Date().toISOString(),
      });
    }
    if (this.lastSavedReport?.ReportID && this.hasAnyResource(this.lastSavedReport)) {
      return this.normalizeReport(this.mergeFormInto(this.lastSavedReport));
    }
    if (this.selectedReport && this.hasAnyResource(this.selectedReport)) {
      return this.normalizeReport(this.selectedReport);
    }
    if (this.selected) {
      const cached = this.reportCache.get(this.selected.ReportID);
      if (cached && this.hasAnyResource(cached)) {
        return this.normalizeReport(cached);
      }
    }
    return null;
  }

  private mergeFormInto(base: EmergencyInfrastructureReportDto): EmergencyInfrastructureReportDto {
    const merged = this.normalizeReport({ ...base });
    RESOURCE_KEYS.forEach((key) => {
      const group = this.form.get(key) as FormGroup;
      if (group && !group.invalid) {
        merged[key] = this.resourceFromGroup(group);
      }
    });
    return merged;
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
      AvgDailyCons: [null, qtyOrUnavailable],
      Shortage: [null, Validators.required],
      Remarks: [''],
    });
  }

  private resourceFromGroup(group: FormGroup): EmergencyInfrastructureResourceDto {
    const item = group.getRawValue();
    return {
      ActualQty: Number(item.ActualQty),
      AvgDailyCons: Number(item.AvgDailyCons),
      Shortage: item.Shortage === true,
      Remarks: item.Remarks == null ? '' : String(item.Remarks),
    };
  }

  private toDto(): EmergencyInfrastructureReportDto {
    const value = this.form.getRawValue();
    const dto = {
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
    } as EmergencyInfrastructureReportDto;
    RESOURCE_KEYS.forEach((key) => {
      dto[key] = this.resourceFromGroup(this.form.get(key) as FormGroup);
    });
    return dto;
  }

  private downloadReport(report: EmergencyInfrastructureReportDto): void {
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