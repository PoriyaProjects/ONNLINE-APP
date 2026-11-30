import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorIntl, MatPaginatorModule } from '@angular/material/paginator';
import { MatSortModule } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { GdChartsComponent } from './gd-charts.component';
import { GeriatricAssessmentsRoutingModule } from './geriatric-assessments-routing.module';
import { GeriatricAssessmentsComponent } from './geriatric-assessments.component';

export function geriatricPaginatorIntl(): MatPaginatorIntl {
  const intl = new MatPaginatorIntl();
  intl.itemsPerPageLabel = 'רשומות בעמוד';
  intl.nextPageLabel = 'העמוד הבא';
  intl.previousPageLabel = 'העמוד הקודם';
  intl.firstPageLabel = 'העמוד הראשון';
  intl.lastPageLabel = 'העמוד האחרון';
  intl.getRangeLabel = (page: number, pageSize: number, length: number) => {
    if (!length || !pageSize) return '0 מתוך 0';
    const start = page * pageSize;
    const end = Math.min(start + pageSize, length);
    return (start + 1) + '–' + end + ' מתוך ' + length;
  };
  return intl;
}

@NgModule({
  declarations: [GeriatricAssessmentsComponent, GdChartsComponent],
  imports: [
    CommonModule,
    FormsModule,
    GeriatricAssessmentsRoutingModule,
    MatIconModule,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatTooltipModule
  ],
  providers: [{ provide: MatPaginatorIntl, useFactory: geriatricPaginatorIntl }]
})
export class GeriatricAssessmentsModule {}
