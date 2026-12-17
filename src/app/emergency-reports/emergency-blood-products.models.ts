export type FrontendProductCode =
  | 'O_Positive'
  | 'O_Negative'
  | 'A_Positive'
  | 'A_Negative'
  | 'B_Positive'
  | 'B_Negative'
  | 'AB_Positive'
  | 'AB_Negative'
  | 'FFP_AB'
  | 'Whole_Blood'
  | 'SDP'
  | 'RDP'
  | 'Cryoprecipitate';

export type BackendProductCode =
  | 'blood_o_positive'
  | 'blood_o_negative'
  | 'blood_a_positive'
  | 'blood_a_negative'
  | 'blood_b_positive'
  | 'blood_b_negative'
  | 'blood_ab_positive'
  | 'blood_ab_negative'
  | 'ffp_ab'
  | 'whole_blood_all'
  | 'sdp_all'
  | 'rdp_all'
  | 'cryo_precipitate';

export const BACKEND_PRODUCT_CODE: Record<FrontendProductCode, BackendProductCode> = {
  O_Positive: 'blood_o_positive',
  O_Negative: 'blood_o_negative',
  A_Positive: 'blood_a_positive',
  A_Negative: 'blood_a_negative',
  B_Positive: 'blood_b_positive',
  B_Negative: 'blood_b_negative',
  AB_Positive: 'blood_ab_positive',
  AB_Negative: 'blood_ab_negative',
  FFP_AB: 'ffp_ab',
  Whole_Blood: 'whole_blood_all',
  SDP: 'sdp_all',
  RDP: 'rdp_all',
  Cryoprecipitate: 'cryo_precipitate',
};

export interface BloodProductDefinition {
  code: FrontendProductCode;
  label: string;
  group: string;
}

export const BLOOD_PRODUCTS: BloodProductDefinition[] = [
  { code: 'O_Positive', label: 'O חיובי', group: 'סוג דם O' },
  { code: 'O_Negative', label: 'O שלילי', group: 'סוג דם O' },
  { code: 'A_Positive', label: 'A חיובי', group: 'סוג דם A' },
  { code: 'A_Negative', label: 'A שלילי', group: 'סוג דם A' },
  { code: 'B_Positive', label: 'B חיובי', group: 'סוג דם B' },
  { code: 'B_Negative', label: 'B שלילי', group: 'סוג דם B' },
  { code: 'AB_Positive', label: 'AB חיובי', group: 'סוג דם AB' },
  { code: 'AB_Negative', label: 'AB שלילי', group: 'סוג דם AB' },
  { code: 'FFP_AB', label: 'FFP AB', group: 'מוצרי דם נוספים' },
  { code: 'Whole_Blood', label: 'דם מלא', group: 'מוצרי דם נוספים' },
  { code: 'SDP', label: 'SDP', group: 'מוצרי דם נוספים' },
  { code: 'RDP', label: 'RDP', group: 'מוצרי דם נוספים' },
  { code: 'Cryoprecipitate', label: 'קריופרציפיטט', group: 'מוצרי דם נוספים' },
];

export interface BloodProductLine {
  ProductCode: string;
  ActualQty: number;
  AvgDailyCons: number;
}

export interface BloodProductsReport {
  ReportID: number;
  InstituteID: string;
  InstituteName: string;
  ReportDateTime: string;
  CreatedBy: string;
  Products: BloodProductLine[];
}

export interface BloodProductsHistoryRow {
  ReportID: number;
  InstituteID: string;
  InstituteName: string;
  ReportDateTime: string;
  CreatedBy: string;
  displayDate: string;
}
