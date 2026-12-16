export interface AssessmentRecord {
  MeasureCode: 237 | 238;
  FieldCode: 836 | 838;
  UnitId: number;
  Name: string;
  FullName: string;
  IdNum: string;
  AdmissionNo: string;
  Age: number;
  AdmDate: string;
  AdmTime: string;
  HasGrade: 'כן' | 'לא';
  GradeDate: string | null;
  GradeTime: string | null;
  Grade: number | null;
  Desc: string;
  HoursToGrade: number | null;
}

export interface UnitOption {
  UnitId: number;
  Name: string;
}

export interface AssessmentQuery {
  startDate: string;
  endDate: string;
  unitIds: string;
  measureType: string;
  onlyGraded: boolean;
}
