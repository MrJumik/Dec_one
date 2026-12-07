import type {
  AnalyticsExportRow,
  AnalyticsLabelSet,
  AnalyticsReportData,
} from "@/features/analytics/types/report.types";
import type { AnalyticsDimension } from "@/features/analytics/types/analytics.types";

function csvCell(value: string | number): string {
  const text = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function dimensionRank(key: string, columnOrder: readonly AnalyticsDimension[]): number {
  const index = columnOrder.findIndex((dimension) => dimension === key);
  return index === -1 ? columnOrder.length : index;
}

export function buildAnalyticsExportRows(
  report: AnalyticsReportData,
  metricIds: readonly string[],
  labels: AnalyticsLabelSet,
  columnOrder: readonly AnalyticsDimension[] = []
): AnalyticsExportRow[] {
  const selected = new Set(
    metricIds.length > 0 ? metricIds : report.metrics.map((metric) => metric.metricId)
  );
  const rows: AnalyticsExportRow[] = [];

  for (const metric of report.metrics) {
    if (!selected.has(metric.metricId)) continue;

    const metricLabel = labels.metric(metric.metricId);
    if (metric.breakdown.length === 0) {
      rows.push({
        section: metricLabel,
        metric: metricLabel,
        dimensionKey: "",
        dimension: "",
        category: "",
        value: metric.value,
        unit: labels.unit(metric.unit),
      });
      continue;
    }

    for (const entry of metric.breakdown) {
      rows.push({
        section: metricLabel,
        metric: metricLabel,
        dimensionKey: entry.dimension,
        dimension: labels.dimension(entry.dimension),
        category: labels.category(entry.dimension, entry.key),
        value: entry.value,
        unit: labels.unit(metric.unit),
      });
    }
  }

  return rows.sort((left, right) => {
    const leftOrder = dimensionRank(left.dimensionKey, columnOrder);
    const rightOrder = dimensionRank(right.dimensionKey, columnOrder);
    if (leftOrder !== rightOrder) return leftOrder - rightOrder;
    if (left.metric !== right.metric) return left.metric.localeCompare(right.metric);
    return right.value - left.value;
  });
}

export function exportAnalyticsCsv(
  rows: readonly AnalyticsExportRow[],
  filename: string
): void {
  const header = ["Section", "Metric", "Dimension key", "Dimension", "Category", "Value", "Unit"];
  const lines = [
    header.map(csvCell).join(","),
    ...rows.map((row) =>
      [
        row.section,
        row.metric,
        row.dimensionKey,
        row.dimension,
        row.category,
        row.value,
        row.unit,
      ]
        .map(csvCell)
        .join(",")
    ),
  ];

  downloadBlob(
    new Blob([`\uFEFF${lines.join("\r\n")}`], { type: "text/csv;charset=utf-8" }),
    filename
  );
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let index = 0; index < 256; index += 1) {
    let value = index;
    for (let bit = 0; bit < 8; bit += 1) {
      value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    }
    table[index] = value >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let value = 0xffffffff;
  for (const byte of bytes) {
    value = CRC_TABLE[(value ^ byte) & 0xff] ^ (value >>> 8);
  }
  return (value ^ 0xffffffff) >>> 0;
}

function concatBytes(chunks: readonly Uint8Array[]): Uint8Array {
  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const result = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }
  return result;
}

