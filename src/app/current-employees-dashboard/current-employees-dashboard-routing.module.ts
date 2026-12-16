import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { CurrentEmployeesDashboardComponent } from './current-employees-dashboard.component';

const routes: Routes = [
  { path: '', component: CurrentEmployeesDashboardComponent },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class CurrentEmployeesDashboardRoutingModule {}
