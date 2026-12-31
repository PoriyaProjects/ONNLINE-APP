/** Fields required to render the hospital certificate. */
export interface CertificateHtmlInput {
  EmployeeFullName?: string | null;
  EmployeeTitle?: string | null;
  EmployeeFullNameEn?: string | null;
  EmployeeTitleEn?: string | null;
  JobTitleID?: number | string | null;
  Gender?: string | null;
  EmployeeID: string;
  CourseName: string;
  SessionDate?: string | null;
  ExpiresAt?: string | null;
  CertificateNumber?: string | null;
}

/** Optional renderer-accessible image sources; existing callers remain valid. */
export interface CertificateHtmlAssets {
  logoSrc?: string;
  signatureSrc?: string;
  aclsBackgroundSrc?: string;
  alaaSignatureSrc?: string;
  yehudaiSignatureSrc?: string;
}

function escapeHtml(value: string | null | undefined): string {
  if (value == null) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const ACLS_COURTESY_TITLES: { [id: number]: { he: string; en: string } } = {
  1: { he: 'ד"ר', en: 'Dr.' },
  2: { he: "פרופ'", en: 'Prof.' },
  3: { he: 'עו"ד', en: 'Adv.' },
  4: { he: 'מר', en: 'Mr.' },
  5: { he: "גב'", en: 'Ms.' },
};

function courtesyTitle(jobTitleId?: number | string | null): { he: string; en: string } | null {
  if (jobTitleId == null || jobTitleId === '') {
    return null;
  }
  const id = Number(jobTitleId);
  return ACLS_COURTESY_TITLES[id] || null;
}

function aclsGenderVerb(gender?: string | null): string {
  const value = (gender || '').trim().toLowerCase();
  if (value === 'male' || value === 'm' || value === 'זכר') {
    return 'עמד';
  }
  if (value === 'female' || value === 'f' || value === 'נקבה') {
    return 'עמדה';
  }
  return '';
}

function formatSessionDate(raw?: string | null): string {
  return raw || '';
}

/** Calendar date for the ACLS certificate. Does not apply a timezone shift. */
function formatAclsCertificateDate(raw?: string | null): string {
  if (raw == null) {
    return '';
  }
  const s = String(raw).trim();
  if (!s) {
    return '';
  }

  const iso = /^(\d{4})-(\d{2})-(\d{2})(?:[T\s].*)?$/.exec(s);
  if (iso) {
    return `${iso[3]}-${iso[2]}-${iso[1]}`;
  }

  const dmy = /^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})(?:\s.*)?$/.exec(s);
  if (dmy) {
    const day = dmy[1].padStart(2, '0');
    const month = dmy[2].padStart(2, '0');
    return `${day}-${month}-${dmy[3]}`;
  }

  const ms = /^\/Date\((-?\d+)(?:[+-]\d+)?\)\/$/.exec(s);
  if (ms) {
    const parsed = new Date(Number(ms[1]));
    if (Number.isNaN(parsed.getTime())) {
      return '';
    }
    const day = String(parsed.getUTCDate()).padStart(2, '0');
    const month = String(parsed.getUTCMonth() + 1).padStart(2, '0');
    const year = String(parsed.getUTCFullYear());
    return `${day}-${month}-${year}`;
  }

  return '';
}

/**
 * Complete HTML for wkhtmltopdf 0.12.x (Qt WebKit).
 * Requires converter args (see RFC.CreateTrainingCertificatePdfCore):
 *   A4 portrait, zero margins, --disable-smart-shrinking, --zoom 1, --dpi 96, UTF-8.
 * Without --disable-smart-shrinking, full-page (210mm) artwork is shrunk to ~80%.
 */
