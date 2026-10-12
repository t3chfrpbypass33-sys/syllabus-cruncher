"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { AddCourseSheet } from "./add-course-sheet";
import { ADD_HREF, NAV_ITEMS, isActive, type NavItem } from "./nav";

export function BottomNav() {
  const pathname = usePathname();
  const [sheetOpen, setSheetOpen] = useState(false);
  const closeSheet = useCallback(() => setSheetOpen(false), []);

  const renderItem = (item: NavItem) => {
    const active = isActive(pathname, item);
    const Icon = item.icon;
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex min-h-12 flex-col items-center justify-center gap-0.5 transition-colors",
          active ? "text-primary" : "text-on-surface-variant hover:text-on-surface"
        )}
      >
        <Icon className="h-6 w-6" strokeWidth={active ? 2.5 : 2} />
        <span className={cn("text-[11px]", active ? "font-bold" : "font-semibold")}>{item.label}</span>
      </Link>
    );
  };

  return (
    <>
      <nav
        aria-label="Navigation principale"
        className="fixed bottom-0 z-50 w-full bg-surface/90 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(19,27,46,0.06)] backdrop-blur-xl lg:hidden"
      >
        <div className="mx-auto grid h-16 max-w-xl grid-cols-5 items-center px-2">
          {NAV_ITEMS.slice(0, 2).map(renderItem)}
          <button
            onClick={() => setSheetOpen(true)}
            aria-label="Ajouter un cours"
            aria-haspopup="dialog"
            className="flex flex-col items-center justify-center"
          >
            <span
              className={cn(
                "-mt-7 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-on-primary shadow-lg shadow-primary/30 ring-4 ring-surface transition-transform active:scale-95",
                pathname.startsWith(ADD_HREF) && "bg-primary-container"
              )}
            >
              <Plus className="h-7 w-7" />
            </span>
            <span className="mt-0.5 text-[11px] font-bold text-primary">Ajouter</span>
          </button>
          {NAV_ITEMS.slice(2).map(renderItem)}
        </div>
      </nav>
      <AddCourseSheet open={sheetOpen} onClose={closeSheet} />
    </>
  );
}