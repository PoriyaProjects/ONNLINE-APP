import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { DepartmentOccupancyDashboardComponent } from './department-occupancy-dashboard.component';

const routes: Routes = [{ path: '', component: DepartmentOccupancyDashboardComponent }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class DepartmentOccupancyDashboardRoutingModule {}