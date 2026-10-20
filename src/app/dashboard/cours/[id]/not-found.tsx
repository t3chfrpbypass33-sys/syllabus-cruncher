import Link from "next/link";
import { BookOpen } from "lucide-react";

export default function CourseNotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 rounded-3xl bg-surface-container-low p-8 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-surface-container-highest text-primary">
        <BookOpen className="h-7 w-7" />
      </span>
      <h1 className="font-heading text-2xl font-semibold">Cours introuvable</h1>
      <p className="text-sm text-on-surface-variant">Il a peut-être été supprimé, ou ce lien ne correspond à aucun de tes cours.</p>
      <Link href="/dashboard/cours" className="mt-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-on-primary">
        Retour à mes cours
      </Link>
    </div>
  );
}
