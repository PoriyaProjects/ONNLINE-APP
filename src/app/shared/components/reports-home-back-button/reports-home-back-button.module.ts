import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ReportsHomeBackButtonComponent } from './reports-home-back-button.component';

@NgModule({
  declarations: [ReportsHomeBackButtonComponent],
  imports: [CommonModule, RouterModule, MatButtonModule, MatIconModule],
  exports: [ReportsHomeBackButtonComponent],
})
export class ReportsHomeBackButtonModule {}