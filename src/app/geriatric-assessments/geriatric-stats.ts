import { AssessmentRecord } from './models';

export interface KpiSummary {
  eligibleAdmissions: number;
  rowCount: number;
  completionCount: number;
  completionRate: number;
  count237: number;
  graded237: number;
  rate237: number;
  count238: number;
  graded238: number;
  rate238: number;
  positiveCount: number;
  gradedCount: number;
  positiveRate: number;
  positive237: number;
  gradedPositive237: number;
  ratePositive237: number;
  positive238: number;
  gradedPositive238: number;
  ratePositive238: number;
  medianHours: number | null;
  over24: number;
}

export interface MonthlyPoint {
  label: string;
  eligible: number;
  completed: number;
  rate: number;
}

export interface DepartmentPoint {
  name: string;
  volume: number;
  completionRate: number;
  positiveRate: number;
}

export interface GradePoint {
  grade: number;
  total: number;
  m237: number;
  m238: number;
}

export interface FindingPoint {
  label: string;
  count: number;
}

export function emptyKpi(): KpiSummary {
  return {
    eligibleAdmissions: 0,
    rowCount: 0,
    completionCount: 0,
    completionRate: 0,
    count237: 0,
    graded237: 0,
    rate237: 0,
    count238: 0,
    graded238: 0,
    rate238: 0,
    positiveCount: 0,
    gradedCount: 0,
    positiveRate: 0,
    positive237: 0,
    gradedPositive237: 0,
    ratePositive237: 0,
    positive238: 0,
    gradedPositive238: 0,
    ratePositive238: 0,
    medianHours: null,
    over24: 0
  };
}

export function splitFindings(desc: string): string[] {
  if (!desc) return [];
  return desc.split(',').map(part => part.trim()).filter(part => part.length > 0);
}

export function summarize(rows: AssessmentRecord[]): KpiSummary {
  const kpi = emptyKpi();
  const admissions: { [id: string]: boolean } = {};
  const hours: number[] = [];
  rows = rows || [];
  kpi.rowCount = rows.length;
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    admissions[row.AdmissionNo] = true;
    const graded = row.HasGrade === 'כן';
    const positive = graded && row.Grade != null && row.Grade > 0;
    if (graded) kpi.completionCount += 1;
    if (graded) kpi.gradedCount += 1;
    if (positive) kpi.positiveCount += 1;
    if (row.MeasureCode === 237) {
      kpi.count237 += 1;
      if (graded) kpi.graded237 += 1;
      if (graded) kpi.gradedPositive237 += 1;
      if (positive) kpi.positive237 += 1;
    }
    if (row.MeasureCode === 238) {
      kpi.count238 += 1;
      if (graded) kpi.graded238 += 1;
      if (graded) kpi.gradedPositive238 += 1;
      if (positive) kpi.positive238 += 1;
    }
    if (row.HoursToGrade != null && row.HoursToGrade >= 0) hours.push(row.HoursToGrade);
    if (row.HoursToGrade != null && row.HoursToGrade > 24) kpi.over24 += 1;
  }
  kpi.eligibleAdmissions = Object.keys(admissions).length;
  kpi.completionRate = percent(kpi.completionCount, kpi.rowCount);
  kpi.rate237 = percent(kpi.graded237, kpi.count237);
  kpi.rate238 = percent(kpi.graded238, kpi.count238);
  kpi.positiveRate = percent(kpi.positiveCount, kpi.gradedCount);
  kpi.ratePositive237 = percent(kpi.positive237, kpi.gradedPositive237);
  kpi.ratePositive238 = percent(kpi.positive238, kpi.gradedPositive238);
  kpi.medianHours = median(hours);
  return kpi;
}

export function monthlyTrend(rows: AssessmentRecord[]): MonthlyPoint[] {
  const buckets: {
    [key: string]: { admissions: { [id: string]: boolean }; completed: number; total: number };
  } = {};
  (rows || []).forEach(row => {
    const key = (row.AdmDate || '').slice(0, 7);
    if (!key) return;
    if (!buckets[key]) buckets[key] = { admissions: {}, completed: 0, total: 0 };
    buckets[key].admissions[row.AdmissionNo] = true;
    buckets[key].total += 1;
    if (row.HasGrade === 'כן') buckets[key].completed += 1;
  });
  return Object.keys(buckets).sort().map(key => {
    const bucket = buckets[key];
    const parts = key.split('-');
    return {
      label: parts.length === 2 ? parts[1] + '/' + parts[0] : key,
      eligible: Object.keys(bucket.admissions).length,
      completed: bucket.completed,
      rate: percent(bucket.completed, bucket.total)
    };
  });
}

export function byDepartment(rows: AssessmentRecord[]): DepartmentPoint[] {
  const map: { [id: number]: { name: string; volume: number; graded: number; positive: number } } = {};
  (rows || []).forEach(row => {
    if (!map[row.UnitId]) map[row.UnitId] = { name: row.Name || String(row.UnitId), volume: 0, graded: 0, positive: 0 };
    const item = map[row.UnitId];
    item.volume += 1;
    if (row.HasGrade === 'כן') item.graded += 1;
    if (row.HasGrade === 'כן' && row.Grade != null && row.Grade > 0) item.positive += 1;
  });
  return Object.keys(map).map(id => {
    const item = map[+id];
    return {
      name: item.name,
      volume: item.volume,
      completionRate: percent(item.graded, item.volume),
      positiveRate: percent(item.positive, item.graded)
    };
  }).sort((a, b) => b.volume - a.volume || a.name.localeCompare(b.name, 'he'));
}

export function gradeDistribution(rows: AssessmentRecord[]): GradePoint[] {
  const map: { [grade: number]: GradePoint } = {};
  (rows || []).forEach(row => {
    if (row.Grade == null) return;
    const grade = row.Grade;
    if (!map[grade]) map[grade] = { grade: grade, total: 0, m237: 0, m238: 0 };
    map[grade].total += 1;
    if (row.MeasureCode === 237) map[grade].m237 += 1;
    if (row.MeasureCode === 238) map[grade].m238 += 1;
  });
  return Object.keys(map).map(key => map[+key]).sort((a, b) => a.grade - b.grade);
}

export function topFindings(rows: AssessmentRecord[]): FindingPoint[] {
  const counts: { [label: string]: number } = {};
  (rows || []).forEach(row => {
    splitFindings(row.Desc).forEach(label => {
      counts[label] = (counts[label] || 0) + 1;
    });
  });
  return Object.keys(counts)
    .map(label => ({ label: label, count: counts[label] }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'he'))
    .slice(0, 10);
}

function percent(part: number, whole: number): number {
  if (!whole) return 0;
  return Math.round((part / whole) * 1000) / 10;
}

function median(values: number[]): number | null {
  if (!values.length) return null;
  const sorted = values.slice().sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2) return round1(sorted[mid]);
  return round1((sorted[mid - 1] + sorted[mid]) / 2);
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}
