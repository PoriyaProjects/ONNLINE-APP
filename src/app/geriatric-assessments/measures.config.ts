export interface MeasureMeta {
  code: 237 | 238;
  fieldCode: 836 | 838;
  label: string;
}

export const MEASURES: { [code: number]: MeasureMeta } = {
  237: { code: 237, fieldCode: 836, label: 'ICIQ Measure' },
  238: { code: 238, fieldCode: 838, label: 'Waxner Measure' }
};

export function measureLabel(code: number): string {
  const measure = MEASURES[code];
  return measure ? measure.label : String(code);
}
