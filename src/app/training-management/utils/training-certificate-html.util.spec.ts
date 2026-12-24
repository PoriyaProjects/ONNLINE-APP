import { buildCertificateHtml } from './training-certificate-html.util';

describe('buildCertificateHtml', () => {
  it('escapes HTML in user fields', () => {
    const html = buildCertificateHtml({
      EmployeeFullName: '<script>alert(1)</script>',
      EmployeeID: '100',
      CourseName: 'BLS & ACLS',
      SessionDate: '2026-08-01',
    });
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('BLS &amp; ACLS');
  });

  it('includes Hebrew title and employee identity', () => {
    const html = buildCertificateHtml({
      EmployeeFullName: 'ישראל ישראלי',
      EmployeeID: '123456789',
      CourseName: 'הדרכת BLS',
      SessionDate: '2026-08-01',
    });
    expect(html).toContain('זאת לתעודה');
    expect(html).toContain('ישראל ישראלי');
    expect(html).toContain('123456789');
    expect(html).toContain('הדרכת BLS');
    expect(html).toContain('dir="rtl"');
  });

  it('renders formatted ExpiresAt as validUntil', () => {
    const html = buildCertificateHtml({
      EmployeeFullName: 'Test',
      EmployeeID: '100',
      CourseName: 'BLS',
      SessionDate: '2026-08-01',
      ExpiresAt: '2028-08-01',
    });
    expect(html).toContain('תוקף עד:');
    expect(html).toContain('2028-08-01');
  });

  it('formats ACLS session and expiry dates as dd-MM-yyyy', () => {
    const html = buildCertificateHtml({
      EmployeeFullName: 'ישראל ישראלי',
      EmployeeID: '123456789',
      CourseName: 'ACLS מלא',
      SessionDate: '2026-08-01',
      ExpiresAt: '2028-08-01T00:00:00.000',
    });
    expect(html).toContain('01-08-2026');
    expect(html).toContain('01-08-2028');
    expect(html).not.toContain('2028-08-01T00:00:00.000');
    expect(html).not.toContain('2026-08-01');
    expect(html).toContain('acls-certificate-background.png');
    expect(html).toContain('signature-alaa.png');
    expect(html).toContain('signature-yehudai.png');
    expect(html).not.toContain('gender-verb');
  });

  it('prints the ACLS name in Hebrew and English with the stored title', () => {
    const html = buildCertificateHtml({
      EmployeeFullName: 'ישראל ישראלי',
      EmployeeFullNameEn: 'Israel Israeli',
      JobTitleID: 1,
      Gender: 'Male',
      EmployeeID: '123456789',
      CourseName: 'ACLS מלא',
      SessionDate: '2026-08-01',
      ExpiresAt: '2028-08-01',
    });
    expect(html).toContain('ד&quot;ר ישראל ישראלי');
    expect(html).toContain('Dr. Israel Israeli');
    expect(html).toContain('>עמד<');
    expect(html).not.toContain('עמדה');
  });

  it('prints עמדה for a female ACLS employee and omits a missing title', () => {
    const html = buildCertificateHtml({
      EmployeeFullName: 'שרה כהן',
      EmployeeFullNameEn: 'Sara Cohen',
      Gender: 'Female',
      EmployeeID: '100',
      CourseName: 'ACLS מלא',
      SessionDate: '2026-08-01',
    });
    expect(html).toContain('שרה כהן');
    expect(html).toContain('Sara Cohen');
    expect(html).not.toContain('ד&quot;ר');
    expect(html).not.toContain('Dr.');
    expect(html).toContain('>עמדה<');
    expect(html).not.toContain('>עמד<');
  });
});
