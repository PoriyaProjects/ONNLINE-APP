import { BloodProductLine, BloodProductsReport, BLOOD_PRODUCTS } from './emergency-blood-products.models';
import { escapeXml, formatReportDateTime } from '../current-employees-dashboard/workforce-status-xml';

const INSTITUTE_ID = '1109';

export function bloodProductsFileName(when: Date): string {
  const p = (n: number) => (n < 10 ? '0' : '') + n;
  const stamp = `${when.getFullYear()}${p(when.getMonth() + 1)}${p(when.getDate())}${p(when.getHours())}${p(when.getMinutes())}${p(when.getSeconds())}`;
  return `emergency_infra_blood_products_${INSTITUTE_ID}_${stamp}.xml`;
}

export function buildBloodProductsXml(report: BloodProductsReport, when: Date): string {
  const byCode = new Map(report.Products.map((line) => [line.ProductCode, line]));
  const products = BLOOD_PRODUCTS.map((item) => productXml(item.code, byCode.get(item.code))).join('\n');
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<Emergency_infra_blood_products>',
    `    <Institute_ID>${escapeXml(INSTITUTE_ID)}</Institute_ID>`,
    `    <Institute_Name>${escapeXml('מרכז רפואי צפון פדה')}</Institute_Name>`,
    `    <Report_DateTime>${formatReportDateTime(when)}</Report_DateTime>`,
    '    <Blood_products>',
    products,
    '    </Blood_products>',
    '</Emergency_infra_blood_products>',
    '',
  ].join('\n');
}

function productXml(code: string, line: BloodProductLine | undefined): string {
  const qty = line ? line.ActualQty : '';
  const cons = line && isFinite(Number(line.AvgDailyCons)) ? line.AvgDailyCons : -9999;
  return [
    `        <${code}>`,
    `            <CR_ActualQty>${qty}</CR_ActualQty>`,
    `            <CR_AvgDailyCons>${cons}</CR_AvgDailyCons>`,
    `        </${code}>`,
  ].join('\n');
}
