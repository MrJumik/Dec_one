import type { StatisticsExportRow } from "@/features/statistics/types/statistics.types";

function sanitizeCellValue(value: string): string {
  const startsWithFormula = /^[=+\-@\t\r]/.test(value);
  const sanitized = value.replace(/[\u0000-\u001F\u007F]/g, "");

  return startsWithFormula ? `'${sanitized}` : sanitized;
}

function escapeCsvValue(value: string): string {
  const sanitized = sanitizeCellValue(value);

  if (/[",\n]/.test(sanitized)) {
    return `"${sanitized.replace(/"/g, '""')}"`;
  }
  return sanitized;
}

export function exportStatisticsCsv(rows: StatisticsExportRow[], filename: string): void {
  const content = [
    "Metric,Value",
    ...rows.map((row) => `${escapeCsvValue(row.metric)},${escapeCsvValue(row.value)}`),
  ].join("\n");

  downloadBlob(content, filename, "text/csv;charset=utf-8;");
}

export function exportStatisticsExcel(rows: StatisticsExportRow[], filename: string): void {
  const tableRows = rows
    .map(
      (row) =>
        `<Row><Cell><Data ss:Type="String">${escapeXml(row.metric)}</Data></Cell><Cell><Data ss:Type="String">${escapeXml(row.value)}</Data></Cell></Row>`
    )
    .join("");

  const xml = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Worksheet ss:Name="Statistics">
  <Table>
   <Row>
    <Cell><Data ss:Type="String">Metric</Data></Cell>
    <Cell><Data ss:Type="String">Value</Data></Cell>
   </Row>
   ${tableRows}
  </Table>
 </Worksheet>
</Workbook>`;

  downloadBlob(xml, filename, "application/vnd.ms-excel");
}

function escapeXml(value: string): string {
  return sanitizeCellValue(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function downloadBlob(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
