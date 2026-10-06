"use client";

import { useState } from "react";
import { Check, Loader2, Zap } from "lucide-react";

export function PomodoroButton({ minutes = 25 }: { minutes?: number }) {
  const [state, setState] = useState<"idle" | "loading" | "started">("idle");

  function start() {
    if (state !== "idle") return;
    setState("loading");
    setTimeout(() => {
      setState("started");
      setTimeout(() => setState("idle"), 1500);
    }, 600);
  }

  return (
    <button
      onClick={start}
      className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary-container text-sm font-semibold text-on-primary shadow-sm transition-all active:scale-[0.98]"
    >
      {state === "idle" && (
        <>
          <Zap className="h-5 w-5" />
          <span>Démarrer Pomodoro ({minutes} min)</span>
        </>
      )}
      {state === "loading" && (
        <>
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>Lancement...</span>
        </>
      )}
      {state === "started" && (
        <>
          <Check className="h-5 w-5" />
          <span>Session en cours !</span>
        </>
      )}
    </button>
  );
}