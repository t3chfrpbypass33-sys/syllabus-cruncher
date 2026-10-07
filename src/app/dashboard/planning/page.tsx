import type { Metadata } from "next";
import { PlanningView } from "@/components/planning/planning-view";
import { plan } from "@/lib/mock-data";

export const metadata: Metadata = { title: "Planning — Syllabus Cruncher" };

export default function PlanningPage() {
  return <PlanningView currentPlanId={plan.id} />;
}