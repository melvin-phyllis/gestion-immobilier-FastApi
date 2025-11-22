'use client';

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { LuMail, LuPencil, LuPhoneCall, LuShieldCheck, LuTrash2, LuUserPlus } from "react-icons/lu";
import { toast } from "react-toastify";
import { authStorage, type AuthUser } from "../../../lib/auth-client";
import { useGestionStore, type Property, type Tenant, type TenantInput, type TenantStatus } from "../GestionStore";

const tenantStatusLabel: Record<TenantStatus, string> = {
  active: "Actif",
  pending: "installation",
  late: "Retard",
};

const tenantStatusColor: Record<TenantStatus, string> = {
  active: "bg-emerald-100 text-emerald-700",
  pending: "bg-sky-100 text-sky-700",
  late: "bg-rose-100 text-rose-700",
};

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/i;
const isValidEmail = (value: string) => emailRegex.test(value.trim().toLowerCase());
const isValidPhone = (value: string) => value.replace(/\D/g, "").length >= 6;
const formatDate = (value: string) => {
  if (!value) return "Date inconnue";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.valueOf())) return value;
  return parsed.toLocaleDateString("fr-FR");
};
const monthsOptions = Array.from({ length: 12 }, (_, index) => index + 1);

type TenantFormState = {
  name: string;
  email: string;
  phone: string;
  status: TenantStatus;
  propertyId: string;
  note: string;
  entryDate: string;
  paymentMonths: number;
};

const buildEmptyForm = (): TenantFormState => ({
  name: "",
  email: "",
  phone: "",
  status: "pending",
  propertyId: "",
  note: "",
  entryDate: new Date().toISOString().split("T")[0],
  paymentMonths: 1,
});

