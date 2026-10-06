import type { Metadata } from "next";
import { ImportView } from "@/components/import/import-view";
import { plan } from "@/lib/mock-data";

export const metadata: Metadata = { title: "Importer — Syllabus Cruncher" };

export default function ImportPage() {
  return <ImportView currentPlanId={plan.id} />;
}