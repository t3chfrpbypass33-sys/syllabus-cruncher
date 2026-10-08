"use client";

import { useState } from "react";
import { KeyRound, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const errorMessages: Record<string, string> = {
  same_password: "Choisis un mot de passe différent de l'actuel.",
  weak_password: "Mot de passe trop faible. Utilise au moins 8 caractères.",
  reauthentication_needed: "Pour ta sécurité, déconnecte-toi, reconnecte-toi, puis réessaie.",
};

const fieldClass =
  "h-11 w-full rounded-xl bg-surface-container-low px-3 text-sm outline-none focus:ring-2 focus:ring-primary/40";

export function PasswordCard() {
  const [open, setOpen] = useState(false);
  const [pwd, setPwd] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function save() {
    setError(null);
    if (pwd.length < 8) return setError("Le mot de passe doit contenir au moins 8 caractères.");
    if (pwd !== confirm) return setError("Les deux mots de passe ne correspondent pas.");

    setSaving(true);
    const { error } = await createClient().auth.updateUser({ password: pwd });
    setSaving(false);
    if (error) {
      setError(errorMessages[error.code ?? ""] ?? "Modification impossible. Réessaie.");
      return;
    }
    setDone(true);
    setOpen(false);
    setPwd("");
    setConfirm("");
  }

  return (
    <section className="flex flex-col gap-3 rounded-2xl bg-surface-container-lowest p-4 shadow-sm">
      <button
        onClick={() => {
          setOpen((o) => !o);
          setDone(false);
        }}
        aria-expanded={open}
        className="flex items-center gap-3 text-left"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-surface-container-low text-primary">
          <KeyRound className="h-5 w-5" />
        </span>
        <span className="text-sm font-semibold">Changer le mot de passe</span>
      </button>
      {done && (
        <p role="status" className="rounded-xl bg-tertiary-fixed px-3 py-2 text-sm text-on-tertiary-fixed">
          Mot de passe modifié.
        </p>
      )}
      {open && (
        <div className="flex flex-col gap-3">
          <input
            type="password"
            value={pwd}
            onChange={(e) => setPwd(e.target.value)}
            autoComplete="new-password"
            placeholder="Nouveau mot de passe (8 caractères min.)"
            className={fieldClass}
          />
          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            autoComplete="new-password"
            placeholder="Confirme le nouveau mot de passe"
            className={fieldClass}
          />
          {error && <p role="alert" className="rounded-xl bg-error-container px-3 py-2 text-sm text-destructive">{error}</p>}
          <button
            onClick={save}
            disabled={saving}
            className="flex h-11 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-on-primary disabled:opacity-70"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Enregistrer le mot de passe
          </button>
        </div>
      )}
    </section>
  );
}