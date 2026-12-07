import { FileSpreadsheetIcon, FileTextIcon, SheetIcon } from "lucide-react";

import type { ExportDestinationCatalogItem } from "@/features/data-center/types/data-center.types";

export const EXPORT_DESTINATION_CATALOG: ExportDestinationCatalogItem[] = [
  {
    id: "google-sheets",
    nameKey: "googleSheets.name",
    descriptionKey: "googleSheets.description",
    icon: SheetIcon,
    accentClass: "bg-success/15 text-success",
  },
  {
    id: "csv-export",
    nameKey: "csvExport.name",
    descriptionKey: "csvExport.description",
    icon: FileTextIcon,
    accentClass: "bg-info/15 text-info",
  },
  {
    id: "excel-export",
    nameKey: "excelExport.name",
    descriptionKey: "excelExport.description",
    icon: FileSpreadsheetIcon,
    accentClass: "bg-warning/15 text-warning",
  },
];
