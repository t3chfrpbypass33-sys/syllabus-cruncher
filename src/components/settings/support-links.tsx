import Link from "next/link";
import { ChevronRight, FileText, MessageCircle, ShieldCheck, type LucideIcon } from "lucide-react";
import { whatsappLink } from "@/lib/config";

function Row({
  icon: Icon,
  title,
  subtitle,
  href,
  external,
}: {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  href: string;
  external?: boolean;
}) {
  const content = (
    <>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-container-low text-primary">
        <Icon className="h-5 w-5" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-sm font-semibold">{title}</span>
        <span className="truncate text-xs text-on-surface-variant">{subtitle}</span>
      </span>
      <ChevronRight className="h-5 w-5 shrink-0 text-on-surface-variant" />
    </>
  );
  const cls = "flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-container-low";
  return external ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>
      {content}
    </a>
  ) : (
    <Link href={href} className={cls}>
      {content}
    </Link>
  );
}

export function SupportLinks() {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="px-1 font-heading text-lg font-semibold">Assistance</h2>
      <div className="divide-y divide-outline-variant/30 overflow-hidden rounded-2xl bg-surface-container-lowest shadow-sm">
        <Row
          icon={MessageCircle}
          title="Écrire sur WhatsApp"
          subtitle="Une question, un bug, une idée"
          href={whatsappLink("Bonjour, j'ai une question sur Syllabus Cruncher : ")}
          external
        />
        <Row icon={FileText} title="Conditions d'utilisation" subtitle="Les règles du service" href="/cgu" />
        <Row icon={ShieldCheck} title="Confidentialité" subtitle="Ce que nous faisons de tes données" href="/confidentialite" />
      </div>
    </section>
  );
}