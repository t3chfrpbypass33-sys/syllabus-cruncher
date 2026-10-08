import Link from "next/link";
import { ArrowLeft, Zap } from "lucide-react";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-surface text-on-surface">
      <header className="flex h-16 items-center gap-2 px-3">
        <Link
          href="/"
          aria-label="Retour à l'accueil"
          className="flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-surface-container active:scale-95"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-on-primary">
          <Zap className="h-4 w-4" />
        </span>
        <span className="font-heading text-lg font-semibold tracking-tight text-primary">
          Syllabus Cruncher
        </span>
      </header>
      <main className="mx-auto w-full max-w-sm flex-1 px-4 pb-10 pt-2">{children}</main>
    </div>
  );
}