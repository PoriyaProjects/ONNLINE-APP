import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatSortModule } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { DoctorSummaryComponent } from '../hospital-cath-dashb/doctor-summary.component';
import { RoomSummaryComponent } from '../hospital-cath-dashb/room-summary.component';
import { SurgerySummaryComponent } from '../hospital-cath-dashb/surgery-summary.component';
import { TableComponent } from './dataTable';

@NgModule({
  declarations: [
    TableComponent,
    DoctorSummaryComponent,
    SurgerySummaryComponent,
    RoomSummaryComponent,
  ],
  imports: [
    CommonModule,
    FormsModule,
    MatTableModule,
    MatPaginatorModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatSortModule,
  ],
  exports: [TableComponent],
})
export class SharedDataTableModule {}