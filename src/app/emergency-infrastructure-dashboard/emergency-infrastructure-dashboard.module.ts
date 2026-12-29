import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatRadioModule } from '@angular/material/radio';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { MatToolbarModule } from '@angular/material/toolbar';

import { EmergencyInfrastructureDashboardRoutingModule } from './emergency-infrastructure-dashboard-routing.module';
import { EmergencyInfrastructureDashboardComponent } from './emergency-infrastructure-dashboard.component';
import { ReportsHomeBackButtonModule } from '../shared/components/reports-home-back-button/reports-home-back-button.module';

@NgModule({
  declarations: [EmergencyInfrastructureDashboardComponent],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    EmergencyInfrastructureDashboardRoutingModule,
    ReportsHomeBackButtonModule,
    MatToolbarModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatRadioModule,
    MatTableModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
  ],
})
export class EmergencyInfrastructureDashboardModule {}
