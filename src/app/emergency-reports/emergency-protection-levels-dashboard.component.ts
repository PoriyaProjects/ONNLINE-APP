import { Component, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ValidationErrors } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import {
  EmergencyProtectionHistoryRow,
  EmergencyProtectionReport,
  ProtectionFieldDef,
  ProtectionLevelKey,
  PROTECTION_LEVEL_FIELDS,
  PROTECTION_LEVEL_KEYS,
  PROTECTION_LEVEL_LABELS,
  emptyLevelFields,
} from './emergency-protection-levels.models';
import { EmergencyProtectionLevelsService } from './emergency-protection-levels.service';
import {
  buildEmergencyProtectionXml,
  emergencyProtectionFileName,
} from './emergency-protection-levels-xml';

const INSTITUTE_ID = '1109';
const INSTITUTE_NAME = 'מרכז רפואי צפון פדה';

function stored(key: string): string {
  try {
    return localStorage.getItem(key) || '';
  } catch {
    return '';
  }
}

function optionalProtectionInteger(control: AbstractControl): ValidationErrors | null {
  const value = control.value;
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const n = Number(value);
  if (!isFinite(n) || Math.floor(n) !== n) {
    return { integer: true };
  }
  if (n === -9999 || n >= 0) {
    return null;
  }
  return { integer: true };
}

@Component({
  selector: 'app-emergency-protection-levels-dashboard',
  templateUrl: './emergency-protection-levels-dashboard.component.html',
  styleUrls: ['./emergency-protection-levels-dashboard.component.scss'],
})
export class EmergencyProtectionLevelsDashboardComponent implements OnInit {
  readonly levelKeys = PROTECTION_LEVEL_KEYS;
  readonly levelLabels = PROTECTION_LEVEL_LABELS;
  readonly fields = PROTECTION_LEVEL_FIELDS;
  readonly historyColumns = ['ReportID', 'InstituteName', 'ReportDateTime', 'CreatedBy'];
  readonly instituteId = INSTITUTE_ID;
  readonly instituteName = INSTITUTE_NAME;

  form: FormGroup;
  history: EmergencyProtectionHistoryRow[] = [];
  selected: EmergencyProtectionReport | null = null;
  saving = false;
  historyLoading = false;
  detailLoading = false;
  private lastSavedReport: EmergencyProtectionReport | null = null;

  constructor(
    private fb: FormBuilder,
    private api: EmergencyProtectionLevelsService,
    private snackBar: MatSnackBar,
  ) {
    const levels: Record<string, FormGroup> = {};
    PROTECTION_LEVEL_KEYS.forEach((key) => {
      levels[key] = this.buildLevelGroup();
    });
    this.form = this.fb.group({
      Comments: [''],
      ...levels,
    });
  }

  ngOnInit(): void {
    this.loadHistory();
  }

  get canExportXml(): boolean {
    return !this.form.invalid || this.selected != null || this.lastSavedReport != null;
  }

