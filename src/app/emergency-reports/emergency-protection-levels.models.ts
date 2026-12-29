export type ProtectionLevelKey = 'Blue_Level' | 'Green_Level' | 'Yellow_Level' | 'Red_Level';

export interface ProtectionLevelFields {
  Actual_Regular_Beds: number | null;
  Occupied_Regular_Beds: number | null;
  Actual_ICU_Beds: number | null;
  Occupied_ICU_Beds: number | null;
  Actual_Enhanced_Beds: number | null;
  Occupied_Enhanced_Beds: number | null;
  Actual_Pediatric_ICU_Beds: number | null;
  Occupied_Pediatric_ICU_Beds: number | null;
  Actual_NICU_Beds: number | null;
  Occupied_NICU_Beds: number | null;
  Actual_Delivery_Room_Beds: number | null;
  Occupied_Delivery_Room_Beds: number | null;
  Actual_Catheterization_Room_Beds: number | null;
  Occupied_Catheterization_Room_Beds: number | null;
  Actual_Dialysis_Stations: number | null;
  Occupied_Dialysis_Stations: number | null;
  Inpatient_Count: number | null;
  Mobile_Inpatient_Count: number | null;
  Non_Ambulatory_Inpatient_Count: number | null;
}

export interface ProtectionLevelPayload extends ProtectionLevelFields {
  LevelName: ProtectionLevelKey;
}

export interface EmergencyProtectionReport {
  ReportID: number;
  Xml_ID: string;
  InstituteID: string;
  InstituteName: string;
  ReportDateTime: string;
  CreatedBy: string;
  Comments: string;
  Blue_Level: ProtectionLevelFields;
  Green_Level: ProtectionLevelFields;
  Yellow_Level: ProtectionLevelFields;
  Red_Level: ProtectionLevelFields;
}

export interface EmergencyProtectionHistoryRow {
  ReportID: number;
  InstituteID: string;
  InstituteName: string;
  ReportDateTime: string;
  CreatedBy: string;
  displayDate: string;
}

export interface ProtectionFieldDef {
  key: keyof ProtectionLevelFields;
  label: string;
}

export const PROTECTION_LEVEL_KEYS: ProtectionLevelKey[] = [
  'Blue_Level',
  'Green_Level',
  'Yellow_Level',
  'Red_Level',
];

export const PROTECTION_LEVEL_LABELS: Record<ProtectionLevelKey, string> = {
  Blue_Level: 'רמה כחולה',
  Green_Level: 'רמה ירוקה',
  Yellow_Level: 'רמה צהובה',
  Red_Level: 'רמה אדומה',
};

export const PROTECTION_LEVEL_FIELDS: ProtectionFieldDef[] = [
  { key: 'Actual_Regular_Beds', label: 'מיטות רגילות בפועל' },
  { key: 'Occupied_Regular_Beds', label: 'מיטות רגילות תפוסות' },
  { key: 'Actual_ICU_Beds', label: 'מיטות טיפול נמרץ בפועל' },
  { key: 'Occupied_ICU_Beds', label: 'מיטות טיפול נמרץ תפוסות' },
  { key: 'Actual_Enhanced_Beds', label: 'מיטות מוגברות בפועל' },
  { key: 'Occupied_Enhanced_Beds', label: 'מיטות מוגברות תפוסות' },
  { key: 'Actual_Pediatric_ICU_Beds', label: 'מיטות טיפול נמרץ ילדים בפועל' },
  { key: 'Occupied_Pediatric_ICU_Beds', label: 'מיטות טיפול נמרץ ילדים תפוסות' },
  { key: 'Actual_NICU_Beds', label: 'מיטות פגייה בפועל' },
  { key: 'Occupied_NICU_Beds', label: 'מיטות פגייה תפוסות' },
  { key: 'Actual_Delivery_Room_Beds', label: 'חדרי לידה בפועל' },
  { key: 'Occupied_Delivery_Room_Beds', label: 'חדרי לידה תפוסים' },
  { key: 'Actual_Catheterization_Room_Beds', label: 'חדרי צנתור בפועל' },
  { key: 'Occupied_Catheterization_Room_Beds', label: 'חדרי צנתור תפוסים' },
  { key: 'Actual_Dialysis_Stations', label: 'עמדות דיאליזה בפועל' },
  { key: 'Occupied_Dialysis_Stations', label: 'עמדות דיאליזה תפוסות' },
  { key: 'Inpatient_Count', label: 'מספר מאושפזים' },
  { key: 'Mobile_Inpatient_Count', label: 'מאושפזים ניידים' },
  { key: 'Non_Ambulatory_Inpatient_Count', label: 'מאושפזים שאינם ניידים' },
];

export function emptyLevelFields(): ProtectionLevelFields {
  return {
    Actual_Regular_Beds: null,
    Occupied_Regular_Beds: null,
    Actual_ICU_Beds: null,
    Occupied_ICU_Beds: null,
    Actual_Enhanced_Beds: null,
    Occupied_Enhanced_Beds: null,
    Actual_Pediatric_ICU_Beds: null,
    Occupied_Pediatric_ICU_Beds: null,
    Actual_NICU_Beds: null,
    Occupied_NICU_Beds: null,
    Actual_Delivery_Room_Beds: null,
    Occupied_Delivery_Room_Beds: null,
    Actual_Catheterization_Room_Beds: null,
    Occupied_Catheterization_Room_Beds: null,
    Actual_Dialysis_Stations: null,
    Occupied_Dialysis_Stations: null,
    Inpatient_Count: null,
    Mobile_Inpatient_Count: null,
    Non_Ambulatory_Inpatient_Count: null,
  };
}

export function buildSaveReportJson(report: EmergencyProtectionReport, reportDateTime: string): string {
  const levels: Record<ProtectionLevelKey, ProtectionLevelPayload> = {
    Blue_Level: toLevelPayload('Blue_Level', report.Blue_Level),
    Green_Level: toLevelPayload('Green_Level', report.Green_Level),
    Yellow_Level: toLevelPayload('Yellow_Level', report.Yellow_Level),
    Red_Level: toLevelPayload('Red_Level', report.Red_Level),
  };
  return JSON.stringify({
    Xml_ID: report.Xml_ID || '',
    Institute_ID: report.InstituteID,
    Institute_Desc: report.InstituteName,
    Report_DateTime: reportDateTime,
    Comments: report.Comments || '',
    Levels: levels,
  });
}

function toLevelPayload(levelKey: ProtectionLevelKey, level: ProtectionLevelFields): ProtectionLevelPayload {
  return {
    LevelName: levelKey,
    ...level,
  };
}