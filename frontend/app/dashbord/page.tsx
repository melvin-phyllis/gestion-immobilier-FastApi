'use client';

import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { authStorage } from "../../lib/auth-client";
import { useGestionStore } from "./GestionStore";

const currencyFormatter = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
});

const formatCurrency = (value: number) => currencyFormatter.format(value);

const formatDate = (value: Date) => {
  return value.toLocaleDateString("fr-FR", { day: "2-digit", month: "short" });
};

export default function DashboardOverview() {
  const properties = useGestionStore((state) => state.properties);
  const tenants = useGestionStore((state) => state.tenants);
  const loadProperties = useGestionStore((state) => state.loadProperties);
  const loadTenants = useGestionStore((state) => state.loadTenants);
  const loadingProperties = useGestionStore((state) => state.loadingProperties);
  const loadingTenants = useGestionStore((state) => state.loadingTenants);
  const propertyError = useGestionStore((state) => state.propertyError);
  const tenantError = useGestionStore((state) => state.tenantError);

  const [currentName, setCurrentName] = useState<string>("Emilie");
  const [ownerId, setOwnerId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const init = async () => {
      const user = authStorage.getUser();
      await Promise.resolve();
      if (!cancelled) {
        if (user) {
          setCurrentName(user.name?.split(" ")[0] || "Emilie");
          setOwnerId(user.id);
        } else {
          setCurrentName("Emilie");
          setOwnerId(null);
        }
      }
      try {
        await loadProperties();
      } catch {
        /* deja gere */
      }
      try {
        await loadTenants();
      } catch {
        /* deja gere */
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

  const ownedTenants = useMemo(() => {
    if (!ownerId) return tenants;
    return tenants.filter((tenant) => tenant.ownerId === ownerId);
  }, [ownerId, tenants]);

  const occupiedCount = ownedProperties.filter((item) => item.status === "occupied").length;
  const vacantCount = ownedProperties.filter((item) => item.status === "vacant").length;
  const maintenanceCount = ownedProperties.filter((item) => item.status === "maintenance").length;
  const lateTenants = ownedTenants.filter((tenant) => tenant.status === "late");
  const onboardingTenants = ownedTenants.filter((tenant) => tenant.status === "pending");
  const occupancyRate = ownedProperties.length ? Math.round((occupiedCount / ownedProperties.length) * 100) : 0;

  const totalRent = ownedProperties.reduce((sum, item) => sum + item.rent, 0);
  const totalCharges = ownedProperties.reduce((sum, item) => sum + item.charges, 0);

  const stats = [
    {
      label: "Biens actifs",
      value: ownedProperties.length.toString(),
      detail: `${occupiedCount} occupes • ${vacantCount} vacants`,
    },
    {
      label: "Taux d occupation",
      value: ownedProperties.length ? `${occupancyRate}%` : "0%",
      detail: maintenanceCount ? `${maintenanceCount} en maintenance` : "Parc operationnel",
    },
    {
      label: "Locataires suivis",
      value: ownedTenants.length.toString(),
      detail: `${lateTenants.length} en retard • ${onboardingTenants.length} onboarding`,
    },
  ];

  const timeline = useMemo(() => {
    const lateEvents = lateTenants.slice(0, 3).map((tenant) => ({
      title: `Relancer ${tenant.name}`,
      status: "Paiement en retard",
      date: formatDate(new Date()),
    }));
    const vacantEvents = ownedProperties
      .filter((property) => property.status !== "occupied")
      .slice(0, 3)
      .map((property) => ({
        title: `Commercialiser ${property.name}`,
        status: property.status === "maintenance" ? "Maintenance" : "Vacant",
        date: property.status === "maintenance" ? "En cours" : "A planifier",
      }));
    return [...lateEvents, ...vacantEvents].slice(0, 4);
  }, [lateTenants, ownedProperties]);

  const isLoading = loadingProperties || loadingTenants;

  return (
    <section className="space-y-8">
      <header className="rounded-[2.5rem] border border-sky-100 bg-white/90 px-8 py-6 shadow-xl shadow-sky-100/80">
        <p className="text-xs uppercase tracking-[0.35em] text-slate-400">Cockpit proprietaire</p>
        <h1 className="mt-3 text-3xl font-semibold leading-tight text-slate-900">
          Bonjour {currentName}, voici votre vue generale.
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Visualisez rapidement vos indicateurs ({ownedProperties.length || "0"} biens, {ownedTenants.length || "0"}{" "}
          locataires) et continuez vers les modules dedies via la barre de navigation.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {stats.map((stat) => (
            <article key={stat.label} className="rounded-2xl border border-sky-100 bg-sky-50/80 p-4 shadow-inner shadow-white">
              <p className="text-[0.6rem] uppercase tracking-[0.35em] text-slate-400">{stat.label}</p>
              <p className="mt-2 text-3xl font-semibold text-slate-900">{isLoading ? "..." : stat.value}</p>
              <p className="text-xs text-emerald-500">{stat.detail}</p>
            </article>
          ))}
        </div>
      </header>

      <section className="grid gap-6 lg:grid-cols-[1.1fr,0.9fr]">
        <article className="rounded-[2.5rem] border border-sky-100 bg-white/90 p-8 shadow-xl shadow-sky-100/80">
          <p className="text-xs uppercase tracking-[0.35em] text-slate-400">Synthese</p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-900">Flux mensuels</h2>
          <p className="mt-3 text-sm text-slate-500">
            Les montants sont calcules a partir des loyers et charges declares sur vos biens occupes.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-sky-100 bg-sky-50 p-4">
              <p className="text-xs uppercase tracking-[0.35em] text-slate-400">Loyers theoriques</p>
              <p className="mt-2 text-2xl font-semibold text-slate-900">
                {isLoading ? "..." : formatCurrency(totalRent)}
              </p>
              <p className="text-sm text-emerald-500">{occupiedCount} lots occupes</p>
            </div>
            <div className="rounded-2xl border border-sky-100 bg-sky-50 p-4">
              <p className="text-xs uppercase tracking-[0.35em] text-slate-400">Charges provisionnees</p>
              <p className="mt-2 text-2xl font-semibold text-slate-900">
                {isLoading ? "..." : formatCurrency(totalCharges)}
              </p>
              <p className="text-sm text-sky-500">{ownedProperties.length} lots suivis</p>
            </div>
          </div>
        </article>

        <article className="rounded-[2.5rem] border border-sky-100 bg-white/90 p-8 shadow-xl shadow-sky-100/80">
          <p className="text-xs uppercase tracking-[0.35em] text-slate-400">Feuille de route</p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-900">Timeline prioritaire</h2>
          <ul className="mt-6 space-y-3 text-sm">
            {timeline.length ? (
              timeline.map((event, index) => (
                <li key={`${event.title}-${index}`} className="rounded-2xl border border-sky-100 bg-sky-50 px-4 py-3">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-slate-900">{event.title}</p>
                    <span className="text-xs uppercase tracking-[0.35em] text-slate-400">{event.date}</span>
                  </div>
                  <p className="text-xs text-emerald-500">{event.status}</p>
                </li>
              ))
            ) : (
              <li className="rounded-2xl border border-dashed border-slate-200 bg-white/80 px-4 py-6 text-center text-sm text-slate-400">
                Aucune action prioritaire. Consultez vos locataires ou vos biens pour planifier la suite.
              </li>
            )}
          </ul>
        </article>
      </section>
    </section>
  );
}
