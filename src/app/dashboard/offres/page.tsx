import type { Metadata } from "next";
import { OffresView } from "@/components/offres/offres-view";
import { plan } from "@/lib/mock-data";

export const metadata: Metadata = { title: "Offres — Syllabus Cruncher" };

export default function OffresPage() {
  return <OffresView currentPlanId={plan.id} />;
}