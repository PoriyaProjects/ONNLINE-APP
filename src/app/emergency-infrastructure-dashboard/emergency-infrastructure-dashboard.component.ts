import { Component, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ValidationErrors, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import {
  EmergencyInfrastructureHistoryRow,
  EmergencyInfrastructureReportDto,
  EmergencyResourceItem,
  EmergencyResourceKey,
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
  savingKey: EmergencyResourceKey | null = null;
  historyLoading = false;
  private lastSavedReport: EmergencyInfrastructureReportDto | null = null;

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
        if (!isFinite(reportId)) {
          this.notify(label + ': השמירה נכשלה', 5000);
          return;
        }
        this.rememberResource(key, resource);
        this.notify(label + ' נשמר. מספר דיווח: ' + reportId);
        this.loadHistory();
      },
      (err) => {
        this.savingKey = null;
        this.notify(label + ': ' + this.errorText(err, 'השמירה נכשלה'), 6000);
      },
    );
  }

  private rememberResource(key: EmergencyResourceKey, resource: EmergencyInfrastructureReportDto[EmergencyResourceKey]): void {
    if (!this.lastSavedReport) {
      this.lastSavedReport = {
        InstituteID: INSTITUTE_ID,
        InstituteDesc: INSTITUTE_NAME,
        CreatedBy: stored('loginUserName') || `${stored('FirstName')} ${stored('LastName')}`.trim(),
      } as EmergencyInfrastructureReportDto;
    }
    this.lastSavedReport[key] = resource;
  }

  get canExportXml(): boolean {
    return this.form.valid || this.hasAllResources(this.lastSavedReport);
  }

  exportXml(): void {
    const report = this.form.valid ? this.toDto() : this.lastSavedReport;
    if (!report) {
      this.notify('אין נתונים לייצוא');
      return;
    }
    const now = new Date();
    this.downloadXml(buildEmergencyInfrastructureXml(report, now), emergencyInfrastructureFileName(now));
    this.notify('קובץ ה-XML הורד');
  }

  selectReport(row: EmergencyInfrastructureHistoryRow): void {
    this.selected = row;
  }

  closeDetails(): void {
    this.selected = null;
  }

  resourceInvalid(key: string, field: string): boolean {
    const control = this.form.get(key + '.' + field);
    return !!control && control.invalid && control.touched;
  }

  private resourceGroup(): FormGroup {
    return this.fb.group({
      ActualQty: [null, qtyOrUnavailable],
      AvgDailyCons: [null, qtyOrUnavailable],
      Shortage: [null, Validators.required],
      Remarks: [''],
    });
  }

  private toDto(): EmergencyInfrastructureReportDto {
    const value = this.form.getRawValue();
    const dto = {
      InstituteID: INSTITUTE_ID,
      InstituteDesc: INSTITUTE_NAME,
      CreatedBy: stored('loginUserName') || `${stored('FirstName')} ${stored('LastName')}`.trim(),
    } as EmergencyInfrastructureReportDto;
    RESOURCE_KEYS.forEach((key) => {
      const item = value[key];
      dto[key] = {
        ActualQty: Number(item.ActualQty),
        AvgDailyCons: Number(item.AvgDailyCons),
        Shortage: item.Shortage === true,
        Remarks: item.Remarks == null ? '' : String(item.Remarks),
      };
    });
    return dto;
  }

  private hasAllResources(report: EmergencyInfrastructureReportDto | null): boolean {
    if (!report) {
      return false;
    }
    return RESOURCE_KEYS.every((key) => !!report[key]);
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

  private errorText(err: any, fallback: string): string {
    const message = err && err.message ? String(err.message) : '';
    const line = message.split('\n')[0].trim();
    if (!line || line === 'Unknown error') {
      return fallback;
    }
    return line.length > 240 ? line.slice(0, 240) : line;
  }
}
