'use client';

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { LuBell, LuCalendarDays, LuDownload, LuFileText, LuHistory, LuLoader, LuRefreshCw } from "react-icons/lu";
import { toast } from "react-toastify";
import { authStorage } from "../../../lib/auth-client";
import { sendPaymentEmail } from "../../../lib/email";
import { useGestionStore, type Property, type Tenant } from "../GestionStore";

type PaymentDraft = {
  id: string;
  tenant: Tenant;
  property?: Property;
  amount: number;
  billingMonths: number;
  dueDate: Date;
  status: string;
};

type PaymentHistoryApiEntry = {
  id: string;
  amount: number | null;
  currency: string;
  paymentStatus: string;
  tenantName: string | null;
  tenantEmail: string | null;
  tenantId: string | null;
  propertyName: string | null;
  propertyId: string | null;
  ownerId: string | null;
  dueDate: string | null;
  paymentMonths: number | null;
  createdAt: string;
  paidAt: string | null;
  receiptUrl: string | null;
};

type PaymentHistoryEntry = {
  id: string;
  tenantName: string | null;
  tenantEmail: string | null;
  tenantId: string | null;
  propertyName: string | null;
  propertyId: string | null;
  amount: number | null;
  currency: string;
  paymentStatus: string;
  createdAt: Date;
  paidAt: Date | null;
  dueDate?: string | null;
  receiptUrl?: string | null;
  paymentMonths?: number | null;
};

type ReminderSummary = {
  reminderDate: string;
  dueDate: string;
  totalRecipients: number;
  reminders: Array<{
    tenantId: string;
    tenantName: string;
    tenantEmail: string;
    propertyName: string;
    amount: number;
    amountFormatted: string;
    paymentMonths: number;
  }>;
};

const currencyFormatter = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
});

const formatCurrency = (value: number) => currencyFormatter.format(value);
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/i;
const isValidEmail = (value?: string | null) => Boolean(value && emailRegex.test(value.trim().toLowerCase()));

const labelByStatus: Record<Tenant["status"], string> = {
  active: "Programmé",
  pending: "Activation",
  late: "A relancer",
};

