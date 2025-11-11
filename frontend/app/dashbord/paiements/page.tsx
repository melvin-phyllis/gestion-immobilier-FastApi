'use client';

import { useEffect, useMemo, useState } from "react";
import { LuBell, LuCalendarDays, LuDownload, LuFileText, LuHistory, LuLoader } from "react-icons/lu";
import { toast } from "react-toastify";
import { authStorage } from "../../../lib/auth-client";
import { sendPaymentEmail } from "../../../lib/email";
import { useGestionStore, type Property, type Tenant } from "../GestionStore";

type PaymentDraft = {
  id: string;
  tenant: Tenant;
  property?: Property;
  amount: number;
  dueDate: Date;
  status: string;
};

type PaymentHistoryEntry = {
  id: string;
  tenantName: string;
  propertyName: string;
  amount: number;
  paidAt: Date;
  transactionId?: string;
};

const currencyFormatter = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
});

const formatCurrency = (value: number) => currencyFormatter.format(value);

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
  const [paymentHistory] = useState<PaymentHistoryEntry[]>([]);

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
      const dueDate = new Date(today);
      dueDate.setDate(dueDate.getDate() + ((index % 5) + 1));
      return {
        id: tenant.id,
        tenant,
        property,
        amount: baseAmount,
        dueDate,
        status: labelByStatus[tenant.status] || "A suivre",
      };
    });
  }, [ownedTenants, propertyDictionary]);

  const isLoading = loadingTenants || loadingProperties;

  const handlePay = async (payment: PaymentDraft) => {
    if (!payment.amount) {
      toast.error("Montant invalide pour ce locataire.");
      return;
    }
    try {
      setProcessingTenantId(payment.id);
      const apiBase = process.env.NEXT_PUBLIC_API_URL ?? "";
      const response = await fetch(`${apiBase}/api/payments/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: payment.amount,
          tenantName: payment.tenant.name,
          tenantEmail: payment.tenant.email,
          propertyName: payment.property?.name,
          successUrl: `${window.location.origin}/dashbord/paiements?status=success`,
          cancelUrl: `${window.location.origin}/dashbord/paiements?status=cancel`,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data?.url) {
        throw new Error(data?.message || "Impossible de creer la session Stripe.");
      }
      if (!payment.tenant.email) {
        throw new Error("Ce locataire ne dispose pas d adresse email.");
      }
      await sendPaymentEmail({
        toEmail: payment.tenant.email,
        toName: payment.tenant.name,
        propertyName: payment.property?.name,
        amount: formatCurrency(payment.amount),
        dueDate: payment.dueDate.toLocaleDateString("fr-FR"),
        paymentUrl: data.url,
      });
      toast.success(`Lien de paiement envoye a ${payment.tenant.name}.`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Impossible d initialiser Stripe.";
      toast.error(message);
    } finally {
      setProcessingTenantId(null);
    }
  };

  return (
    <section className="space-y-8 rounded-[2.5rem] border border-sky-100 bg-white/90 p-6 shadow-xl shadow-sky-100/80 sm:p-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.35em] text-slate-400">Paiements</p>
          <h1 className="mt-2 text-3xl font-semibold text-slate-900">Suivi des flux entrants.</h1>
          <p className="mt-2 text-sm text-slate-500">
            Controlez vos echeances ({upcomingPayments.length}) et declenchez un encaissement via Kkiapay.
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
          upcomingPayments.map((payment) => (
            <article key={payment.id} className="rounded-3xl border border-sky-100 bg-sky-50 p-5 shadow-inner shadow-white">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-lg font-semibold text-slate-900">{payment.tenant.name}</p>
                  <p className="text-xs uppercase tracking-[0.35em] text-slate-400">
                    {payment.property?.name ?? "Lot non attribue"}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">{payment.status}</p>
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
          ))
        ) : (
          <p className="rounded-3xl border border-dashed border-slate-300 bg-white/80 p-6 text-sm text-slate-500">
            Aucun paiement a venir. Ajoutez un locataire ou affectez-le a un lot pour commencer le suivi.
          </p>
        )}
      </div>

      <div className="flex flex-col gap-4 rounded-3xl border border-sky-100 bg-white/80 p-5 text-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-slate-500">
          <LuHistory className="h-4 w-4" aria-hidden="true" />
          {paymentHistory.length ? `${paymentHistory.length} encaissement(s) recents` : "Aucun encaissement recense"}
        </div>
        <button
          type="button"
          className="btn btn-outline btn-sm inline-flex items-center gap-2 border border-sky-200 font-semibold text-sky-600 hover:border-sky-300 hover:text-sky-800"
          disabled={!paymentHistory.length}
        >
          <LuDownload className="h-4 w-4" aria-hidden="true" />
          Exporter le journal
        </button>
      </div>

      {paymentHistory.length ? (
        <section className="space-y-3 rounded-3xl border border-sky-100 bg-white/90 p-6 text-sm shadow-xl shadow-sky-100/80">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.35em] text-slate-400">Historique rapide</p>
              <h2 className="text-xl font-semibold text-slate-900">Encaissements recent</h2>
            </div>
            <LuFileText className="h-5 w-5 text-slate-400" aria-hidden="true" />
          </div>
          <ul className="space-y-2">
            {paymentHistory.map((entry) => (
              <li key={entry.id} className="rounded-2xl border border-sky-100 bg-sky-50/70 px-4 py-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{entry.tenantName}</p>
                    <p className="text-xs text-slate-500">{entry.propertyName}</p>
                  </div>
                  <p className="text-sm font-semibold text-slate-900">{formatCurrency(entry.amount)}</p>
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  Le {entry.paidAt.toLocaleString("fr-FR")} {entry.transactionId ? `• Ref ${entry.transactionId}` : ""}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </section>
  );
}
