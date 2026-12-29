export interface DepartmentOccupancyRow {
  report_datetime: string;
  department_name: string;
  department_code: string;
  department_type: string;
  department_description: string;
  daily_bed_count: number;
  daily_present_situation: number;
  daily_danger_cases: number;
  daily_discharged_today: number;
  daily_in_regular: number;
  daily_in_transfer: number;
  daily_in_urgent: number;
  daily_out_deceased: number;
  daily_out_regular: number;
  daily_out_transfer: number;
  actual_critical_enhanced_beds: number;
  occupied_critical_enhanced_beds: number;
  daily_hospital_days: number;
  daily_incoming_patients: number;
  daily_outgoing_patients: number;
  daily_released_days: number;
  previous_day_occupancy: number;
  comments: string;
}

export interface DepartmentOccupancySnapshot {
  reportDateTime: string;
  departments: DepartmentOccupancyRow[];
}

export interface DepartmentOccupancySummary {
  totalDepartments: number;
  totalPatients: number;
  totalPlannedBeds: number;
  totalAdmissionsToday: number;
  totalDischargesToday: number;
  totalPatientsAtRisk: number;
}

export function emptySnapshot(): DepartmentOccupancySnapshot {
  return { reportDateTime: '', departments: [] };
}

export function computeSummary(departments: DepartmentOccupancyRow[]): DepartmentOccupancySummary {
  let totalPatients = 0;
  let totalPlannedBeds = 0;
  let totalAdmissionsToday = 0;
  let totalDischargesToday = 0;
  let totalPatientsAtRisk = 0;

  departments.forEach((row) => {
    totalPatients += row.daily_present_situation;
    totalPlannedBeds += row.daily_bed_count;
    totalPatientsAtRisk += row.daily_danger_cases;
    const admissions =
      row.daily_incoming_patients > 0
        ? row.daily_incoming_patients
        : row.daily_in_regular + row.daily_in_transfer + row.daily_in_urgent;
    const discharges =
      row.daily_outgoing_patients > 0
        ? row.daily_outgoing_patients
        : row.daily_out_deceased + row.daily_out_regular + row.daily_out_transfer;
    totalAdmissionsToday += admissions;
    totalDischargesToday += discharges;
  });

  return {
    totalDepartments: departments.length,
    totalPatients,
    totalPlannedBeds,
    totalAdmissionsToday,
    totalDischargesToday,
    totalPatientsAtRisk,
  };
}