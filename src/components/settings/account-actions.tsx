"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, LogOut, Trash2 } from "lucide-react";
import { deleteAccount } from "@/app/dashboard/settings/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { createClient } from "@/lib/supabase/client";

export function AccountActions() {
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);
  const [open, setOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signOut() {
    setLeaving(true);
    await createClient().auth.signOut();
    router.push("/");
    router.refresh();
  }

  async function handleDelete() {
    setDeleting(true);
    setError(null);
    const result = await deleteAccount();
    if (result.error) {
      setError(result.error);
      setDeleting(false);
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <section className="flex flex-col gap-2">
      <button
        onClick={signOut}
        disabled={leaving}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-surface-container text-sm font-semibold disabled:opacity-70"
      >
        {leaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
        Se déconnecter
      </button>
      <button
        onClick={() => setOpen(true)}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold text-destructive"
      >
        <Trash2 className="h-4 w-4" />
        Supprimer mon compte
      </button>

      <Dialog
        open={open}
        onOpenChange={(o) => {
          if (deleting) return;
          setOpen(o);
          if (!o) {
            setConfirmText("");
            setError(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">Supprimer mon compte</DialogTitle>
            <DialogDescription>
              Cette action est définitive : ton compte, tes syllabus et tes tâches seront effacés. Si tu as
              un abonnement en cours, il sera perdu.
            </DialogDescription>
          </DialogHeader>
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            Tape SUPPRIMER pour confirmer
            <input
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              autoComplete="off"
              className="h-11 rounded-xl bg-surface-container-low px-3 text-sm outline-none focus:ring-2 focus:ring-primary/40"
            />
          </label>
          {error && <p role="alert" className="rounded-xl bg-error-container px-3 py-2 text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={deleting}>
              Annuler
            </Button>
            <Button
              onClick={handleDelete}
              disabled={deleting || confirmText !== "SUPPRIMER"}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Supprimer définitivement
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}