import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { GeriatricAssessmentsComponent } from './geriatric-assessments.component';

const routes: Routes = [
  { path: '', component: GeriatricAssessmentsComponent }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class GeriatricAssessmentsRoutingModule {}
