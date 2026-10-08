"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  AtSign,
  Building2,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  Lock,
  User,
  type LucideIcon,
} from "lucide-react";
import { whatsappLink } from "@/lib/config";
import { FILIERES } from "@/lib/profile-options";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const errorMessages: Record<string, string> = {
  invalid_credentials: "E-mail ou mot de passe incorrect.",
  user_already_exists: "Un compte existe déjà avec cet e-mail. Connecte-toi.",
  email_exists: "Un compte existe déjà avec cet e-mail. Connecte-toi.",
  weak_password: "Mot de passe trop faible. Utilise au moins 8 caractères.",
  email_not_confirmed: "Confirme d'abord ton adresse e-mail (vérifie ta boîte de réception).",
  over_request_rate_limit: "Trop de tentatives. Réessaie dans quelques minutes.",
  over_email_send_rate_limit: "Trop de tentatives. Réessaie dans quelques minutes.",
};

const inputClass =
  "h-12 w-full rounded-xl bg-surface-container-lowest pl-11 pr-4 text-sm text-on-surface shadow-sm outline-none transition-all placeholder:text-on-surface-variant/60 focus:ring-2 focus:ring-primary/40";

function Field({
  id,
  label,
  icon: Icon,
  hint,
  children,
}: {
  id: string;
  label: string;
  icon: LucideIcon;
  hint?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-semibold">
          {label}
        </label>
        {hint}
      </div>
      <div className="relative flex items-center">
        <Icon className="pointer-events-none absolute left-3.5 h-5 w-5 text-on-surface-variant" />
        {children}
      </div>
    </div>
  );
}

