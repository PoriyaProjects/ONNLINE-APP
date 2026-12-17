export interface EmergencyReportCard {
  id: string;
  title: string;
  description: string;
  icon: string;
  route: string;
}

export const EMERGENCY_REPORT_CARDS: EmergencyReportCard[] = [
  {
    id: 'blood-products',
    title: 'מוצרי דם',
    description: 'דיווח כמויות מנות דם ומוצרי דם זמינים',
    icon: 'opacity',
    route: '/emergency-reports/blood-products',
  },
  {
    id: 'infrastructure',
    title: 'תשתית חירום',
    description: 'דיווח מלאים, משאבים מתכלים וציוד רפואי קריטי',
    icon: 'local_hospital',
    route: '/emergency-infrastructure-dashboard',
  },
  {
    id: 'employees',
    title: 'עובדים נוכחים',
    description: 'מספר העובדים הנמצאים כעת במשמרת',
    icon: 'people',
    route: '/current-employees-dashboard',
  },
];