function createZip(files: ReadonlyArray<{ name: string; content: string }>): Uint8Array {
  const encoder = new TextEncoder();
  const locals: Uint8Array[] = [];
  const centrals: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.name);
    const contentBytes = encoder.encode(file.content);
    const checksum = crc32(contentBytes);

    const local = new Uint8Array(30 + nameBytes.length + contentBytes.length);
    const localView = new DataView(local.buffer);
    localView.setUint32(0, 0x04034b50, true);
    localView.setUint16(4, 20, true);
    localView.setUint16(6, 0x0800, true);
    localView.setUint16(8, 0, true);
    localView.setUint16(10, 0, true);
    localView.setUint16(12, 0x0021, true);
    localView.setUint32(14, checksum, true);
    localView.setUint32(18, contentBytes.length, true);
    localView.setUint32(22, contentBytes.length, true);
    localView.setUint16(26, nameBytes.length, true);
    localView.setUint16(28, 0, true);
    local.set(nameBytes, 30);
    local.set(contentBytes, 30 + nameBytes.length);
    locals.push(local);

    const central = new Uint8Array(46 + nameBytes.length);
    const centralView = new DataView(central.buffer);
    centralView.setUint32(0, 0x02014b50, true);
    centralView.setUint16(4, 20, true);
    centralView.setUint16(6, 20, true);
    centralView.setUint16(8, 0x0800, true);
    centralView.setUint16(10, 0, true);
    centralView.setUint16(12, 0, true);
    centralView.setUint16(14, 0x0021, true);
    centralView.setUint32(16, checksum, true);
    centralView.setUint32(20, contentBytes.length, true);
    centralView.setUint32(24, contentBytes.length, true);
    centralView.setUint16(28, nameBytes.length, true);
    centralView.setUint16(30, 0, true);
    centralView.setUint16(32, 0, true);
    centralView.setUint16(34, 0, true);
    centralView.setUint16(36, 0, true);
    centralView.setUint32(38, 0, true);
    centralView.setUint32(42, offset, true);
    central.set(nameBytes, 46);
    centrals.push(central);

    offset += local.length;
  }

  const centralDirectory = concatBytes(centrals);
  const end = new Uint8Array(22);
  const endView = new DataView(end.buffer);
  endView.setUint32(0, 0x06054b50, true);
  endView.setUint16(4, 0, true);
  endView.setUint16(6, 0, true);
  endView.setUint16(8, files.length, true);
  endView.setUint16(10, files.length, true);
  endView.setUint32(12, centralDirectory.length, true);
  endView.setUint32(16, offset, true);
  endView.setUint16(20, 0, true);

  return concatBytes([...locals, centralDirectory, end]);
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function columnName(index: number): string {
  let value = index;
  let result = "";
  while (value >= 0) {
    result = String.fromCharCode((value % 26) + 65) + result;
    value = Math.floor(value / 26) - 1;
  }
  return result;
}

function sheetXml(rows: ReadonlyArray<ReadonlyArray<string | number>>): string {
  const body = rows
    .map((row, rowIndex) => {
      const cells = row
        .map((value, columnIndex) => {
          const reference = `${columnName(columnIndex)}${rowIndex + 1}`;
          if (typeof value === "number" && Number.isFinite(value)) {
            return `<c r="${reference}"><v>${value}</v></c>`;
          }
          return `<c r="${reference}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(
            String(value ?? "")
          )}</t></is></c>`;
        })
        .join("");
      return `<row r="${rowIndex + 1}">${cells}</row>`;
    })
    .join("");

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${body}</sheetData></worksheet>`;
}

function buildXlsx(sheets: ReadonlyArray<{ name: string; rows: ReadonlyArray<ReadonlyArray<string | number>> }>): Uint8Array {
  const contentTypes = [
    "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>",
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">',
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
    '<Default Extension="xml" ContentType="application/xml"/>',
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>',
    ...sheets.map((sheet, index) =>
      `<Override PartName="/xl/worksheets/sheet${index + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
    ),
    "</Types>",
  ].join("");

  const rootRels = [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>',
    "</Relationships>",
  ].join("");

  const workbook = [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">',
    "<sheets>",
    ...sheets.map(
      (sheet, index) =>
        `<sheet name="${escapeXml(sheet.name.slice(0, 31))}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`
    ),
    "</sheets>",
    "</workbook>",
  ].join("");

  const workbookRels = [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
    ...sheets.map(
      (_sheet, index) =>
        `<Relationship Id="rId${index + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${index + 1}.xml"/>`
    ),
    "</Relationships>",
  ].join("");

  return createZip([
    { name: "[Content_Types].xml", content: contentTypes },
    { name: "_rels/.rels", content: rootRels },
    { name: "xl/workbook.xml", content: workbook },
    { name: "xl/_rels/workbook.xml.rels", content: workbookRels },
    ...sheets.map((sheet, index) => ({
      name: `xl/worksheets/sheet${index + 1}.xml`,
      content: sheetXml(sheet.rows),
    })),
  ]);
}

