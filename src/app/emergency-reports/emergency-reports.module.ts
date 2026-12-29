import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { MatToolbarModule } from '@angular/material/toolbar';

import { EmergencyBloodProductsDashboardComponent } from './emergency-blood-products-dashboard.component';
import { EmergencyProtectionLevelsDashboardComponent } from './emergency-protection-levels-dashboard.component';
import { EmergencyReportsHomeComponent } from './emergency-reports-home.component';
import { EmergencyReportsRoutingModule } from './emergency-reports-routing.module';
import { ReportsHomeBackButtonModule } from '../shared/components/reports-home-back-button/reports-home-back-button.module';

@NgModule({
  declarations: [
    EmergencyReportsHomeComponent,
    EmergencyBloodProductsDashboardComponent,
    EmergencyProtectionLevelsDashboardComponent,
  ],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    EmergencyReportsRoutingModule,
    ReportsHomeBackButtonModule,
    MatToolbarModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
  ],
})
export class EmergencyReportsModule {}
