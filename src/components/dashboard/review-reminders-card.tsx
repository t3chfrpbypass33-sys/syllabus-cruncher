"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  HelpCircle,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { formatShortDate } from "@/lib/dates";
import { cn } from "@/lib/utils";

export type ReviewItemWithContext = {
  id: string;
  section_id: string;
  concept: string;
  last_question: string;
  citation_exacte_cours: string;
  due_date: string;
  interval_days: number;
  successive_successes: number;
  sectionTitle: string;
  syllabusId: string;
  courseTitle: string;
};

export function ReviewRemindersCard({
  items,
  today,
}: {
  items: ReviewItemWithContext[];
  today: string;
}) {
  const [activeTab, setActiveTab] = useState<"due" | "upcoming">("due");

  const dueItems = items.filter((item) => item.due_date <= today);
  const upcomingItems = items.filter((item) => item.due_date > today);

  const displayedItems = activeTab === "due" ? dueItems : upcomingItems;

  return (
    <section
      className="relative overflow-hidden rounded-3xl bg-surface-container-lowest p-4 shadow-sm ring-1 ring-outline-variant/30 md:p-6"
      aria-label="Notions à réviser par répétition espacée"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-secondary-fixed text-secondary shadow-sm">
            <RotateCcw className="h-5 w-5" />
          </span>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <h2 className="font-heading text-lg font-bold tracking-tight text-on-surface md:text-xl">
                Rappels de révision espacée
              </h2>
              {dueItems.length > 0 && (
                <span className="rounded-full bg-secondary-container px-2 py-0.5 text-[10px] font-bold text-on-secondary">
                  {dueItems.length} à revoir
                </span>
              )}
            </div>
            <p className="text-xs text-on-surface-variant">
              Notions issues de tes quiz passés, programmées selon ton rythme de mémorisation.
            </p>
          </div>
        </div>

        {/* Onglets Aujourd'hui / 7 prochains jours */}
        <div className="flex items-center rounded-xl bg-surface-container-low p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab("due")}
            className={cn(
              "flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-all",
              activeTab === "due"
                ? "bg-surface-container-lowest text-primary shadow-xs font-bold"
                : "text-on-surface-variant hover:text-on-surface"
            )}
          >
            <span>Aujourd&apos;hui &amp; retard</span>
            <span
              className={cn(
                "rounded-full px-1.5 py-0.2 text-[10px]",
                dueItems.length > 0 ? "bg-secondary text-on-secondary" : "bg-surface-container-high"
              )}
            >
              {dueItems.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("upcoming")}
            className={cn(
              "flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-all",
              activeTab === "upcoming"
                ? "bg-surface-container-lowest text-primary shadow-xs font-bold"
                : "text-on-surface-variant hover:text-on-surface"
            )}
          >
            <span>7 prochains jours</span>
            <span className="rounded-full bg-surface-container-high px-1.5 py-0.2 text-[10px]">
              {upcomingItems.length}
            </span>
          </button>
        </div>
      </div>

      {displayedItems.length === 0 ? (
        <div className="mt-4 flex flex-col items-center justify-center rounded-2xl bg-surface-container-low/60 p-6 text-center">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-container-high text-primary">
            {activeTab === "due" ? <CheckCircle2 className="h-5 w-5" /> : <Calendar className="h-5 w-5" />}
          </span>
          <p className="mt-2 text-sm font-semibold text-on-surface">
            {activeTab === "due"
              ? "Aucune notion urgente à réviser aujourd'hui !"
              : "Aucune révision programmée pour les 7 prochains jours."}
          </p>
          <p className="mt-1 max-w-md text-xs text-on-surface-variant">
            {activeTab === "due"
              ? "Chaque fois que tu réponds à un quiz de cours, les concepts à consolider réapparaissent automatiquement ici."
              : "Continue tes sessions de quiz dans tes cours pour générer ton calendrier de consolidation."}
          </p>
        </div>
      ) : (
        <ul className="mt-4 flex flex-col gap-2.5">
          {displayedItems.map((item) => {
            const isLate = item.due_date < today;
            const isToday = item.due_date === today;

            return (
              <li
                key={item.id}
                className="flex flex-col gap-3 rounded-2xl bg-surface-container-low p-3.5 transition-all sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <span
                    className={cn(
                      "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold shadow-xs",
                      isLate
                        ? "bg-destructive text-white"
                        : isToday
                        ? "bg-primary text-on-primary"
                        : "bg-surface-container-highest text-on-surface-variant"
                    )}
                  >
                    <Sparkles className="h-4 w-4" />
                  </span>

                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-heading text-sm font-bold text-on-surface">
                        {item.concept}
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                          isLate
                            ? "bg-destructive/15 text-destructive"
                            : isToday
                            ? "bg-primary-container text-on-primary-container"
                            : "bg-surface-container-highest text-on-surface-variant"
                        )}
                      >
                        {isLate ? "En retard" : isToday ? "Aujourd'hui" : `Prévu le ${formatShortDate(item.due_date)}`}
                      </span>
                    </div>

                    <p className="mt-0.5 truncate text-xs text-on-surface-variant">
                      <span className="font-semibold text-primary">{item.courseTitle}</span>
                      {" · "}
                      <span>{item.sectionTitle}</span>
                    </p>

                    {item.citation_exacte_cours && (
                      <p className="mt-1 line-clamp-1 text-[11px] italic text-on-surface-variant/80">
                        « {item.citation_exacte_cours} »
                      </p>
                    )}

                    <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[10px] font-semibold text-on-surface-variant">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" /> Intervalle J+{item.interval_days}
                      </span>
                      <span>·</span>
                      <span>
                        Mémorisation : {item.successive_successes}/4 réussites consécutives
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2 sm:self-center">
                  <Link
                    href={`/dashboard/cours/${item.syllabusId}?section=${item.section_id}&quiz=1#section-${item.section_id}`}
                    className="flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-bold text-on-primary shadow-sm transition-transform active:scale-95 hover:bg-primary/90"
                  >
                    <HelpCircle className="h-3.5 w-3.5" />
                    Quiz révision
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    href={`/dashboard/cours/${item.syllabusId}#section-${item.section_id}`}
                    className="flex h-9 items-center rounded-xl bg-surface-container px-2.5 text-xs font-semibold text-on-surface-variant transition-colors hover:bg-surface-container-high"
                    title="Voir la section dans le cours"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
