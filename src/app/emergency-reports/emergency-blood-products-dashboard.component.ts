import { Component, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ValidationErrors } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import {
  BLOOD_PRODUCTS,
  BloodProductDefinition,
  BloodProductsHistoryRow,
  BloodProductsReport,
} from './emergency-blood-products.models';
import { EmergencyBloodProductsService } from './emergency-blood-products.service';
import { bloodProductsFileName, buildBloodProductsXml } from './emergency-blood-products-xml';

const INSTITUTE_ID = '1109';
const INSTITUTE_NAME = 'מרכז רפואי צפון פדה';

function stored(key: string): string {
  try {
    return localStorage.getItem(key) || '';
  } catch {
    return '';
  }
}

function positiveInt(control: AbstractControl): ValidationErrors | null {
  const value = control.value;
  if (value === null || value === undefined || value === '') {
    return { required: true };
  }
  const qty = Number(value);
  if (!isFinite(qty) || Math.floor(qty) !== qty || qty <= 0) {
    return { qty: true };
  }
  return null;
}

function optionalConsumption(control: AbstractControl): ValidationErrors | null {
  const value = control.value;
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const qty = Number(value);
  if (!isFinite(qty) || (qty !== -9999 && qty < 0)) {
    return { cons: true };
  }
  return null;
}

@Component({
  selector: 'app-emergency-blood-products-dashboard',
  templateUrl: './emergency-blood-products-dashboard.component.html',
  styleUrls: ['./emergency-blood-products-dashboard.component.scss'],
})
export class EmergencyBloodProductsDashboardComponent implements OnInit {
  readonly products = BLOOD_PRODUCTS;
  readonly groups: Array<{ title: string; items: BloodProductDefinition[] }> = [];
  readonly historyColumns = ['ReportID', 'InstituteName', 'ReportDateTime', 'CreatedBy'];

  form: FormGroup;
  history: BloodProductsHistoryRow[] = [];
  selected: BloodProductsReport | null = null;
  saving = false;
  historyLoading = false;
  detailLoading = false;
  private lastSavedReport: BloodProductsReport | null = null;

  constructor(
    private fb: FormBuilder,
    private api: EmergencyBloodProductsService,
    private snackBar: MatSnackBar,
  ) {
    const controls: Record<string, FormGroup> = {};
    const grouped = new Map<string, BloodProductDefinition[]>();
    BLOOD_PRODUCTS.forEach((item) => {
      controls[item.code] = this.fb.group({
        ActualQty: [null, positiveInt],
        AvgDailyCons: [null, optionalConsumption],
      });
      const list = grouped.get(item.group) || [];
      list.push(item);
      grouped.set(item.group, list);
    });
    grouped.forEach((items, title) => this.groups.push({ title, items }));
    this.form = this.fb.group(controls);
  }

  ngOnInit(): void {
    this.loadHistory();
  }

  get canExportXml(): boolean {
    return this.form.valid || this.lastSavedReport != null || this.selected != null;
  }

  loadHistory(): void {
    this.historyLoading = true;
    this.api.fetchHistory().subscribe(
      (rows) => {
        this.history = rows;
        this.historyLoading = false;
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
      this.notify('יש להזין כמות זמינה שלמה וגדולה מ-0 לכל מוצר');
      return;
    }
    const report = this.toReport(0);
    this.saving = true;
    this.api.saveReport(report).subscribe(
      (reportId) => {
        this.saving = false;
        if (!isFinite(reportId)) {
          this.notify('השמירה נכשלה', 5000);
          return;
        }
        this.lastSavedReport = { ...report, ReportID: reportId };
        this.notify('הדיווח נשמר. מספר דיווח: ' + reportId);
        this.clearForm();
        this.loadHistory();
      },
      (err) => {
        this.saving = false;
        this.notify(this.errorText(err, 'השמירה נכשלה'), 6000);
      },
    );
  }

  exportXml(): void {
    const report = this.form.valid ? this.toReport(0) : (this.selected || this.lastSavedReport);
    if (!report) {
      this.notify('אין נתונים לייצוא');
      return;
    }
    this.download(report);
  }

  exportSelected(): void {
    if (!this.selected) {
      return;
    }
    this.download(this.selected);
  }

  openReport(row: BloodProductsHistoryRow): void {
    this.detailLoading = true;
    this.api.fetchById(row.ReportID).subscribe(
      (report) => {
        this.selected = report;
        this.detailLoading = false;
      },
      (err) => {
        this.detailLoading = false;
        this.notify(this.errorText(err, 'טעינת הדיווח נכשלה'), 5000);
      },
    );
  }

  closeDetails(): void {
    this.selected = null;
  }

  productLabel(code: string): string {
    const item = BLOOD_PRODUCTS.find((product) => product.code === code);
    return item ? item.label : code;
  }

  line(report: BloodProductsReport, code: string): BloodProductLineView {
    const found = report.Products.find((item) => item.ProductCode === code);
    if (!found) {
      return { qty: '—', cons: '—' };
    }
    return {
      qty: String(found.ActualQty),
      cons: String(found.AvgDailyCons),
    };
  }

  invalid(code: string, fieldName: string): boolean {
    const control = this.form.get(code + '.' + fieldName);
    return !!control && control.invalid && control.touched;
  }

  private toReport(reportId: number): BloodProductsReport {
    const value = this.form.getRawValue();
    return {
      ReportID: reportId,
      InstituteID: INSTITUTE_ID,
      InstituteName: INSTITUTE_NAME,
      ReportDateTime: new Date().toISOString(),
      CreatedBy: stored('loginUserName') || (stored('FirstName') + ' ' + stored('LastName')).trim(),
      Products: BLOOD_PRODUCTS.map((item) => {
        const cons = value[item.code].AvgDailyCons;
        const parsed = cons === null || cons === '' ? -9999 : Number(cons);
        return {
          ProductCode: item.code,
          ActualQty: Number(value[item.code].ActualQty),
          AvgDailyCons: isFinite(parsed) ? parsed : -9999,
        };
      }),
    };
  }

  private clearForm(): void {
    BLOOD_PRODUCTS.forEach((item) => {
      this.form.get(item.code).reset({ ActualQty: null, AvgDailyCons: null });
    });
  }

  private download(report: BloodProductsReport): void {
    const now = new Date();
    const when = report.ReportDateTime ? new Date(report.ReportDateTime) : now;
    const xmlDate = isNaN(when.getTime()) ? now : when;
    const blob = new Blob(['\uFEFF' + buildBloodProductsXml(report, xmlDate)], { type: 'application/xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = bloodProductsFileName(now);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    this.notify('קובץ ה-XML הורד');
  }

  private notify(message: string, duration = 4000): void {
    this.snackBar.open(message, 'סגור', { duration, horizontalPosition: 'center', verticalPosition: 'bottom' });
  }

  private errorText(err: any, fallback: string): string {
    const line = err && err.message ? String(err.message).split('\n')[0].trim() : '';
    if (!line || line === 'Unknown error') {
      return fallback;
    }
    return line.length > 240 ? line.slice(0, 240) : line;
  }
}

interface BloodProductLineView {
  qty: string;
  cons: string;
}
