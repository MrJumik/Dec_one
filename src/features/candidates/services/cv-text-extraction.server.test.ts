import { describe, expect, it } from "vitest";

import { extractServerCvText } from "./cv-text-extraction.server";

function minimalPdf(text: string): Buffer {
  const stream = `BT /F1 12 Tf 72 720 Td (${text}) Tj ET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  for (const [index, object] of objects.entries()) {
    offsets.push(Buffer.byteLength(pdf, "latin1"));
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  }
  const xref = Buffer.byteLength(pdf, "latin1");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) {
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(pdf, "latin1");
}

describe("extractServerCvText", () => {
  it("extracts plain text CVs", async () => {
    const result = await extractServerCvText({
      bytes: Buffer.from("John Doe\nExperience\nBuilt search APIs.", "utf8"),
      fileName: "cv.txt",
      mimeType: "text/plain",
    });

    expect(result.source).toBe("txt");
    expect(result.text).toContain("Built search APIs.");
  });

  it("extracts the text layer of a PDF", async () => {
    const result = await extractServerCvText({
      bytes: minimalPdf("John Doe Senior Engineer 10 years experience"),
      fileName: "cv.pdf",
      mimeType: "application/pdf",
    });

    expect(result.source).toBe("pdf");
    expect(result.text).toContain("Senior Engineer");
  });

  it("rejects legacy DOC files", async () => {
    await expect(
      extractServerCvText({
        bytes: Buffer.from("legacy"),
        fileName: "cv.doc",
        mimeType: "application/msword",
      })
    ).rejects.toThrow("legacy-doc-unsupported");
  });
});
