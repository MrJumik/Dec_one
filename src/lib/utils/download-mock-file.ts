export function downloadMockFile(
  fileName: string,
  content: string,
  mimeType = "text/plain;charset=utf-8"
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function downloadMockDocument(label: string, fileName: string, candidateName: string): void {
  const content = [
    "December One Recruitment CRM — Mock Document",
    "========================================",
    "",
    `Document Type: ${label}`,
    `Candidate: ${candidateName}`,
    `File: ${fileName}`,
    `Generated: ${new Date().toISOString()}`,
    "",
    "This is a placeholder document for UI demonstration.",
    "No backend or real file storage is connected.",
  ].join("\n");

  const txtName = fileName.replace(/\.pdf$/i, ".txt");
  downloadMockFile(txtName, content);
}