export function exportAnalyticsXlsx(
  rows: readonly AnalyticsExportRow[],
  report: AnalyticsReportData,
  filename: string
): void {
  const summaryRows: Array<Array<string | number>> = [
    ["Metric", "Value", "Unit"],
    ...report.metrics.map((metric) => [
      metric.metricId,
      metric.value,
      metric.unit,
    ]),
  ];

  const breakdownRows: Array<Array<string | number>> = [
    ["Section", "Metric", "Dimension key", "Dimension", "Category", "Value", "Unit"],
    ...rows.map((row) => [
      row.section,
      row.metric,
      row.dimensionKey,
      row.dimension,
      row.category,
      row.value,
      row.unit,
    ]),
  ];

  const bytes = buildXlsx([
    { name: "Summary", rows: summaryRows },
    { name: "Breakdown", rows: breakdownRows },
  ]);
  const buffer = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength
  ) as ArrayBuffer;

  downloadBlob(
    new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
    filename
  );
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

interface AnalyticsPrintInput {
  title: string;
  subtitle: string;
  rows: readonly AnalyticsExportRow[];
  maxValue: number;
}

export function printAnalyticsReport(input: AnalyticsPrintInput): void {
  // A handle is required to write the print document, so `noopener` cannot be
  // used here. Clear the opener explicitly once the blank window exists.
  const win = window.open("", "_blank");
  if (!win) throw new Error("Allow pop-ups to print the report");
  win.opener = null;

  const rows = input.rows
    .map((row) => {
      const width = input.maxValue > 0 ? Math.max(2, (row.value / input.maxValue) * 100) : 0;
      return `<tr><td>${escapeHtml(row.section)}</td><td>${escapeHtml(row.dimension)}</td><td>${escapeHtml(
        row.category
      )}</td><td>${row.value}</td><td>${escapeHtml(row.unit)}</td><td class="bar-cell"><span style="width:${width}%"></span></td></tr>`;
    })
    .join("");

  win.document.open();
  win.document.write(`<!doctype html>
<html lang="uk">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(input.title)}</title>
<style>
@page { size: A4 landscape; margin: 14mm; }
body { font-family: Arial, sans-serif; color: #111827; margin: 0; }
h1 { font-size: 22px; margin: 0 0 4px; }
p { margin: 0 0 18px; color: #6b7280; font-size: 12px; }
table { width: 100%; border-collapse: collapse; font-size: 11px; }
th, td { border-bottom: 1px solid #e5e7eb; padding: 6px 8px; text-align: left; vertical-align: middle; }
th { background: #f3f4f6; text-transform: uppercase; letter-spacing: .04em; }
.bar-cell { width: 24%; }
.bar-cell span { display: block; height: 7px; border-radius: 4px; background: #3b82f6; }
@media print { button { display: none; } }
</style>
</head>
<body>
<h1>${escapeHtml(input.title)}</h1>
<p>${escapeHtml(input.subtitle)}</p>
<table>
<thead><tr><th>Section</th><th>Dimension</th><th>Category</th><th>Value</th><th>Unit</th><th>Chart</th></tr></thead>
<tbody>${rows}</tbody>
</table>
</body>
</html>`);
  win.document.close();

  const triggerPrint = () => {
    win.focus();
    win.print();
  };

  if (win.document.readyState === "complete") {
    window.setTimeout(triggerPrint, 120);
  } else {
    win.addEventListener("load", triggerPrint, { once: true });
  }
}
