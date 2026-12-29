import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { MatToolbarModule } from '@angular/material/toolbar';
import { ReportsHomeBackButtonModule } from '../shared/components/reports-home-back-button/reports-home-back-button.module';
import { OperationAndRecoveryRoomsDashboardRoutingModule } from './operation-and-recovery-rooms-dashboard-routing.module';
import { OperationAndRecoveryRoomsDashboardComponent } from './operation-and-recovery-rooms-dashboard.component';

@NgModule({
  declarations: [OperationAndRecoveryRoomsDashboardComponent],
  imports: [
    CommonModule,
    OperationAndRecoveryRoomsDashboardRoutingModule,
    ReportsHomeBackButtonModule,
    MatToolbarModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
  ],
})
export class OperationAndRecoveryRoomsDashboardModule {}