import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { OperationAndRecoveryRoomsDashboardComponent } from './operation-and-recovery-rooms-dashboard.component';

const routes: Routes = [{ path: '', component: OperationAndRecoveryRoomsDashboardComponent }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class OperationAndRecoveryRoomsDashboardRoutingModule {}