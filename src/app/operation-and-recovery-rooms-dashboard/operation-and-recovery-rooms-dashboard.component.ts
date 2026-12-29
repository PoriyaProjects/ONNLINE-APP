import { Component } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { OperationAndRecoveryRoomsService } from './operation-and-recovery-rooms.service';

@Component({
  selector: 'app-operation-and-recovery-rooms-dashboard',
  templateUrl: './operation-and-recovery-rooms-dashboard.component.html',
  styleUrls: ['./operation-and-recovery-rooms-dashboard.component.scss'],
})
export class OperationAndRecoveryRoomsDashboardComponent {
  loading = false;
  errorMessage = '';
  statusWarning = '';

  constructor(
    private api: OperationAndRecoveryRoomsService,
    private snackBar: MatSnackBar,
  ) {}

  downloadXml(): void {
    if (this.loading) {
      return;
    }
    this.loading = true;
    this.errorMessage = '';
    this.statusWarning = '';
    this.api.generateXml().subscribe(
      (result) => {
        this.loading = false;
        this.statusWarning = this.buildStatusWarning(result);
        if (!result.xml || !result.xml.trim()) {
          this.errorMessage = 'השרת החזיר תגובה ריקה';
          return;
        }
        this.saveXmlFile(result.xml);
        this.notify('הורדת קובץ ה-XML החלה');
        if (this.statusWarning) {
          this.notify(this.statusWarning, 7000);
        }
      },
      (err: Error) => {
        this.loading = false;
        this.errorMessage = err.message || 'הבקשה נכשלה';
      },
    );
  }

  private buildStatusWarning(result: {
    interfaceStatus: string | null;
    saveStatus: string | null;
    saveError: string | null;
  }): string {
    const parts: string[] = [];
    const iface = (result.interfaceStatus || '').trim();
    const save = (result.saveStatus || '').trim();
    const saveErr = (result.saveError || '').trim();
    if (iface && !/complete|success|done|ok/i.test(iface)) {
      parts.push('מצב ממשק: ' + iface);
    }
    if (save && !/success|ok|saved/i.test(save)) {
      parts.push('שמירה: ' + save);
    }
    if (saveErr) {
      parts.push('שגיאת שמירה: ' + saveErr);
    }
    return parts.join(' · ');
  }

  private saveXmlFile(xml: string): void {
    const when = new Date();
    const pad = (n: number) => (n < 10 ? '0' : '') + n;
    const stamp = `${when.getFullYear()}${pad(when.getMonth() + 1)}${pad(when.getDate())}_${pad(when.getHours())}${pad(when.getMinutes())}${pad(when.getSeconds())}`;
    const blob = new Blob(['\uFEFF' + xml], { type: 'application/xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `OperationAndRecoveryRooms_${stamp}.xml`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  private notify(message: string, duration = 4000): void {
    this.snackBar.open(message, 'סגור', {
      duration,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
    });
  }
}