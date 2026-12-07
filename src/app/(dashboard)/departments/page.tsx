import type { Metadata } from "next";

import { DepartmentsPage } from "@/features/departments/components/departments-page";

export const metadata: Metadata = {
  title: "Departments | December One",
  description: "Organizational departments overview",
};

export default function DepartmentsRoutePage() {
  return <DepartmentsPage />;
}
