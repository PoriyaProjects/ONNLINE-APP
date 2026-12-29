import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { EmployeeFormCompletionDashboardComponent } from './employee-form-completion-dashboard/employee-form-completion-dashboard.component';
import { ReportsHomeBackButtonModule } from '../shared/components/reports-home-back-button/reports-home-back-button.module';

@NgModule({
  declarations: [EmployeeFormCompletionDashboardComponent],
  imports: [CommonModule, FormsModule, ReportsHomeBackButtonModule],
  exports: [EmployeeFormCompletionDashboardComponent],
})
export class EmployeeFormCompletionModule {}
