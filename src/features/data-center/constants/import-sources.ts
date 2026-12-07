import {
  FileSpreadsheetIcon,
  FileTextIcon,
  FormInputIcon,
  SheetIcon,
} from "lucide-react";

import type { ImportSourceCatalogItem } from "@/features/data-center/types/data-center.types";
import { ROUTES } from "@/lib/constants/routes";

export const IMPORT_SOURCE_CATALOG: ImportSourceCatalogItem[] = [
  {
    id: "google-forms",
    nameKey: "googleForms.name",
    descriptionKey: "googleForms.description",
    icon: FormInputIcon,
    accentClass: "bg-primary/15 text-primary",
  },
  {
    id: "google-sheets",
    nameKey: "googleSheets.name",
    descriptionKey: "googleSheets.description",
    icon: SheetIcon,
    accentClass: "bg-success/15 text-success",
    openHref: ROUTES.INTEGRATION("google-sheets"),
  },
  {
    id: "csv-import",
    nameKey: "csvImport.name",
    descriptionKey: "csvImport.description",
    icon: FileTextIcon,
    accentClass: "bg-info/15 text-info",
  },
  {
    id: "excel-import",
    nameKey: "excelImport.name",
    descriptionKey: "excelImport.description",
    icon: FileSpreadsheetIcon,
    accentClass: "bg-warning/15 text-warning",
  },
];