  get displayReportDateTime(): string {
    const value = this.selected?.ReportDateTime || this.lastSavedReport?.ReportDateTime;
    if (value) {
      return this.formatDateTime(value);
    }
    return this.formatDateTime(new Date().toISOString());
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
      this.notify('יש לתקן שדות עם ערך מספרי לא תקין (מותר: 0, מספר שלם חיובי, או -9999)');
      return;
    }
    const report = this.toReport(0);
    this.saving = true;
    this.api.saveReport(report).subscribe(
      (reportId) => {
        this.saving = false;
        if (!isFinite(reportId) || reportId <= 0) {
          this.notify('השמירה נכשלה', 5000);
          return;
        }
        const saved = { ...report, ReportID: reportId };
        this.lastSavedReport = saved;
        this.selected = null;
        this.notify('הדיווח נשמר. מספר דיווח: ' + reportId);
        this.api.fetchById(reportId).subscribe(
          (loaded) => {
            this.lastSavedReport = loaded;
          },
          () => { /* Xml_ID enrichment is best-effort */ },
        );
        this.loadHistory();
      },
      (err) => {
        this.saving = false;
        this.notify(this.errorText(err, 'השמירה נכשלה'), 6000);
      },
    );
  }

  exportXml(): void {
    const report = !this.form.invalid ? this.toReport(0) : (this.selected || this.lastSavedReport);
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

  openReport(row: EmergencyProtectionHistoryRow): void {
    this.detailLoading = true;
    this.api.fetchById(row.ReportID).subscribe(
      (report) => {
        this.selected = report;
        this.patchForm(report);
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

  invalid(levelKey: ProtectionLevelKey, field: ProtectionFieldDef): boolean {
    const control = this.form.get(levelKey + '.' + field.key);
    return !!control && control.invalid && control.touched;
  }

  numericValue(report: EmergencyProtectionReport, levelKey: ProtectionLevelKey, field: ProtectionFieldDef): string {
    const value = report[levelKey][field.key];
    return value == null ? '—' : String(value);
  }

  private buildLevelGroup(): FormGroup {
    const controls: Record<string, unknown> = {};
    this.fields.forEach((field) => {
      controls[field.key] = [null, optionalProtectionInteger];
    });
    return this.fb.group(controls);
  }

  private toReport(reportId: number): EmergencyProtectionReport {
    const raw = this.form.getRawValue();
    const report: EmergencyProtectionReport = {
      ReportID: reportId,
      Xml_ID: '',
      InstituteID: INSTITUTE_ID,
      InstituteName: INSTITUTE_NAME,
      ReportDateTime: new Date().toISOString(),
      CreatedBy: stored('loginUserName') || (stored('FirstName') + ' ' + stored('LastName')).trim(),
      Comments: raw.Comments == null ? '' : String(raw.Comments),
      Blue_Level: emptyLevelFields(),
      Green_Level: emptyLevelFields(),
      Yellow_Level: emptyLevelFields(),
      Red_Level: emptyLevelFields(),
    };
    PROTECTION_LEVEL_KEYS.forEach((key) => {
      report[key] = this.parseLevel(raw[key]);
    });
    if (this.selected?.Xml_ID) {
      report.Xml_ID = this.selected.Xml_ID;
    } else if (this.lastSavedReport?.Xml_ID) {
      report.Xml_ID = this.lastSavedReport.Xml_ID;
    }
    return report;
  }

  private parseLevel(raw: Record<string, unknown>) {
    const level = emptyLevelFields();
    this.fields.forEach((field) => {
      level[field.key] = this.parseNullable(raw[field.key]);
    });
    return level;
  }

  private parseNullable(value: unknown): number | null {
    if (value === null || value === undefined || value === '') {
      return null;
    }
    const n = Number(value);
    if (!isFinite(n) || Math.floor(n) !== n) {
      return null;
    }
    return Math.trunc(n);
  }

  private patchForm(report: EmergencyProtectionReport): void {
    this.form.patchValue({ Comments: report.Comments || '' });
    PROTECTION_LEVEL_KEYS.forEach((key) => {
      const group = this.form.get(key) as FormGroup;
      const patch: Record<string, number | string | null> = {};
      this.fields.forEach((field) => {
        patch[field.key] = report[key][field.key];
      });
      group.patchValue(patch);
    });
  }

  private download(report: EmergencyProtectionReport): void {
    const when = report.ReportDateTime ? new Date(report.ReportDateTime) : new Date();
    const xmlDate = isNaN(when.getTime()) ? new Date() : when;
    const blob = new Blob(['\uFEFF' + buildEmergencyProtectionXml(report, xmlDate)], {
      type: 'application/xml;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = emergencyProtectionFileName(xmlDate);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    this.notify('קובץ ה-XML הורד');
  }

  private formatDateTime(value: string): string {
    const asmx = /\/Date\((-?\d+)/.exec(value);
    const date = asmx ? new Date(Number(asmx[1])) : new Date(value);
    return isNaN(date.getTime()) ? value : date.toLocaleString('he-IL');
  }

  private notify(message: string, duration = 4000): void {
    this.snackBar.open(message, 'סגור', { duration, horizontalPosition: 'center', verticalPosition: 'bottom' });
  }

  private errorText(err: unknown, fallback: string): string {
    const line = err && (err as Error).message ? String((err as Error).message).split('\n')[0].trim() : '';
    if (!line || line === 'Unknown error') {
      return fallback;
    }
    return line.length > 240 ? line.slice(0, 240) : line;
  }
}