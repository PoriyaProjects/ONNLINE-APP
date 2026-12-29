import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { EmergencyBloodProductsDashboardComponent } from './emergency-blood-products-dashboard.component';
import { EmergencyProtectionLevelsDashboardComponent } from './emergency-protection-levels-dashboard.component';
import { EmergencyReportsHomeComponent } from './emergency-reports-home.component';

const routes: Routes = [
  { path: '', component: EmergencyReportsHomeComponent },
  { path: 'blood-products', component: EmergencyBloodProductsDashboardComponent },
  { path: 'protection-levels', component: EmergencyProtectionLevelsDashboardComponent },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class EmergencyReportsRoutingModule {}
