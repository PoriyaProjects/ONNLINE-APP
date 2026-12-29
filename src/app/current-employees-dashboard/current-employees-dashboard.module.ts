import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBarModule } from '@angular/material/snack-bar';

import { CurrentEmployeesDashboardRoutingModule } from './current-employees-dashboard-routing.module';
import { CurrentEmployeesDashboardComponent } from './current-employees-dashboard.component';
import { ReportsHomeBackButtonModule } from '../shared/components/reports-home-back-button/reports-home-back-button.module';

@NgModule({
  declarations: [CurrentEmployeesDashboardComponent],
  imports: [
    CommonModule,
    CurrentEmployeesDashboardRoutingModule,
    ReportsHomeBackButtonModule,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
  ],
})
export class CurrentEmployeesDashboardModule {}
