'use client';

import { create } from "zustand";

export type PropertyStatus = "occupied" | "vacant" | "maintenance";

export type Property = {
  id: string;
  name: string;
  address: string;
  status: PropertyStatus;
  type: string;
  bedrooms: number;
  rent: number;
  charges: number;
  ownerId: string;
};

export type TenantStatus = "active" | "pending" | "late";

export type Tenant = {
  id: string;
  name: string;
  email: string;
  phone: string;
  status: TenantStatus;
  propertyId: string | null;
  ownerId: string;
  note?: string;
};

export type TenantInput = Omit<Tenant, "id">;
export type PropertyInput = Omit<Property, "id">;

export type Admin = {
  id: string;
  name: string;
  email: string;
  role: string;
  phone?: string;
};

const initialProperties: Property[] = [
  {
    id: "prop-1",
    name: "Loft Rivoli",
    address: "12 Rue de Rivoli, Paris",
    status: "occupied",
    type: "Loft",
    bedrooms: 3,
    rent: 1650,
    charges: 180,
    ownerId: "admin-1",
  },
  {
    id: "prop-2",
    name: "Studio Cosy",
    address: "8 Rue Oberkampf, Paris",
    status: "vacant",
    type: "Studio",
    bedrooms: 1,
    rent: 890,
    charges: 90,
    ownerId: "admin-1",
  },
  {
    id: "prop-3",
    name: "Atelier Canal",
    address: "45 Quai de Jemmapes, Paris",
    status: "occupied",
    type: "Local commercial",
    bedrooms: 0,
    rent: 2050,
    charges: 230,
    ownerId: "admin-1",
  },
];

const firebaseBaseUrl = process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL?.replace(/\/$/, "");

const adminAccount: Admin = {
  id: "admin-1",
  name: "Emilie Aubert",
  email: "emilie.aubert@example.com",
  role: "Administratrice",
  phone: "+33 6 88 77 11 22",
};

const ensureTenantUrl = (id?: string) => {
  if (!firebaseBaseUrl) {
    throw new Error("NEXT_PUBLIC_FIREBASE_DATABASE_URL est manquante pour la connexion Firebase.");
  }
  const suffix = id ? `/${id}` : "";
  return `${firebaseBaseUrl}/locataires${suffix}.json`;
};

const ensurePropertyUrl = (id?: string) => {
  if (!firebaseBaseUrl) {
    throw new Error("NEXT_PUBLIC_FIREBASE_DATABASE_URL est manquante pour la connexion Firebase.");
  }
  const suffix = id ? `/${id}` : "";
  return `${firebaseBaseUrl}/proprietes${suffix}.json`;
};

const sanitizeTenantInput = (input: TenantInput) => {
  if (!input.ownerId) {
    throw new Error("ownerId requis pour creer un locataire.");
  }
  return {
    ...input,
    propertyId: input.propertyId ?? null,
    note: input.note?.trim() ? input.note : undefined,
  };
};

const sanitizeTenantPatch = (data: Partial<Tenant>) => {
  const patch: Partial<Tenant> = { ...data };
  if ("id" in patch) {
    delete patch.id;
  }
  if ("propertyId" in patch) {
    patch.propertyId = patch.propertyId ?? null;
  }
  if ("ownerId" in patch) {
    delete patch.ownerId;
  }
  if ("note" in patch && patch.note === "") {
    delete patch.note;
  }
  return patch;
};

const sanitizePropertyInput = (input: PropertyInput) => {
  if (!input.ownerId) {
    throw new Error("ownerId requis pour creer une propriete.");
  }
  return {
    ...input,
    name: input.name.trim(),
    address: input.address.trim(),
    type: input.type.trim(),
  };
};

const sanitizePropertyPatch = (data: Partial<Property>) => {
  const patch: Partial<Property> = { ...data };
  if ("id" in patch) delete patch.id;
  if ("ownerId" in patch) delete patch.ownerId;
  return patch;
};

type DashboardState = {
  properties: Property[];
  tenants: Tenant[];
  admin: Admin;
  propertiesLoaded: boolean;
  loadingProperties: boolean;
  propertyError: string | null;
  tenantsLoaded: boolean;
  loadingTenants: boolean;
  tenantError: string | null;
  loadProperties: (force?: boolean) => Promise<void>;
  loadTenants: (force?: boolean) => Promise<void>;
  addProperty: (input: PropertyInput) => Promise<void>;
  updateProperty: (id: string, data: Partial<Property>) => Promise<void>;
  deleteProperty: (id: string) => Promise<void>;
  addTenant: (input: TenantInput) => Promise<void>;
  updateTenant: (id: string, data: Partial<Tenant>) => Promise<void>;
  deleteTenant: (id: string) => Promise<void>;
};

