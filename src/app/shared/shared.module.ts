import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GoogleChartComponent } from './components/google-chart/google-chart.component';
import { ReportsHomeBackButtonModule } from './components/reports-home-back-button/reports-home-back-button.module';

@NgModule({
  declarations: [GoogleChartComponent],
  imports: [CommonModule, ReportsHomeBackButtonModule],
  exports: [GoogleChartComponent, ReportsHomeBackButtonModule],
})
export class SharedModule {}
