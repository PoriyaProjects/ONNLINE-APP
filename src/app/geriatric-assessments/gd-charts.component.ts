import {
  AfterViewInit,
  Component,
  ElementRef,
  Input,
  OnChanges,
  OnDestroy,
  ViewChild
} from '@angular/core';
import { Chart } from 'chart.js';
import { AssessmentRecord } from './models';
import { measureLabel } from './measures.config';
import { byDepartment, gradeDistribution, monthlyTrend, topFindings } from './geriatric-stats';

@Component({
  selector: 'app-gd-charts',
  templateUrl: './gd-charts.component.html',
  styleUrls: ['./gd-charts.component.scss']
})
export class GdChartsComponent implements OnChanges, AfterViewInit, OnDestroy {
  @Input() rows: AssessmentRecord[] = [];
  @Input() combined = false;
  @Input() theme: 'light' | 'dark' = 'light';

  @ViewChild('host', { static: false }) host: ElementRef<HTMLElement>;
  @ViewChild('monthly', { static: false }) monthly: ElementRef<HTMLCanvasElement>;
  @ViewChild('dept', { static: false }) dept: ElementRef<HTMLCanvasElement>;
  @ViewChild('grades', { static: false }) grades: ElementRef<HTMLCanvasElement>;
  @ViewChild('findings', { static: false }) findings: ElementRef<HTMLCanvasElement>;

  deptHeight = 320;
  findingsHeight = 320;
  private ready = false;
  private observer: any = null;
  private charts: Chart[] = [];

  ngOnChanges(): void {
    const rows = this.rows || [];
    this.deptHeight = Math.max(280, byDepartment(rows).length * 36 + 56);
    this.findingsHeight = Math.max(280, topFindings(rows).length * 32 + 48);
    this.schedule();
  }

  ngAfterViewInit(): void {
    this.ready = true;
    this.observe();
    this.schedule();
  }

  ngOnDestroy(): void {
    this.destroyCharts();
    if (this.observer) this.observer.disconnect();
  }

  private schedule(): void {
    if (!this.ready) return;
    setTimeout(() => this.render(), 0);
  }

  private observe(): void {
    const ResizeObserverCtor = (window as any).ResizeObserver;
    if (!ResizeObserverCtor || !this.host) return;
    this.observer = new ResizeObserverCtor(() => {
      this.charts.forEach(chart => chart.resize());
    });
    this.observer.observe(this.host.nativeElement);
  }

  private render(): void {
    if (!this.monthly || !this.dept || !this.grades || !this.findings) return;
    this.destroyCharts();
    const rows = this.rows || [];
    const months = monthlyTrend(rows);
    const departments = byDepartment(rows);
    const grades = gradeDistribution(rows);
    const findings = topFindings(rows);
    const palette = this.palette();
    const monthlyCtx = this.monthly.nativeElement.getContext('2d');
    const deptCtx = this.dept.nativeElement.getContext('2d');
    const gradeCtx = this.grades.nativeElement.getContext('2d');
    const findingCtx = this.findings.nativeElement.getContext('2d');
    if (!monthlyCtx || !deptCtx || !gradeCtx || !findingCtx) return;

    this.charts.push(new Chart(monthlyCtx, this.monthlyConfig(months, palette) as any));
    this.charts.push(new Chart(deptCtx, this.departmentConfig(departments, palette) as any));
    this.charts.push(new Chart(gradeCtx, this.gradeConfig(grades, palette) as any));
    this.charts.push(new Chart(findingCtx, this.findingConfig(findings, palette) as any));
  }

  private palette(): any {
    const dark = this.theme === 'dark';
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    return {
      font: 'Heebo, Assistant, "Segoe UI", Arial, sans-serif',
      ink: dark ? '#E2E8F0' : '#0F172A',
      muted: dark ? '#94A3B8' : '#475569',
      grid: dark ? 'rgba(148, 163, 184, 0.2)' : '#E2E8F0',
      tipBg: dark ? '#F8FAFC' : '#0F172A',
      tipFg: dark ? '#0F172A' : '#F8FAFC',
      indigo: '#4F46E5',
      teal: '#0D9488',
      amber: '#F59E0B',
      duration: reduce ? 0 : 420
    };
  }

