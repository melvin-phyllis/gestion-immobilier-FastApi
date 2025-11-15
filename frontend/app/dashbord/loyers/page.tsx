"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { LuLoader, LuMail, LuRefreshCw, LuSearch, LuSend } from "react-icons/lu";
import { toast } from "react-toastify";
import { authStorage } from "../../../lib/auth-client";
import { sendCustomEmail } from "../../../lib/email";
import { useGestionStore, type Property, type Tenant } from "../GestionStore";

type MessageHistoryEntry = {
  id: string;
  tenantId: string;
  tenantName: string;
  tenantEmail?: string;
  ownerId: string;
  subject?: string;
  body?: string;
  channel?: string;
  sentAt?: string;
};

const DEFAULT_SUBJECT = "Message important";
const DEFAULT_BODY =
  "Bonjour {{prenom}},\n\nLe plombier passera demain à 8h pour vérifier l'installation. Merci de confirmer votre disponibilité.\n";

const formatDate = (value?: string | null) => {
  if (!value) return "Date inconnue";
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? "Date inconnue" : date.toLocaleString("fr-FR");
};

const applyTemplate = (template: string, tenant: Tenant, property?: Property) => {
  if (!template) return "";
  const firstName = tenant.name?.split(" ")[0] || tenant.name;
  const replacements: Record<string, string> = {
    nom: tenant.name,
    name: tenant.name,
    prenom: firstName,
    first: firstName,
    email: tenant.email,
    logement: property?.name || "",
    property: property?.name || "",
    adresse: property?.address || "",
  };
  return template.replace(/\{\{\s*(nom|name|prenom|first|email|logement|property|adresse)\s*\}\}/gi, (_match, token) => {
    const key = token.toLowerCase();
    return replacements[key] ?? "";
  });
};

