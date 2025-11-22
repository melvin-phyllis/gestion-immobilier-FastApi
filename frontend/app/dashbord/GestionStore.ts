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
  entryDate: string;
  paymentMonths: number;
};

export type TenantInput = Omit<Tenant, "id">;
export type PropertyInput = Omit<Property, "id">;

export type Message = {
  id: string;
  tenantId: string;
  tenantName: string;
  channel: string;
  subject: string;
  body: string;
  ownerId: string;
  sentAt: string;
};

export type MessageInput = Omit<Message, "id" | "sentAt">;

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
    rent: 1082334,
    charges: 118073,
    ownerId: "admin-1",
  },
  {
    id: "prop-2",
    name: "Studio Cosy",
    address: "8 Rue Oberkampf, Paris",
    status: "vacant",
    type: "Studio",
    bedrooms: 1,
    rent: 583804,
    charges: 59036,
    ownerId: "admin-1",
  },
  {
    id: "prop-3",
    name: "Atelier Canal",
    address: "45 Quai de Jemmapes, Paris",
    status: "occupied",
    type: "Local commercial",
    bedrooms: 0,
    rent: 1344718,
    charges: 150871,
    ownerId: "admin-1",
  },
];

const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");

const adminAccount: Admin = {
  id: "admin-1",
  name: "Emilie Aubert",
  email: "emilie.aubert@example.com",
  role: "Administratrice",
  phone: "+33 6 88 77 11 22",
};

const ensureApiBase = () => {
  if (!apiBaseUrl) {
    throw new Error("NEXT_PUBLIC_API_URL est manquante pour communiquer avec l'API Express.");
  }
  return apiBaseUrl;
};

const propertyEndpoint = (id?: string) => `${ensureApiBase()}/api/properties${id ? `/${id}` : ""}`;
const tenantEndpoint = (id?: string) => `${ensureApiBase()}/api/tenants${id ? `/${id}` : ""}`;
const messageEndpoint = () => `${ensureApiBase()}/api/messages`;

const sanitizeTenantInput = (input: TenantInput) => {
  if (!input.ownerId) {
    throw new Error("ownerId requis pour creer un locataire.");
  }
  const normalizedEntryDate = input.entryDate
    ? new Date(input.entryDate).toISOString().split("T")[0]
    : new Date().toISOString().split("T")[0];
  const months = Math.min(Math.max(Number(input.paymentMonths) || 1, 1), 12);
  return {
    ...input,
    propertyId: input.propertyId ?? null,
    note: input.note?.trim() ? input.note : undefined,
    entryDate: normalizedEntryDate,
    paymentMonths: months,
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
  if ("entryDate" in patch && patch.entryDate) {
    patch.entryDate = new Date(patch.entryDate).toISOString().split("T")[0];
  }
  if ("paymentMonths" in patch && patch.paymentMonths) {
    patch.paymentMonths = Math.min(Math.max(Number(patch.paymentMonths) || 1, 1), 12);
  }
  return patch;
};

const normalizeTenant = (tenant: Tenant): Tenant => ({
  ...tenant,
  propertyId: tenant.propertyId ?? null,
  note: tenant.note ?? undefined,
  entryDate: tenant.entryDate || new Date().toISOString().split("T")[0],
  paymentMonths: tenant.paymentMonths ?? 1,
});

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
  messages: Message[];
  admin: Admin;
  propertiesLoaded: boolean;
  loadingProperties: boolean;
  propertyError: string | null;
  tenantsLoaded: boolean;
  loadingTenants: boolean;
  tenantError: string | null;
  messagesLoaded: boolean;
  loadingMessages: boolean;
  messageError: string | null;
  loadProperties: (force?: boolean) => Promise<void>;
  loadTenants: (force?: boolean) => Promise<void>;
  loadMessages: (force?: boolean, ownerId?: string) => Promise<void>;
  addProperty: (input: PropertyInput) => Promise<void>;
  updateProperty: (id: string, data: Partial<Property>) => Promise<void>;
  deleteProperty: (id: string) => Promise<void>;
  addTenant: (input: TenantInput) => Promise<void>;
  updateTenant: (id: string, data: Partial<Tenant>) => Promise<void>;
  deleteTenant: (id: string) => Promise<void>;
  addMessage: (input: MessageInput) => Promise<void>;
};

export const useGestionStore = create<DashboardState>((set, get) => ({
  properties: initialProperties,
  tenants: [],
  messages: [],
  admin: adminAccount,
  propertiesLoaded: false,
  loadingProperties: false,
  propertyError: null,
  tenantsLoaded: false,
  loadingTenants: false,
  tenantError: null,
  messagesLoaded: false,
  loadingMessages: false,
  messageError: null,
  loadProperties: async (force = false) => {
    if ((get().propertiesLoaded && !force) || get().loadingProperties) {
      return;
    }
    try {
      set({ loadingProperties: true, propertyError: null });
      const response = await fetch(propertyEndpoint());
      if (!response.ok) {
        throw new Error("Impossible de recuperer les proprietes.");
      }
      const properties = ((await response.json()) ?? []) as Property[];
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
      const response = await fetch(tenantEndpoint());
      if (!response.ok) {
        throw new Error("Impossible de recuperer les locataires.");
      }
      const payload = ((await response.json()) ?? []) as Tenant[];
      const tenants = payload.map((tenant) => normalizeTenant(tenant));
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
    const response = await fetch(propertyEndpoint(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      throw new Error("Impossible d enregistrer la propriete.");
    }
    const newProperty = (await response.json()) as Property;
    set((state) => ({ properties: [...state.properties, newProperty] }));
  },
  updateProperty: async (id, data) => {
    const patch = sanitizePropertyPatch(data);
    const response = await fetch(propertyEndpoint(id), {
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
    const response = await fetch(propertyEndpoint(id), { method: "DELETE" });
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
    const response = await fetch(tenantEndpoint(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      throw new Error("Impossible d enregistrer le locataire.");
    }
    const newTenant = normalizeTenant((await response.json()) as Tenant);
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
    const response = await fetch(tenantEndpoint(id), {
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
    const response = await fetch(tenantEndpoint(id), { method: "DELETE" });
    if (!response.ok) {
      throw new Error("Impossible de supprimer le locataire.");
    }
    set((state) => ({
      tenants: state.tenants.filter((tenant) => tenant.id !== id),
    }));
  },
  loadMessages: async (force = false, ownerId?: string) => {
    if ((get().messagesLoaded && !force) || get().loadingMessages) {
      return;
    }
    try {
      set({ loadingMessages: true, messageError: null });
      const url = ownerId
        ? `${messageEndpoint()}?ownerId=${encodeURIComponent(ownerId)}&limit=100`
        : `${messageEndpoint()}?limit=100`;
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error("Impossible de recuperer les messages.");
      }
      const messages = ((await response.json()) ?? []) as Message[];
      set({ messages, loadingMessages: false, messagesLoaded: true });
    } catch (error) {
      set({
        messageError: error instanceof Error ? error.message : "Erreur inattendue lors du chargement des messages.",
        loadingMessages: false,
        messagesLoaded: true,
      });
      throw error;
    }
  },
  addMessage: async (input) => {
    if (!input.ownerId) {
      throw new Error("ownerId requis pour creer un message.");
    }
    const response = await fetch(messageEndpoint(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!response.ok) {
      throw new Error("Impossible d enregistrer le message.");
    }
    const newMessage = (await response.json()) as Message;
    set((state) => ({ messages: [newMessage, ...state.messages] }));
  },
}));