export const useGestionStore = create<DashboardState>((set, get) => ({
  properties: initialProperties,
  tenants: [],
  admin: adminAccount,
  propertiesLoaded: false,
  loadingProperties: false,
  propertyError: null,
  tenantsLoaded: false,
  loadingTenants: false,
  tenantError: null,
  loadProperties: async (force = false) => {
    if ((get().propertiesLoaded && !force) || get().loadingProperties) {
      return;
    }
    try {
      set({ loadingProperties: true, propertyError: null });
      const response = await fetch(ensurePropertyUrl());
      if (!response.ok) {
        throw new Error("Impossible de recuperer les proprietes.");
      }
      const snapshot = (await response.json()) ?? {};
      const properties: Property[] = Object.entries(snapshot).map(([id, value]) => {
        const record = value as PropertyInput;
        return {
          id,
          ...record,
          ownerId: record.ownerId || adminAccount.id,
        };
      });
      set({ properties, loadingProperties: false, propertiesLoaded: true });
    } catch (error) {
      set({
        propertyError: error instanceof Error ? error.message : "Erreur inattendue lors du chargement des proprietes.",
        loadingProperties: false,
        propertiesLoaded: true,
      });
      throw error;
    }
  },
  loadTenants: async (force = false) => {
    if ((get().tenantsLoaded && !force) || get().loadingTenants) {
      return;
    }
    try {
      set({ loadingTenants: true, tenantError: null });
      const response = await fetch(ensureTenantUrl());
      if (!response.ok) {
        throw new Error("Impossible de recuperer les locataires.");
      }
      const snapshot = (await response.json()) ?? {};
      const tenants: Tenant[] = Object.entries(snapshot).map(([id, value]) => {
        const record = value as TenantInput;
        return {
          id,
          ...record,
          ownerId: record.ownerId || adminAccount.id,
        };
      });
      set({ tenants, loadingTenants: false, tenantsLoaded: true });
    } catch (error) {
      set({
        tenantError: error instanceof Error ? error.message : "Erreur inattendue lors du chargement.",
        loadingTenants: false,
        tenantsLoaded: true,
      });
      throw error;
    }
  },
  addProperty: async (input) => {
    const payload = sanitizePropertyInput(input);
    const response = await fetch(ensurePropertyUrl(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      throw new Error("Impossible d enregistrer la propriete.");
    }
    const data = await response.json();
    const generatedId = typeof data?.name === "string" ? data.name : crypto.randomUUID();
    const newProperty: Property = { ...payload, id: generatedId };
    set((state) => ({ properties: [...state.properties, newProperty] }));
  },
  updateProperty: async (id, data) => {
    const patch = sanitizePropertyPatch(data);
    const response = await fetch(ensurePropertyUrl(id), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (!response.ok) {
      throw new Error("Impossible de mettre a jour la propriete.");
    }
    set((state) => ({
      properties: state.properties.map((property) => (property.id === id ? { ...property, ...patch } : property)),
    }));
  },
  deleteProperty: async (id) => {
    const response = await fetch(ensurePropertyUrl(id), { method: "DELETE" });
    if (!response.ok) {
      throw new Error("Impossible de supprimer la propriete.");
    }
    set((state) => ({
      properties: state.properties.filter((property) => property.id !== id),
      tenants: state.tenants.map((tenant) =>
        tenant.propertyId === id ? { ...tenant, propertyId: null, status: "pending" } : tenant,
      ),
    }));
  },
  addTenant: async (input) => {
    const payload = sanitizeTenantInput(input);
    const { tenants } = get();
    if (payload.propertyId && tenants.some((tenant) => tenant.propertyId === payload.propertyId)) {
      throw new Error("Cette propriete est deja attribuee.");
    }
    const response = await fetch(ensureTenantUrl(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      throw new Error("Impossible d enregistrer le locataire.");
    }
    const data = await response.json();
    const generatedId = typeof data?.name === "string" ? data.name : crypto.randomUUID();
    const newTenant: Tenant = { ...payload, id: generatedId };
    set((state) => ({ tenants: [...state.tenants, newTenant] }));
  },
  updateTenant: async (id, data) => {
    const patch = sanitizeTenantPatch(data);
    const { tenants } = get();
    if (
      patch.propertyId &&
      tenants.some((tenant) => tenant.propertyId === patch.propertyId && tenant.id !== id)
    ) {
      throw new Error("Cette propriete est deja attribuee.");
    }
    const response = await fetch(ensureTenantUrl(id), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (!response.ok) {
      throw new Error("Impossible de mettre a jour le locataire.");
    }
    set((state) => ({
      tenants: state.tenants.map((tenant) => (tenant.id === id ? { ...tenant, ...patch } : tenant)),
    }));
  },
  deleteTenant: async (id) => {
    const response = await fetch(ensureTenantUrl(id), { method: "DELETE" });
    if (!response.ok) {
      throw new Error("Impossible de supprimer le locataire.");
    }
    set((state) => ({
      tenants: state.tenants.filter((tenant) => tenant.id !== id),
    }));
  },
}));