export function buildCertificateHtml(
  input: CertificateHtmlInput,
  assets: CertificateHtmlAssets = {},
): string {
  if ((input.CourseName || '').trim().toUpperCase() === 'ACLS מלא') {
    return buildAclsCertificateHtml(input, assets);
  }

  const rawName = input.EmployeeFullName || '';
  const rawCourse = input.CourseName || '';
  const name = escapeHtml(rawName);
  const course = escapeHtml(rawCourse);
  const identity = escapeHtml(input.EmployeeID || '');
  const session = escapeHtml(formatSessionDate(input.SessionDate));
  const validUntil = escapeHtml(formatSessionDate(input.ExpiresAt));
  const normalizedCourse = rawCourse.trim().toUpperCase();
  const showSignature = normalizedCourse === 'ACLS' || normalizedCourse === 'BLS';
  const nameClass = rawName.length > 32 ? ' cert-name-long' : '';
  const courseClass = rawCourse.length > 28 ? ' cert-course-long' : '';
  const logoSrc = escapeHtml(
    assets.logoSrc || 'http://srv-ipracticom/RCF_WS/CoursesImages/tzafon-logo.png',
  );
  // If converting an HTML string, pass an absolute URL or data URI here
  // when the backend cannot resolve the application's relative asset path.
  const signatureSrc = escapeHtml(
    assets.signatureSrc || '/assets/images/resuscitation-coordinator-signature.png',
  );

  const dateField = `
    <td class="footer-field">
      <div class="field-value">
        <div class="field-value-cell">
          <span class="date-value ltr" dir="ltr">${session}</span>
        </div>
      </div>
      <div class="field-caption">
        <div class="field-label">תאריך</div>
      </div>
    </td>`;

  const signatureField = showSignature ? `
    <td class="footer-spacer"></td>
    <td class="footer-field">
      <div class="field-value">
        <div class="field-value-cell">
          <img class="signature-image" src="${signatureSrc}"
               alt="חתימת מתאם תחום ההחייאה">
        </div>
      </div>
      <div class="field-caption">
        <div class="signer-name">עלאא ח'יר</div>
        <div class="field-label">חתימת מתאם תחום ההחייאה</div>
      </div>
    </td>` : '';

  return `<!DOCTYPE html>
<html lang="he" dir="ltr">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=utf-8">
  <meta charset="utf-8">
  <title>תעודת סיום קורס — מרכז רפואי צפון</title>
  <style>
    @page { size: A4 portrait; margin: 0; }
    * { -webkit-box-sizing: border-box; box-sizing: border-box; }
    /* LTR root anchors the sheet at the left of the viewport (wkhtmltopdf).
       Certificate content stays RTL on .page. */
    html, body {
      margin: 0;
      padding: 0;
      width: 210mm;
      height: 297mm;
      direction: ltr;
      background: #ffffff;
    }
    body {
      font-family: Arial, "DejaVu Sans", Tahoma, sans-serif;
      color: #213d4e;
      -webkit-print-color-adjust: exact;
    }
    table { border-collapse: collapse; border-spacing: 0; }
    td { padding: 0; }
    p, h1, h2 { margin: 0; padding: 0; }

    .page {
      position: relative;
      direction: rtl;
      width: 210mm;
      /* Leave 1mm for PDF unit rounding to avoid an extra blank page. */
      height: 296mm;
      margin: 0;
      padding: 0;
      overflow: hidden;
      background: #ffffff;
      page-break-inside: avoid;
    }

    .page-frame {
      position: absolute;
      top: 11mm; right: 11mm; bottom: 11mm; left: 11mm;
      border: 1px solid #dce4e7;
      z-index: 1;
    }
    .frame-accent {
      position: absolute;
      width: 17mm;
      height: 17mm;
      z-index: 2;
    }
    .frame-accent-top {
      top: 11mm; right: 11mm;
      border-top: 2px solid #b89451;
      border-right: 2px solid #b89451;
    }
    .frame-accent-bottom {
      bottom: 11mm; left: 11mm;
      border-bottom: 2px solid #b89451;
      border-left: 2px solid #b89451;
    }
    .corner { position: absolute; width: 0; height: 0; z-index: 2; }
    .corner-top-navy {
      top: 0; left: 0;
      border-top: 37mm solid #183e54;
      border-right: 37mm solid transparent;
    }
    .corner-top-blue {
      top: 0; left: 0;
      border-top: 25mm solid #3098c3;
      border-right: 25mm solid transparent;
      z-index: 3;
    }
    .corner-bottom-navy {
      bottom: 0; right: 0;
      border-bottom: 30mm solid #183e54;
      border-left: 30mm solid transparent;
    }
    .corner-bottom-gold {
      bottom: 0; right: 0;
      border-bottom: 19mm solid #b89451;
      border-left: 19mm solid transparent;
      z-index: 3;
    }

    .header {
      position: absolute;
      top: 21mm; right: 25mm; left: 25mm;
      height: 31mm;
      border-bottom: 1px solid #dce4e7;
      z-index: 4;
    }
    .header-logo { position: absolute; top: 0; right: 0; }
    .header-logo img {
      display: block;
      width: auto; height: auto;
      max-width: 62mm; max-height: 23mm;
      color: #183e54;
      font-size: 18px;
    }
    .header-label {
      position: absolute;
      top: 8mm; left: 0;
      padding-right: 4mm;
      border-right: 2px solid #b89451;
      font-size: 14px;
      line-height: 1.6;
      color: #62717b;
      white-space: nowrap;
    }

    .main {
      position: absolute;
      top: 61mm; left: 25mm;
      width: 160mm;
      height: 166mm;
      z-index: 4;
    }
    .main-table { width: 100%; height: 166mm; table-layout: fixed; }
    .main-cell { text-align: center; vertical-align: middle; direction: rtl; }
    .cert-title { font-size: 50px; line-height: 1.2; font-weight: 700; color: #183e54; }
    .cert-sub { margin-top: 4mm; font-size: 19px; line-height: 1.4; color: #62717b; }
    .cert-name {
      margin-top: 6mm;
      font-size: 42px;
      line-height: 1.3;
      font-weight: 700;
      color: #213d4e;
      word-wrap: break-word;
    }
    .cert-name-long { font-size: 34px; }
    .cert-id { margin-top: 3mm; font-size: 17px; line-height: 1.5; color: #62717b; }
    .ltr { display: inline-block; direction: ltr; unicode-bidi: embed; }
    .ornament { width: 58mm; margin: 8mm auto 7mm; table-layout: fixed; }
    .ornament-line { vertical-align: middle; }
    .ornament-line div { height: 0; border-top: 1px solid #b89451; }
    .ornament-center { width: 10mm; color: #b89451; font-size: 12px; text-align: center; }
    .cert-course-label { font-size: 20px; line-height: 1.5; color: #62717b; }
    .cert-course {
      margin-top: 3mm;
      font-size: 44px;
      line-height: 1.3;
      font-weight: 700;
      color: #183e54;
      word-wrap: break-word;
    }
    .cert-course-long { font-size: 34px; }
    .validity-block { margin-top: 9mm; font-size: 18px; line-height: 1.5; text-align: center; }
    .validity-label { display: inline-block; margin-left: 3mm; color: #62717b; }
    .validity-value {
      min-width: 34mm;
      padding: 0 2mm 1.5mm;
      border-bottom: 1px solid #b89451;
      color: #183e54;
      font-weight: 700;
    }

    .footer {
      position: absolute;
      right: 25mm; left: 25mm; bottom: 24mm;
      height: 38mm;
      z-index: 4;
      text-align: center;
    }
    .footer-table { width: 152mm; margin: 0 auto; table-layout: fixed; direction: ltr; }
    .footer-table.date-only { width: 65mm; }
    .footer-field { width: 65mm; vertical-align: top; text-align: center; direction: rtl; }
    .footer-spacer { width: 22mm; }
    .field-value { display: table; width: 100%; height: 23mm; border-bottom: 1px solid #9aabb5; }
    .field-value-cell { display: table-cell; vertical-align: bottom; text-align: center; padding: 0 2mm 3mm; }
    .signature-image { width: auto; height: auto; max-width: 55mm; max-height: 19mm; vertical-align: bottom; }
    .date-value { font-size: 20px; line-height: 1.5; font-weight: 700; color: #213d4e; }
    .field-caption { padding-top: 3mm; }
    .signer-name { margin-bottom: 1mm; font-size: 17px; line-height: 1.3; font-weight: 700; color: #213d4e; }
    .field-label { font-size: 14px; line-height: 1.5; color: #62717b; }
  </style>
</head>
<body>
  <div class="page">
    <div class="page-frame" aria-hidden="true"></div>
    <div class="frame-accent frame-accent-top" aria-hidden="true"></div>
    <div class="frame-accent frame-accent-bottom" aria-hidden="true"></div>
    <div class="corner corner-top-navy" aria-hidden="true"></div>
    <div class="corner corner-top-blue" aria-hidden="true"></div>
    <div class="corner corner-bottom-navy" aria-hidden="true"></div>
    <div class="corner corner-bottom-gold" aria-hidden="true"></div>

    <div class="header">
      <div class="header-logo"><img src="${logoSrc}" alt="מרכז רפואי צפון"></div>
      <div class="header-label">תעודת סיום קורס</div>
    </div>

    <div class="main">
      <table class="main-table" role="presentation">
        <tr><td class="main-cell">
          <h1 class="cert-title">זאת לתעודה</h1>
          <p class="cert-sub">כי</p>
          <p class="cert-name${nameClass}">${name}</p>
          <p class="cert-id"><span>ת״ז:</span>&nbsp;<span class="ltr" dir="ltr">${identity}</span></p>

          <table class="ornament" role="presentation" aria-hidden="true">
            <tr>
              <td class="ornament-line"><div></div></td>
              <td class="ornament-center">&#9670;</td>
              <td class="ornament-line"><div></div></td>
            </tr>
          </table>

          <p class="cert-course-label">עבר/ה בהצלחה קורס:</p>
          <h2 class="cert-course${courseClass}">${course}</h2>
          <div class="validity-block">
            <span class="validity-label">תוקף עד:</span>
            <span class="validity-value ltr" dir="ltr">${validUntil}</span>
          </div>
        </td></tr>
      </table>
    </div>

    <div class="footer">
      <table class="footer-table${showSignature ? '' : ' date-only'}" role="presentation" dir="ltr">
        <tr>${dateField}${signatureField}</tr>
      </table>
    </div>
  </div>
</body>
</html>`;
}