export default function DashboardMessages() {
  const [ownerId, setOwnerId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [subject, setSubject] = useState(DEFAULT_SUBJECT);
  const [messageBody, setMessageBody] = useState(DEFAULT_BODY);
  const [selectedTenantIds, setSelectedTenantIds] = useState<string[]>([]);
  const [initializedSelection, setInitializedSelection] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendResult, setSendResult] = useState<{ total: number; sent: number; failed: number } | null>(null);
  const [history, setHistory] = useState<MessageHistoryEntry[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  const tenants = useGestionStore((state) => state.tenants);
  const properties = useGestionStore((state) => state.properties);
  const loadTenants = useGestionStore((state) => state.loadTenants);
  const loadProperties = useGestionStore((state) => state.loadProperties);
  const loadingTenants = useGestionStore((state) => state.loadingTenants);
  const loadingProperties = useGestionStore((state) => state.loadingProperties);
  const tenantError = useGestionStore((state) => state.tenantError);
  const propertyError = useGestionStore((state) => state.propertyError);

  useEffect(() => {
    let cancelled = false;
    const init = async () => {
      const user = authStorage.getUser();
      if (!cancelled) {
        setOwnerId(user?.id ?? null);
      }
      try {
        await loadTenants();
      } catch {
        /* error already handled via store */
      }
      try {
        await loadProperties();
      } catch {
        /* error already handled via store */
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

  const propertyDictionary = useMemo(() => {
    return properties.reduce<Record<string, Property>>((acc, property) => {
      acc[property.id] = property;
      return acc;
    }, {});
  }, [properties]);

  const ownedTenants = useMemo(() => {
    if (!ownerId) return tenants;
    return tenants.filter((tenant) => tenant.ownerId === ownerId);
  }, [ownerId, tenants]);

  const visibleTenants = useMemo(() => {
    if (!searchTerm.trim()) return ownedTenants;
    const query = searchTerm.trim().toLowerCase();
    return ownedTenants.filter((tenant) => {
      const property = tenant.propertyId ? propertyDictionary[tenant.propertyId] : undefined;
      return (
        tenant.name.toLowerCase().includes(query) ||
        tenant.email.toLowerCase().includes(query) ||
        tenant.phone.toLowerCase().includes(query) ||
        (property?.name.toLowerCase() ?? "").includes(query)
      );
    });
  }, [ownedTenants, propertyDictionary, searchTerm]);

  useEffect(() => {
    setSelectedTenantIds((prev) => prev.filter((id) => ownedTenants.some((tenant) => tenant.id === id)));
  }, [ownedTenants]);

  useEffect(() => {
    if (!initializedSelection && ownedTenants.length) {
      setSelectedTenantIds(ownedTenants.map((tenant) => tenant.id));
      setInitializedSelection(true);
    }
    if (!ownedTenants.length) {
      setSelectedTenantIds([]);
    }
  }, [initializedSelection, ownedTenants]);

  const selectedTenants = useMemo(() => {
    return ownedTenants.filter((tenant) => selectedTenantIds.includes(tenant.id));
  }, [ownedTenants, selectedTenantIds]);

  const selectedCount = selectedTenants.length;
  const allVisibleSelected = visibleTenants.length > 0 && visibleTenants.every((tenant) => selectedTenantIds.includes(tenant.id));

  const selectionLabel = useMemo(() => {
    if (!visibleTenants.length) {
      return ownerId ? "Aucun locataire pour ce propriétaire" : "Connectez-vous pour commencer";
    }
    if (!selectedCount) {
      return "Sélection vide";
    }
    if (selectedCount === ownedTenants.length) {
      return "Tous les locataires sont sélectionnés";
    }
    return `${selectedCount} destinataire${selectedCount > 1 ? "s" : ""} sélectionné${selectedCount > 1 ? "s" : ""}`;
  }, [ownerId, ownedTenants.length, selectedCount, visibleTenants.length]);

  const toggleSelection = useCallback((tenantId: string) => {
    setSelectedTenantIds((prev) => (prev.includes(tenantId) ? prev.filter((id) => id !== tenantId) : [...prev, tenantId]));
  }, []);

  const selectAll = useCallback(() => {
    setSelectedTenantIds(ownedTenants.map((tenant) => tenant.id));
  }, [ownedTenants]);

  const selectVisible = useCallback(() => {
    setSelectedTenantIds((prev) => {
      const visibleIds = visibleTenants.map((tenant) => tenant.id);
      const merged = new Set([...prev, ...visibleIds]);
      return Array.from(merged);
    });
  }, [visibleTenants]);

  const clearSelection = useCallback(() => {
    setSelectedTenantIds([]);
  }, []);

  const fetchHistory = useCallback(async () => {
    if (!ownerId) return;
    const apiBase = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");
    if (!apiBase) return;
    try {
      setHistoryLoading(true);
      setHistoryError(null);
      const response = await fetch(`${apiBase}/api/messages?ownerId=${encodeURIComponent(ownerId)}&limit=20`);
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data?.message || "Impossible de récupérer l'historique des messages.");
      }
      const payload = (await response.json()) as MessageHistoryEntry[];
      setHistory(payload);
    } catch (error) {
      setHistoryError(error instanceof Error ? error.message : "Historique indisponible.");
    } finally {
      setHistoryLoading(false);
    }
  }, [ownerId]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handleRefreshData = useCallback(async () => {
    try {
      await Promise.all([loadTenants(true), loadProperties(true)]);
      toast.success("Liste des locataires actualisée.");
    } catch {
      /* notifications déjà affichées */
    }
  }, [loadProperties, loadTenants]);

  const handleSendMessages = useCallback(async () => {
    if (!ownerId) {
      toast.error("Impossible d'identifier le propriétaire connecté.");
      return;
    }
    if (!selectedCount) {
      toast.error("Sélectionnez au moins un locataire.");
      return;
    }
    if (!subject.trim() || !messageBody.trim()) {
      toast.error("Sujet et message sont requis.");
      return;
    }
    const apiBase = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");
    setSending(true);
    setSendResult(null);
    let sent = 0;
    for (const tenant of selectedTenants) {
      if (!tenant.email) {
        continue;
      }
      const property = tenant.propertyId ? propertyDictionary[tenant.propertyId] : undefined;
      const personalizedSubject = applyTemplate(subject, tenant, property) || subject;
      const personalizedBody = applyTemplate(messageBody, tenant, property) || messageBody;
      try {
        await sendCustomEmail({
          toEmail: tenant.email,
          toName: tenant.name,
          subject: personalizedSubject,
          body: personalizedBody,
          propertyName: property?.name,
          dashboardLink: process.env.NEXT_PUBLIC_APP_URL,
          logoUrl: process.env.NEXT_PUBLIC_EMAIL_LOGO_URL,
          tenantEmail: tenant.email,
        });
        if (apiBase) {
          await fetch(`${apiBase}/api/messages`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              tenantId: tenant.id,
              tenantName: tenant.name,
              channel: "email",
              subject: personalizedSubject,
              body: personalizedBody,
              ownerId,
            }),
          }).catch(() => null);
        }
        sent += 1;
      } catch (error) {
        console.error("[Messages] Envoi impossible pour", tenant.id, error);
      }
    }
    const result = { total: selectedCount, sent, failed: selectedCount - sent };
    setSendResult(result);
    if (result.failed) {
      toast.warn(`Message partiel : ${result.sent}/${result.total} envoyés.`);
    } else {
      toast.success(`Message envoyé à ${result.sent} locataire${result.sent > 1 ? "s" : ""}.`);
    }
    setSending(false);
    fetchHistory();
  }, [fetchHistory, messageBody, ownerId, propertyDictionary, selectedCount, selectedTenants, subject]);

  const isLoadingData = loadingTenants || loadingProperties;
  const previewNames = selectedTenants.slice(0, 3).map((tenant) => tenant.name);
  const extraRecipients = Math.max(0, selectedCount - previewNames.length);

  return (
    <section className="dashboard-shell space-y-8">
      <header className="dashboard-card flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.35em] text-slate-400">Envoi de messages</p>
          <h1 className="mt-2 text-3xl font-semibold text-slate-900">Prévenez vos locataires en un clic</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-500">
            Utilisez ce module pour transmettre des informations ponctuelles (ex. passage d’un technicien, visite, suivi de
            dossier). Sélectionnez vos destinataires puis personnalisez le message.
          </p>
        </div>
        <button
          type="button"
          onClick={handleRefreshData}
          className="btn btn-ghost btn-sm inline-flex items-center gap-2 border border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900"
          disabled={isLoadingData}
        >
          {isLoadingData ? <LuLoader className="h-4 w-4 animate-spin" /> : <LuRefreshCw className="h-4 w-4" />}
          Actualiser la liste
        </button>
      </header>

      <article className="dashboard-panel grid gap-4 lg:grid-cols-[1fr,0.9fr]">
        <section className="rounded-2xl border border-slate-100 bg-white/80 px-5 py-5 shadow-sm">
          <header className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs uppercase tracking-[0.35em] text-slate-400">Message</p>
              <p className="text-sm text-slate-500">{selectionLabel}</p>
            </div>
            {selectedCount > 0 && (
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1 text-xs text-emerald-700">
                <LuMail className="h-3.5 w-3.5" />
                {previewNames.join(", ")}
                {extraRecipients > 0 ? ` +${extraRecipients}` : ""}
              </span>
            )}
          </header>
          <div className="mt-4 space-y-4">
            <label className="text-xs uppercase tracking-[0.35em] text-slate-400">Sujet</label>
            <input
              type="text"
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-300 focus:ring-2 focus:ring-sky-100"
            />
            <label className="text-xs uppercase tracking-[0.35em] text-slate-400">Message</label>
            <textarea
              value={messageBody}
              onChange={(event) => setMessageBody(event.target.value)}
              className="min-h-[180px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-300 focus:ring-2 focus:ring-sky-100"
            />
            <p className="text-xs text-slate-500">
              Variables disponibles :{" "}
              <code className="font-mono text-xs">{"{{prenom}}"}</code>,{" "}
              <code className="font-mono text-xs">{"{{nom}}"}</code>,{" "}
              <code className="font-mono text-xs">{"{{logement}}"}</code>,{" "}
              <code className="font-mono text-xs">{"{{adresse}}"}</code>.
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
                  ? `Message partiel : ${sendResult.sent}/${sendResult.total} envoyés`
                  : `Message envoyé à ${sendResult.sent} destinataire${sendResult.sent > 1 ? "s" : ""}`}
              </div>
            )}
            <button
              type="button"
              onClick={handleSendMessages}
              disabled={sending || !selectedCount || !subject.trim() || !messageBody.trim()}
              className="btn btn-primary inline-flex w-full items-center justify-center gap-2"
            >
              {sending ? <LuLoader className="h-4 w-4 animate-spin" /> : <LuSend className="h-4 w-4" />}
              Envoyer le message
            </button>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-100 bg-slate-50/70 px-5 py-5 text-sm text-slate-600">
          <header className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs uppercase tracking-[0.35em] text-slate-400">Destinataires</p>
              <p className="text-sm text-slate-500">{visibleTenants.length} locataire(s) affiché(s)</p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={selectVisible}
                className="btn btn-ghost btn-xs border border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900"
                disabled={!visibleTenants.length}
              >
                Sélectionner la vue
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
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
            <LuSearch className="h-4 w-4 text-slate-400" />
            <input
              type="search"
              placeholder="Filtrer par nom, email ou logement"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              className="flex-1 text-sm text-slate-800 outline-none"
            />
          </div>
          <div className="mt-4 max-h-[360px] space-y-3 overflow-y-auto pr-2">
            {visibleTenants.length ? (
              visibleTenants.map((tenant) => {
                const property = tenant.propertyId ? propertyDictionary[tenant.propertyId] : undefined;
                return (
                  <label
                    key={tenant.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-2xl border px-4 py-3 ${
                      selectedTenantIds.includes(tenant.id)
                        ? "border-sky-200 bg-white shadow-sm"
                        : "border-slate-200 bg-white/70"
                    }`}
                  >
                    <input
                      type="checkbox"
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-200"
                      checked={selectedTenantIds.includes(tenant.id)}
                      onChange={() => toggleSelection(tenant.id)}
                    />
                    <div className="flex-1">
                      <p className="font-semibold text-slate-900">{tenant.name}</p>
                      <p className="text-xs text-slate-500">{tenant.email}</p>
                      <p className="text-xs text-slate-400">{property ? property.name : "Aucun logement lié"}</p>
                    </div>
                  </label>
                );
              })
            ) : (
              <p className="rounded-2xl border border-dashed border-slate-200 bg-white/70 px-4 py-6 text-center text-xs text-slate-500">
                Aucun locataire correspondant à votre recherche.
              </p>
            )}
          </div>
          {visibleTenants.length > 0 && (
            <button
              type="button"
              onClick={allVisibleSelected ? clearSelection : selectAll}
              className="mt-4 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-slate-300 hover:text-slate-900"
            >
              {allVisibleSelected ? "Tout décocher" : "Sélectionner tout le portefeuille"}
            </button>
          )}
        </section>
      </article>

      <article className="dashboard-panel space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-slate-400">Historique</p>
            <h2 className="text-xl font-semibold text-slate-900">Messages récents</h2>
            <p className="text-sm text-slate-500">Les 20 derniers envois (manuels).</p>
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
            {history.map((entry) => (
              <li key={entry.id} className="rounded-2xl border border-slate-100 bg-white/80 px-4 py-3 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-slate-900">{entry.subject || "Message sans sujet"}</p>
                    <p className="text-sm text-slate-500">
                      {entry.tenantName} • {entry.tenantEmail || "email inconnu"}
                    </p>
                  </div>
                  <p className="text-xs uppercase tracking-[0.35em] text-slate-400">{formatDate(entry.sentAt)}</p>
                </div>
                {entry.body && (
                  <p className="mt-2 line-clamp-3 text-sm text-slate-500 whitespace-pre-line">{entry.body}</p>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-2xl border border-dashed border-slate-200 bg-white/70 px-4 py-6 text-center text-sm text-slate-400">
            Aucun message envoyé pour l&rsquo;instant.
          </p>
        )}
      </article>
    </section>
  );
}