function StrengthMeter({ password }: { password: string }) {
  const len = password.length;
  const extras = [
    len >= 12,
    /[a-z]/.test(password) && /[A-Z]/.test(password),
    /\d/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ].filter(Boolean).length;
  const level = len === 0 ? 0 : len < 8 ? 1 : Math.min(4, 2 + Math.min(extras, 2));
  const labels = ["8 caractères minimum", "Trop court", "Moyen", "Bon", "Robuste"];
  const colors = ["", "bg-destructive", "bg-secondary-container", "bg-tertiary-fixed-dim", "bg-tertiary"];

  return (
    <div className="mt-1 flex flex-col gap-1.5">
      <div className="grid grid-cols-4 gap-1.5">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className={cn("h-1.5 rounded-full", i <= level ? colors[level] : "bg-surface-container-high")}
          />
        ))}
      </div>
      <span className="text-xs text-on-surface-variant">{labels[level]}</span>
    </div>
  );
}

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const isSignup = mode === "signup";

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [filiere, setFiliere] = useState<string | null>(null);
  const [school, setSchool] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (isSignup && password.length < 8) {
      setError("Le mot de passe doit contenir au moins 8 caractères.");
      return;
    }
    if (isSignup && !accepted) {
      setError("Accepte les conditions et la politique de confidentialité pour créer ton compte.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();

      if (isSignup) {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: fullName.trim(), filiere: filiere ?? "", school: school.trim() },
          },
        });
        if (error) {
          setError(errorMessages[error.code ?? ""] ?? "Inscription impossible. Réessaie.");
          setLoading(false);
          return;
        }
        if (data.session) {
          router.push("/dashboard");
          router.refresh();
        } else {
          setInfo("Compte créé ! Vérifie ta boîte mail pour confirmer ton adresse, puis connecte-toi.");
          setLoading(false);
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) {
          setError(errorMessages[error.code ?? ""] ?? "Connexion impossible. Réessaie.");
          setLoading(false);
          return;
        }
        router.push("/dashboard");
        router.refresh();
      }
    } catch {
      setError("Connexion au serveur impossible. Vérifie ta connexion internet.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="mb-2 flex flex-col items-center text-center">
        <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-primary-container text-on-primary shadow-md">
          <GraduationCap className="h-6 w-6" />
        </span>
        <h1 className="font-heading text-2xl font-bold tracking-tight">
          {isSignup ? "Crée ton compte étudiant" : "Bon retour parmi nous"}
        </h1>
        <p className="mt-1 max-w-xs text-sm text-on-surface-variant">
          {isSignup
            ? "Transforme tes pavés de 50 pages en sessions digestes dès aujourd'hui."
            : "Retrouve tes syllabus décortiqués et reprends ta révision."}
        </p>
      </div>

      {isSignup && (
        <Field id="full_name" label="Prénom et nom" icon={User}>
          <input
            id="full_name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            autoComplete="name"
            required
            maxLength={80}
            placeholder="Ex : Kwame Mba"
            className={inputClass}
          />
        </Field>
      )}

      <Field id="email" label="Adresse e-mail" icon={AtSign}>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          required
          placeholder="toi@exemple.com"
          className={inputClass}
        />
      </Field>

      {isSignup && (
        <>
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold">
              Filière <span className="font-normal text-on-surface-variant">(facultatif)</span>
            </span>
            <div role="radiogroup" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 scrollbar-none [&::-webkit-scrollbar]:hidden">
              {FILIERES.map((f) => {
                const selected = filiere === f;
                return (
                  <button
                    key={f}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setFiliere(selected ? null : f)}
                    className={cn(
                      "shrink-0 rounded-xl px-3.5 py-2 text-sm font-semibold transition-all active:scale-95",
                      selected
                        ? "bg-primary text-on-primary shadow-sm"
                        : "bg-surface-container text-on-surface-variant"
                    )}
                  >
                    {f}
                  </button>
                );
              })}
            </div>
          </div>

          <Field id="school" label="Université / école (facultatif)" icon={Building2}>
            <input
              id="school"
              value={school}
              onChange={(e) => setSchool(e.target.value)}
              maxLength={80}
              placeholder="Ex : Université Omar Bongo"
              className={inputClass}
            />
          </Field>
        </>
      )}

      <div className="flex flex-col gap-1.5">
        <Field
          id="password"
          label="Mot de passe"
          icon={Lock}
          hint={
            !isSignup ? (
              <a
                href={whatsappLink(
                  `Bonjour, j'ai oublié mon mot de passe Syllabus Cruncher. Mon e-mail : ${email || "(à compléter)"}`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-primary hover:underline"
              >
                Mot de passe oublié ?
              </a>
            ) : undefined
          }
        >
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={isSignup ? "new-password" : "current-password"}
            required
            placeholder={isSignup ? "8 caractères minimum" : "Ton mot de passe"}
            className={cn(inputClass, "pr-11")}
          />
          <button
            type="button"
            onClick={() => setShowPassword((s) => !s)}
            aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
            className="absolute right-2.5 rounded-lg p-1.5 text-on-surface-variant hover:text-on-surface"
          >
            {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
          </button>
        </Field>
        {isSignup && <StrengthMeter password={password} />}
      </div>

      {isSignup && (
        <label className="flex cursor-pointer select-none items-start gap-2.5 pt-1">
          <input
            type="checkbox"
            checked={accepted}
            onChange={(e) => setAccepted(e.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-primary"
          />
          <span className="text-xs leading-relaxed text-on-surface-variant">
            J&apos;accepte les{" "}
            <Link href="/cgu" target="_blank" className="font-semibold text-primary">
              Conditions d&apos;utilisation
            </Link>{" "}
            et la{" "}
            <Link href="/confidentialite" target="_blank" className="font-semibold text-primary">
              Politique de confidentialité
            </Link>
            .
          </span>
        </label>
      )}

      {error && (
        <p role="alert" className="rounded-xl bg-error-container px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}
      {info && (
        <p role="status" className="rounded-xl bg-tertiary-fixed px-3 py-2 text-sm text-on-tertiary-fixed">
          {info}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-on-primary shadow-md transition-transform active:scale-[0.98] disabled:opacity-70"
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : null}
        {isSignup ? "Créer mon compte gratuit" : "Me connecter"}
        {!loading && <ArrowRight className="h-4 w-4" />}
      </button>

      <p className="text-center text-sm text-on-surface-variant">
        {isSignup ? "Déjà un compte ?" : "Pas encore de compte ?"}{" "}
        <Link href={isSignup ? "/login" : "/signup"} className="font-semibold text-primary">
          {isSignup ? "Connecte-toi" : "Crée un compte gratuit (1er syllabus offert)"}
        </Link>
      </p>

      {isSignup && (
        <p className="text-center text-xs text-on-surface-variant">
          Gratuit, sans carte bancaire. Mobile Money accepté pour le plan Pro.
        </p>
      )}
    </form>
  );
}