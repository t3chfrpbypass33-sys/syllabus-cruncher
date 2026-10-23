"use client";

import { useState } from "react";
import { 
  Users, 
  CreditCard, 
  TrendingUp, 
  ShieldCheck, 
  Search, 
  CheckCircle2, 
  Clock, 
  XCircle, 
  PhoneCall
} from "lucide-react";
import { formatFCFA, type PlanId } from "@/lib/plans";
import { updateUserPlan } from "@/app/dashboard/admin/actions";

interface AdminUser {
  id: string;
  full_name: string | null;
  email: string | null;
  tier: string;
  subscription_end_date: string | null;
  school: string | null;
  filiere: string | null;
  level: string | null;
  created_at?: string;
}

interface AdminPayment {
  id: string;
  amount: number;
  plan: string;
  operator: string | null;
  phone_number: string | null;
  reference: string;
  status: string;
  created_at: string;
  profiles: { full_name: string | null; email: string | null } | null;
}

export function AdminDashboardView({
  initialMetrics,
  initialUsers,
  initialPayments,
}: {
  initialMetrics: {
    totalUsers: number;
    activePaid: number;
    proUsers: number;
    premiumUsers: number;
    totalRevenue: number;
  };
  initialUsers: AdminUser[];
  initialPayments: AdminPayment[];
}) {
  const [tab, setTab] = useState<"users" | "payments">("users");
  const [search, setSearch] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [nowTimestamp] = useState(() => Date.now());

  const filteredUsers = initialUsers.filter((u) => {
    const q = search.toLowerCase();
    return (
      (u.full_name && u.full_name.toLowerCase().includes(q)) ||
      (u.email && u.email.toLowerCase().includes(q)) ||
      (u.school && u.school.toLowerCase().includes(q))
    );
  });

  const filteredPayments = initialPayments.filter((p) => {
    const q = search.toLowerCase();
    return (
      p.reference.toLowerCase().includes(q) ||
      (p.phone_number && p.phone_number.includes(q)) ||
      (p.profiles?.email && p.profiles.email.toLowerCase().includes(q))
    );
  });

  const handleTierChange = async (userId: string, newTier: PlanId) => {
    setUpdatingId(userId);
    try {
      const res = await updateUserPlan(
        userId,
        newTier,
        newTier === "free" ? 0 : 30
      );
      if (!res.success) {
        alert(res.error || "Erreur lors de la mise à jour");
        return;
      }
      window.location.reload();
    } catch {
      alert("Erreur lors de la mise à jour");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* En-tête */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-primary" />
            Administration
          </h1>
          <p className="text-sm text-on-surface-variant">
            Supervision des encaissements SingPay et gestion des abonnements étudiants
          </p>
        </div>
      </div>

      {/* Cartes Métriques */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="rounded-2xl border border-outline-variant/40 bg-surface-container-lowest p-4 shadow-sm">
          <div className="flex items-center gap-2 text-on-surface-variant mb-1">
            <TrendingUp className="h-4 w-4 text-emerald-600" />
            <span className="text-xs font-medium">Revenus totaux</span>
          </div>
          <p className="text-lg font-bold sm:text-2xl text-on-surface">
            {formatFCFA(initialMetrics.totalRevenue)} <span className="text-xs font-normal">FCFA</span>
          </p>
        </div>

        <div className="rounded-2xl border border-outline-variant/40 bg-surface-container-lowest p-4 shadow-sm">
          <div className="flex items-center gap-2 text-on-surface-variant mb-1">
            <CreditCard className="h-4 w-4 text-primary" />
            <span className="text-xs font-medium">Abonnés payants</span>
          </div>
          <p className="text-lg font-bold sm:text-2xl text-on-surface">
            {initialMetrics.activePaid}
            <span className="text-xs font-normal text-on-surface-variant ml-2">
              ({initialMetrics.proUsers} Pro / {initialMetrics.premiumUsers} Prem)
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-outline-variant/40 bg-surface-container-lowest p-4 shadow-sm">
          <div className="flex items-center gap-2 text-on-surface-variant mb-1">
            <Users className="h-4 w-4 text-blue-500" />
            <span className="text-xs font-medium">Total Inscrits</span>
          </div>
          <p className="text-lg font-bold sm:text-2xl text-on-surface">
            {initialMetrics.totalUsers}
          </p>
        </div>

        <div className="rounded-2xl border border-outline-variant/40 bg-surface-container-lowest p-4 shadow-sm">
          <div className="flex items-center gap-2 text-on-surface-variant mb-1">
            <PhoneCall className="h-4 w-4 text-amber-500" />
            <span className="text-xs font-medium">Passerelle</span>
          </div>
          <p className="text-lg font-bold sm:text-2xl text-on-surface">
            SingPay <span className="text-xs font-normal text-emerald-600">USSD Actif</span>
          </p>
        </div>
      </div>

      {/* Barre d'onglets et recherche */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-outline-variant/30 pb-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setTab("users")}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              tab === "users"
                ? "bg-primary text-on-primary shadow-sm"
                : "bg-surface-container-low text-on-surface-variant hover:text-on-surface"
            }`}
          >
            Utilisateurs ({initialUsers.length})
          </button>
          <button
            onClick={() => setTab("payments")}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              tab === "payments"
                ? "bg-primary text-on-primary shadow-sm"
                : "bg-surface-container-low text-on-surface-variant hover:text-on-surface"
            }`}
          >
            Transactions SingPay ({initialPayments.length})
          </button>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-on-surface-variant" />
          <input
            type="text"
            placeholder="Rechercher nom, email, réf..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:w-64 rounded-full border border-outline-variant/60 bg-surface-container-lowest pl-9 pr-4 py-1.5 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
        </div>
      </div>

      {/* Contenu de l'onglet Utilisateurs */}
      {tab === "users" && (
        <div className="overflow-x-auto rounded-2xl border border-outline-variant/40 bg-surface-container-lowest shadow-sm">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-container-low text-on-surface-variant border-b border-outline-variant/30 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-4 py-3">Étudiant</th>
                <th className="px-4 py-3">Formation</th>
                <th className="px-4 py-3">Forfait Actuel</th>
                <th className="px-4 py-3">Fin Abonnement</th>
                <th className="px-4 py-3 text-right">Actions Manuelles</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20 text-on-surface">
              {filteredUsers.map((u) => {
                const isPaid = u.tier !== "free";
                const isExpired =
                  isPaid && u.subscription_end_date && new Date(u.subscription_end_date).getTime() < nowTimestamp;

                return (
                  <tr key={u.id} className="hover:bg-surface-container-low/40">
                    <td className="px-4 py-3 font-medium">
                      <div>{u.full_name || "Sans nom"}</div>
                      <div className="text-[11px] text-on-surface-variant">{u.email}</div>
                    </td>
                    <td className="px-4 py-3 text-on-surface-variant">
                      {u.school || u.filiere ? `${u.school || ""} • ${u.filiere || ""}` : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md font-semibold text-[10px] ${
                          u.tier === "premium"
                            ? "bg-amber-500/10 text-amber-600 border border-amber-500/30"
                            : u.tier === "pro"
                            ? "bg-primary/10 text-primary border border-primary/30"
                            : "bg-surface-container-high text-on-surface-variant"
                        }`}
                      >
                        {u.tier.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-on-surface-variant">
                      {u.subscription_end_date ? (
                        <span className={isExpired ? "text-red-500 font-medium" : ""}>
                          {new Date(u.subscription_end_date).toLocaleDateString("fr-FR")}
                          {isExpired && " (Expiré)"}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <select
                        disabled={updatingId === u.id}
                        value={u.tier}
                        onChange={(e) => handleTierChange(u.id, e.target.value as PlanId)}
                        className="rounded-lg border border-outline-variant/50 bg-surface px-2 py-1 text-[11px] font-medium text-on-surface focus:outline-none focus:ring-1 focus:ring-primary"
                      >
                        <option value="free">Mettre Gratuit</option>
                        <option value="pro">Accorder Pro (1 mois)</option>
                        <option value="premium">Accorder Premium (1 mois)</option>
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Contenu de l'onglet Transactions SingPay */}
      {tab === "payments" && (
        <div className="overflow-x-auto rounded-2xl border border-outline-variant/40 bg-surface-container-lowest shadow-sm">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-container-low text-on-surface-variant border-b border-outline-variant/30 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-4 py-3">Référence</th>
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Opérateur / Tél</th>
                <th className="px-4 py-3">Montant</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20 text-on-surface">
              {filteredPayments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-on-surface-variant">
                    Aucune transaction SingPay enregistrée pour le moment.
                  </td>
                </tr>
              ) : (
                filteredPayments.map((p) => (
                  <tr key={p.id} className="hover:bg-surface-container-low/40">
                    <td className="px-4 py-3 font-mono font-medium">{p.reference}</td>
                    <td className="px-4 py-3">
                      <div>{p.profiles?.full_name || "Client"}</div>
                      <div className="text-[11px] text-on-surface-variant">{p.profiles?.email}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="capitalize font-medium">{p.operator || "Mobile Money"}</span>
                      <div className="text-[11px] text-on-surface-variant">{p.phone_number || "—"}</div>
                    </td>
                    <td className="px-4 py-3 font-bold text-on-surface">
                      {formatFCFA(p.amount)} FCFA
                    </td>
                    <td className="px-4 py-3">
                      {p.status === "success" && (
                        <span className="inline-flex items-center gap-1 text-emerald-600 font-medium">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Réussi
                        </span>
                      )}
                      {p.status === "pending" && (
                        <span className="inline-flex items-center gap-1 text-amber-600 font-medium">
                          <Clock className="h-3.5 w-3.5" /> En attente USSD
                        </span>
                      )}
                      {p.status === "failed" && (
                        <span className="inline-flex items-center gap-1 text-rose-500 font-medium">
                          <XCircle className="h-3.5 w-3.5" /> Échoué
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-on-surface-variant">
                      {new Date(p.created_at).toLocaleDateString("fr-FR", {
                        dateStyle: "short",
                        timeStyle: "short",
                      })}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