/** Bilingual full ACLS certificate based on the supplied hospital PDF (revision 2).
 * The original graphics and fixed wording are retained in the PNG background.
 * The three filenames stay in the img src so the server can replace them with
 * Base64 from App_Data before wkhtmltopdf runs. Non-ACLS templates are unchanged.
 */
function buildAclsCertificateHtml(
  input: CertificateHtmlInput,
  assets: CertificateHtmlAssets,
): string {
  const base = 'http://srv-ipracticom/RCF_WS/CoursesImages/';
  const background = escapeHtml(assets.aclsBackgroundSrc || base + 'acls-certificate-background.png');
  const alaa = escapeHtml(assets.alaaSignatureSrc || base + 'signature-alaa.png');
  const yehudai = escapeHtml(assets.yehudaiSignatureSrc || base + 'signature-yehudai.png');
  const title = courtesyTitle(input.JobTitleID);
  const titleHe = (title && title.he) || (input.EmployeeTitle || '').trim();
  const titleEn = (title && title.en) || (input.EmployeeTitleEn || '').trim();
  const rawName = [titleHe, input.EmployeeFullName || '']
    .map(value => value.trim()).filter(value => !!value).join(' ');
  const englishRaw = (input.EmployeeFullNameEn || '').trim();
  const rawEnglishName = englishRaw
    ? [titleEn, englishRaw].map(value => value.trim()).filter(value => !!value).join(' ')
    : '';
  const genderVerb = aclsGenderVerb(input.Gender);
  const name = escapeHtml(rawName);
  const englishName = escapeHtml(rawEnglishName);
  const identity = escapeHtml(input.EmployeeID);
  const session = escapeHtml(formatAclsCertificateDate(input.SessionDate));
  const validUntil = escapeHtml(formatAclsCertificateDate(input.ExpiresAt));
  const nameClass = rawName.length > 48 ? ' name-extra-long' : rawName.length > 32 ? ' name-long' : '';
  const englishClass = rawEnglishName.length > 48 ? ' english-long' : '';
  const nameHtml = englishName
    ? `<div class="name-he" dir="rtl">${name}</div><div class="name-en${englishClass}" dir="ltr">${englishName}</div>`
    : `<div class="name-he" dir="rtl">${name}</div>`;

  return `<!DOCTYPE html>
<html lang="he" dir="ltr">
<head>
<meta http-equiv="Content-Type" content="text/html; charset=utf-8">
<meta charset="utf-8">
<title>תעודת החייאה מתקדמת ACLS — מרכז רפואי צפון</title>
<style>
  @page { size: A4 portrait; margin: 0; }
  * { -webkit-box-sizing: border-box; box-sizing: border-box; }
  html, body { margin: 0; padding: 0; width: 210mm; height: 296mm; direction: ltr; background: #fff; }
  body { font-family: Arial, "DejaVu Sans", Tahoma, sans-serif; color: #000; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .page { position: relative; width: 210mm; height: 296mm; overflow: hidden; page-break-inside: avoid; }
  .template { position: absolute; top: 0; left: 0; width: 100%; height: 100%; display: block; }
  .field { position: absolute; z-index: 1; text-align: center; }
  .employee-name { top: 33.25%; left: 8%; width: 84%; height: 10.8%; display: table; table-layout: fixed; font-weight: 700; }
  .name-cell { display: table-cell; vertical-align: middle; }
  .name-he { font-size: 34pt; line-height: 1.12; word-wrap: break-word; }
  .name-long .name-he { font-size: 26pt; }
  .name-extra-long .name-he { font-size: 21pt; }
  .bilingual .name-he { font-size: 28pt; }
  .bilingual.name-long .name-he { font-size: 23pt; }
  .bilingual.name-extra-long .name-he { font-size: 19pt; }
  .name-en { font-size: 23pt; line-height: 1.15; margin-top: 2mm; word-wrap: break-word; }
  .name-en.english-long { font-size: 17pt; }
  .identity { top: 46.2%; left: 45.45%; width: 22.9%; font-size: 16pt; line-height: 1.25; font-weight: 700; direction: ltr; white-space: nowrap; }
  .identity span { display: inline-block; min-width: 90%; border-bottom: 1pt solid #000; }
  .signature { top: 76.3%; width: 27%; height: 7.0%; display: table; table-layout: fixed; }
  .signature-left { left: 12.2%; }
  .signature-right { left: 59.55%; }
  .signature-cell { display: table-cell; vertical-align: bottom; text-align: center; padding-bottom: 1mm; }
  .signature img { display: inline-block; width: auto; height: auto; max-width: 45mm; max-height: 15mm; vertical-align: bottom; }
  .signature-left img { width: 35mm; }
  .signature-right img { width: 45mm; }
  .gender-verb { top: 53.5%; left: 77%; width: 7.1%; height: 2.25%; background: #fff url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAYAAACp8Z5+AAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAAAQSURBVBhXY/iPBkgW+P8fAHg8P8Hpkr/2AAAAAElFTkSuQmCC) repeat; color: #000; font-size: 14pt; font-weight: 400; line-height: 1.15; direction: rtl; text-align: right; padding-top: 1.15mm; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .gender-verb span { display: block; white-space: nowrap; background: #fff url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAYAAACp8Z5+AAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAAAQSURBVBhXY/iPBkgW+P8fAHg8P8Hpkr/2AAAAAElFTkSuQmCC) repeat; -webkit-print-color-adjust: exact; }
  .session-date { top: 94.76%; left: 43.55%; width: 18.1%; font-size: 13pt; font-weight: 700; line-height: 1.2; direction: ltr; white-space: nowrap; }
  .expiry-date { top: 96.5%; left: 3%; width: 34%; font-size: 10.5pt; line-height: 1.35; direction: rtl; text-align: left; white-space: nowrap; }
  .expiry-date .ltr { display: inline-block; direction: ltr; unicode-bidi: embed; font-weight: 700; border-bottom: 0.8pt solid #000; }
</style>
</head>
<body>
<div class="page">
  <img class="template" src="${background}" alt="תעודת החייאה מתקדמת ACLS — Advanced Cardiac Life Support Certificate" />
  <div class="field employee-name${nameClass}${englishName ? ' bilingual' : ''}"><div class="name-cell">${nameHtml}</div></div>
  ${genderVerb ? `<div class="field gender-verb" dir="rtl"><span>${escapeHtml(genderVerb)}</span></div>` : ''}
  <div class="field identity" dir="ltr"><span>${identity}</span></div>
  <div class="field signature signature-right"><div class="signature-cell"><img src="${alaa}" alt="חתימת עלא חיר" /></div></div>
  <div class="field signature signature-left"><div class="signature-cell"><img src="${yehudai}" alt="חתימת פרופ׳ נועם יהודאי" /></div></div>
  <div class="field session-date" dir="ltr">${session}</div>
  <div class="field expiry-date" dir="rtl">בתוקף עד: <span class="ltr" dir="ltr">${validUntil}</span></div>
</div>
</body>
</html>`;
}
