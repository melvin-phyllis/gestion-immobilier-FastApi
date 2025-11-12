"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { authStorage } from "../../../lib/auth-client";
import { useGestionStore, type Tenant } from "../GestionStore";

const currencyFormatter = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
});

const formatCurrency = (value: number) => currencyFormatter.format(value);

export default function DashboardLocations() {
  const properties = useGestionStore((state) => state.properties);
  const tenants = useGestionStore((state) => state.tenants);
  const loadProperties = useGestionStore((state) => state.loadProperties);
  const loadTenants = useGestionStore((state) => state.loadTenants);
  const propertyError = useGestionStore((state) => state.propertyError);
  const tenantError = useGestionStore((state) => state.tenantError);
  const loadingProperties = useGestionStore((state) => state.loadingProperties);
  const loadingTenants = useGestionStore((state) => state.loadingTenants);

  const [ownerId, setOwnerId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const init = async () => {
      const user = authStorage.getUser();
      if (!cancelled) {
        setOwnerId(user?.id ?? null);
      }
      try {
        await Promise.all([loadProperties(), loadTenants()]);
      } catch {
        /* already handled */
      }
    };
    init();
    return () => {
      cancelled = true;
    };
  }, [loadProperties, loadTenants]);

  useEffect(() => {
    if (propertyError) toast.error(propertyError);
  }, [propertyError]);
  useEffect(() => {
    if (tenantError) toast.error(tenantError);
  }, [tenantError]);

  const ownedProperties = useMemo(() => {
    if (!ownerId) return properties;
    return properties.filter((property) => property.ownerId === ownerId);
  }, [ownerId, properties]);

  const ownerTenants = useMemo(() => {
    if (!ownerId) return tenants;
    return tenants.filter((tenant) => tenant.ownerId === ownerId);
  }, [ownerId, tenants]);

  const tenantByProperty = useMemo(() => {
    const map = new Map<string, Tenant>();
    ownerTenants.forEach((tenant) => {
      if (tenant.propertyId) {
        map.set(tenant.propertyId, tenant);
      }
    });
    return map;
  }, [ownerTenants]);

  const decoratedProperties = useMemo(
    () =>
      ownedProperties.map((property) => {
        const tenant = tenantByProperty.get(property.id) ?? null;
        const occupied = Boolean(tenant) || property.status === "occupied";
        return { property, tenant, occupied };
      }),
    [ownedProperties, tenantByProperty],
  );

  const rentedProperties = useMemo(
    () => decoratedProperties.filter((item) => item.occupied),
    [decoratedProperties],
  );

  const availableProperties = useMemo(
    () => decoratedProperties.filter((item) => !item.occupied),
    [decoratedProperties],
  );

  const anyLoading = loadingProperties || loadingTenants;

  return (
    <section className="dashboard-shell space-y-8">
      <header className="dashboard-card">
        <p className="text-xs uppercase tracking-[0.35em] text-slate-400">Gestion des biens</p>
        <h1 className="mt-2 text-3xl font-semibold text-slate-900">Statut des locations</h1>
        <p className="mt-2 text-sm text-slate-500">
          {anyLoading
            ? "Chargement des propriétés & locataires..."
            : `${rentedProperties.length} bien(s) loué(s) / ${availableProperties.length} disponible(s)`}
        </p>
      </header>

      <section className="grid gap-6 xl:grid-cols-2">
        <article className="dashboard-panel space-y-4">
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-slate-400">Locations en cours</p>
            <h2 className="text-xl font-semibold text-slate-900">Biens occupés</h2>
          </div>
          {rentedProperties.length ? (
            <ul className="space-y-3">
              {rentedProperties.map(({ property, tenant }) => (
                <li key={property.id} className="dashboard-card-soft">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-900">{property.name}</p>
                      <p className="text-sm text-slate-500">{property.address}</p>
                    </div>
                    {tenant ? (
                      <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-600">
                        {tenant.name}
                      </span>
                    ) : (
                      <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-600">
                        Occupation manuelle
                      </span>
                    )}
                  </div>
                  <div className="mt-3 flex flex-wrap justify-between gap-3 text-sm text-slate-600">
                    <span>Loyer: {formatCurrency(property.rent)}</span>
                    <span>Charges: {formatCurrency(property.charges)}</span>
                    {tenant?.entryDate && (
                      <span>Entr&eacute;e: {new Date(tenant.entryDate).toLocaleDateString("fr-FR")}</span>
                    )}
                  </div>
                  {tenant?.note && (
                    <p className="mt-2 text-xs text-slate-400">Note: {tenant.note}</p>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-2xl border border-dashed border-slate-200 bg-white/70 px-4 py-6 text-center text-sm text-slate-400">
              Aucun bien n&rsquo;est actuellement loué.
            </p>
          )}
        </article>

        <article className="dashboard-panel space-y-4">
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-slate-400">Propriétés disponibles</p>
            <h2 className="text-xl font-semibold text-slate-900">Biens à commercialiser</h2>
          </div>
          {availableProperties.length ? (
            <ul className="space-y-3">
              {availableProperties.map(({ property }) => (
                <li key={property.id} className="dashboard-card-soft">
                  <p className="font-semibold text-slate-900">{property.name}</p>
                  <p className="text-sm text-slate-500">{property.address}</p>
                  <div className="mt-2 flex flex-wrap justify-between text-sm">
                    <span>Loyer cible: {formatCurrency(property.rent)}</span>
                    <span>Statut: {property.status}</span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-2xl border border-dashed border-slate-200 bg-white/70 px-4 py-6 text-center text-sm text-slate-400">
              Tous vos biens sont occupés pour l&rsquo;instant.
            </p>
          )}
        </article>
      </section>
    </section>
  );
}

