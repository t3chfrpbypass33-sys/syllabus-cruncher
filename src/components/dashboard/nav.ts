import { CalendarDays, House, Library, TrendingUp, type LucideIcon } from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon; exact?: boolean };

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Accueil", icon: House, exact: true },
  { href: "/dashboard/cours", label: "Mes cours", icon: Library },
  { href: "/dashboard/planning", label: "Planning", icon: CalendarDays },
  { href: "/dashboard/progres", label: "Progrès", icon: TrendingUp },
];

export const ADD_HREF = "/dashboard/import";

export function isActive(pathname: string, item: NavItem): boolean {
  return item.exact ? pathname === item.href : pathname.startsWith(item.href);
}