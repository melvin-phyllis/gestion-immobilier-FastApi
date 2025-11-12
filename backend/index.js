'use strict';

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs/promises');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const cron = require('node-cron');
const Stripe = require('stripe');
require('dotenv').config();

const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'immosphere_dev_secret';
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || '';
const FIREBASE_DATABASE_URL = process.env.FIREBASE_DATABASE_URL
  ? process.env.FIREBASE_DATABASE_URL.replace(/\/$/, '')
  : null;
const FIREBASE_DATABASE_SECRET = process.env.FIREBASE_DATABASE_SECRET || null;
const stripe = STRIPE_SECRET_KEY ? new Stripe(STRIPE_SECRET_KEY, { apiVersion: '2024-06-20' }) : null;
const CLIENT_ORIGINS = process.env.CLIENT_ORIGIN
  ? process.env.CLIENT_ORIGIN.split(',').map((origin) => origin.trim())
  : ['http://localhost:3000'];
const DEFAULT_OWNER_ID = process.env.DEFAULT_OWNER_ID || 'admin-1';
const APP_URL = process.env.APP_URL || 'http://localhost:3000';
const EMAIL_LOGO_URL = process.env.EMAIL_LOGO_URL || `${APP_URL.replace(/\/$/, '')}/logo.png`;
const EMAILJS_SERVICE_ID = process.env.EMAILJS_SERVICE_ID || '';
const EMAILJS_REMINDER_TEMPLATE_ID = process.env.EMAILJS_REMINDER_TEMPLATE_ID || '';
const EMAILJS_PUBLIC_KEY = process.env.EMAILJS_PUBLIC_KEY || '';
const REMINDER_ENABLED = EMAILJS_SERVICE_ID && EMAILJS_REMINDER_TEMPLATE_ID && EMAILJS_PUBLIC_KEY;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/i;
const currencyFormatter = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });

