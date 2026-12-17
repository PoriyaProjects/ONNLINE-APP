import { Component } from '@angular/core';
import { EMERGENCY_REPORT_CARDS, EmergencyReportCard } from './emergency-report-cards';

@Component({
  selector: 'app-emergency-reports-home',
  templateUrl: './emergency-reports-home.component.html',
  styleUrls: ['./emergency-reports-home.component.scss'],
})
export class EmergencyReportsHomeComponent {
  readonly cards: EmergencyReportCard[] = EMERGENCY_REPORT_CARDS;
}
