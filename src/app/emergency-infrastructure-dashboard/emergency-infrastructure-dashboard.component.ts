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
  saving = false;
  historyLoading = false;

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

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.notify('יש להשלים כמויות ושאלת מחסור לכל פריט');
      return;
    }
    this.saving = true;
    this.api.saveReport(this.toDto()).subscribe(
      (reportId) => {
        this.saving = false;
        if (!isFinite(reportId)) {
          this.notify('השמירה נכשלה', 5000);
          return;
        }
        this.notify(`הדיווח נשמר. מספר דיווח: ${reportId}`);
        this.clearResources();
        this.loadHistory();
      },
      (err) => {
        this.saving = false;
        this.notify(this.errorText(err, 'השמירה נכשלה'), 6000);
      },
    );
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

  private clearResources(): void {
    RESOURCE_KEYS.forEach((key) => {
      this.form.get(key).reset({
        ActualQty: null,
        AvgDailyCons: null,
        Shortage: null,
        Remarks: '',
      });
    });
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
