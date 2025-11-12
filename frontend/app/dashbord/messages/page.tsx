'use client';

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { authStorage } from "../../../lib/auth-client";
import { sendCustomEmail } from "../../../lib/email";
import { useGestionStore, type Property, type Tenant } from "../GestionStore";

type Template = {
  id: string;
  label: string;
  subject: string;
  body: string;
};

type MessageContext = {
  propertyName: string;
  amountDue: string;
  dueDate: string;
};

const templates: Template[] = [
  {
    id: "welcome",
    label: "Bienvenue locataire",
    subject: "Bienvenue dans votre logement {propertyName}",
    body:
      "Bonjour {tenantName},\n\nVotre installation dans {propertyName} est finalisee. Votre prochain loyer est de {amountDue} le {dueDate}.",
  },
  {
    id: "late-payment",
    label: "Relance paiement",
    subject: "Relance pour votre echeance du {dueDate}",
    body:
      "Bonjour {tenantName},\n\nNous constatons qu il manque le reglement de {amountDue}. Merci de proceder au paiement.",
  },
];

type HistoryEntry = {
  id: string;
  tenantName: string;
  channel: string;
  subject: string;
  body: string;
  sentAt: Date;
};

const currencyFormatter = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
});

const buildMessage = (template: Template, tenant: Tenant, context: MessageContext) => {
  const replacements: Record<string, string> = {
    tenantName: tenant.name,
    propertyName: context.propertyName,
    amountDue: context.amountDue,
    dueDate: context.dueDate,
  };
  const apply = (content: string) =>
    Object.entries(replacements).reduce((acc, [token, value]) => acc.replaceAll(`{${token}}`, value), content);
  return {
    subject: apply(template.subject),
    body: apply(template.body),
  };
};

const buildContext = (tenant: Tenant, property?: Property): MessageContext => {
  const amountDue =
    property && property.rent ? currencyFormatter.format(property.rent) : currencyFormatter.format(0);
  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + 5);
  return {
    propertyName: property?.name ?? "votre logement",
    amountDue,
    dueDate: dueDate.toLocaleDateString("fr-FR"),
  };
};

