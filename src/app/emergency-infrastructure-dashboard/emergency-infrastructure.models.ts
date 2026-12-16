export interface EmergencyInfrastructureResourceDto {
  ActualQty: number | null;
  AvgDailyCons: number | null;
  Shortage: boolean | null;
  Remarks: string;
}

export interface EmergencyInfrastructureReportDto {
  InstituteID: string;
  InstituteDesc: string;
  CreatedBy: string;
  Oxygen: EmergencyInfrastructureResourceDto;
  Diesel: EmergencyInfrastructureResourceDto;
  Water: EmergencyInfrastructureResourceDto;
  Medication: EmergencyInfrastructureResourceDto;
  DryFood: EmergencyInfrastructureResourceDto;
  MedicalFood: EmergencyInfrastructureResourceDto;
  Ventilators: EmergencyInfrastructureResourceDto;
  PortableRO: EmergencyInfrastructureResourceDto;
}

export interface EmergencyInfrastructureHistoryRow {
  ReportID: number;
  InstituteID: string;
  InstituteDesc: string;
  ReportDateTime: string;
  CreatedBy: string;
  displayDate: string;
}

export type EmergencyResourceKey =
  | 'Oxygen'
  | 'Diesel'
  | 'Water'
  | 'Medication'
  | 'DryFood'
  | 'MedicalFood'
  | 'Ventilators'
  | 'PortableRO';

export interface EmergencyResourceItem {
  key: EmergencyResourceKey;
  label: string;
}
