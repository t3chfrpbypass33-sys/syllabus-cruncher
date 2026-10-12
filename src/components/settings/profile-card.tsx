"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil } from "lucide-react";
import { FILIERES, LEVELS } from "@/lib/profile-options";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const fieldClass =
  "h-11 w-full rounded-xl bg-surface-container-low px-3 text-sm outline-none focus:ring-2 focus:ring-primary/40";

function Chip({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "rounded-xl px-3 py-1.5 text-sm font-semibold",
        selected ? "bg-primary text-on-primary" : "bg-surface-container text-on-surface-variant"
      )}
    >
      {children}
    </button>
  );
}

export function ProfileCard({
  id,
  email,
  fullName,
  filiere,
  school,
  level,
}: {
  id: string;
  email: string;
  fullName: string;
  filiere: string | null;
  school: string | null;
  level: string | null;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(fullName);
  const [fil, setFil] = useState<string | null>(filiere);
  const [lvl, setLvl] = useState<string | null>(level);
  const [sch, setSch] = useState(school ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const displayName = fullName || email.split("@")[0];
  const subtitle = [level, filiere, school].filter(Boolean).join(" • ");

  async function save() {
    if (!name.trim()) {
      setError("Le nom ne peut pas être vide.");
      return;
    }
    setSaving(true);
    setError(null);
    const { error } = await createClient()
      .from("profiles")
      .update({ full_name: name.trim(), filiere: fil, school: sch.trim() || null, level: lvl })
      .eq("id", id);
    setSaving(false);
    if (error) {
      setError("Enregistrement impossible. Réessaie.");
      return;
    }
    setEditing(false);
    router.refresh();
  }

  return (
    <section className="flex flex-col gap-3 rounded-3xl bg-surface-container-lowest p-4 shadow-sm ring-1 ring-outline-variant/30 md:p-5">
      <div className="flex items-center gap-3">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary-container font-heading text-xl font-bold text-on-primary">
          {displayName[0]?.toUpperCase()}
        </span>
        <div className="flex min-w-0 flex-col">
          <h2 className="truncate font-heading text-lg font-semibold">{displayName}</h2>
          {subtitle && <p className="truncate text-sm text-on-surface-variant">{subtitle}</p>}
          <p className="truncate text-xs text-on-surface-variant">{email}</p>
        </div>
      </div>

      {!editing ? (
        <button
          onClick={() => setEditing(true)}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-surface-container-low py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-surface-container"
        >
          <Pencil className="h-4 w-4" /> Modifier le profil
        </button>
      ) : (
        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Prénom et nom
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className={fieldClass} />
          </label>
          <div className="flex flex-col gap-1">
            <span className="text-sm font-semibold">Niveau</span>
            <div className="flex flex-wrap gap-2">
              {LEVELS.map((l) => (
                <Chip key={l.value} selected={lvl === l.value} onClick={() => setLvl(lvl === l.value ? null : l.value)}>
                  {l.label}
                </Chip>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-sm font-semibold">Filière</span>
            <div className="flex flex-wrap gap-2">
              {FILIERES.map((f) => (
                <Chip key={f} selected={fil === f} onClick={() => setFil(fil === f ? null : f)}>
                  {f}
                </Chip>
              ))}
            </div>
          </div>
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Université / école
            <input value={sch} onChange={(e) => setSch(e.target.value)} maxLength={80} className={fieldClass} />
          </label>
          {error && (
            <p role="alert" className="rounded-xl bg-error-container px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex gap-2">
            <button
              onClick={() => {
                setEditing(false);
                setError(null);
                setName(fullName);
                setFil(filiere);
                setLvl(level);
                setSch(school ?? "");
              }}
              disabled={saving}
              className="h-11 flex-1 rounded-xl bg-surface-container text-sm font-semibold"
            >
              Annuler
            </button>
            <button
              onClick={save}
              disabled={saving}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-on-primary disabled:opacity-70"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Enregistrer
            </button>
          </div>
        </div>
      )}
    </section>
  );
}