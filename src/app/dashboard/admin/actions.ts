"use server";

import { createClient as createServerClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";

export type AdminUser = {
  id: string;
  email: string;
  fullName: string;
  filiere: string | null;
  school: string | null;
  level: string | null;
  tier: "free" | "pro" | "premium";
  effectiveTier: "free" | "pro" | "premium";
  subscriptionEndDate: string | null;
  createdAt: string;
  isAdmin: boolean;
};

export type PlanPriceConfig = {
  id: "free" | "pro" | "premium";
  name: string;
  price: number;
  updatedAt?: string;
};

export type PromoCode = {
  id: string;
  code: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  targetPlan: "all" | "pro" | "premium";
  maxUses: number | null;
  usesCount: number;
  isActive: boolean;
  expiresAt: string | null;
  createdAt: string;
};

export type AdminMetrics = {
  totalRevenue: number;
  completedPaymentsCount: number;
  mrr: number;
  totalUsers: number;
  proCount: number;
  premiumCount: number;
  freeCount: number;
  activePaidCount: number;
  conversionRate: number;
  totalSyllabi: number;
  totalTasks: number;
};

export type AdminDashboardPayload = {
  metrics: AdminMetrics;
  users: AdminUser[];
  plansConfig: PlanPriceConfig[];
  promoCodes: PromoCode[];
};

export async function checkIsAdmin(): Promise<{ authorized: boolean; email?: string }> {
  try {
    const supabase = await createServerClient();
    const { data } = await supabase.auth.getClaims();
    const claims = data?.claims;
    if (!claims?.sub) return { authorized: false };

    const email = typeof claims.email === "string" ? claims.email : "";

    const { data: profile } = await supabase
      .from("profiles")
      .select("is_admin")
      .eq("id", claims.sub)
      .maybeSingle();

    if (profile?.is_admin === true) {
      return { authorized: true, email };
    }

    const adminEmail = process.env.ADMIN_EMAIL;
    if (adminEmail && email.toLowerCase() === adminEmail.toLowerCase()) {
      return { authorized: true, email };
    }

    return { authorized: false, email };
  } catch (err) {
    console.error("[ADMIN_AUTH_ERROR]", err);
    return { authorized: false };
  }
}

export async function getAdminDashboardData(): Promise<AdminDashboardPayload> {
  const authCheck = await checkIsAdmin();
  if (!authCheck.authorized) {
    throw new Error("Accès non autorisé.");
  }

  const adminClient = createAdminClient();
  const now = Date.now();

  // 1. Charger les prix des abonnements configurés en base
  const defaultPlans: PlanPriceConfig[] = [
    { id: "free", name: "Gratuit", price: 0 },
    { id: "pro", name: "Pro", price: 2500 },
    { id: "premium", name: "Premium", price: 5000 },
  ];

  let plansConfig: PlanPriceConfig[] = defaultPlans;
  try {
    const { data: dbPlans } = await adminClient
      .from("plans_config")
      .select("id, name, price, updated_at")
      .order("price", { ascending: true });

    if (dbPlans && dbPlans.length > 0) {
      plansConfig = dbPlans.map((p) => ({
        id: p.id as "free" | "pro" | "premium",
        name: p.name,
        price: Number(p.price),
        updatedAt: p.updated_at,
      }));
    }
  } catch {
    // Si la table n'existe pas encore, repli sur les valeurs par défaut
  }

  const proPrice = plansConfig.find((p) => p.id === "pro")?.price ?? 2500;
  const premiumPrice = plansConfig.find((p) => p.id === "premium")?.price ?? 5000;

  // 2. Charger les profils réels
  const { data: rawProfiles, error: profilesError } = await adminClient
    .from("profiles")
    .select("id, email, full_name, tier, subscription_end_date, filiere, school, level, created_at, is_admin")
    .order("created_at", { ascending: false });

  if (profilesError) throw new Error(profilesError.message);

  let proCount = 0;
  let premiumCount = 0;
  let freeCount = 0;

  const users: AdminUser[] = (rawProfiles || []).map((p) => {
    const rawTier = (p.tier || "free") as "free" | "pro" | "premium";
    const endDate = p.subscription_end_date as string | null;
    const isPaidActive =
      rawTier !== "free" && (!endDate || new Date(endDate).getTime() > now);

    const effectiveTier = isPaidActive ? rawTier : "free";

    if (effectiveTier === "pro") proCount++;
    else if (effectiveTier === "premium") premiumCount++;
    else freeCount++;

    return {
      id: p.id,
      email: p.email || "Non renseigné",
      fullName: p.full_name || "Sans nom",
      filiere: p.filiere || null,
      school: p.school || null,
      level: p.level || null,
      tier: rawTier,
      effectiveTier,
      subscriptionEndDate: endDate,
      createdAt: p.created_at || new Date().toISOString(),
      isAdmin: Boolean(p.is_admin),
    };
  });

  const totalUsers = users.length;
  const activePaidCount = proCount + premiumCount;
  const conversionRate = totalUsers > 0 ? Number(((activePaidCount / totalUsers) * 100).toFixed(1)) : 0;

  // MRR calculé dynamiquement avec les prix réels de la base
  const mrr = proCount * proPrice + premiumCount * premiumPrice;

  // 3. Activité globale
  const { count: syllabiCount } = await adminClient
    .from("syllabi")
    .select("*", { count: "exact", head: true });
  const { count: tasksCount } = await adminClient
    .from("tasks")
    .select("*", { count: "exact", head: true });

  // 4. Revenus encaissés réels (payments)
  let totalRevenue = 0;
  let completedPaymentsCount = 0;

  try {
    const { data: rawPayments } = await adminClient
      .from("payments")
      .select("amount, status");

    if (rawPayments) {
      rawPayments.forEach((pay) => {
        if (pay.status === "completed" || pay.status === "success") {
          totalRevenue += Number(pay.amount || 0);
          completedPaymentsCount++;
        }
      });
    }
  } catch {}

  // 5. Codes promotionnels réels
  let promoCodes: PromoCode[] = [];
  try {
    const { data: dbPromos } = await adminClient
      .from("promo_codes")
      .select("*")
      .order("created_at", { ascending: false });

    if (dbPromos) {
      promoCodes = dbPromos.map((p) => ({
        id: p.id,
        code: p.code,
        discountType: p.discount_type as "percentage" | "fixed",
        discountValue: Number(p.discount_value),
        targetPlan: p.target_plan as "all" | "pro" | "premium",
        maxUses: p.max_uses !== null ? Number(p.max_uses) : null,
        usesCount: Number(p.uses_count || 0),
        isActive: Boolean(p.is_active),
        expiresAt: p.expires_at,
        createdAt: p.created_at,
      }));
    }
  } catch {}

  return {
    metrics: {
      totalRevenue,
      completedPaymentsCount,
      mrr,
      totalUsers,
      proCount,
      premiumCount,
      freeCount,
      activePaidCount,
      conversionRate,
      totalSyllabi: syllabiCount || 0,
      totalTasks: tasksCount || 0,
    },
    users,
    plansConfig,
    promoCodes,
  };
}

// Modifier le prix d'un abonnement
export async function updatePlanPrice(
  planId: "pro" | "premium",
  newPrice: number
): Promise<{ success: boolean; error?: string }> {
  const authCheck = await checkIsAdmin();
  if (!authCheck.authorized) return { success: false, error: "Non autorisé" };

  if (newPrice < 0) return { success: false, error: "Le montant ne peut pas être négatif." };

  try {
    const adminClient = createAdminClient();
    const { error } = await adminClient
      .from("plans_config")
      .upsert({
        id: planId,
        name: planId === "pro" ? "Pro" : "Premium",
        price: Math.round(newPrice),
        updated_at: new Date().toISOString(),
      });

    if (error) throw error;

    revalidatePath("/dashboard/admin");
    revalidatePath("/dashboard/offres");
    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erreur";
    return { success: false, error: message };
  }
}

// Créer un code promotionnel
export async function createPromoCode(data: {
  code: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  targetPlan: "all" | "pro" | "premium";
  maxUses?: number | null;
  expiresAt?: string | null;
}): Promise<{ success: boolean; error?: string }> {
  const authCheck = await checkIsAdmin();
  if (!authCheck.authorized) return { success: false, error: "Non autorisé" };

  const cleanCode = data.code.trim().toUpperCase().replace(/\s+/g, "");
  if (!cleanCode) return { success: false, error: "Le code est obligatoire." };

  if (data.discountValue <= 0) {
    return { success: false, error: "La réduction doit être supérieure à 0." };
  }
  if (data.discountType === "percentage" && data.discountValue > 100) {
    return { success: false, error: "Le pourcentage ne peut dépasser 100%." };
  }

  try {
    const adminClient = createAdminClient();
    const { error } = await adminClient.from("promo_codes").insert({
      code: cleanCode,
      discount_type: data.discountType,
      discount_value: Math.round(data.discountValue),
      target_plan: data.targetPlan,
      max_uses: data.maxUses && data.maxUses > 0 ? Math.round(data.maxUses) : null,
      expires_at: data.expiresAt || null,
      is_active: true,
      uses_count: 0,
    });

    if (error) {
      if (error.code === "23505") {
        return { success: false, error: "Ce code promo existe déjà." };
      }
      throw error;
    }

    revalidatePath("/dashboard/admin");
    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erreur";
    return { success: false, error: message };
  }
}

// Activer / Désactiver un code promo
export async function togglePromoCode(
  id: string,
  isActive: boolean
): Promise<{ success: boolean; error?: string }> {
  const authCheck = await checkIsAdmin();
  if (!authCheck.authorized) return { success: false, error: "Non autorisé" };

  try {
    const adminClient = createAdminClient();
    const { error } = await adminClient
      .from("promo_codes")
      .update({ is_active: isActive })
      .eq("id", id);

    if (error) throw error;

    revalidatePath("/dashboard/admin");
    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erreur";
    return { success: false, error: message };
  }
}

// Supprimer un code promo
export async function deletePromoCode(id: string): Promise<{ success: boolean; error?: string }> {
  const authCheck = await checkIsAdmin();
  if (!authCheck.authorized) return { success: false, error: "Non autorisé" };

  try {
    const adminClient = createAdminClient();
    const { error } = await adminClient.from("promo_codes").delete().eq("id", id);
    if (error) throw error;

    revalidatePath("/dashboard/admin");
    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erreur";
    return { success: false, error: message };
  }
}

// Attribuer manuellement un plan à un étudiant
export async function updateUserPlan(
  userId: string,
  newTier: "free" | "pro" | "premium",
  durationDays: number = 30
): Promise<{ success: boolean; error?: string }> {
  const authCheck = await checkIsAdmin();
  if (!authCheck.authorized) return { success: false, error: "Non autorisé" };

  try {
    const adminClient = createAdminClient();
    let subscriptionEndDate: string | null = null;

    if (newTier !== "free") {
      const targetDate = new Date();
      targetDate.setDate(targetDate.getDate() + durationDays);
      subscriptionEndDate = targetDate.toISOString();
    }

    const { error } = await adminClient
      .from("profiles")
      .update({
        tier: newTier,
        subscription_end_date: subscriptionEndDate,
      })
      .eq("id", userId);

    if (error) throw error;

    revalidatePath("/dashboard/admin");
    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erreur";
    return { success: false, error: message };
  }
}
