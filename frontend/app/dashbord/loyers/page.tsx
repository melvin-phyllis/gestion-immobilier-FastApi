"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { LuLoader, LuRefreshCw, LuSend } from "react-icons/lu";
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
    dueDate: string;
  }>;
};

type ReminderHistoryEntry = {
  id: string;
  ownerId: string;
  total: number;
  sent: number;
  failed: number;
  dueDate: string | null;
  createdAt: string | null;
  templatePreview?: string | null;
};

const DEFAULT_TEMPLATE =
  "Bonjour {{locataire}},\n\nCeci est un rappel pour votre loyer de {{montant}} concernant {{logement}}.\nMerci de régler avant le {{date}}.\n";

export default function DashboardLoyersAutomatises() {
  const [ownerId, setOwnerId] = useState<string | null>(null);
  const [reminderSummary, setReminderSummary] = useState<ReminderSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedTenantIds, setSelectedTenantIds] = useState<string[]>([]);
  const [messageTemplate, setMessageTemplate] = useState(DEFAULT_TEMPLATE);
  const [sending, setSending] = useState(false);
  const [sendResult, setSendResult] = useState<{ total: number; sent: number; failed: number } | null>(null);
  const [history, setHistory] = useState<ReminderHistoryEntry[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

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
        err instanceof Error ? err.message : "Impossible de récupérer les loyers automatisés pour l&rsquo;instant.";
      setError(friendly);
      toast.error(friendly);
    } finally {
      setLoading(false);
    }
  }, [ownerId]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  const fetchHistory = useCallback(async () => {
    if (!ownerId) return;
    const apiBase = process.env.NEXT_PUBLIC_API_URL ?? "";
    if (!apiBase) {
      return;
    }
    try {
      setHistoryLoading(true);
      setHistoryError(null);
      const response = await fetch(`${apiBase}/api/reminders/history?ownerId=${encodeURIComponent(ownerId)}&limit=20`);
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data?.message || "Impossible de récupérer l&rsquo;historique.");
      }
      const data = (await response.json()) as ReminderHistoryEntry[];
      setHistory(data);
    } catch (err) {
      const friendly = err instanceof Error ? err.message : "Impossible de récupérer l&rsquo;historique.";
      setHistoryError(friendly);
    } finally {
      setHistoryLoading(false);
    }
  }, [ownerId]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  useEffect(() => {
    if (reminderSummary?.reminders?.length) {
      setSelectedTenantIds(reminderSummary.reminders.map((reminder) => reminder.tenantId));
    } else {
      setSelectedTenantIds([]);
    }
  }, [reminderSummary]);

  const toggleSelection = useCallback((tenantId: string) => {
    setSelectedTenantIds((prev) => (prev.includes(tenantId) ? prev.filter((id) => id !== tenantId) : [...prev, tenantId]));
  }, []);

  const selectAll = useCallback(() => {
    if (!reminderSummary) return;
    setSelectedTenantIds(reminderSummary.reminders.map((reminder) => reminder.tenantId));
  }, [reminderSummary]);

  const clearSelection = useCallback(() => {
    setSelectedTenantIds([]);
  }, []);

  const selectedCount = selectedTenantIds.length;
  const totalReminders = reminderSummary?.reminders.length ?? 0;

  const selectionLabel = useMemo(() => {
    if (!totalReminders) return "Aucun locataire disponible";
    if (selectedCount === totalReminders) return "Tous les locataires sont sélectionnés";
    if (!selectedCount) return "Sélection vide";
    return `${selectedCount} locataire${selectedCount > 1 ? "s" : ""} sélectionné${selectedCount > 1 ? "s" : ""}`;
  }, [selectedCount, totalReminders]);

  const handleSendReminders = useCallback(async () => {
    if (!ownerId) {
      toast.error("Impossible d&rsquo;identifier le propriétaire connecté.");
      return;
    }
    if (!reminderSummary?.reminders.length) {
      toast.error("Aucun rappel n&rsquo;est disponible pour l&rsquo;instant.");
      return;
    }
    const tenantIdsToSend =
      selectedTenantIds.length > 0 ? selectedTenantIds : reminderSummary.reminders.map((reminder) => reminder.tenantId);
    if (!tenantIdsToSend.length) {
      toast.error("Sélectionnez au moins un locataire.");
      return;
    }
    const apiBase = process.env.NEXT_PUBLIC_API_URL ?? "";
    if (!apiBase) {
      toast.error("NEXT_PUBLIC_API_URL manquante pour envoyer les relances.");
      return;
    }
    try {
      setSending(true);
      setSendResult(null);
      const response = await fetch(`${apiBase}/api/reminders/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ownerId,
          tenantIds: tenantIdsToSend,
          message: messageTemplate,
        }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data?.message || "Impossible d&rsquo;envoyer les relances.");
      }
      const data = (await response.json()) as { total: number; sent: number; failed: number };
      setSendResult(data);
      if (data.failed > 0) {
        toast.warn(`Relance partielle : ${data.sent}/${data.total} emails envoyés.`);
      } else {
        toast.success(`Relance envoyée à ${data.sent} locataire${data.sent > 1 ? "s" : ""}.`);
      }
      fetchHistory();
    } catch (err) {
      const friendly = err instanceof Error ? err.message : "Impossible d&rsquo;envoyer les relances.";
      toast.error(friendly);
    } finally {
      setSending(false);
    }
  }, [fetchHistory, messageTemplate, ownerId, reminderSummary, selectedTenantIds]);

  return (
    <section className="dashboard-shell space-y-8">
      <header className="dashboard-card flex flex-wrap items-start justify-between gap-3">
        <div>
  <p className="text-xs uppercase tracking-[0.35em] text-slate-400">Messages de rappel</p>
  <h1 className="mt-2 text-3xl font-semibold text-slate-900">Centralisez vos relances locataires</h1>
  <p className="mt-2 text-sm text-slate-500">
    Personnalisez les messages et suivez les échéances pour vos locataires sans changer de page.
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

      <article className="dashboard-panel space-y-6">
        {reminderSummary ? (
          <>
            <div className="rounded-2xl border border-slate-100 bg-slate-50/70 px-4 py-3 text-sm text-slate-600">
              Prochain envoi prévu le{" "}
              <strong>{new Date(reminderSummary.reminderDate).toLocaleDateString("fr-FR")}</strong> pour l&rsquo;échéance du{" "}
              <strong>{new Date(reminderSummary.dueDate).toLocaleDateString("fr-FR")}</strong> (
              {reminderSummary.totalRecipients} destinataire{reminderSummary.totalRecipients > 1 ? "s" : ""}).
            </div>

            <div className="grid gap-4 lg:grid-cols-[1fr,360px]">
              <section className="rounded-2xl border border-slate-100 bg-white/80 px-4 py-4 shadow-sm">
                <header className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs uppercase tracking-[0.35em] text-slate-400">Sélection</p>
                    <p className="text-sm text-slate-600">{selectionLabel}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={selectAll}
                      className="btn btn-ghost btn-xs border border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900"
                      disabled={!totalReminders}
                    >
                      Tout sélectionner
                    </button>
                    <button
                      type="button"
                      onClick={clearSelection}
                      className="btn btn-ghost btn-xs border border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900"
                      disabled={!selectedCount}
                    >
                      Effacer
                    </button>
                  </div>
                </header>
                <div className="mt-4 flex flex-col gap-3">
                  <label className="text-xs uppercase tracking-[0.35em] text-slate-400">Message</label>
                  <textarea
                    className="min-h-[150px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-sky-300 focus:ring-2 focus:ring-sky-100"
                    value={messageTemplate}
                    onChange={(event) => setMessageTemplate(event.target.value)}
                  />
                  <p className="text-xs text-slate-500">
                    Variables disponibles : <code className="font-mono">{"{{locataire}}"}</code>,{" "}
                    <code className="font-mono">{"{{montant}}"}</code>, <code className="font-mono">{"{{logement}}"}</code> et{" "}
                    <code className="font-mono">{"{{date}}"}</code>.
                  </p>
                  {sendResult && (
                    <div
                      className={`rounded-xl px-3 py-2 text-xs ${
                        sendResult.failed
                          ? "border border-amber-200 bg-amber-50 text-amber-700"
                          : "border border-emerald-200 bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {sendResult.failed
                        ? `Relance partielle : ${sendResult.sent}/${sendResult.total} envoyés`
                        : `Relance envoyée à ${sendResult.sent}/${sendResult.total} locataires`}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={handleSendReminders}
                    disabled={sending || !selectedCount}
                    className="btn btn-primary inline-flex items-center justify-center gap-2"
                  >
                    {sending ? <LuLoader className="h-4 w-4 animate-spin" /> : <LuSend className="h-4 w-4" />}
                    Envoyer la relance
                  </button>
                </div>
              </section>
              <section className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-4 text-sm text-slate-600">
                <p className="text-xs uppercase tracking-[0.35em] text-slate-400">Conseil</p>
                <p className="mt-2">
                  Personnalisez votre message et sélectionnez uniquement les locataires concernés. Chaque envoi passe par EmailJS ;
                  assurez-vous que vos gabarits sont prêts avant de lancer une campagne.
                </p>
              </section>
            </div>

            {reminderSummary.reminders.length ? (
              <div className="overflow-x-auto rounded-2xl border border-slate-100">
                <table className="min-w-full border-collapse text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-[0.35em] text-slate-400">
                    <tr>
                      <th className="border-b border-slate-100 px-3 py-2 text-left">
                        <input
                          type="checkbox"
                          className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-200"
                          onChange={(event) => (event.target.checked ? selectAll() : clearSelection())}
                          checked={selectedCount > 0 && selectedCount === totalReminders}
                          ref={(element) => {
                            if (element) {
                              element.indeterminate = selectedCount > 0 && selectedCount < totalReminders;
                            }
                          }}
                        />
                      </th>
                      <th className="border-b border-slate-100 px-3 py-2 text-left">Locataire</th>
                      <th className="border-b border-slate-100 px-3 py-2 text-left">Logement</th>
                      <th className="border-b border-slate-100 px-3 py-2 text-left">Échéance</th>
                      <th className="border-b border-slate-100 px-3 py-2 text-right">Montant</th>
                      <th className="border-b border-slate-100 px-3 py-2 text-center">Cycle</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reminderSummary.reminders.map((reminder) => (
                      <tr key={reminder.tenantId} className="border-b border-slate-50 text-slate-600">
                        <td className="px-3 py-2">
                          <input
                            type="checkbox"
                            className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-200"
                            checked={selectedTenantIds.includes(reminder.tenantId)}
                            onChange={() => toggleSelection(reminder.tenantId)}
                          />
                        </td>
                        <td className="px-3 py-2 font-semibold text-slate-900">{reminder.tenantName}</td>
                        <td className="px-3 py-2">{reminder.propertyName}</td>
                        <td className="px-3 py-2">
                          {reminder.dueDate ? new Date(reminder.dueDate).toLocaleDateString("fr-FR") : "N/A"}
                        </td>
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
                Aucun rappel programmé pour l&rsquo;instant.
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

      <article className="dashboard-panel space-y-4">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-slate-400">Historique</p>
            <h2 className="text-xl font-semibold text-slate-900">Relances envoyées</h2>
            <p className="text-sm text-slate-500">Les 20 dernières campagnes manuelles ou automatiques.</p>
          </div>
          <button
            type="button"
            onClick={fetchHistory}
            className="btn btn-ghost btn-xs inline-flex items-center gap-2 border border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900"
            disabled={historyLoading}
          >
            {historyLoading ? <LuLoader className="h-4 w-4 animate-spin" /> : <LuRefreshCw className="h-4 w-4" />}
            Actualiser
          </button>
        </header>
        {historyLoading ? (
          <div className="flex items-center justify-center rounded-2xl border border-sky-100 bg-sky-50/70 px-4 py-4 text-sm text-slate-500">
            <LuLoader className="mr-2 h-4 w-4 animate-spin" />
            Chargement de l&rsquo;historique...
          </div>
        ) : historyError ? (
          <p className="rounded-2xl border border-rose-100 bg-rose-50/80 px-4 py-3 text-sm text-rose-600">{historyError}</p>
        ) : history.length ? (
          <ul className="space-y-3">
            {history.map((entry) => {
              const createdDate = entry.createdAt ? new Date(entry.createdAt) : null;
              const dueDate = entry.dueDate ? new Date(entry.dueDate) : null;
              return (
                <li key={entry.id} className="rounded-2xl border border-slate-100 bg-white/80 px-4 py-3 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-900">
                        Relance du {createdDate ? createdDate.toLocaleDateString("fr-FR") : "date inconnue"}
                      </p>
                      <p className="text-xs uppercase tracking-[0.35em] text-slate-400">
                        Échéance {dueDate ? dueDate.toLocaleDateString("fr-FR") : "N/A"}
                      </p>
                    </div>
                    <div className="flex items-center gap-4 text-xs uppercase tracking-[0.2em]">
                      <span className="text-emerald-600">+{entry.sent}</span>
                      {entry.failed > 0 && <span className="text-rose-600">-{entry.failed}</span>}
                    </div>
                  </div>
                  <p className="mt-2 text-sm text-slate-500">
                    {entry.templatePreview ? `${entry.templatePreview.slice(0, 160)}${entry.templatePreview.length > 160 ? "..." : ""}` : "Modèle non communiqué."}
                  </p>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="rounded-2xl border border-dashed border-slate-200 bg-white/70 px-4 py-6 text-center text-sm text-slate-400">
            Aucune relance envoyée pour le moment.
          </p>
        )}
      </article>
    </section>
  );
}