  private baseOptions(palette: any, extraScales: any): any {
    return {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: palette.duration },
      legend: {
        position: 'bottom',
        rtl: true,
        textDirection: 'rtl',
        labels: { fontFamily: palette.font, fontColor: palette.muted, boxWidth: 12 }
      },
      tooltips: {
        rtl: true,
        textDirection: 'rtl',
        backgroundColor: palette.tipBg,
        titleFontColor: palette.tipFg,
        bodyFontColor: palette.tipFg,
        titleFontFamily: palette.font,
        bodyFontFamily: palette.font,
        xPadding: 10,
        yPadding: 8
      },
      scales: extraScales
    };
  }

  private monthlyConfig(months: { label: string; eligible: number; completed: number; rate: number }[], palette: any): any {
    const options = this.baseOptions(palette, {
      xAxes: [{
        ticks: { fontFamily: palette.font, fontColor: palette.muted, maxRotation: 0, autoSkip: true },
        gridLines: { display: false }
      }],
      yAxes: [
        {
          id: 'y-count',
          position: 'right',
          ticks: { beginAtZero: true, fontFamily: palette.font, fontColor: palette.muted },
          gridLines: { color: palette.grid }
        },
        {
          id: 'y-pct',
          position: 'left',
          ticks: {
            beginAtZero: true,
            max: 100,
            fontFamily: palette.font,
            fontColor: palette.muted,
            callback: (value: number) => value + '%'
          },
          gridLines: { drawOnChartArea: false }
        }
      ]
    });
    options.tooltips.callbacks = {
      label: (item: any, data: any) => {
        const set = data.datasets[item.datasetIndex];
        const value = item.yLabel;
        if (set.yAxisID === 'y-pct') return ' ' + set.label + ': ' + value + '%';
        return ' ' + set.label + ': ' + value;
      }
    };
    return {
      type: 'bar',
      data: {
        labels: months.map(point => point.label),
        datasets: [
          {
            type: 'bar',
            label: 'אשפוזים זכאים',
            data: months.map(point => point.eligible),
            backgroundColor: 'rgba(79, 70, 229, 0.88)',
            yAxisID: 'y-count'
          },
          {
            type: 'bar',
            label: 'הערכות שהושלמו',
            data: months.map(point => point.completed),
            backgroundColor: 'rgba(13, 148, 136, 0.88)',
            yAxisID: 'y-count'
          },
          {
            type: 'line',
            label: 'שיעור ביצוע',
            data: months.map(point => point.rate),
            borderColor: palette.amber,
            backgroundColor: 'transparent',
            fill: false,
            lineTension: 0.25,
            pointRadius: 3,
            pointBackgroundColor: palette.amber,
            yAxisID: 'y-pct'
          }
        ]
      },
      options: options
    };
  }

  private departmentConfig(departments: { name: string; volume: number; completionRate: number; positiveRate: number }[], palette: any): any {
    const options = this.baseOptions(palette, {
      xAxes: [{
        ticks: { beginAtZero: true, fontFamily: palette.font, fontColor: palette.muted },
        gridLines: { color: palette.grid }
      }],
      yAxes: [{
        position: 'right',
        ticks: { fontFamily: palette.font, fontColor: palette.ink },
        gridLines: { display: false }
      }]
    });
    options.legend.display = false;
    options.tooltips.callbacks = {
      label: (item: any) => {
        const row = departments[item.index];
        if (!row) return '';
        return ' נפח ' + row.volume + ' · ביצוע ' + row.completionRate + '% · חיוביים ' + row.positiveRate + '%';
      }
    };
    return {
      type: 'horizontalBar',
      data: {
        labels: departments.map(row => row.name),
        datasets: [{
          label: 'נפח',
          data: departments.map(row => row.volume),
          backgroundColor: 'rgba(79, 70, 229, 0.88)'
        }]
      },
      options: options
    };
  }

  private gradeConfig(grades: { grade: number; total: number; m237: number; m238: number }[], palette: any): any {
    const options = this.baseOptions(palette, {
      xAxes: [{
        ticks: { fontFamily: palette.font, fontColor: palette.muted },
        gridLines: { display: false },
        barPercentage: 0.72
      }],
      yAxes: [{
        ticks: { beginAtZero: true, fontFamily: palette.font, fontColor: palette.muted },
        gridLines: { color: palette.grid }
      }]
    });
    const datasets = this.combined
      ? [
          { label: measureLabel(237), data: grades.map(row => row.m237), backgroundColor: palette.indigo },
          { label: measureLabel(238), data: grades.map(row => row.m238), backgroundColor: palette.teal }
        ]
      : [{ label: 'מספר הערכות', data: grades.map(row => row.total), backgroundColor: palette.indigo }];
    if (!this.combined) options.legend.display = false;
    return {
      type: 'bar',
      data: {
        labels: grades.map(row => String(row.grade)),
        datasets: datasets
      },
      options: options
    };
  }

  private findingConfig(findings: { label: string; count: number }[], palette: any): any {
    const options = this.baseOptions(palette, {
      xAxes: [{
        ticks: { beginAtZero: true, fontFamily: palette.font, fontColor: palette.muted },
        gridLines: { color: palette.grid }
      }],
      yAxes: [{
        position: 'right',
        ticks: { fontFamily: palette.font, fontColor: palette.ink },
        gridLines: { display: false }
      }]
    });
    options.legend.display = false;
    return {
      type: 'horizontalBar',
      data: {
        labels: findings.map(row => row.label),
        datasets: [{
          label: 'מופעים',
          data: findings.map(row => row.count),
          backgroundColor: 'rgba(13, 148, 136, 0.9)'
        }]
      },
      options: options
    };
  }

  private destroyCharts(): void {
    this.charts.forEach(chart => chart.destroy());
    this.charts = [];
  }
}