export default function DashboardPaiements() {
  const tenants = useGestionStore((state) => state.tenants);
  const properties = useGestionStore((state) => state.properties);
  const loadTenants = useGestionStore((state) => state.loadTenants);
  const loadProperties = useGestionStore((state) => state.loadProperties);
  const tenantError = useGestionStore((state) => state.tenantError);
  const propertyError = useGestionStore((state) => state.propertyError);
  const loadingTenants = useGestionStore((state) => state.loadingTenants);
  const loadingProperties = useGestionStore((state) => state.loadingProperties);

  const [ownerId, setOwnerId] = useState<string | null>(null);
  const [processingTenantId, setProcessingTenantId] = useState<string | null>(null);
  const [paymentHistory, setPaymentHistory] = useState<PaymentHistoryEntry[]>([]);
  const [paymentHistoryLoading, setPaymentHistoryLoading] = useState(false);
  const [reminderSummary, setReminderSummary] = useState<ReminderSummary | null>(null);
  const [reminderLoading, setReminderLoading] = useState(false);
  const [reminderError, setReminderError] = useState<string | null>(null);
  const searchParams = useSearchParams();
  const checkoutStatus = searchParams?.get("status");

  useEffect(() => {
    let cancelled = false;
    const init = async () => {
      const user = authStorage.getUser();
      await Promise.resolve();
      if (!cancelled) {
        setOwnerId(user?.id ?? null);
      }
      try {
        await loadTenants();
      } catch {
        /* errors handled below */
      }
      try {
        await loadProperties();
      } catch {
        /* errors handled below */
      }
    };
    init();
    return () => {
      cancelled = true;
    };
  }, [loadProperties, loadTenants]);

  useEffect(() => {
    if (tenantError) toast.error(tenantError);
  }, [tenantError]);

  useEffect(() => {
    if (propertyError) toast.error(propertyError);
  }, [propertyError]);

  const ownedProperties = useMemo(() => {
    if (!ownerId) return properties;
    return properties.filter((property) => property.ownerId === ownerId);
  }, [ownerId, properties]);

  const ownedTenants = useMemo(() => {
    if (!ownerId) return tenants;
    return tenants.filter((tenant) => tenant.ownerId === ownerId);
  }, [ownerId, tenants]);

  const propertyDictionary = useMemo(() => {
    return ownedProperties.reduce<Record<string, Property>>((acc, property) => {
      acc[property.id] = property;
      return acc;
    }, {});
  }, [ownedProperties]);

  const upcomingPayments: PaymentDraft[] = useMemo(() => {
    const today = new Date();
    return ownedTenants.map((tenant, index) => {
      const property = tenant.propertyId ? propertyDictionary[tenant.propertyId] : undefined;
      const baseAmount = property?.rent ?? 0;
      const months = tenant.paymentMonths ?? 1;
      const dueDate = new Date(today);
      dueDate.setDate(dueDate.getDate() + ((index % 5) + 1));
      return {
        id: tenant.id,
        tenant,
        property,
        amount: baseAmount * months,
        billingMonths: months,
        dueDate,
        status: labelByStatus[tenant.status] || "A suivre",
      };
    });
  }, [ownedTenants, propertyDictionary]);

  const refreshHistory = useCallback(async () => {
    if (!ownerId) return;
    const apiBase = process.env.NEXT_PUBLIC_API_URL ?? "";
    if (!apiBase) {
      return;
    }
    try {
      setPaymentHistoryLoading(true);
      const response = await fetch(`${apiBase}/api/payments/history?ownerId=${encodeURIComponent(ownerId)}&limit=20`).catch(
        (error: unknown) => {
          if (error instanceof TypeError) {
            throw new Error("API_INACCESSIBLE");
          }
          throw error;
        },
      );
      const payload = (await response.json()) as PaymentHistoryApiEntry[] | { message?: string };
      if (!response.ok || !Array.isArray(payload)) {
        throw new Error(!Array.isArray(payload) && payload?.message ? payload.message : "Historique Stripe indisponible.");
      }
      const normalized = payload
        .map((entry) => ({
          id: entry.id,
          tenantName: entry.tenantName,
          tenantEmail: entry.tenantEmail,
          tenantId: entry.tenantId,
          propertyName: entry.propertyName,
          propertyId: entry.propertyId,
          amount: entry.amount,
          currency: entry.currency || "eur",
          paymentStatus: entry.paymentStatus,
          createdAt: entry.createdAt ? new Date(entry.createdAt) : new Date(),
          paidAt: entry.paidAt ? new Date(entry.paidAt) : null,
          dueDate: entry.dueDate,
          receiptUrl: entry.receiptUrl ?? undefined,
          paymentMonths: entry.paymentMonths,
        }))
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      setPaymentHistory(normalized);
    } catch (error) {
      const friendlyMessage =
        error instanceof Error && error.message === "API_INACCESSIBLE"
          ? "Impossible de joindre l'API paiements. Vérifiez que le backend est démarré."
          : error instanceof Error
            ? error.message
            : "Historique Stripe indisponible.";
      toast.error(friendlyMessage);
    } finally {
      setPaymentHistoryLoading(false);
    }
  }, [ownerId]);

  const fetchReminderSummary = useCallback(async () => {
    if (!ownerId) return;
    const apiBase = process.env.NEXT_PUBLIC_API_URL ?? "";
    if (!apiBase) return;
    try {
      setReminderLoading(true);
      setReminderError(null);
      const response = await fetch(`${apiBase}/api/reminders/upcoming?ownerId=${encodeURIComponent(ownerId)}`).catch(
        (error: unknown) => {
          if (error instanceof TypeError) {
            throw new Error("API_INACCESSIBLE");
          }
          throw error;
        },
      );
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data?.message || "Impossible de recuperer les rappels automatiques.");
      }
      const data = (await response.json()) as ReminderSummary;
      setReminderSummary(data);
    } catch (error) {
      const friendlyMessage =
        error instanceof Error && error.message === "API_INACCESSIBLE"
          ? "Impossible de contacter l'API des rappels automatiques."
          : error instanceof Error
            ? error.message
            : "Impossible de recuperer les rappels automatiques.";
      setReminderError(friendlyMessage);
      toast.error(friendlyMessage);
    } finally {
      setReminderLoading(false);
    }
  }, [ownerId]);

  useEffect(() => {
    refreshHistory();
    fetchReminderSummary();
  }, [refreshHistory, fetchReminderSummary]);

  useEffect(() => {
    if (checkoutStatus === "success") {
      refreshHistory();
      if (typeof window !== "undefined") {
        const url = new URL(window.location.href);
        url.searchParams.delete("status");
        window.history.replaceState({}, "", url.toString());
      }
    }
  }, [checkoutStatus, refreshHistory]);

  useEffect(() => {
    const handler = () => refreshHistory();
    window.addEventListener("focus", handler);
    return () => window.removeEventListener("focus", handler);
  }, [refreshHistory]);

  const historyByTenant = useMemo(() => {
    const map = new Map<string, PaymentHistoryEntry>();
    paymentHistory.forEach((entry) => {
      const key = entry.tenantId || entry.tenantEmail?.toLowerCase();
      if (!key || map.has(key)) return;
      map.set(key, entry);
    });
    return map;
  }, [paymentHistory]);

  const isLoading = loadingTenants || loadingProperties;

  const handlePay = async (payment: PaymentDraft) => {
    if (!payment.amount) {
      toast.error("Montant invalide pour ce locataire.");
      return;
    }
    if (payment.amount > 999999.99) {
      toast.error("Le montant total dépasse la limite autorisée par Stripe (999 999,99 €).");
      return;
    }
    const normalizedEmail = payment.tenant.email?.trim() ?? "";
    if (!isValidEmail(normalizedEmail)) {
      toast.error("L email du locataire est invalide. Corrigez-le avant d envoyer un paiement.");
      return;
    }
    try {
      setProcessingTenantId(payment.id);
      const apiBase = process.env.NEXT_PUBLIC_API_URL ?? "";
      if (!apiBase) {
        throw new Error("NEXT_PUBLIC_API_URL est manquante pour contacter l API.");
      }
      const response = await fetch(`${apiBase}/api/payments/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: payment.amount,
          tenantName: payment.tenant.name,
          tenantEmail: normalizedEmail,
          tenantId: payment.tenant.id,
          ownerId: ownerId ?? payment.tenant.ownerId,
          propertyId: payment.property?.id,
          propertyName: payment.property?.name,
          dueDate: payment.dueDate.toISOString(),
          paymentMonths: payment.billingMonths,
          successUrl: `${window.location.origin}/dashbord/paiements?status=success`,
          cancelUrl: `${window.location.origin}/dashbord/paiements?status=cancel`,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data?.url) {
        throw new Error(data?.message || "Impossible de creer la session Stripe.");
      }
      await sendPaymentEmail({
        toEmail: normalizedEmail,
        toName: payment.tenant.name,
        propertyName: payment.property?.name,
        amount: formatCurrency(payment.amount),
        dueDate: payment.dueDate.toLocaleDateString("fr-FR"),
        paymentUrl: data.url,
      });
      toast.success(`Lien de paiement envoye a ${payment.tenant.name}.`);
      refreshHistory();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Impossible d initialiser Stripe.";
      toast.error(message);
    } finally {
      setProcessingTenantId(null);
    }
  };

  return (
    <section className="dashboard-shell space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.35em] text-slate-400">Paiements</p>
          <h1 className="mt-2 text-3xl font-semibold text-slate-900">Suivi des flux entrants.</h1>
          <p className="mt-2 text-sm text-slate-500">
            Controlez vos echeances ({upcomingPayments.length}) et declenchez un encaissement via Stripe Checkout.
          </p>
        </div>
        <LuBell className="h-7 w-7 text-slate-400" aria-hidden="true" />
      </div>





      <div className="space-y-4 text-sm">
        {isLoading ? (
          <div className="flex items-center justify-center rounded-3xl border border-sky-100 bg-sky-50/70 p-5 text-slate-500">
            <LuLoader className="mr-2 h-4 w-4 animate-spin" />
            Chargement des paiements...
          </div>
        ) : upcomingPayments.length ? (
          upcomingPayments.map((payment) => {
            const latestStatus =
              historyByTenant.get(payment.tenant.id) ||
              (payment.tenant.email && historyByTenant.get(payment.tenant.email.toLowerCase()));
              return (
                <article key={payment.id} className="rounded-3xl border border-sky-100 bg-sky-50 p-5 shadow-inner shadow-white">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-lg font-semibold text-slate-900">{payment.tenant.name}</p>
                      <p className="text-xs uppercase tracking-[0.35em] text-slate-400">
                        {payment.property?.name ?? "Lot non attribue"}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">{payment.status}</p>
                      <p className="text-xs text-slate-500">Facturation: {payment.billingMonths} mois</p>
                      {latestStatus ? (
                        <p
                          className={`text-xs font-semibold ${
                            latestStatus.paymentStatus === "paid" ? "text-emerald-600" : "text-amber-600"
                          }`}
                      >
                        {latestStatus.paymentStatus === "paid"
                          ? `Regle le ${latestStatus.paidAt ? latestStatus.paidAt.toLocaleDateString("fr-FR") : "..."}`
                          : "Paiement en attente"}
                      </p>
                    ) : null}
                  </div>
                  <p className="text-2xl font-semibold text-slate-900">{formatCurrency(payment.amount)}</p>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-2">
                    <LuCalendarDays className="h-4 w-4 text-slate-400" aria-hidden="true" />
                    Echeance {payment.dueDate.toLocaleDateString("fr-FR")}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handlePay(payment)}
                      disabled={processingTenantId === payment.id || !payment.amount}
                      className="btn btn-outline btn-sm border-sky-200 text-sky-600 hover:border-sky-300 hover:text-sky-800 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-400"
                    >
                      {processingTenantId === payment.id ? "En cours..." : "Notifier et enregistrer"}
                    </button>
                    <button className="btn btn-ghost btn-sm border border-sky-200 text-sky-600 hover:border-sky-300 hover:text-sky-800">
                      Consulter le dossier
                    </button>
                  </div>
                </div>
              </article>
            );
          })
        ) : (
          <p className="rounded-3xl border border-dashed border-slate-300 bg-white/80 p-6 text-sm text-slate-500">
            Aucun paiement a venir. Ajoutez un locataire ou affectez-le a un lot pour commencer le suivi.
          </p>
        )}
      </div>

      <div className="flex flex-col gap-4 rounded-3xl border border-sky-100 bg-white/85 p-5 text-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-slate-500">
          <LuHistory className="h-4 w-4" aria-hidden="true" />
          {paymentHistoryLoading
            ? "Chargement des encaissements Stripe..."
            : paymentHistory.length
                ? `${paymentHistory.length} encaissement(s) recents`
                : "Aucun encaissement recense"}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={refreshHistory}
            className="btn btn-ghost btn-sm inline-flex items-center gap-2 border border-sky-200 font-semibold text-slate-600 hover:border-sky-300 hover:text-sky-800 disabled:cursor-not-allowed disabled:text-slate-400"
            disabled={paymentHistoryLoading}
          >
            {paymentHistoryLoading ? (
              <LuLoader className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <LuRefreshCw className="h-4 w-4" aria-hidden="true" />
            )}
            Actualiser
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm inline-flex items-center gap-2 border border-sky-200 font-semibold text-sky-600 hover:border-sky-300 hover:text-sky-800"
            disabled={!paymentHistory.length}
          >
            <LuDownload className="h-4 w-4" aria-hidden="true" />
            Exporter le journal
          </button>
        </div>
      </div>

      {paymentHistory.length ? (
        <section className="space-y-3 rounded-3xl border border-sky-100 bg-white/95 p-6 text-sm shadow-xl shadow-sky-100/80">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.35em] text-slate-400">Historique rapide</p>
              <h2 className="text-xl font-semibold text-slate-900">Encaissements recents</h2>
            </div>
            <LuFileText className="h-5 w-5 text-slate-400" aria-hidden="true" />
          </div>
          <ul className="space-y-2">
            {paymentHistory.map((entry) => (
              <li key={entry.id} className="rounded-2xl border border-sky-100 bg-sky-50/70 px-4 py-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{entry.tenantName ?? entry.tenantEmail}</p>
                    <p className="text-xs text-slate-500">{entry.propertyName ?? "Lot non precise"}</p>
                    <p className="text-[0.65rem] uppercase text-slate-400">Cycle {entry.paymentMonths ?? 1} mois</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="text-sm font-semibold text-slate-900">
                      {typeof entry.amount === "number" ? formatCurrency(entry.amount) : "Montant inconnu"}
                    </p>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        entry.paymentStatus === "paid"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {entry.paymentStatus === "paid" ? "Paye" : "En attente"}
                    </span>
                  </div>
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  {entry.paymentStatus === "paid"
                    ? `Regle le ${entry.paidAt ? entry.paidAt.toLocaleString("fr-FR") : "?"}`
                    : `Cree le ${entry.createdAt.toLocaleString("fr-FR")}`}
                  {entry.receiptUrl ? (
                    <>
                      {" "}
                      <a
                        href={entry.receiptUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-semibold text-sky-600 underline"
                      >
                        Recu
                      </a>
                    </>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </section>
  );
}