export default function DashboardLocataires() {
  const tenants = useGestionStore((state) => state.tenants);
  const tenantsLoaded = useGestionStore((state) => state.tenantsLoaded);
  const loadingTenants = useGestionStore((state) => state.loadingTenants);
  const tenantError = useGestionStore((state) => state.tenantError);
  const properties = useGestionStore((state) => state.properties);
  const loadProperties = useGestionStore((state) => state.loadProperties);
  const addTenant = useGestionStore((state) => state.addTenant);
  const updateTenant = useGestionStore((state) => state.updateTenant);
  const deleteTenant = useGestionStore((state) => state.deleteTenant);
  const loadTenants = useGestionStore((state) => state.loadTenants);
  const searchParams = useSearchParams();
  const initialQuery = searchParams?.get("q") ?? "";
  const [form, setForm] = useState<TenantFormState>(() => buildEmptyForm());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [searchTerm, setSearchTerm] = useState(initialQuery);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    setCurrentUser(authStorage.getUser());
    if (!tenantsLoaded) {
      loadTenants().catch(() => {
        /* l erreur est deja stockee dans le store */
      });
    }
    loadProperties().catch(() => {
      /* erreurs gerees ailleur */
    });
  }, [loadProperties, loadTenants, tenantsLoaded]);

  const friendlyTenantError = useMemo(() => {
    if (!tenantError) return null;
    if (tenantError.toLowerCase().includes("failed to fetch")) {
      return "Impossible de joindre l'API. Vérifiez que le serveur est démarré.";
    }
    return tenantError;
  }, [tenantError]);

  useEffect(() => {
    if (friendlyTenantError) {
      toast.error(friendlyTenantError);
    }
  }, [friendlyTenantError]);

  const ownedProperties = useMemo(() => {
    if (!currentUser) return properties;
    return properties.filter((property) => property.ownerId === currentUser.id);
  }, [currentUser, properties]);

  const propertyDictionary = useMemo(() => {
    return ownedProperties.reduce<Record<string, Property>>((acc, property) => {
      acc[property.id] = property;
      return acc;
    }, {});
  }, [ownedProperties]);

  const ownedTenants = useMemo(() => {
    if (!currentUser) return tenants;
    return tenants.filter((tenant) => tenant.ownerId === currentUser.id);
  }, [currentUser, tenants]);

  const filteredTenants = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return ownedTenants;
    return ownedTenants.filter((tenant) => {
      const propertyName = tenant.propertyId ? propertyDictionary[tenant.propertyId]?.name ?? "" : "";
      return (
        tenant.name.toLowerCase().includes(q) ||
        tenant.email.toLowerCase().includes(q) ||
        tenant.phone.toLowerCase().includes(q) ||
        propertyName.toLowerCase().includes(q)
      );
    });
  }, [ownedTenants, propertyDictionary, searchTerm]);

  const availableProperties = useMemo(() => {
    return ownedProperties.filter((property) => {
      const occupant = ownedTenants.find((tenant) => tenant.propertyId === property.id);
      if (!occupant) return true;
      if (editingId && occupant.id === editingId) return true;
      return false;
    });
  }, [ownedProperties, ownedTenants, editingId]);

  const stats = useMemo(() => {
    const total = filteredTenants.length;
    const active = filteredTenants.filter((tenant) => tenant.status === "active").length;
    const pending = filteredTenants.filter((tenant) => tenant.status === "pending").length;
    const late = filteredTenants.filter((tenant) => tenant.status === "late").length;
    const attached = filteredTenants.filter((tenant) => Boolean(tenant.propertyId)).length;
    const assignmentRate = total ? Math.round((attached / total) * 100) : 0;
    return { total, active, pending, late, assignmentRate };
  }, [filteredTenants]);

  const validationMessage = useMemo(() => {
    if (!form.name.trim()) return "Le nom du locataire est requis.";
    if (!form.email.trim()) return "L email du locataire est requis.";
    if (!isValidEmail(form.email)) return "L email du locataire est invalide.";
    if (!form.phone.trim()) return "Le numero de telephone est requis.";
    if (!isValidPhone(form.phone)) return "Le numero de telephone doit contenir au moins 6 chiffres.";
    if (!form.entryDate) return "La date d entree est requise.";
    if (Number.isNaN(new Date(form.entryDate).valueOf())) return "La date d entree est invalide.";
    if (!form.paymentMonths || form.paymentMonths < 1 || form.paymentMonths > 12) {
      return "Le nombre de mois doit etre compris entre 1 et 12.";
    }
    return null;
  }, [form]);

  const isValid = !validationMessage;

  useEffect(() => {
    if (!validationMessage && formError) {
      setFormError(null);
    }
  }, [validationMessage, formError]);

  const resetForm = () => {
    setForm(buildEmptyForm());
    setEditingId(null);
  };

  const handleSubmit = async () => {
    if (!isValid || isSaving) {
      if (validationMessage) {
        setFormError(validationMessage);
        toast.error(validationMessage);
      }
      return;
    }
    if (!currentUser) {
      setFormError("Session invalide, veuillez vous reconnecter.");
      return;
    }
    const payload = {
      ...form,
      propertyId: form.propertyId || null,
      note: form.note || undefined,
      ownerId: currentUser.id,
    };
    try {
      setIsSaving(true);
      setFormError(null);
      if (editingId) {
        await updateTenant(editingId, payload);
        toast.success("Locataire mis a jour.");
      } else {
        await addTenant(payload as TenantInput);
        toast.success("Locataire ajoute avec succes.");
      }
      resetForm();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Impossible d enregistrer le locataire.";
      setFormError(message);
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleEdit = (tenant: Tenant) => {
    setEditingId(tenant.id);
    setForm({
      name: tenant.name,
      email: tenant.email,
      phone: tenant.phone,
      status: tenant.status,
      propertyId: tenant.propertyId ?? "",
      note: tenant.note ?? "",
      entryDate: tenant.entryDate,
      paymentMonths: tenant.paymentMonths ?? 1,
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteTenant(id);
      if (editingId === id) {
        resetForm();
      }
      toast.success("Locataire supprime.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Impossible de supprimer le locataire.";
      setFormError(message);
      toast.error(message);
    }
  };

  return (
    <section className="dashboard-shell space-y-8">
      <section className="dashboard-panel">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-slate-400">Espace locataires</p>
            <h1 className="mt-2 text-3xl font-semibold text-slate-900">Suivez vos residents en temps reel.</h1>
            <p className="mt-2 text-sm text-slate-500">
              Ajoutez vos locataires, affectez-les a un bien et pilotez l onboarding ou les retards depuis un seul endroit.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                resetForm();
                setShowModal(true);
              }}
              className="rounded-full bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-sky-600/25 transition hover:bg-sky-500"
            >
              Nouveau dossier
            </button>
            <LuShieldCheck className="h-10 w-10 text-emerald-500" aria-hidden="true" />
          </div>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <TenantStat label="Actifs" value={stats.active} />
          <TenantStat label="installation" value={stats.pending} />
          <TenantStat label="Retards" value={stats.late} />
          <TenantStat label="Lots attribues" value={`${stats.assignmentRate}%`} />
        </div>
      </section>

      <div className="grid gap-6">
        <section className="space-y-4 rounded-[1.75rem] border border-sky-100 bg-white/95 p-5 shadow-xl shadow-sky-100/70 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-[0.35em] text-slate-400">Dossiers locataires</p>
              <h2 className="text-2xl font-semibold text-slate-900">Tracking des interactions.</h2>
            </div>
            <span className="rounded-full border border-slate-200 px-3 py-1 text-xs uppercase tracking-[0.35em] text-slate-400">
              {stats.total} dossiers
            </span>
          </div>

          {friendlyTenantError ? (
            <p className="rounded-2xl border border-rose-100 bg-rose-50/80 px-4 py-3 text-sm text-rose-600">
              {friendlyTenantError}
            </p>
          ) : null}
          <ul className="space-y-4">
            {loadingTenants && !ownedTenants.length ? (
              <li className="rounded-3xl border border-sky-50 bg-white/80 px-4 py-3 text-sm text-slate-500">
                Chargement des locataires...
              </li>
            ) : null}
            {ownedTenants.map((tenant) => {
              const property = tenant.propertyId ? propertyDictionary[tenant.propertyId] : null;
              return (
                <li
                  key={tenant.id}
                  className="rounded-3xl border border-sky-50 bg-sky-50/80 p-5 text-sm shadow-inner shadow-white transition hover:border-sky-200"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-lg font-semibold text-slate-900">{tenant.name}</p>
                      <p className="text-xs uppercase tracking-[0.35em] text-slate-400">
                        {property ? property.name : "Non attribue"}
                      </p>
                    </div>
                    <span className={`rounded-full px-3 py-1 text-[0.6rem] font-semibold uppercase ${tenantStatusColor[tenant.status]}`}>
                      {tenantStatusLabel[tenant.status]}
                    </span>
                  </div>
                  <dl className="mt-4 grid gap-3 text-xs uppercase text-slate-400 md:grid-cols-4">
                    <div className="flex items-center gap-2 text-slate-600">
                      <LuMail className="h-4 w-4 text-slate-400" aria-hidden="true" />
                      <span className="truncate text-sm normal-case text-slate-700">{tenant.email}</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-600">
                      <LuPhoneCall className="h-4 w-4 text-slate-400" aria-hidden="true" />
                      <span className="text-sm normal-case text-slate-700">{tenant.phone}</span>
                    </div>
                    <div className="text-sm normal-case text-slate-600">
                      Entree le {formatDate(tenant.entryDate)}
                    </div>
                    <div className="text-sm normal-case text-slate-600">
                      Cycle {tenant.paymentMonths ?? 1} mois
                    </div>
                  </dl>
                  <div className="mt-2 text-xs uppercase text-slate-400">
                    {tenant.note ? <span className="text-sm normal-case text-slate-600">{tenant.note}</span> : "Aucune note"}
                  </div>
                  <div className="mt-4 flex flex-wrap gap-3 text-xs uppercase tracking-[0.35em]">
                    <button
                      type="button"
                      onClick={() => handleEdit(tenant)}
                      className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-white/90 px-3 py-1 text-sky-600 transition hover:border-sky-300"
                    >
                      <LuPencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Modifier
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(tenant.id)}
                      className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-3 py-1 text-slate-500 transition hover:border-rose-200 hover:text-rose-500"
                    >
                      <LuTrash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Supprimer
                    </button>
                  </div>
                </li>
              );
            })}
            {!ownedTenants.length && !loadingTenants ? (
              <li className="rounded-3xl border border-dashed border-slate-300 bg-white/70 p-6 text-sm text-slate-500">
                Commencez en ajoutant votre premier locataire via le formulaire a droite.
              </li>
            ) : null}
          </ul>
        </section>
      </div>

      {showModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-3 py-6">
          <div className="w-full max-w-3xl rounded-[2rem] bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <p className="text-xs uppercase tracking-[0.35em] text-slate-400">Ajout locataire</p>
                <h2 className="text-lg font-semibold text-slate-900">{editingId ? "Modifier le dossier" : "Nouveau dossier"}</h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setShowModal(false);
                }}
                className="text-sm font-medium text-slate-500 hover:text-slate-700"
              >
                Fermer
              </button>
            </div>
            <div className="max-h-[75vh] overflow-y-auto p-6">
              <TenantForm
                form={form}
                setForm={setForm}
                properties={availableProperties}
                editing={Boolean(editingId)}
                onSubmit={async () => {
                  await handleSubmit();
                  setShowModal(false);
                }}
                onCancel={() => {
                  resetForm();
                  setShowModal(false);
                }}
                isValid={Boolean(isValid)}
                isSaving={isSaving}
                error={formError}
              />
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

const TenantStat = ({ label, value }: { label: string; value: string | number }) => (
  <div className="rounded-2xl border border-white/15 bg-white/90 p-5">
    <p className="text-xs uppercase tracking-[0.35em] text-slate-400">{label}</p>
    <p className="mt-3 text-3xl font-semibold text-slate-900">{value}</p>
  </div>
);

type TenantFormProps = {
  form: TenantFormState;
  setForm: (value: TenantFormState) => void;
  properties: Property[];
  editing: boolean;
  onSubmit: () => void;
  onCancel: () => void;
  isValid: boolean;
  isSaving: boolean;
  error: string | null;
};

const TenantForm = ({
  form,
  setForm,
  properties,
  editing,
  onSubmit,
  onCancel,
  isValid,
  isSaving,
  error,
}: TenantFormProps) => {
  const updateField = <K extends keyof TenantFormState>(field: K, value: TenantFormState[K]) => {
    setForm({ ...form, [field]: value });
  };

  return (
    <section className="rounded-[2.5rem] border border-sky-100 bg-white/90 p-8 shadow-xl shadow-sky-100/70">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.35em] text-slate-400">Ajout locataire</p>
          <h2 className="text-2xl font-semibold text-slate-900">
            {editing ? "Mettre a jour le dossier" : "Nouveau dossier"}
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Les informations sont partagees instantanement avec le module Proprietes pour visualiser l occupation.
          </p>
        </div>
        <LuUserPlus className="h-8 w-8 text-sky-500" aria-hidden="true" />
      </div>

      <div className="mt-6 space-y-4">
        <label className="space-y-1 text-sm text-slate-600">
          Nom complet
          <input
            value={form.name}
            onChange={(event) => updateField("name", event.target.value)}
            className="w-full rounded-2xl border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-100"
          />
        </label>
        <label className="space-y-1 text-sm text-slate-600">
          Email
          <input
            value={form.email}
            type="email"
            onChange={(event) => updateField("email", event.target.value)}
            className="w-full rounded-2xl border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-100"
          />
        </label>
        <label className="space-y-1 text-sm text-slate-600">
          Telephone
          <input
            value={form.phone}
            onChange={(event) => updateField("phone", event.target.value)}
            className="w-full rounded-2xl border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-100"
          />
        </label>

        <label className="space-y-1 text-sm text-slate-600">
          Statut
          <select
            value={form.status}
            onChange={(event) => updateField("status", event.target.value as TenantStatus)}
            className="w-full rounded-2xl border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-100"
          >
            <option value="active">Actif</option>
            <option value="pending">installation</option>
            <option value="late">Retard</option>
          </select>
        </label>

        <label className="space-y-1 text-sm text-slate-600">
          Bien associe
          <select
            value={form.propertyId}
            onChange={(event) => updateField("propertyId", event.target.value)}
            disabled={!properties.length && !form.propertyId}
            className="w-full rounded-2xl border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-100 disabled:cursor-not-allowed disabled:bg-slate-100"
          >
            <option value="">Non attribue</option>
            {properties.map((property) => (
              <option key={property.id} value={property.id}>
                {property.name}
              </option>
            ))}
          </select>
          {!properties.length ? (
            <p className="text-xs text-slate-400">Toutes vos proprietes sont deja attribuees.</p>
          ) : null}
        </label>

        <label className="space-y-1 text-sm text-slate-600">
          Date d entree
          <input
            type="date"
            value={form.entryDate}
            onChange={(event) => updateField("entryDate", event.target.value)}
            className="w-full rounded-2xl border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-100"
          />
        </label>

        <label className="space-y-1 text-sm text-slate-600">
          Nombre de mois factures
          <select
            value={form.paymentMonths}
            onChange={(event) => updateField("paymentMonths", Number(event.target.value))}
            className="w-full rounded-2xl border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-100"
          >
            {monthsOptions.map((month) => (
              <option key={month} value={month}>
                {month} mois
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 text-sm text-slate-600">
          Note interne
          <textarea
            value={form.note}
            onChange={(event) => updateField("note", event.target.value)}
            rows={3}
            className="w-full rounded-2xl border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-100"
          />
        </label>
      </div>

      <div className="mt-6 flex items-center justify-between">
        {editing ? (
          <button type="button" onClick={onCancel} className="text-sm font-semibold text-slate-400 hover:text-slate-600">
            Annuler
          </button>
        ) : (
          <span className="text-xs uppercase tracking-[0.35em] text-slate-400">Formulaire en direct</span>
        )}
        <div className="flex flex-col items-end gap-2">
          <button
            type="button"
            onClick={onSubmit}
            disabled={!isValid || isSaving}
            className="inline-flex items-center gap-2 rounded-full bg-sky-600 px-6 py-2 text-sm font-semibold text-white shadow-lg shadow-sky-600/30 transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
          >
            {isSaving ? "Enregistrement..." : editing ? "Mettre a jour" : "Ajouter le dossier"}
          </button>
          {error ? <p className="text-xs text-rose-500">{error}</p> : null}
        </div>
      </div>
    </section>
  );
};