const DATA_DIR = path.join(__dirname, 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');

const ADMIN_DEFAULT = {
  name: 'Emilie Aubert',
  email: 'admin@immosphere.fr',
  password: 'Admin!2024',
  role: 'admin',
  phone: '+33 6 88 77 11 22',
};

const app = express();

app.use(
  cors({
    origin: CLIENT_ORIGINS,
    credentials: true,
  }),
);
app.use(express.json());

function ensureFirebaseConfigured() {
  if (!FIREBASE_DATABASE_URL) {
    throw new Error('FIREBASE_DATABASE_URL non configuree pour les operations Firebase.');
  }
}

function buildFirebaseUrl(resource, id) {
  const base = `${FIREBASE_DATABASE_URL}/${resource}${id ? `/${id}` : ''}.json`;
  if (!FIREBASE_DATABASE_SECRET) {
    return base;
  }
  const separator = base.includes('?') ? '&' : '?';
  return `${base}${separator}auth=${encodeURIComponent(FIREBASE_DATABASE_SECRET)}`;
}

async function firebaseRequest(resource, { method = 'GET', id, body } = {}) {
  ensureFirebaseConfigured();
  const url = buildFirebaseUrl(resource, id);
  const headers = {};
  const options = { method, headers };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }
  const response = await fetch(url, options);
  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Firebase error ${response.status}: ${errorBody || response.statusText}`);
  }
  if (response.status === 204) {
    return null;
  }
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

function mapSnapshot(snapshot, type) {
  if (!snapshot || typeof snapshot !== 'object') {
    return [];
  }
  if (type === 'properties') {
    return Object.entries(snapshot).map(([id, value]) => {
      const record = value || {};
      return {
        id,
        name: record.name,
        address: record.address,
        status: record.status || 'vacant',
        type: record.type,
        bedrooms: Number(record.bedrooms) || 0,
        rent: Number(record.rent) || 0,
        charges: Number(record.charges) || 0,
        ownerId: record.ownerId || DEFAULT_OWNER_ID,
      };
    });
  }
  return Object.entries(snapshot).map(([id, value]) => {
    const record = value || {};
    return {
      id,
      name: record.name,
      email: record.email,
      phone: record.phone,
      status: record.status || 'pending',
      propertyId: record.propertyId ?? null,
      ownerId: record.ownerId || DEFAULT_OWNER_ID,
      note: record.note,
      entryDate: record.entryDate || null,
      paymentMonths: ensureRange(Number(record.paymentMonths) || 1, { min: 1, max: 12 })
        ? Number(record.paymentMonths) || 1
        : 1,
    };
  });
}

function sanitizePropertyInput(payload = {}) {
  const name = String(payload.name || '').trim();
  const address = String(payload.address || '').trim();
  const type = String(payload.type || '').trim();
  const status = payload.status || 'vacant';
  const ownerId = String(payload.ownerId || '').trim() || DEFAULT_OWNER_ID;
  if (!name || !address || !type) {
    throw new Error('Nom, adresse et type de propriete sont requis.');
  }
  return {
    name,
    address,
    type,
    status,
    bedrooms: Number(payload.bedrooms) || 0,
    rent: Number(payload.rent) || 0,
    charges: Number(payload.charges) || 0,
    ownerId,
  };
}

function sanitizePropertyPatch(payload = {}) {
  const patch = {};
  if (payload.name !== undefined) patch.name = String(payload.name).trim();
  if (payload.address !== undefined) patch.address = String(payload.address).trim();
  if (payload.type !== undefined) patch.type = String(payload.type).trim();
  if (payload.status !== undefined) patch.status = payload.status;
  if (payload.bedrooms !== undefined) patch.bedrooms = Number(payload.bedrooms) || 0;
  if (payload.rent !== undefined) patch.rent = Number(payload.rent) || 0;
  if (payload.charges !== undefined) patch.charges = Number(payload.charges) || 0;
  return patch;
}

function sanitizeTenantInput(payload = {}) {
  const name = toCleanString(payload.name);
  if (!name) {
    throw createValidationError('Le nom du locataire est requis.');
  }
  const email = toCleanString(payload.email, { lowercase: true });
  if (!email || !isValidEmail(email)) {
    throw createValidationError('Email du locataire invalide.');
  }
  const phone = toCleanString(payload.phone);
  if (!phone || !isValidPhone(phone)) {
    throw createValidationError('Numero de telephone du locataire invalide.');
  }
  const entryDate = toCleanString(payload.entryDate);
  if (!entryDate || !isValidISODate(entryDate)) {
    throw createValidationError('Date d entree du locataire invalide.');
  }
  const paymentMonths = Number(payload.paymentMonths ?? 1);
  if (!ensureRange(paymentMonths, { min: 1, max: 12 })) {
    throw createValidationError('Le nombre de mois a regler doit etre compris entre 1 et 12.');
  }
  const ownerId = toCleanString(payload.ownerId) || DEFAULT_OWNER_ID;
  return {
    name,
    email,
    phone,
    status: payload.status || 'pending',
    propertyId: payload.propertyId ?? null,
    ownerId,
    note: payload.note?.trim() || undefined,
    entryDate,
    paymentMonths,
  };
}

function sanitizeTenantPatch(payload = {}) {
  const patch = {};
  if (payload.name !== undefined) {
    const name = toCleanString(payload.name);
    if (!name) {
      throw createValidationError('Le nom du locataire ne peut pas etre vide.');
    }
    patch.name = name;
  }
  if (payload.email !== undefined) {
    const email = toCleanString(payload.email, { lowercase: true });
    if (!email || !isValidEmail(email)) {
      throw createValidationError('Email du locataire invalide.');
    }
    patch.email = email;
  }
  if (payload.phone !== undefined) {
    const phone = toCleanString(payload.phone);
    if (!phone || !isValidPhone(phone)) {
      throw createValidationError('Numero de telephone du locataire invalide.');
    }
    patch.phone = phone;
  }
  if (payload.status !== undefined) {
    patch.status = payload.status;
  }
  if (payload.propertyId !== undefined) {
    patch.propertyId = payload.propertyId ?? null;
  }
  if (payload.note !== undefined) {
    patch.note = toCleanString(payload.note) || undefined;
  }
  if (payload.entryDate !== undefined) {
    if (payload.entryDate === null) {
      patch.entryDate = null;
    } else {
      const entryDate = toCleanString(payload.entryDate);
      if (!entryDate || !isValidISODate(entryDate)) {
        throw createValidationError('Date d entree du locataire invalide.');
      }
      patch.entryDate = entryDate;
    }
  }
  if (payload.paymentMonths !== undefined) {
    const paymentMonths = Number(payload.paymentMonths);
    if (!ensureRange(paymentMonths, { min: 1, max: 12 })) {
      throw createValidationError('Le nombre de mois a regler doit etre compris entre 1 et 12.');
    }
    patch.paymentMonths = paymentMonths;
  }
  if ('ownerId' in patch) {
    delete patch.ownerId;
  }
  if ('id' in patch) {
    delete patch.id;
  }
  return patch;
}

async function ensureDataStore() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(USERS_FILE);
  } catch {
    await fs.writeFile(USERS_FILE, JSON.stringify([]), 'utf8');
  }
}

async function readUsers() {
  await ensureDataStore();
  const raw = await fs.readFile(USERS_FILE, 'utf8');
  return JSON.parse(raw);
}

async function writeUsers(users) {
  await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2), 'utf8');
}

function sanitizeUser(user) {
  const { passwordHash, ...rest } = user;
  return rest;
}

function toCleanString(value, { lowercase = false } = {}) {
  if (value === undefined || value === null) {
    return null;
  }
  const str = String(value).trim();
  if (!str) {
    return null;
  }
  return lowercase ? str.toLowerCase() : str;
}

function isValidEmail(value) {
  return Boolean(value && EMAIL_REGEX.test(value));
}

function isValidPhone(value) {
  if (!value) {
    return false;
  }
  const digits = value.replace(/\D/g, '');
  return digits.length >= 6;
}

function isValidISODate(value) {
  if (!value) return false;
  const date = new Date(value);
  return !Number.isNaN(date.valueOf());
}

function ensureRange(value, { min, max }) {
  if (!Number.isInteger(value) || value < min || value > max) {
    return false;
  }
  return true;
}

function createValidationError(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

async function sendTemplateEmail(templateParams) {
  const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      service_id: EMAILJS_SERVICE_ID,
      template_id: EMAILJS_REMINDER_TEMPLATE_ID,
      user_id: EMAILJS_PUBLIC_KEY,
      template_params: templateParams,
    }),
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`EmailJS error ${response.status}: ${text}`);
  }
}

async function fetchTenantsAndProperties() {
  const tenantsSnapshot = await firebaseRequest('locataires');
  const tenants = mapSnapshot(tenantsSnapshot, 'tenants');
  const propertiesSnapshot = await firebaseRequest('proprietes');
  const properties = mapSnapshot(propertiesSnapshot, 'properties');
  const propertyDictionary = properties.reduce((acc, property) => {
    acc[property.id] = property;
    return acc;
  }, {});
  return { tenants, propertyDictionary };
}

async function emitMonthlyReminder(lastDayOfMonth) {
  const { tenants, propertyDictionary } = await fetchTenantsAndProperties();
  const dueDateText = lastDayOfMonth.toLocaleDateString('fr-FR');
  const dashboardLink = APP_URL;
  if (!tenants.length) {
    return;
  }
  await Promise.all(
    tenants
      .filter((tenant) => tenant.email)
      .map(async (tenant) => {
        const property = tenant.propertyId ? propertyDictionary[tenant.propertyId] : null;
        const amountValue = (property?.rent || 0) * (tenant.paymentMonths || 1);
        const messageBody =
          `Ceci est un rappel automatique : votre prochain loyer doit être réglé avant le ${dueDateText}.\n\n` +
          `Merci d'anticiper le paiement afin d'éviter toute pénalité.`;
        await sendTemplateEmail({
          to_email: tenant.email,
          to_name: tenant.name,
          email_subject: `Rappel de paiement - échéance du ${dueDateText}`,
          message_body: messageBody,
          property_name: property?.name || 'votre logement',
          amount_due: currencyFormatter.format(amountValue),
          due_date: dueDateText,
          dashboard_link: dashboardLink,
          logo_url: EMAIL_LOGO_URL,
          tenant_name: tenant.name,
          tenant_email: tenant.email,
        });
      }),
  );
}

function scheduleMonthlyReminder() {
  if (!REMINDER_ENABLED) {
    console.warn('[Reminders] Scheduler désactivé : config EmailJS manquante.');
    return;
  }
  let lastReminderKey = null;
  cron.schedule('0 9 * * *', async () => {
    const today = new Date();
    const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    const targetDay = new Date(lastDay);
    targetDay.setDate(lastDay.getDate() - 7);
    const key = `${today.getFullYear()}-${today.getMonth()}`;
    if (today.getDate() !== targetDay.getDate() || lastReminderKey === key) {
      return;
    }
    try {
      await emitMonthlyReminder(lastDay);
      lastReminderKey = key;
      console.log(`[Reminders] Rappels envoyés pour le cycle ${key}.`);
    } catch (error) {
      console.error('[Reminders] Impossible d’envoyer les rappels:', error);
    }
  });
}

function buildStripeMetadata(fields = {}) {
  return Object.entries(fields).reduce((acc, [key, value]) => {
    const cleaned = toCleanString(value);
    if (cleaned !== null) {
      acc[key] = cleaned;
    }
    return acc;
  }, {});
}

function createToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
    },
    JWT_SECRET,
    { expiresIn: '7d' },
  );
}

async function ensureAdminUser() {
  const users = await readUsers();
  const existing = users.find((user) => user.email === ADMIN_DEFAULT.email.toLowerCase());
  if (existing) {
    return;
  }
  const passwordHash = await bcrypt.hash(ADMIN_DEFAULT.password, 10);
  users.push({
    id: crypto.randomUUID(),
    name: ADMIN_DEFAULT.name,
    email: ADMIN_DEFAULT.email.toLowerCase(),
    passwordHash,
    role: ADMIN_DEFAULT.role,
    phone: ADMIN_DEFAULT.phone,
    createdAt: new Date().toISOString(),
  });
  await writeUsers(users);
  console.log('Admin par defaut ajoute:', ADMIN_DEFAULT.email);
}

const authMiddleware = async (req, res, next) => {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Token manquant' });
  }
  const token = header.split(' ')[1];
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload;
    return next();
  } catch (error) {
    return res.status(401).json({ message: 'Token invalide' });
  }
};

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.post('/api/auth/register', async (req, res, next) => {
  try {
    const { name, email, password } = req.body || {};
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Nom, email et mot de passe sont requis.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ message: 'Le mot de passe doit contenir au moins 8 caracteres.' });
    }
    const normalizedEmail = email.toLowerCase();
    const users = await readUsers();
    if (users.some((user) => user.email === normalizedEmail)) {
      return res.status(409).json({ message: 'Un compte existe deja avec cet email.' });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const newUser = {
      id: crypto.randomUUID(),
      name,
      email: normalizedEmail,
      passwordHash,
      role: 'user',
      createdAt: new Date().toISOString(),
    };
    users.push(newUser);
    await writeUsers(users);

    const token = createToken(newUser);
    res.status(201).json({ token, user: sanitizeUser(newUser) });
  } catch (error) {
    next(error);
  }
});

app.post('/api/auth/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ message: 'Email et mot de passe sont requis.' });
    }
    const normalizedEmail = email.toLowerCase();
    const users = await readUsers();
    const user = users.find((item) => item.email === normalizedEmail);
    if (!user) {
      return res.status(401).json({ message: 'Identifiants invalides.' });
    }
    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      return res.status(401).json({ message: 'Identifiants invalides.' });
    }
    const token = createToken(user);
    res.json({ token, user: sanitizeUser(user) });
  } catch (error) {
    next(error);
  }
});

app.get('/api/auth/me', authMiddleware, async (req, res, next) => {
  try {
    const users = await readUsers();
    const user = users.find((item) => item.id === req.user.sub);
    if (!user) {
      return res.status(404).json({ message: 'Utilisateur introuvable.' });
    }
    res.json({ user: sanitizeUser(user) });
  } catch (error) {
    next(error);
  }
});

app.post('/api/payments/checkout', async (req, res, next) => {
  if (!stripe) {
    return res.status(500).json({ message: 'Stripe n est pas configure.' });
  }
  try {
    const {
      amount,
      tenantName,
      tenantEmail,
      tenantId,
      ownerId,
      propertyId,
      propertyName,
      dueDate,
      paymentMonths = 1,
      successUrl,
      cancelUrl,
    } = req.body || {};
    const numericAmount = Number(amount);
    if (!numericAmount || Number.isNaN(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ message: 'Montant invalide.' });
    }
    if (numericAmount > 999999.99) {
      return res
        .status(400)
        .json({ message: 'Le montant total doit etre inferieur ou egal a 999 999,99 EUR pour Stripe.' });
    }
    const normalizedEmail = toCleanString(tenantEmail, { lowercase: true });
    if (!normalizedEmail || !isValidEmail(normalizedEmail)) {
      return res.status(400).json({ message: 'Email du locataire invalide.' });
    }
    const sanitizedTenantId = toCleanString(tenantId);
    if (!sanitizedTenantId) {
      return res.status(400).json({ message: 'Identifiant locataire requis pour creer un paiement.' });
    }
    const months = Number(paymentMonths) || 1;
    if (!ensureRange(months, { min: 1, max: 12 })) {
      return res.status(400).json({ message: 'Le nombre de mois a payer doit etre compris entre 1 et 12.' });
    }
    const metadata = buildStripeMetadata({
      tenantName,
      tenantEmail: normalizedEmail,
      tenantId: sanitizedTenantId,
      ownerId: ownerId || DEFAULT_OWNER_ID,
      propertyName,
      propertyId,
      dueDate: dueDate ? new Date(dueDate).toISOString() : undefined,
      paymentMonths: months,
    });
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      payment_method_types: ['card'],
      customer_email: normalizedEmail || undefined,
      client_reference_id: sanitizedTenantId || undefined,
      metadata,
      payment_intent_data: {
        metadata,
      },
      line_items: [
        {
          price_data: {
            currency: 'eur',
            product_data: {
              name: propertyName ? `Loyer ${propertyName}` : 'Paiement loyer',
              description: tenantName ? `Locataire: ${tenantName}` : undefined,
            },
            unit_amount: Math.round(Number(amount) * 100),
          },
          quantity: 1,
        },
      ],
      success_url: successUrl || `${CLIENT_ORIGINS[0]}/dashbord/paiements?status=success`,
      cancel_url: cancelUrl || `${CLIENT_ORIGINS[0]}/dashbord/paiements?status=cancel`,
    });
    res.json({ sessionId: session.id, url: session.url });
  } catch (error) {
    next(error);
  }
});

app.get('/api/payments/history', async (req, res, next) => {
  if (!stripe) {
    return res.status(500).json({ message: 'Stripe n est pas configure.' });
  }
  try {
    const ownerId = toCleanString(Array.isArray(req.query.ownerId) ? req.query.ownerId[0] : req.query.ownerId);
    const tenantEmailRaw = Array.isArray(req.query.tenantEmail) ? req.query.tenantEmail[0] : req.query.tenantEmail;
    const tenantEmail = toCleanString(tenantEmailRaw, { lowercase: true });
    const tenantId = toCleanString(Array.isArray(req.query.tenantId) ? req.query.tenantId[0] : req.query.tenantId);
    const limitParam = Array.isArray(req.query.limit) ? req.query.limit[0] : req.query.limit;
    const limit = Math.min(Math.max(Number(limitParam) || 20, 1), 50);
    if (!ownerId && !tenantEmail && !tenantId) {
      return res
        .status(400)
        .json({ message: 'ownerId, tenantEmail ou tenantId requis pour interroger l historique des paiements.' });
    }
    const sessions = await stripe.checkout.sessions.list({
      limit: 100,
      expand: ['data.payment_intent'],
    });
    const filtered = sessions.data.filter((session) => {
      const metadata = session.metadata || {};
      if (ownerId && metadata.ownerId !== ownerId) {
        return false;
      }
      if (tenantId && metadata.tenantId !== tenantId) {
        return false;
      }
      if (tenantEmail && (metadata.tenantEmail || '').toLowerCase() !== tenantEmail) {
        return false;
      }
      return true;
    });
    const normalized = filtered.slice(0, limit).map((session) => {
      const metadata = session.metadata || {};
      const paymentIntent =
        session.payment_intent && typeof session.payment_intent === 'object' ? session.payment_intent : null;
      const firstCharge = paymentIntent?.charges?.data?.[0];
      const receiptUrl = firstCharge?.receipt_url || null;
      const paidAt =
        session.payment_status === 'paid' && firstCharge?.created
          ? new Date(firstCharge.created * 1000).toISOString()
          : null;
      return {
        id: session.id,
        amount: session.amount_total ? Number(session.amount_total) / 100 : null,
        currency: session.currency || 'eur',
        paymentStatus: session.payment_status,
        sessionStatus: session.status,
        tenantName: metadata.tenantName || null,
        tenantEmail: metadata.tenantEmail || session.customer_details?.email || null,
        tenantId: metadata.tenantId || null,
        propertyName: metadata.propertyName || null,
        propertyId: metadata.propertyId || null,
        ownerId: metadata.ownerId || null,
        dueDate: metadata.dueDate || null,
        paymentMonths: metadata.paymentMonths ? Number(metadata.paymentMonths) : null,
        createdAt: new Date(session.created * 1000).toISOString(),
        paidAt,
        receiptUrl,
      };
    });
    res.json(normalized);
  } catch (error) {
    next(error);
  }
});

app.get('/api/reminders/upcoming', async (req, res, next) => {
  try {
    const ownerIdParam = toCleanString(
      Array.isArray(req.query.ownerId) ? req.query.ownerId[0] : req.query.ownerId || null,
      { lowercase: false },
    );
    const { tenants, propertyDictionary } = await fetchTenantsAndProperties();
    const filteredTenants = ownerIdParam ? tenants.filter((tenant) => tenant.ownerId === ownerIdParam) : tenants;
    const today = new Date();
    const dueDate = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    const reminderDate = new Date(dueDate);
    reminderDate.setDate(dueDate.getDate() - 7);
    const reminders = filteredTenants
      .filter((tenant) => tenant.email)
      .map((tenant) => {
        const property = tenant.propertyId ? propertyDictionary[tenant.propertyId] : null;
        const amountValue = (property?.rent || 0) * (tenant.paymentMonths || 1);
        return {
          tenantId: tenant.id,
          tenantName: tenant.name,
          tenantEmail: tenant.email,
          propertyName: property?.name || 'Logement',
          amount: amountValue,
          amountFormatted: currencyFormatter.format(amountValue),
          paymentMonths: tenant.paymentMonths || 1,
        };
      });
    res.json({
      reminderDate: reminderDate.toISOString(),
      dueDate: dueDate.toISOString(),
      totalRecipients: reminders.length,
      reminders,
    });
  } catch (error) {
    next(error);
  }
});

app.get('/api/properties', async (_req, res, next) => {
  try {
    const snapshot = await firebaseRequest('proprietes');
    const properties = mapSnapshot(snapshot, 'properties');
    res.json(properties);
  } catch (error) {
    next(error);
  }
});

app.post('/api/properties', async (req, res, next) => {
  try {
    const payload = sanitizePropertyInput(req.body || {});
    const snapshot = await firebaseRequest('proprietes', { method: 'POST', body: payload });
    const id = typeof snapshot?.name === 'string' ? snapshot.name : crypto.randomUUID();
    res.status(201).json({ ...payload, id });
  } catch (error) {
    next(error);
  }
});

app.patch('/api/properties/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const patch = sanitizePropertyPatch(req.body || {});
    await firebaseRequest('proprietes', { method: 'PATCH', id, body: patch });
    res.json({ ...patch, id });
  } catch (error) {
    next(error);
  }
});

app.delete('/api/properties/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    await firebaseRequest('proprietes', { method: 'DELETE', id });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

app.get('/api/tenants', async (_req, res, next) => {
  try {
    const snapshot = await firebaseRequest('locataires');
    const tenants = mapSnapshot(snapshot, 'tenants');
    res.json(tenants);
  } catch (error) {
    next(error);
  }
});

app.post('/api/tenants', async (req, res, next) => {
  try {
    const payload = sanitizeTenantInput(req.body || {});
    const snapshot = await firebaseRequest('locataires', { method: 'POST', body: payload });
    const id = typeof snapshot?.name === 'string' ? snapshot.name : crypto.randomUUID();
    res.status(201).json({ ...payload, id });
  } catch (error) {
    next(error);
  }
});

app.patch('/api/tenants/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const patch = sanitizeTenantPatch(req.body || {});
    await firebaseRequest('locataires', { method: 'PATCH', id, body: patch });
    res.json({ ...patch, id });
  } catch (error) {
    next(error);
  }
});

app.delete('/api/tenants/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    await firebaseRequest('locataires', { method: 'DELETE', id });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

app.use((err, _req, res, _next) => {
  console.error(err);
  if (err && err.statusCode) {
    return res.status(err.statusCode).json({ message: err.message });
  }
  res.status(500).json({ message: 'Erreur serveur, veuillez reessayer plus tard.' });
});

ensureAdminUser()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`API Auth demarree sur http://localhost:${PORT}`);
    });
    scheduleMonthlyReminder();
  })
  .catch((error) => {
    console.error('Impossible de demarrer le serveur:', error);
    process.exit(1);
  });