export default function DashboardMessages() {
  const tenants = useGestionStore((state) => state.tenants);
  const properties = useGestionStore((state) => state.properties);
  const loadTenants = useGestionStore((state) => state.loadTenants);
  const loadProperties = useGestionStore((state) => state.loadProperties);
  const tenantError = useGestionStore((state) => state.tenantError);
  const propertyError = useGestionStore((state) => state.propertyError);
  const loadingTenants = useGestionStore((state) => state.loadingTenants);

  const [ownerId, setOwnerId] = useState<string | null>(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(templates[0].id);
  const [selectedTenantId, setSelectedTenantId] = useState<string | null>(null);
  const [channel, setChannel] = useState("email");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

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
        /* handled by error toast */
      }
      try {
        await loadProperties();
      } catch {
        /* handled by error toast */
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

  const ownedTenants = useMemo(() => {
    if (!ownerId) return tenants;
    return tenants.filter((tenant) => tenant.ownerId === ownerId);
  }, [ownerId, tenants]);

  const ownedProperties = useMemo(() => {
    if (!ownerId) return properties;
    return properties.filter((property) => property.ownerId === ownerId);
  }, [ownerId, properties]);

  const propertyDictionary = useMemo(() => {
    return ownedProperties.reduce<Record<string, Property>>((acc, property) => {
      acc[property.id] = property;
      return acc;
    }, {});
  }, [ownedProperties]);

  const selectedTenant = ownedTenants.find((tenant) => tenant.id === selectedTenantId) ?? null;

  const hydrateMessage = useCallback(
    (templateId: string, tenant: Tenant | null) => {
      if (!tenant) {
        setSubject("");
        setBody("");
        return;
      }
      const template = templates.find((item) => item.id === templateId);
      if (!template) return;
      const context = buildContext(tenant, tenant.propertyId ? propertyDictionary[tenant.propertyId] : undefined);
      const hydrated = buildMessage(template, tenant, context);
      setSubject(hydrated.subject);
      setBody(hydrated.body);
    },
    [propertyDictionary],
  );

  useEffect(() => {
    let cancelled = false;
    const syncSelection = async () => {
      if (!ownedTenants.length) {
        await Promise.resolve();
        if (!cancelled) {
          setSelectedTenantId(null);
          setSubject("");
          setBody("");
        }
        return;
      }
      const exists = selectedTenantId && ownedTenants.some((tenant) => tenant.id === selectedTenantId);
      if (!exists) {
        const first = ownedTenants[0];
        await Promise.resolve();
        if (!cancelled) {
          setSelectedTenantId(first.id);
          hydrateMessage(selectedTemplateId, first);
        }
      }
    };
    syncSelection();
    return () => {
      cancelled = true;
    };
  }, [ownedTenants, selectedTemplateId, selectedTenantId, hydrateMessage]);

  const handleTemplateSelect = (templateId: string) => {
    setSelectedTemplateId(templateId);
    if (selectedTenant) {
      hydrateMessage(templateId, selectedTenant);
    }
  };

  const handleTenantSelect = (tenantId: string) => {
    setSelectedTenantId(tenantId);
    const tenant = ownedTenants.find((item) => item.id === tenantId) ?? null;
    hydrateMessage(selectedTemplateId, tenant);
  };
  const handleSend = async () => {
    if (!subject.trim() || !body.trim() || !selectedTenant) return;
    if (!selectedTenant.email) {
      toast.error("Ce locataire ne dispose pas d'adresse email.");
      return;
    }
    try {
      setIsSending(true);
      const property = selectedTenant.propertyId ? propertyDictionary[selectedTenant.propertyId] : undefined;
      const context = buildContext(selectedTenant, property);
      const dashboardLinkEnv = process.env.NEXT_PUBLIC_APP_URL;
      const dashboardLink =
        (dashboardLinkEnv && dashboardLinkEnv.trim().length ? dashboardLinkEnv : undefined) ??
        (typeof window !== "undefined" ? window.location.origin : "");
      const logoUrl =
        process.env.NEXT_PUBLIC_EMAIL_LOGO_URL ??
        (dashboardLink ? `${dashboardLink.replace(/\/$/, "")}/logo.png` : "");
      await sendCustomEmail({
        toEmail: selectedTenant.email,
        toName: selectedTenant.name,
        subject: subject.trim(),
        body: body.trim(),
        propertyName: context.propertyName,
        amountDue: context.amountDue,
        dueDate: context.dueDate,
        dashboardLink,
        logoUrl,
        tenantEmail: selectedTenant.email,
      });
      setHistory((prev) => [
        {
          id: crypto.randomUUID(),
          tenantName: selectedTenant.name,
          channel,
          subject: subject.trim(),
          body: body.trim(),
          sentAt: new Date(),
        },
        ...prev,
      ]);
      const successMessage = `Message envoye a ${selectedTenant.name}.`;
      setFeedback(successMessage);
      toast.success(successMessage);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Impossible d'envoyer le message.";
      toast.error(message);
    } finally {
      setIsSending(false);
    }
  };

  const hasTenants = ownedTenants.length > 0;

  return (
    <section className="dashboard-shell text-slate-900">
      <div className="grid gap-6 lg:grid-cols-[320px,minmax(0,1fr)]">
        <aside className="space-y-4">
          <article className="dashboard-card">
            <h2 className="text-sm font-semibold text-slate-900">Templates</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {templates.map((template) => (
                <li key={template.id}>
                  <button
                    type="button"
                    onClick={() => handleTemplateSelect(template.id)}
                    className={`w-full rounded-xl border px-3 py-2 text-left transition ${
                      template.id === selectedTemplateId
                        ? "border-sky-300 bg-sky-50 text-sky-700 shadow-sm"
                        : "border-sky-100 bg-white text-slate-500 hover:border-sky-200"
                    }`}
                  >
                    <p className="font-semibold">{template.label}</p>
                    <p className="text-xs text-slate-400 line-clamp-2">{template.body}</p>
                  </button>
                </li>
              ))}
            </ul>
          </article>
        </aside>

        <div className="space-y-6">
          <article className="dashboard-panel">
          <header className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.35em] text-slate-400">Composer</p>
              <h1 className="text-2xl font-semibold text-slate-900">Message personnalise</h1>
              <p className="text-sm text-slate-500">
                Utilisez les variables dynamiques pour gagner du temps ({ownedTenants.length} dossiers).
              </p>
            </div>
            <div className="flex w-full flex-col gap-2 text-xs sm:flex-row sm:items-center sm:justify-end">
              <select
                value={channel}
                onChange={(event) => setChannel(event.target.value)}
                className="rounded-full border border-sky-100 bg-sky-50 px-3 py-1 uppercase tracking-[0.35em] text-slate-600 focus:outline-none sm:w-auto"
              >
                <option value="email">Email</option>
                <option value="sms">SMS</option>
                <option value="phone">Appel</option>
              </select>
              <select
                value={selectedTenantId ?? ""}
                onChange={(event) => handleTenantSelect(event.target.value)}
                disabled={!hasTenants || loadingTenants}
                className="rounded-full border border-sky-100 bg-sky-50 px-3 py-1 uppercase tracking-[0.35em] text-slate-600 focus:outline-none disabled:cursor-not-allowed disabled:text-slate-300 sm:w-auto"
              >
                {ownedTenants.map((tenant) => (
                  <option key={tenant.id} value={tenant.id}>
                    {tenant.name}
                  </option>
                ))}
              </select>
            </div>
          </header>

          {hasTenants ? (
            <>
              <div className="mt-5 space-y-4 text-sm text-slate-600">
                <label className="space-y-2">
                  <span className="text-slate-500">Objet</span>
                  <input
                    value={subject}
                    onChange={(event) => setSubject(event.target.value)}
                    className="w-full rounded-xl border border-sky-100 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-50"
                  />
                </label>
                <label className="space-y-2">
                  <span className="text-slate-500">Message</span>
                  <textarea
                    rows={8}
                    value={body}
                    onChange={(event) => setBody(event.target.value)}
                    className="w-full rounded-xl border border-sky-100 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-50"
                  />
                </label>
              </div>

              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={handleSend}
                  disabled={!subject.trim() || !body.trim() || isSending}
                  className="rounded-full bg-sky-600 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-sky-200 transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
                >
                  {isSending ? "Envoi en cours..." : "Envoyer"}
                </button>
              </div>

              {feedback ? <p className="mt-3 text-sm text-emerald-600">{feedback}</p> : null}
            </>
          ) : (
            <p className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-white/70 px-4 py-6 text-sm text-slate-400">
              Aucun locataire pour l instant. Ajoutez votre premier dossier via l onglet Locataires pour activer la messagerie.
            </p>
          )}
        </article>

        <article className="dashboard-panel">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-[0.35em] text-slate-400">Historique</p>
              <h2 className="text-lg font-semibold text-slate-900">Messages recents</h2>
            </div>
            <span className="text-xs text-slate-500">{history.length} envoi(s)</span>
          </header>
          <ul className="mt-4 space-y-3 text-sm">
            {history.length ? (
              history.map((entry) => (
                <li key={entry.id} className="rounded-2xl border border-sky-100 bg-sky-50 p-4 shadow-inner shadow-white">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-slate-900">{entry.tenantName}</p>
                      <p className="text-xs uppercase tracking-[0.35em] text-slate-400">{entry.channel}</p>
                    </div>
                    <p className="text-xs text-slate-400">{entry.sentAt.toLocaleString("fr-FR")}</p>
                  </div>
                  <p className="mt-2 font-semibold text-slate-900">{entry.subject}</p>
                  <p className="mt-1 whitespace-pre-wrap text-slate-600">{entry.body}</p>
                </li>
              ))
            ) : (
              <li className="rounded-2xl border border-dashed border-sky-200 bg-white/70 p-6 text-center text-sm text-slate-400">
                Aucun message envoye pour le moment.
              </li>
            )}
          </ul>
        </article>
        </div>
      </div>
    </section>
  );
}
