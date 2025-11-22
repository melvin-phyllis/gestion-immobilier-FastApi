'use client';

import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { authStorage, type AuthUser } from "../../../lib/auth-client";
import {
  useGestionStore,
  type Property,
  type PropertyStatus,
  type Tenant,
  type TenantStatus,
} from "../GestionStore";

const statusLabel: Record<PropertyStatus, string> = {
  occupied: "Occupe",
  vacant: "Vacant",
  maintenance: "Maintenance",
};

const statusColor: Record<PropertyStatus, string> = {
  occupied: "bg-emerald-100 text-emerald-700",
  vacant: "bg-amber-100 text-amber-700",
  maintenance: "bg-cyan-100 text-cyan-700",
};

const tenantStatusLabel: Record<TenantStatus, string> = {
  active: "Actif",
  pending: "installation",
  late: "Retard",
};

type PropertyFormState = Omit<Property, "id" | "ownerId">;

const emptyForm: PropertyFormState = {
  name: "",
  address: "",
  status: "vacant",
  type: "",
  bedrooms: 1,
  rent: 0,
  charges: 0,
};

const currencyFormatter = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "XOF",
});

const formatCurrency = (value: number) => currencyFormatter.format(value);

export default function DashboardProprietes() {
  const properties = useGestionStore((state) => state.properties);
  const tenants = useGestionStore((state) => state.tenants);
  const propertiesLoaded = useGestionStore((state) => state.propertiesLoaded);
  const loadingProperties = useGestionStore((state) => state.loadingProperties);
  const propertyError = useGestionStore((state) => state.propertyError);
  const loadProperties = useGestionStore((state) => state.loadProperties);
  const loadTenants = useGestionStore((state) => state.loadTenants);
  const addProperty = useGestionStore((state) => state.addProperty);
  const updateProperty = useGestionStore((state) => state.updateProperty);
  const deleteProperty = useGestionStore((state) => state.deleteProperty);
  const [form, setForm] = useState<PropertyFormState>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    setCurrentUser(authStorage.getUser());
    if (!propertiesLoaded) {
      loadProperties().catch(() => {
        /* erreur geree via propertyError */
      });
    }
    loadTenants().catch(() => {
      /* ignore, deja gere par l autre composant */
    });
  }, [loadProperties, loadTenants, propertiesLoaded]);

  useEffect(() => {
    if (propertyError) {
      toast.error(propertyError);
    }
  }, [propertyError]);

  const ownedProperties = useMemo(() => {
    if (!currentUser) return properties;
    return properties.filter((property) => property.ownerId === currentUser.id);
  }, [currentUser, properties]);

  const ownedTenants = useMemo(() => {
    if (!currentUser) return tenants;
    return tenants.filter((tenant) => tenant.ownerId === currentUser.id);
  }, [currentUser, tenants]);

  const tenantsByProperty = useMemo(() => {
    return ownedTenants.reduce<Record<string, Tenant[]>>((acc, tenant) => {
      if (!tenant.propertyId) return acc;
      acc[tenant.propertyId] = acc[tenant.propertyId] || [];
      acc[tenant.propertyId].push(tenant);
      return acc;
    }, {} as Record<string, Tenant[]>);
  }, [ownedTenants]);

  const stats = useMemo(() => {
    const occupiedCount = ownedProperties.filter((item) => {
      const hasTenant = Boolean(tenantsByProperty[item.id]?.length);
      return hasTenant || item.status === "occupied";
    }).length;
    const vacantCount = ownedProperties.filter((item) => {
      const hasTenant = Boolean(tenantsByProperty[item.id]?.length);
      return !hasTenant && item.status === "vacant";
    }).length;
    const totalRent = ownedProperties.reduce((sum, item) => sum + item.rent, 0);
    const totalCharges = ownedProperties.reduce((sum, item) => sum + item.charges, 0);
    return { occupiedCount, vacantCount, totalRent, totalCharges };
  }, [ownedProperties, tenantsByProperty]);

  const isValid =
    form.name.trim() &&
    form.address.trim() &&
    form.type.trim() &&
    form.rent > 0 &&
    form.charges >= 0;

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const handleSubmit = async () => {
    if (!isValid || isSaving) return;
    if (!currentUser) {
      const message = "Session invalide, veuillez vous reconnecter.";
      setFormError(message);
      toast.error(message);
      return;
    }
    const payload = {
      ...form,
      ownerId: currentUser.id,
    };
    try {
      setIsSaving(true);
      setFormError(null);
      if (editingId) {
        await updateProperty(editingId, payload);
        toast.success("Propriete mise a jour.");
      } else {
        await addProperty(payload);
        toast.success("Propriete ajoutee avec succes.");
      }
      resetForm();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Impossible d enregistrer la propriete.";
      setFormError(message);
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleEdit = (property: Property) => {
    setEditingId(property.id);
    setForm({
      name: property.name,
      address: property.address,
      status: property.status,
      type: property.type,
      bedrooms: property.bedrooms,
      rent: property.rent,
      charges: property.charges,
    });
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteProperty(id);
      if (editingId === id) {
        resetForm();
      }
      toast.success("Propriete supprimee.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Impossible de supprimer la propriete.";
      toast.error(message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-sky-100 bg-white/90 p-4 shadow">
        <div>
          <p className="text-xs uppercase tracking-[0.35em] text-slate-400">Gestion des biens</p>
          <h1 className="text-xl font-semibold text-slate-900">Pilotage de votre parc</h1>
        </div>
        <button
          type="button"
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="rounded-full bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-sky-600/25 transition hover:bg-sky-500"
        >
          Ajouter un bien
        </button>
      </div>

      {showModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-3 py-6">
          <div className="w-full max-w-3xl rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <p className="text-xs uppercase tracking-[0.35em] text-slate-400">Gestion des biens</p>
                <h2 className="text-lg font-semibold text-slate-900">{editingId ? "Modifier le bien" : "Ajouter un bien"}</h2>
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
              <PropertyForm
                form={form}
                setForm={setForm}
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

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Biens occupes" value={stats.occupiedCount} />
        <StatTile label="Biens vacants" value={stats.vacantCount} />
        <StatTile label="Loyers cumules" value={formatCurrency(stats.totalRent)} />
        <StatTile label="Charges cumulees" value={formatCurrency(stats.totalCharges)} />
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {loadingProperties && !ownedProperties.length ? (
          <p className="col-span-full rounded-2xl border border-sky-100 bg-white/90 p-6 text-sm text-slate-500">
            Chargement des proprietes...
          </p>
        ) : null}
        {ownedProperties.map((property) => {
          const occupants = tenantsByProperty[property.id] || [];
          return (
            <article
              key={property.id}
              className="flex h-full flex-col justify-between rounded-2xl border border-white/20 bg-white/80 p-5 text-slate-900 shadow-sm transition hover:border-sky-200 hover:shadow-lg"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900">{property.name}</h3>
                    <p className="text-sm text-slate-500">{property.address}</p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold uppercase ${statusColor[property.status] || "bg-slate-200 text-slate-600"
                      }`}
                  >
                    {statusLabel[property.status] || property.status}
                  </span>
                </div>
                <dl className="grid grid-cols-2 gap-3 text-sm text-slate-600">
                  <div>
                    <dt className="text-xs uppercase text-slate-400">Type</dt>
                    <dd className="font-medium text-slate-700">{property.type}</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase text-slate-400">Chambres</dt>
                    <dd className="font-medium text-slate-700">{property.bedrooms}</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase text-slate-400">Loyer</dt>
                    <dd className="font-semibold text-slate-900">{formatCurrency(property.rent)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase text-slate-400">Charges</dt>
                    <dd className="font-semibold text-slate-900">{formatCurrency(property.charges)}</dd>
                  </div>
                </dl>
                <div className="rounded-2xl border border-dashed border-slate-200 bg-white/90 p-4">
                  <p className="text-xs uppercase text-slate-400">Occupants ({occupants.length || "0"})</p>
                  {occupants.length ? (
                    <ul className="mt-2 space-y-2 text-sm">
                      {occupants.map((tenant) => (
                        <li key={tenant.id} className="flex items-center justify-between">
                          <span className="font-medium text-slate-800">{tenant.name}</span>
                          <span className="text-xs text-slate-500">{tenantStatusLabel[tenant.status]}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-sm text-slate-500">Aucun locataire attribue.</p>
                  )}
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between text-sm">
                <button
                  type="button"
                  onClick={() => handleEdit(property)}
                  className="text-sky-600 transition hover:text-sky-800"
                >
                  Modifier
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(property.id)}
                  className="text-slate-400 transition hover:text-rose-500"
                >
                  Supprimer
                </button>
              </div>
            </article>
          );
        })}
        {!ownedProperties.length && !loadingProperties ? (
          <p className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white/80 p-6 text-sm text-slate-500">
            Ajoutez votre premier bien pour commencer le suivi de vos locations.
          </p>
        ) : null}
      </section>
    </div>
  );
}

const StatTile = ({ label, value }: { label: string; value: string | number }) => (
  <div className="rounded-2xl border border-white/20 bg-white/80 p-5 text-slate-900 shadow-sm">
    <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
    <p className="mt-2 text-2xl font-semibold text-slate-900">{value}</p>
  </div>
);

type PropertyFormProps = {
  form: PropertyFormState;
  setForm: (value: PropertyFormState) => void;
  editing: boolean;
  onSubmit: () => void;
  onCancel: () => void;
  isValid: boolean;
  isSaving: boolean;
  error: string | null;
};

const PropertyForm = ({ form, setForm, editing, onSubmit, onCancel, isValid, isSaving, error }: PropertyFormProps) => {
  const updateField = (field: keyof PropertyFormState, value: string | number) => {
    setForm({ ...form, [field]: value });
  };

  return (
    <section className="rounded-2xl border border-white/20 bg-white/80 p-6 shadow-sm">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-500">Gestion des biens</p>
          <h2 className="text-xl font-semibold text-slate-900">{editing ? "Modifier le bien" : "Ajouter un bien"}</h2>
        </div>
        {editing ? (
          <button type="button" onClick={onCancel} className="text-sm font-medium text-slate-500 hover:text-slate-700">
            Annuler
          </button>
        ) : null}
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <label className="space-y-1 text-sm text-slate-600">
          Nom du bien
          <input
            value={form.name}
            onChange={(event) => updateField("name", event.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-100"
          />
        </label>
        <label className="space-y-1 text-sm text-slate-600">
          Adresse
          <input
            value={form.address}
            onChange={(event) => updateField("address", event.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-100"
          />
        </label>
        <label className="space-y-1 text-sm text-slate-600">
          Type
          <input
            value={form.type}
            onChange={(event) => updateField("type", event.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-100"
          />
        </label>
        <label className="space-y-1 text-sm text-slate-600">
          Chambres
          <input
            type="number"
            min={0}
            value={form.bedrooms}
            onChange={(event) => updateField("bedrooms", Number(event.target.value))}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-100"
          />
        </label>
        <label className="space-y-1 text-sm text-slate-600">
          Loyer (F CFA)
          <input
            type="number"
            min={0}
            value={form.rent}
            onChange={(event) => updateField("rent", Number(event.target.value))}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-100"
          />
        </label>
        <label className="space-y-1 text-sm text-slate-600">
          Charges (F CFA)
          <input
            type="number"
            min={0}
            value={form.charges}
            onChange={(event) => updateField("charges", Number(event.target.value))}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-100"
          />
        </label>
        <label className="space-y-1 text-sm text-slate-600">
          Statut
          <select
            value={form.status}
            onChange={(event) => updateField("status", event.target.value as PropertyStatus)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-100"
          >
            <option value="occupied">Occupe</option>
            <option value="vacant">Vacant</option>
            <option value="maintenance">Maintenance</option>
          </select>
        </label>
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        {error ? <p className="text-xs text-rose-500">{error}</p> : <span />}
        <button
          type="button"
          onClick={onSubmit}
          disabled={!isValid || isSaving}
          className="rounded-full bg-sky-600 px-6 py-2 text-sm font-semibold text-white shadow-lg shadow-sky-600/30 transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
        >
          {isSaving ? "Enregistrement..." : editing ? "Mettre a jour" : "Ajouter le bien"}
        </button>
      </div>
    </section>
  );
};
