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
    id: 'protection-levels',
    title: 'מצב מיגון מוסדי',
    description: 'דיווח מיטות, ציוד ומאושפזים לפי רמות מיגון כחולה/ירוקה/צהובה/אדומה',
    icon: 'shield',
    route: '/emergency-reports/protection-levels',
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
  {
    id: 'department-occupancy',
    title: 'תפוסת מחלקות',
    description: 'תפוסת מיטות, מטופלים נוכחיים ותנועות יומיות במחלקות',
    icon: 'hotel',
    route: '/department-occupancy-dashboard',
  },
  {
    id: 'operation-recovery-rooms',
    title: 'ממשק ניתוחים',
    description: 'הורדת נתוני חדרי ניתוח, חדרי התאוששות ותורים בקובץ XML.',
    icon: 'medical_services',
    route: '/operation-and-recovery-rooms-dashboard',
  },
];
