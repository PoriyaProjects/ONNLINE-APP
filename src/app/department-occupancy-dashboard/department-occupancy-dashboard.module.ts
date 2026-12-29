import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { MatSortModule } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';

import { DepartmentOccupancyDashboardRoutingModule } from './department-occupancy-dashboard-routing.module';
import { DepartmentOccupancyDashboardComponent } from './department-occupancy-dashboard.component';
import { ReportsHomeBackButtonModule } from '../shared/components/reports-home-back-button/reports-home-back-button.module';

@NgModule({
  declarations: [DepartmentOccupancyDashboardComponent],
  imports: [
    CommonModule,
    FormsModule,
    DepartmentOccupancyDashboardRoutingModule,
    ReportsHomeBackButtonModule,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatCheckboxModule,
    MatTableModule,
    MatSortModule,
  ],
})
export class DepartmentOccupancyDashboardModule {}