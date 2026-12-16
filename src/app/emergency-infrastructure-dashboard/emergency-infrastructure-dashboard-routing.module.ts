import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { EmergencyInfrastructureDashboardComponent } from './emergency-infrastructure-dashboard.component';

const routes: Routes = [
  { path: '', component: EmergencyInfrastructureDashboardComponent },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class EmergencyInfrastructureDashboardRoutingModule {}
