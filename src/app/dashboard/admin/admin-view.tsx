"use client";

import { useState, useEffect, useTransition, useMemo } from "react";
import {
  AdminDashboardPayload,
  getAdminDashboardData,
  updateUserPlan,
  updatePlanPrice,
  createPromoCode,
  togglePromoCode,
  deletePromoCode,
} from "./actions";
import { createClient } from "@/lib/supabase/client";
import {
  Users,
  CreditCard,
  TrendingUp,
  RefreshCw,
  Search,
  Download,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Sparkles,
  Radio,
  Tag,
  Plus,
  Trash2,
  Power,
  Coins,
} from "lucide-react";

interface AdminViewProps {
  initialData: AdminDashboardPayload;
}

export function AdminView({ initialData }: AdminViewProps) {
  const [data, setData] = useState<AdminDashboardPayload>(initialData);
  const [activeTab, setActiveTab] = useState<"users" | "pricing" | "promos">("users");
  const [isPending, startTransition] = useTransition();
  const [lastSync, setLastSync] = useState<string>("");
  const [feedback, setFeedback] = useState<string | null>(null);

  // Filtres utilisateurs
  const [searchQuery, setSearchQuery] = useState("");
  const [planFilter, setPlanFilter] = useState<"all" | "free" | "pro" | "premium">("all");

  // Formulaire modification prix
  const [editingPrices, setEditingPrices] = useState({
    pro: data.plansConfig.find((p) => p.id === "pro")?.price ?? 2500,
    premium: data.plansConfig.find((p) => p.id === "premium")?.price ?? 5000,
  });

  // Formulaire nouveau code promo
  const [newPromo, setNewPromo] = useState({
    code: "",
    discountType: "percentage" as "percentage" | "fixed",
    discountValue: 20,
    targetPlan: "all" as "all" | "pro" | "premium",
    maxUses: "",
    expiresAt: "",
  });

  useEffect(() => {
    setLastSync(new Date().toLocaleTimeString("fr-FR"));
  }, []);

  const refreshData = () => {
    startTransition(async () => {
      try {
        const fresh = await getAdminDashboardData();
        setData(fresh);
        setEditingPrices({
          pro: fresh.plansConfig.find((p) => p.id === "pro")?.price ?? 2500,
          premium: fresh.plansConfig.find((p) => p.id === "premium")?.price ?? 5000,
        });
        setLastSync(new Date().toLocaleTimeString("fr-FR"));
      } catch (err) {
        console.error("Erreur actualisation:", err);
      }
    });
  };

  // Écoute Supabase Realtime
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel("admin-realtime-monitor")
      .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, refreshData)
      .on("postgres_changes", { event: "*", schema: "public", table: "plans_config" }, refreshData)
      .on("postgres_changes", { event: "*", schema: "public", table: "promo_codes" }, refreshData)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const showNotification = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3500);
  };

  // Actions Utilisateurs
  const handleTierChange = async (userId: string, newTier: "free" | "pro" | "premium") => {
    startTransition(async () => {
      const res = await updateUserPlan(userId, newTier, 30);
      if (res.success) {
        showNotification(`Statut étudiant mis à jour (${newTier.toUpperCase()})`);
        refreshData();
      } else {
        alert(res.error);
      }
    });
  };

  // Sauvegarder prix
  const handleSavePrice = async (planId: "pro" | "premium") => {
    const price = editingPrices[planId];
    startTransition(async () => {
      const res = await updatePlanPrice(planId, price);
      if (res.success) {
        showNotification(`Prix de l'offre ${planId.toUpperCase()} fixé à ${price.toLocaleString("fr-FR")} FCFA`);
        refreshData();
      } else {
        alert(res.error);
      }
    });
  };

  // Créer Code Promo
  const handleCreatePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await createPromoCode({
        code: newPromo.code,
        discountType: newPromo.discountType,
        discountValue: Number(newPromo.discountValue),
        targetPlan: newPromo.targetPlan,
        maxUses: newPromo.maxUses ? Number(newPromo.maxUses) : null,
        expiresAt: newPromo.expiresAt ? new Date(newPromo.expiresAt).toISOString() : null,
      });

      if (res.success) {
        showNotification(`Code promo ${newPromo.code.toUpperCase()} activé avec succès`);
        setNewPromo({
          code: "",
          discountType: "percentage",
          discountValue: 20,
          targetPlan: "all",
          maxUses: "",
          expiresAt: "",
        });
        refreshData();
      } else {
        alert(res.error);
      }
    });
  };

  // Basculer Statut Code Promo
  const handleTogglePromo = async (id: string, currentState: boolean) => {
    startTransition(async () => {
      const res = await togglePromoCode(id, !currentState);
      if (res.success) {
        showNotification(`Statut du code promo modifié`);
        refreshData();
      }
    });
  };

  // Supprimer Code Promo
  const handleDeletePromo = async (id: string, code: string) => {
    if (!confirm(`Supprimer définitivement le code ${code} ?`)) return;
    startTransition(async () => {
      const res = await deletePromoCode(id);
      if (res.success) {
        showNotification(`Code promo ${code} supprimé`);
        refreshData();
      }
    });
  };

  // Filtrage des étudiants
  const filteredUsers = useMemo(() => {
    return data.users.filter((user) => {
      const query = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !query ||
        user.fullName.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query) ||
        (user.school && user.school.toLowerCase().includes(query)) ||
        (user.filiere && user.filiere.toLowerCase().includes(query));

      const matchesPlan = planFilter === "all" || user.effectiveTier === planFilter;
      return matchesSearch && matchesPlan;
    });
  }, [data.users, searchQuery, planFilter]);

  const { metrics } = data;

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
              Console d&apos;Administration
            </h1>
          </div>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            Gestion 100% réelle • Abonnements, Tarifs et Codes Promotionnels
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
            <Radio className="h-3 w-3 animate-pulse text-emerald-600" />
            <span>Temps réel connecté</span>
          </div>

          <button
            onClick={refreshData}
            disabled={isPending}
            className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 shadow-sm transition hover:bg-zinc-50 active:scale-95 disabled:opacity-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isPending ? "animate-spin" : ""}`} />
            <span>{isPending ? "..." : "Actualiser"}</span>
            {lastSync && <span className="text-zinc-400 font-normal">({lastSync})</span>}
          </button>
        </div>
      </div>

      {feedback && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 px-4 py-3 text-sm font-medium text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Cartes Métriques 100% Réelles */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Revenus Encaissés</span>
            <span className="rounded-lg bg-emerald-50 p-2 text-emerald-600 dark:bg-emerald-950/50">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
              {metrics.totalRevenue.toLocaleString("fr-FR")} FCFA
            </div>
            <p className="mt-1 text-xs text-zinc-500">
              {metrics.completedPaymentsCount} transaction(s) payée(s)
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400">
            <span className="text-xs font-semibold uppercase tracking-wider">MRR Récurrent</span>
            <span className="rounded-lg bg-blue-50 p-2 text-blue-600 dark:bg-blue-950/50">
              <CreditCard className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
              {metrics.mrr.toLocaleString("fr-FR")} FCFA/mois
            </div>
            <p className="mt-1 text-xs text-zinc-500">
              {metrics.proCount} Pro + {metrics.premiumCount} Premium actifs
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Abonnés Payants</span>
            <span className="rounded-lg bg-indigo-50 p-2 text-indigo-600 dark:bg-indigo-950/50">
              <Sparkles className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                {metrics.activePaidCount}
              </span>
              <span className="text-xs font-medium text-emerald-600">
                ({metrics.conversionRate}% conv.)
              </span>
            </div>
            <p className="mt-1 text-xs text-zinc-500">
              Sur {metrics.totalUsers} étudiants inscrits
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Contenu Traité</span>
            <span className="rounded-lg bg-amber-50 p-2 text-amber-600 dark:bg-amber-950/50">
              <Users className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
              {metrics.totalSyllabi} cours
            </div>
            <p className="mt-1 text-xs text-zinc-500">
              {metrics.totalTasks} sessions de révision générées
            </p>
          </div>
        </div>
      </div>

      {/* Navigation par Onglets */}
      <div className="flex items-center gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-2">
        <button
          onClick={() => setActiveTab("users")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
            activeTab === "users"
              ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
              : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
          }`}
        >
          <Users className="h-4 w-4" />
          <span>Étudiants ({data.users.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("pricing")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
            activeTab === "pricing"
              ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
              : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
          }`}
        >
          <Coins className="h-4 w-4" />
          <span>Tarifs Abonnements</span>
        </button>

        <button
          onClick={() => setActiveTab("promos")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
            activeTab === "promos"
              ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
              : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
          }`}
        >
          <Tag className="h-4 w-4" />
          <span>Codes Promos ({data.promoCodes.length})</span>
        </button>
      </div>

      {/* ONGLET 1 : ÉTUDIANTS */}
      {activeTab === "users" && (
        <div className="rounded-2xl border border-zinc-200/80 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900 overflow-hidden">
          <div className="p-5 border-b border-zinc-200/80 dark:border-zinc-800 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
              <input
                type="text"
                placeholder="Rechercher nom, email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-64 rounded-xl border border-zinc-200 bg-zinc-50/50 pl-9 pr-3 py-1.5 text-xs text-zinc-900 focus:outline-none dark:border-zinc-800 dark:bg-zinc-800/50 dark:text-zinc-100"
              />
            </div>

            <div className="flex items-center gap-3">
              <select
                value={planFilter}
                onChange={(e) => setPlanFilter(e.target.value as "all" | "free" | "pro" | "premium")}
                className="rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:border-zinc-800 dark:bg-zinc-800/50 dark:text-zinc-200"
              >
                <option value="all">Tous les forfaits</option>
                <option value="pro">Pro</option>
                <option value="premium">Premium</option>
                <option value="free">Gratuit</option>
              </select>

              <button
                onClick={() => {
                  const headers = ["ID", "Nom", "Email", "Formule", "Expiration"];
                  const rows = filteredUsers.map((u) => [
                    u.id,
                    `"${u.fullName}"`,
                    u.email,
                    u.effectiveTier,
                    u.subscriptionEndDate || "Aucune",
                  ]);
                  const csv = [headers.join(";"), ...rows.map((r) => r.join(";"))].join("\n");
                  const link = document.createElement("a");
                  link.href = encodeURI("data:text/csv;charset=utf-8," + csv);
                  link.download = `etudiants-${new Date().toISOString().slice(0, 10)}.csv`;
                  link.click();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-zinc-200 bg-zinc-50/50 font-semibold text-zinc-600 dark:border-zinc-800 dark:bg-zinc-800/30 dark:text-zinc-300">
                <tr>
                  <th className="px-5 py-3">Étudiant</th>
                  <th className="px-5 py-3">Filière / Campus</th>
                  <th className="px-5 py-3">Statut Forfait</th>
                  <th className="px-5 py-3">Fin Abonnement</th>
                  <th className="px-5 py-3 text-right">Actions Manuelles</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200/60 dark:divide-zinc-800/60">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-zinc-500">
                      Aucun profil trouvé.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-800/30">
                      <td className="px-5 py-3">
                        <div className="font-semibold text-zinc-900 dark:text-zinc-100">{u.fullName}</div>
                        <div className="text-[11px] text-zinc-500">{u.email}</div>
                      </td>
                      <td className="px-5 py-3 text-zinc-600 dark:text-zinc-300">
                        {u.filiere || u.school ? `${u.filiere || ""} • ${u.school || ""}` : "-"}
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                            u.effectiveTier === "premium"
                              ? "bg-purple-100 text-purple-700"
                              : u.effectiveTier === "pro"
                              ? "bg-blue-100 text-blue-700"
                              : "bg-zinc-100 text-zinc-600"
                          }`}
                        >
                          {u.effectiveTier.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-zinc-500">
                        {u.subscriptionEndDate ? (
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {new Date(u.subscriptionEndDate).toLocaleDateString("fr-FR")}
                          </span>
                        ) : (
                          "Illimité / Aucun"
                        )}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {u.effectiveTier !== "pro" && (
                            <button
                              onClick={() => handleTierChange(u.id, "pro")}
                              className="rounded border border-blue-200 bg-blue-50 px-2 py-1 text-[10px] font-semibold text-blue-700 hover:bg-blue-100"
                            >
                              + Pro 30j
                            </button>
                          )}
                          {u.effectiveTier !== "premium" && (
                            <button
                              onClick={() => handleTierChange(u.id, "premium")}
                              className="rounded border border-purple-200 bg-purple-50 px-2 py-1 text-[10px] font-semibold text-purple-700 hover:bg-purple-100"
                            >
                              + Premium 30j
                            </button>
                          )}
                          {u.effectiveTier !== "free" && (
                            <button
                              onClick={() => handleTierChange(u.id, "free")}
                              className="rounded border border-zinc-200 px-2 py-1 text-[10px] font-semibold text-zinc-600 hover:bg-zinc-100"
                            >
                              Gratuit
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ONGLET 2 : GESTION DES PRIX */}
      {activeTab === "pricing" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Prix Pro */}
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-50">Abonnement Pro</h3>
                <p className="text-xs text-zinc-500">Formule la plus populaire (5 syllabus)</p>
              </div>
              <span className="rounded-lg bg-blue-100 px-2.5 py-1 text-xs font-bold text-blue-700">
                PRO
              </span>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Prix Mensuel (FCFA)
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  min="0"
                  step="100"
                  value={editingPrices.pro}
                  onChange={(e) =>
                    setEditingPrices((prev) => ({ ...prev, pro: Number(e.target.value) }))
                  }
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 p-2.5 text-sm font-bold text-zinc-900 focus:outline-none dark:border-zinc-800 dark:bg-zinc-800 dark:text-zinc-100"
                />
                <button
                  onClick={() => handleSavePrice("pro")}
                  disabled={isPending}
                  className="shrink-0 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition"
                >
                  Enregistrer
                </button>
              </div>
            </div>
            <p className="text-[11px] text-zinc-400">
              Modifie automatiquement le calcul du MRR et le prix affiché sur la page d&apos;offres.
            </p>
          </div>

          {/* Prix Premium */}
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-50">
                  Abonnement Premium
                </h3>
                <p className="text-xs text-zinc-500">Syllabus illimités + Quiz IA</p>
              </div>
              <span className="rounded-lg bg-purple-100 px-2.5 py-1 text-xs font-bold text-purple-700">
                PREMIUM
              </span>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Prix Mensuel (FCFA)
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  min="0"
                  step="100"
                  value={editingPrices.premium}
                  onChange={(e) =>
                    setEditingPrices((prev) => ({ ...prev, premium: Number(e.target.value) }))
                  }
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 p-2.5 text-sm font-bold text-zinc-900 focus:outline-none dark:border-zinc-800 dark:bg-zinc-800 dark:text-zinc-100"
                />
                <button
                  onClick={() => handleSavePrice("premium")}
                  disabled={isPending}
                  className="shrink-0 rounded-xl bg-purple-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-purple-700 transition"
                >
                  Enregistrer
                </button>
              </div>
            </div>
            <p className="text-[11px] text-zinc-400">
              Sauvegardé immédiatement dans la table <code>plans_config</code> de Supabase.
            </p>
          </div>
        </div>
      )}

      {/* ONGLET 3 : CODES PROMOS */}
      {activeTab === "promos" && (
        <div className="space-y-6">
          {/* Formulaire de création */}
          <form
            onSubmit={handleCreatePromo}
            className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 space-y-4"
          >
            <div className="flex items-center gap-2">
              <Plus className="h-4 w-4 text-blue-600" />
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                Créer un nouveau code promo
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
              <div className="lg:col-span-2">
                <label className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
                  Code (ex: BAC2026)
                </label>
                <input
                  type="text"
                  required
                  placeholder="EX: RENTREE50"
                  value={newPromo.code}
                  onChange={(e) =>
                    setNewPromo((p) => ({ ...p, code: e.target.value.toUpperCase() }))
                  }
                  className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 p-2 text-xs font-bold uppercase tracking-wider text-zinc-900 focus:outline-none dark:border-zinc-800 dark:bg-zinc-800 dark:text-zinc-100"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
                  Type Réduction
                </label>
                <select
                  value={newPromo.discountType}
                  onChange={(e) =>
                    setNewPromo((p) => ({
                      ...p,
                      discountType: e.target.value as "percentage" | "fixed",
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 p-2 text-xs font-semibold text-zinc-700 dark:border-zinc-800 dark:bg-zinc-800 dark:text-zinc-200"
                >
                  <option value="percentage">Pourcentage (%)</option>
                  <option value="fixed">Montant fixe (FCFA)</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
                  Valeur
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  value={newPromo.discountValue}
                  onChange={(e) =>
                    setNewPromo((p) => ({ ...p, discountValue: Number(e.target.value) }))
                  }
                  className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 p-2 text-xs font-bold text-zinc-900 dark:border-zinc-800 dark:bg-zinc-800 dark:text-zinc-100"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
                  Formule Cible
                </label>
                <select
                  value={newPromo.targetPlan}
                  onChange={(e) =>
                    setNewPromo((p) => ({
                      ...p,
                      targetPlan: e.target.value as "all" | "pro" | "premium",
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 p-2 text-xs font-semibold text-zinc-700 dark:border-zinc-800 dark:bg-zinc-800 dark:text-zinc-200"
                >
                  <option value="all">Toutes (Pro + Premium)</option>
                  <option value="pro">Pro uniquement</option>
                  <option value="premium">Premium uniquement</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
                  Limite Utilisation
                </label>
                <input
                  type="number"
                  placeholder="Illimité"
                  value={newPromo.maxUses}
                  onChange={(e) => setNewPromo((p) => ({ ...p, maxUses: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 p-2 text-xs font-semibold text-zinc-900 dark:border-zinc-800 dark:bg-zinc-800 dark:text-zinc-100"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-bold text-white hover:bg-zinc-800 transition dark:bg-white dark:text-zinc-900"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Créer le code promo</span>
              </button>
            </div>
          </form>

          {/* Liste des codes */}
          <div className="rounded-2xl border border-zinc-200/80 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900 overflow-hidden">
            <div className="p-4 border-b border-zinc-200 dark:border-zinc-800">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                Codes Promotionnels Existants ({data.promoCodes.length})
              </h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-zinc-200 bg-zinc-50/50 font-semibold text-zinc-600 dark:border-zinc-800 dark:bg-zinc-800/30">
                  <tr>
                    <th className="px-5 py-3">Code</th>
                    <th className="px-5 py-3">Réduction</th>
                    <th className="px-5 py-3">Cible</th>
                    <th className="px-5 py-3">Utilisations</th>
                    <th className="px-5 py-3">Statut</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200/60 dark:divide-zinc-800/60">
                  {data.promoCodes.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-6 text-center text-zinc-500">
                        Aucun code promo créé pour l&apos;instant.
                      </td>
                    </tr>
                  ) : (
                    data.promoCodes.map((p) => (
                      <tr key={p.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/20">
                        <td className="px-5 py-3">
                          <span className="font-mono text-xs font-bold bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded">
                            {p.code}
                          </span>
                        </td>
                        <td className="px-5 py-3 font-semibold text-emerald-600">
                          {p.discountType === "percentage"
                            ? `-${p.discountValue}%`
                            : `-${p.discountValue.toLocaleString("fr-FR")} FCFA`}
                        </td>
                        <td className="px-5 py-3 uppercase text-[11px] font-medium text-zinc-600">
                          {p.targetPlan}
                        </td>
                        <td className="px-5 py-3 text-zinc-500">
                          {p.usesCount} {p.maxUses ? `/ ${p.maxUses}` : "(illimité)"}
                        </td>
                        <td className="px-5 py-3">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              p.isActive
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-zinc-100 text-zinc-500"
                            }`}
                          >
                            {p.isActive ? "ACTIF" : "DÉSACTIVÉ"}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleTogglePromo(p.id, p.isActive)}
                              title={p.isActive ? "Désactiver" : "Activer"}
                              className={`p-1.5 rounded-lg border ${
                                p.isActive
                                  ? "border-amber-200 text-amber-700 hover:bg-amber-50"
                                  : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                              }`}
                            >
                              <Power className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeletePromo(p.id, p.code)}
                              title="Supprimer"
                              className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
