"use client";

import { useCallback, useEffect, useState } from "react";
import { LuLoader, LuRefreshCw } from "react-icons/lu";
import { toast } from "react-toastify";
import { authStorage } from "../../../lib/auth-client";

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

export default function DashboardLoyersAutomatises() {
  const [ownerId, setOwnerId] = useState<string | null>(null);
  const [reminderSummary, setReminderSummary] = useState<ReminderSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const user = authStorage.getUser();
    setOwnerId(user?.id ?? null);
  }, []);

  const fetchSummary = useCallback(async () => {
    if (!ownerId) return;
    const apiBase = process.env.NEXT_PUBLIC_API_URL ?? "";
    if (!apiBase) {
      toast.error("NEXT_PUBLIC_API_URL manquante pour récupérer les loyers automatisés.");
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const response = await fetch(`${apiBase}/api/reminders/upcoming?ownerId=${encodeURIComponent(ownerId)}`);
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data?.message || "Impossible de récupérer les loyers automatisés.");
      }
      const data = (await response.json()) as ReminderSummary;
      setReminderSummary(data);
    } catch (err) {
      const friendly =
        err instanceof Error ? err.message : "Impossible de récupérer les loyers automatisés pour l'instant.";
      setError(friendly);
      toast.error(friendly);
    } finally {
      setLoading(false);
    }
  }, [ownerId]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  return (
    <section className="dashboard-shell space-y-8">
      <header className="dashboard-card flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.35em] text-slate-400">Loyers automatisés</p>
          <h1 className="mt-2 text-3xl font-semibold text-slate-900">Synthèse des rappels programmés</h1>
          <p className="mt-2 text-sm text-slate-500">
            Consultez la prochaine vague de rappels et les locataires concernés. Les montants affichés correspondent aux
            loyers anticipés.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchSummary}
          className="btn btn-ghost btn-sm inline-flex items-center gap-2 border border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-800"
          disabled={loading}
        >
          {loading ? <LuLoader className="h-4 w-4 animate-spin" /> : <LuRefreshCw className="h-4 w-4" />}
          Actualiser
        </button>
      </header>

      <article className="dashboard-panel space-y-4">
        {reminderSummary ? (
          <>
            <div className="rounded-2xl border border-slate-100 bg-slate-50/70 px-4 py-3 text-sm text-slate-600">
              Prochain envoi prévu le{" "}
              <strong>{new Date(reminderSummary.reminderDate).toLocaleDateString("fr-FR")}</strong> pour l’échéance du{" "}
              <strong>{new Date(reminderSummary.dueDate).toLocaleDateString("fr-FR")}</strong> (
              {reminderSummary.totalRecipients} destinataire{reminderSummary.totalRecipients > 1 ? "s" : ""}).
            </div>
            {reminderSummary.reminders.length ? (
              <div className="overflow-x-auto rounded-2xl border border-slate-100">
                <table className="min-w-full border-collapse text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-[0.35em] text-slate-400">
                    <tr>
                      <th className="border-b border-slate-100 px-3 py-2 text-left">Locataire</th>
                      <th className="border-b border-slate-100 px-3 py-2 text-left">Logement</th>
                      <th className="border-b border-slate-100 px-3 py-2 text-right">Montant</th>
                      <th className="border-b border-slate-100 px-3 py-2 text-center">Cycle</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reminderSummary.reminders.map((reminder) => (
                      <tr key={reminder.tenantId} className="border-b border-slate-50 text-slate-600">
                        <td className="px-3 py-2 font-semibold text-slate-900">{reminder.tenantName}</td>
                        <td className="px-3 py-2">{reminder.propertyName}</td>
                        <td className="px-3 py-2 text-right font-semibold text-slate-900">{reminder.amountFormatted}</td>
                        <td className="px-3 py-2 text-center text-xs uppercase tracking-[0.25em]">
                          {reminder.paymentMonths} mois
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="rounded-2xl border border-dashed border-slate-200 bg-white/70 px-4 py-6 text-center text-sm text-slate-400">
                Aucun rappel programmé pour l’instant.
              </p>
            )}
          </>
        ) : loading ? (
          <div className="flex items-center justify-center rounded-2xl border border-sky-100 bg-sky-50/70 px-4 py-6 text-sm text-slate-500">
            <LuLoader className="mr-2 h-4 w-4 animate-spin" />
            Chargement des loyers automatisés...
          </div>
        ) : error ? (
          <p className="rounded-2xl border border-rose-100 bg-rose-50/80 px-4 py-3 text-sm text-rose-600">{error}</p>
        ) : null}
      </article>
    </section>
  );
}
