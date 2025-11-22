'use strict';

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs/promises');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const cron = require('node-cron');
const nodemailer = require('nodemailer');
const Stripe = require('stripe');
require('dotenv').config();

const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'locatus_dev_secret';
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || '';
const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET || '';
const FIREBASE_DATABASE_URL = process.env.FIREBASE_DATABASE_URL
  ? process.env.FIREBASE_DATABASE_URL.replace(/\/$/, '')
  : null;
const FIREBASE_DATABASE_SECRET = process.env.FIREBASE_DATABASE_SECRET || null;
const createStripeClient = () => {
  if (process.env.NODE_ENV === 'test' && globalThis.__TEST_STRIPE_CLIENT__) {
    return globalThis.__TEST_STRIPE_CLIENT__;
  }
  if (!STRIPE_SECRET_KEY) {
    return null;
  }
  return new Stripe(STRIPE_SECRET_KEY, { apiVersion: '2024-06-20' });
};
const stripe = createStripeClient();
const CLIENT_ORIGINS = process.env.CLIENT_ORIGIN
  ? process.env.CLIENT_ORIGIN.split(',').map((origin) => origin.trim())
  : ['http://localhost:3000'];
const DEFAULT_OWNER_ID = process.env.DEFAULT_OWNER_ID || 'admin-1';
const APP_URL = process.env.APP_URL || 'http://localhost:3000';
const EMAIL_LOGO_URL = process.env.EMAIL_LOGO_URL || `${APP_URL.replace(/\/$/, '')}/logo.png`;
const SMTP_HOST = process.env.SMTP_HOST || '';
const SMTP_PORT = process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : 587;
const SMTP_SECURE = parseBooleanEnv(process.env.SMTP_SECURE);
const SMTP_USER = process.env.SMTP_USER || '';
const SMTP_PASSWORD = process.env.SMTP_PASSWORD || '';
const MAIL_FROM_NAME = process.env.MAIL_FROM_NAME || 'Locatus';
const MAIL_FROM_ADDRESS =
  process.env.MAIL_FROM_EMAIL || process.env.SMTP_FROM || SMTP_USER || 'no-reply@locatus.local';
const MAIL_FROM = process.env.MAIL_FROM || `${MAIL_FROM_NAME} <${MAIL_FROM_ADDRESS}>`;
const MAIL_REPLY_TO = process.env.MAIL_REPLY_TO || null;
const REMINDER_ENABLED_OVERRIDE = parseBooleanEnv(process.env.REMINDER_ENABLED);
const createMailTransport = () => {
  if (process.env.NODE_ENV === 'test' && globalThis.__TEST_MAIL_TRANSPORT__) {
    return globalThis.__TEST_MAIL_TRANSPORT__;
  }
  if (!SMTP_HOST) {
    return null;
  }
  const secure = SMTP_SECURE !== null ? SMTP_SECURE : SMTP_PORT === 465;
  const transportOptions = {
    host: SMTP_HOST,
    port: SMTP_PORT || 587,
    secure,
  };
  if (SMTP_USER && SMTP_PASSWORD) {
    transportOptions.auth = { user: SMTP_USER, pass: SMTP_PASSWORD };
  }
  return nodemailer.createTransport(transportOptions);
};
const mailTransport = createMailTransport();
const MAILER_CONFIGURED = Boolean(mailTransport);
const REMINDER_ENABLED =
  REMINDER_ENABLED_OVERRIDE !== null ? REMINDER_ENABLED_OVERRIDE : MAILER_CONFIGURED;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/i;
const DISPLAY_CURRENCY = 'XOF';
const STRIPE_CURRENCY = 'xof';
const STRIPE_MAX_AMOUNT = 655959993; // 999 999,99 EUR convertis en F CFA
const ZERO_DECIMAL_CURRENCIES = new Set([
  'bif',
  'clp',
  'djf',
  'gnf',
  'jpy',
  'kmf',
  'krw',
  'mga',
  'pyg',
  'rwf',
  'ugx',
  'vnd',
  'xaf',
  'xof',
  'xpf',
]);
const currencyFormatter = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: DISPLAY_CURRENCY });

function computeStripeUnitAmount(amount) {
  const numeric = Number(amount) || 0;
  return ZERO_DECIMAL_CURRENCIES.has(STRIPE_CURRENCY) ? Math.round(numeric) : Math.round(numeric * 100);
}

const DATA_DIR = path.join(__dirname, 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const USE_IN_MEMORY_USERS = process.env.NODE_ENV === 'test';
let inMemoryUsers = [];

const ADMIN_DEFAULT = {
  name: 'Emilie Aubert',
  email: 'admin@locatus.com',
  password: 'Admin!2024',
  role: 'admin',
  phone: '+33 6 88 77 11 22',
};

function parseBooleanEnv(value) {
  if (value === undefined || value === null) {
    return null;
  }
  const normalized = String(value).trim().toLowerCase();
  if (['1', 'true', 'yes', 'on'].includes(normalized)) {
    return true;
  }
  if (['0', 'false', 'no', 'off'].includes(normalized)) {
    return false;
  }
  return null;
}

function isValidEmail(value) {
  return Boolean(value && EMAIL_REGEX.test(value));
}

function ensureMailerConfigured() {
  if (!mailTransport) {
    throw new Error('Serveur SMTP non configure.');
  }
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatHtmlFromText(text) {
  if (!text) {
    return '';
  }
  const escaped = escapeHtml(text);
  return escaped.replace(/\r?\n/g, '<br>');
}

async function sendMail({ to, subject, text, html, replyTo }) {
  ensureMailerConfigured();
  if (!to || !subject || (!text && !html)) {
    throw new Error('Parametres email incomplets.');
  }
  const payload = {
    from: MAIL_FROM,
    to,
    subject,
    text: text || undefined,
    html: html || formatHtmlFromText(text),
    replyTo: replyTo || MAIL_REPLY_TO || undefined,
  };
  const info = await mailTransport.sendMail(payload);
  try {
    console.log('[Mail] Envoye', subject, Array.isArray(to) ? to.join(', ') : to, info.messageId || '');
  } catch {
    /* ignore log errors */
  }
  return info;
}

const app = express();

app.use(
  cors({
    origin: CLIENT_ORIGINS,
    credentials: true,
  }),
);

// Route webhook Stripe doit être avant express.json() car elle nécessite le body brut
app.post('/api/payments/webhook', express.raw({ type: 'application/json' }), async (req, res, next) => {
  if (!stripe) {
    return res.status(500).json({ message: 'Stripe n est pas configure.' });
  }
  if (!STRIPE_WEBHOOK_SECRET) {
    console.warn('[Webhook] STRIPE_WEBHOOK_SECRET non configure, le webhook ne peut pas etre verifie.');
    return res.status(500).json({ message: 'Configuration webhook manquante.' });
  }
  const sig = req.headers['stripe-signature'];
  if (!sig) {
    return res.status(400).json({ message: 'Signature Stripe manquante.' });
  }
  try {
    const event = stripe.webhooks.constructEvent(req.body, sig, STRIPE_WEBHOOK_SECRET);
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      const metadata = session.metadata || {};
      if (session.payment_status === 'paid') {
        const paymentIntentId = session.payment_intent;
        let paymentIntent = null;
        if (paymentIntentId && typeof paymentIntentId === 'string') {
          paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
        }
        const charge = paymentIntent?.charges?.data?.[0];
        const receiptUrl = charge?.receipt_url || null;
        const tenantEmail = metadata.tenantEmail || session.customer_details?.email;
        const tenantName = metadata.tenantName || 'Locataire';
        const propertyName = metadata.propertyName || 'votre logement';
        const amount = session.amount_total ? Number(session.amount_total) / 100 : 0;
        const dueDate = metadata.dueDate ? new Date(metadata.dueDate).toLocaleDateString('fr-FR') : new Date().toLocaleDateString('fr-FR');
        const paymentMonths = metadata.paymentMonths ? Number(metadata.paymentMonths) : 1;
        if (tenantEmail && isValidEmail(tenantEmail)) {
          const subject = `Facture - Paiement reçu pour ${propertyName}`;
          const messageBody =
            `Bonjour ${tenantName},\n\n` +
            `Nous vous confirmons la réception de votre paiement de ${currencyFormatter.format(amount)} pour ${propertyName}.\n\n` +
            `Détails du paiement :\n` +
            `- Montant : ${currencyFormatter.format(amount)}\n` +
            `- Période : ${paymentMonths} mois\n` +
            `- Date d'échéance : ${dueDate}\n` +
            `- Date de paiement : ${new Date().toLocaleDateString('fr-FR')}\n\n` +
            `${receiptUrl ? `Votre reçu est disponible ici : ${receiptUrl}\n\n` : ''}` +
            `Merci pour votre paiement.\n\n` +
            `${APP_URL ? `Accéder au tableau de bord : ${APP_URL}\n` : ''}`;
          try {
            await sendMail({ to: tenantEmail, subject, text: messageBody });
            console.log(`[Webhook] Facture envoyée à ${tenantEmail} pour le paiement ${session.id}`);
          } catch (emailError) {
            console.error('[Webhook] Erreur lors de l\'envoi de la facture:', emailError);
          }
        }
        console.log(`[Webhook] Paiement réussi : ${session.id} pour ${tenantEmail}`);
      }
    }
    res.json({ received: true });
  } catch (error) {
    console.error('[Webhook] Erreur de traitement:', error);
    if (error.type === 'StripeSignatureVerificationError') {
      return res.status(400).json({ message: 'Signature webhook invalide.' });
    }
    next(error);
  }
});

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
      paymentMonths: normalizeCycleMonths(record.paymentMonths || 1),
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
  const entryDate = normalizeEntryDate(payload.entryDate);
  if (!entryDate || !isValidISODate(entryDate)) {
    throw createValidationError('Date d entree du locataire invalide.');
  }
  const paymentMonths = normalizeCycleMonths(payload.paymentMonths ?? 1);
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
      const entryDate = normalizeEntryDate(payload.entryDate);
      if (!entryDate || !isValidISODate(entryDate)) {
        throw createValidationError('Date d entree du locataire invalide.');
      }
      patch.entryDate = entryDate;
    }
  }
  if (payload.paymentMonths !== undefined) {
    const paymentMonths = normalizeCycleMonths(payload.paymentMonths);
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
  if (USE_IN_MEMORY_USERS) {
    return;
  }
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(USERS_FILE);
  } catch {
    await fs.writeFile(USERS_FILE, JSON.stringify([]), 'utf8');
  }
}

async function readUsers() {
  if (USE_IN_MEMORY_USERS) {
    return inMemoryUsers.map((user) => ({ ...user }));
  }
  await ensureDataStore();
  const raw = await fs.readFile(USERS_FILE, 'utf8');
  return JSON.parse(raw);
}

async function writeUsers(users) {
  if (USE_IN_MEMORY_USERS) {
    inMemoryUsers = users.map((user) => ({ ...user }));
    return;
  }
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

function normalizeEntryDate(value) {
  const cleaned = toCleanString(value);
  if (!cleaned) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(cleaned)) {
    return cleaned;
  }
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(cleaned)) {
    const [day, month, year] = cleaned.split('/');
    return `${year}-${month}-${day}`;
  }
  const parsed = new Date(cleaned);
  if (Number.isNaN(parsed.valueOf())) {
    return null;
  }
  return parsed.toISOString().split('T')[0];
}

function normalizeCycleMonths(value) {
  const months = Number(value);
  if (Number.isNaN(months) || months < 1) {
    return 1;
  }
  return Math.min(Math.max(Math.round(months), 1), 12);
}

function renderMessageTemplate(template, tenant, property) {
  if (!template || typeof template !== 'string') {
    return '';
  }
  const firstName = tenant?.name ? tenant.name.split(' ')[0] : '';
  const replacements = {
    nom: tenant?.name || '',
    name: tenant?.name || '',
    prenom: firstName || tenant?.name || '',
    first: firstName || tenant?.name || '',
    email: tenant?.email || '',
    logement: property?.name || '',
    property: property?.name || '',
    adresse: property?.address || '',
    address: property?.address || '',
  };
  return template.replace(/\{\{\s*(nom|name|prenom|first|email|logement|property|adresse|address)\s*\}\}/gi, (_match, token) => {
    const key = token.toLowerCase();
    return replacements[key] ?? '';
  });
}

function parseEntryDate(value) {
  const normalized = normalizeEntryDate(value);
  if (!normalized) return null;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.valueOf())) {
    return null;
  }
  return parsed;
}

function addMonthsSafe(date, months) {
  const result = new Date(date);
  const targetDay = result.getDate();
  result.setMonth(result.getMonth() + months);
  if (result.getDate() !== targetDay) {
    result.setDate(0);
  }
  return result;
}

function computeNextDueDate(entryDateStr, cycleMonths) {
  if (!entryDateStr) {
    return null;
  }
  const entryDate = parseEntryDate(entryDateStr);
  if (!entryDate) {
    return null;
  }
  const cycle = normalizeCycleMonths(cycleMonths);
  let dueDate = addMonthsSafe(entryDate, cycle);
  dueDate.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  while (dueDate < today) {
    dueDate = addMonthsSafe(dueDate, cycle);
  }
  return dueDate;
}

function createValidationError(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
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
  const dashboardLink = APP_URL;
  if (!tenants.length) {
    return;
  }
  const targetMonth = lastDayOfMonth.getMonth();
  const targetYear = lastDayOfMonth.getFullYear();
  await Promise.all(
    tenants
      .filter((tenant) => tenant.email)
      .map(async (tenant) => {
        const property = tenant.propertyId ? propertyDictionary[tenant.propertyId] : null;
        const cycleMonths = normalizeCycleMonths(tenant.paymentMonths || 1);
        const computedDueDate = computeNextDueDate(tenant.entryDate, cycleMonths);
        if (!computedDueDate || computedDueDate.getMonth() !== targetMonth || computedDueDate.getFullYear() !== targetYear) {
          return;
        }
        const dueDateText = computedDueDate.toLocaleDateString('fr-FR');
        const amountValue = (property?.rent || 0) * cycleMonths;
        const messageBody =
          `Ceci est un rappel automatique : votre prochain loyer doit être réglé avant le ${dueDateText}.\n\n` +
          `Merci d'anticiper le paiement afin d'éviter toute pénalité.`;
        await sendMail({
          to: tenant.email,
          subject: `Rappel de paiement - échéance du ${dueDateText}`,
          text: `${messageBody}\n\nMontant dû : ${currencyFormatter.format(amountValue)}\n${dashboardLink ? `Tableau de bord : ${dashboardLink}\n` : ''}`,
        });
      }),
  );
}

function scheduleMonthlyReminder() {
  if (!REMINDER_ENABLED) {
    console.warn('[Reminders] Scheduler désactivé : configuration SMTP manquante.');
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
    if (numericAmount > STRIPE_MAX_AMOUNT) {
      return res
        .status(400)
        .json({ message: 'Le montant total doit etre inferieur ou egal a 655 959 993 F CFA pour Stripe.' });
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
            currency: STRIPE_CURRENCY,
            product_data: {
              name: propertyName ? `Loyer ${propertyName}` : 'Paiement loyer',
              description: tenantName ? `Locataire: ${tenantName}` : undefined,
            },
            unit_amount: computeStripeUnitAmount(numericAmount),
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
          currency: session.currency || STRIPE_CURRENCY,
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
    today.setHours(0, 0, 0, 0);
    const defaultDueDate = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    const reminders = filteredTenants
      .filter((tenant) => tenant.email)
      .map((tenant) => {
        const property = tenant.propertyId ? propertyDictionary[tenant.propertyId] : null;
        const cycleMonths = normalizeCycleMonths(tenant.paymentMonths || 1);
        const computedDueDate = computeNextDueDate(tenant.entryDate, cycleMonths) || new Date(defaultDueDate);
        const amountValue = (property?.rent || 0) * cycleMonths;
        return {
          tenantId: tenant.id,
          tenantName: tenant.name,
          tenantEmail: tenant.email,
          propertyName: property?.name || 'Logement',
          amount: amountValue,
          amountFormatted: currencyFormatter.format(amountValue),
          paymentMonths: cycleMonths,
          dueDate: computedDueDate.toISOString(),
        };
      });
    const orderedReminders = reminders
      .slice()
      .sort((a, b) => {
        const dateA = a.dueDate ? new Date(a.dueDate).getTime() : 0;
        const dateB = b.dueDate ? new Date(b.dueDate).getTime() : 0;
        return dateA - dateB;
      });
    const nextDueDateIso = orderedReminders[0]?.dueDate || defaultDueDate.toISOString();
    const summaryDueDate = nextDueDateIso ? new Date(nextDueDateIso) : defaultDueDate;
    const reminderDate = new Date(summaryDueDate);
    reminderDate.setDate(reminderDate.getDate() - 7);
    res.json({
      reminderDate: reminderDate.toISOString(),
      dueDate: summaryDueDate.toISOString(),
      totalRecipients: reminders.length,
      reminders,
    });
  } catch (error) {
    next(error);
  }
});

app.post('/api/reminders/send', async (req, res, next) => {
  if (!REMINDER_ENABLED) {
    return res.status(503).json({ message: 'Le service de relance est désactivé (configuration SMTP manquante).' });
  }
  try {
    const { ownerId, tenantIds, dueDate, message } = req.body || {};
    const normalizedOwnerId = toCleanString(ownerId) || DEFAULT_OWNER_ID;
    const tenantFilters = Array.isArray(tenantIds)
      ? tenantIds
          .map((value) => toCleanString(value))
          .filter((value) => Boolean(value))
      : [];
    let dueDateObj;
    if (dueDate) {
      const parsed = new Date(dueDate);
      if (Number.isNaN(parsed.valueOf())) {
        return res.status(400).json({ message: 'Date d echeance invalide.' });
      }
      dueDateObj = parsed;
    } else {
      const today = new Date();
      dueDateObj = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    }
    const { tenants, propertyDictionary } = await fetchTenantsAndProperties();
    const eligibleTenants = tenants.filter((tenant) => tenant.ownerId === normalizedOwnerId && tenant.email);
    const recipients = tenantFilters.length
      ? eligibleTenants.filter((tenant) => tenantFilters.includes(tenant.id))
      : eligibleTenants;
    if (!recipients.length) {
      return res.status(404).json({ message: 'Aucun locataire correspondant pour cette relance.' });
    }
    const dueDateText = dueDateObj.toLocaleDateString('fr-FR');
    const defaultTemplate =
      typeof message === 'string' && message.trim().length
        ? message.trim()
        : `Bonjour {{locataire}},\n\nCeci est un rappel concernant votre loyer de {{montant}} pour {{logement}}, ` +
          `dû avant le {{date}}.\nMerci de procéder au paiement dès que possible.\n`;
    const applyTemplate = (template, context) =>
      template.replace(/\{\{\s*(locataire|montant|date|logement)\s*\}\}/gi, (_match, token) => {
        const key = String(token || '').toLowerCase();
        return context[key] ?? '';
      });
    const results = [];
    let sentCount = 0;
    for (const tenant of recipients) {
      const property = tenant.propertyId ? propertyDictionary[tenant.propertyId] : null;
      const amountValue = (property?.rent || 0) * (tenant.paymentMonths || 1);
      const amountFormatted = currencyFormatter.format(amountValue);
      const context = {
        locataire: tenant.name,
        montant: amountFormatted,
        date: dueDateText,
        logement: property?.name || 'votre logement',
      };
      const messageBody = applyTemplate(defaultTemplate, context);
      try {
        await sendMail({
          to: tenant.email,
          subject: `Rappel de paiement - échéance du ${dueDateText}`,
          text: `${messageBody}\n\nMontant dû : ${amountFormatted}\n${APP_URL ? `Tableau de bord : ${APP_URL}\n` : ''}`,
        });
        sentCount += 1;
        results.push({
          tenantId: tenant.id,
          tenantEmail: tenant.email,
          status: 'sent',
        });
      } catch (error) {
        console.error(`[Reminders] Impossible d envoyer la relance pour ${tenant.id}:`, error);
        results.push({
          tenantId: tenant.id,
          tenantEmail: tenant.email,
          status: 'failed',
          message: error instanceof Error ? error.message : 'Erreur inconnue',
        });
      }
    }
    const logEntry = {
      ownerId: normalizedOwnerId,
      total: results.length,
      sent: sentCount,
      failed: results.length - sentCount,
      dueDate: dueDateObj.toISOString(),
      templatePreview: defaultTemplate.slice(0, 280),
      createdAt: new Date().toISOString(),
      results: results.slice(0, 25),
    };
    try {
      const snapshot = await firebaseRequest('remindersLogs', { method: 'POST', body: logEntry });
      const id = typeof snapshot?.name === 'string' ? snapshot.name : crypto.randomUUID();
      logEntry.id = id;
    } catch (logError) {
      console.warn('[Reminders] Impossible d enregistrer l historique:', logError);
    }
    res.json({
      total: logEntry.total,
      sent: logEntry.sent,
      failed: logEntry.failed,
      dueDate: logEntry.dueDate,
      results,
      logId: logEntry.id || null,
    });
  } catch (error) {
    next(error);
  }
});

app.get('/api/reminders/history', async (req, res, next) => {
  try {
    const ownerIdParam = toCleanString(
      Array.isArray(req.query.ownerId) ? req.query.ownerId[0] : req.query.ownerId || null,
      { lowercase: false },
    );
    const limitParam = Array.isArray(req.query.limit) ? req.query.limit[0] : req.query.limit;
    const limit = Math.min(Math.max(Number(limitParam) || 20, 1), 50);
    const snapshot = await firebaseRequest('remindersLogs');
    if (!snapshot || typeof snapshot !== 'object') {
      return res.json([]);
    }
    const entries = Object.entries(snapshot).map(([id, value]) => ({
      id,
      ownerId: value?.ownerId || DEFAULT_OWNER_ID,
      total: Number(value?.total) || 0,
      sent: Number(value?.sent) || 0,
      failed: Number(value?.failed) || 0,
      dueDate: value?.dueDate || null,
      templatePreview: value?.templatePreview || null,
      createdAt: value?.createdAt || null,
    }));
    const filtered = ownerIdParam ? entries.filter((entry) => entry.ownerId === ownerIdParam) : entries;
    filtered.sort((a, b) => {
      const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return dateB - dateA;
    });
    res.json(filtered.slice(0, limit));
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

app.get('/api/messages', async (req, res, next) => {
  try {
    const ownerIdParam = toCleanString(
      Array.isArray(req.query.ownerId) ? req.query.ownerId[0] : req.query.ownerId || null,
    );
    const tenantIdParam = toCleanString(
      Array.isArray(req.query.tenantId) ? req.query.tenantId[0] : req.query.tenantId || null,
    );
    const limitParam = Array.isArray(req.query.limit) ? req.query.limit[0] : req.query.limit;
    const limit = Math.min(Math.max(Number(limitParam) || 50, 1), 100);
    const snapshot = await firebaseRequest('messages');
    if (!snapshot || typeof snapshot !== 'object') {
      return res.json([]);
    }
    let messages = Object.entries(snapshot).map(([id, value]) => ({
      id,
      ...value,
    }));
    if (ownerIdParam) {
      messages = messages.filter((msg) => msg.ownerId === ownerIdParam);
    }
    if (tenantIdParam) {
      messages = messages.filter((msg) => msg.tenantId === tenantIdParam);
    }
    messages.sort((a, b) => {
      const dateA = a.sentAt ? new Date(a.sentAt).getTime() : 0;
      const dateB = b.sentAt ? new Date(b.sentAt).getTime() : 0;
      return dateB - dateA;
    });
    res.json(messages.slice(0, limit));
  } catch (error) {
    next(error);
  }
});

app.post('/api/messages/send', async (req, res, next) => {
  if (!MAILER_CONFIGURED) {
    return res.status(503).json({ message: 'Aucun serveur SMTP n est configure pour envoyer des messages.' });
  }
  try {
    const { ownerId, tenantIds, subject, body } = req.body || {};
    const sanitizedSubject = typeof subject === 'string' ? subject.trim() : '';
    const sanitizedBody = typeof body === 'string' ? body.trim() : '';
    if (!sanitizedSubject || !sanitizedBody) {
      return res.status(400).json({ message: 'Sujet et message requis pour envoyer un email.' });
    }
    const ids = Array.isArray(tenantIds)
      ? tenantIds
          .map((value) => toCleanString(value))
          .filter((value) => Boolean(value))
      : [];
    if (!ids.length) {
      return res.status(400).json({ message: 'Veuillez selectionner au moins un locataire.' });
    }
    const tenantIdSet = new Set(ids);
    const normalizedOwnerId = toCleanString(ownerId) || DEFAULT_OWNER_ID;
    const { tenants, propertyDictionary } = await fetchTenantsAndProperties();
    const recipients = tenants.filter(
      (tenant) => tenantIdSet.has(tenant.id) && tenant.ownerId === normalizedOwnerId && tenant.email,
    );
    if (!recipients.length) {
      return res.status(404).json({ message: 'Aucun locataire correspondant pour cet envoi.' });
    }
    const results = [];
    let sentCount = 0;
    for (const tenant of recipients) {
      const tenantEmail = toCleanString(tenant.email);
      if (!tenantEmail) {
        results.push({
          tenantId: tenant.id,
          tenantEmail: tenant.email,
          status: 'failed',
          message: 'Adresse email manquante.',
        });
        continue;
      }
      const property = tenant.propertyId ? propertyDictionary[tenant.propertyId] : null;
      const personalizedSubject = renderMessageTemplate(sanitizedSubject, tenant, property) || sanitizedSubject;
      const personalizedBody = renderMessageTemplate(sanitizedBody, tenant, property) || sanitizedBody;
      try {
        const info = await sendMail({
          to: tenantEmail,
          subject: personalizedSubject,
          text: personalizedBody,
        });
        sentCount += 1;
        await firebaseRequest('messages', {
          method: 'POST',
          body: {
            tenantId: tenant.id,
            tenantName: tenant.name,
            channel: 'email',
            subject: personalizedSubject,
            body: personalizedBody,
            ownerId: normalizedOwnerId,
            sentAt: new Date().toISOString(),
          },
        });
        results.push({
          tenantId: tenant.id,
          tenantEmail: tenantEmail,
          status: 'sent',
          messageId: info?.messageId || null,
        });
      } catch (error) {
        console.error('[Messages] Envoi impossible pour', tenant.id, error);
        results.push({
          tenantId: tenant.id,
          tenantEmail: tenant.email,
          status: 'failed',
          message: error instanceof Error ? error.message : 'Erreur inconnue',
        });
      }
    }
    res.json({
      total: results.length,
      sent: sentCount,
      failed: results.length - sentCount,
      results,
    });
  } catch (error) {
    next(error);
  }
});

app.post('/api/messages', async (req, res, next) => {
  try {
    const { tenantId, tenantName, channel, subject, body, ownerId } = req.body || {};
    if (!tenantId || !tenantName || !subject || !body) {
      return res.status(400).json({ message: 'tenantId, tenantName, subject et body sont requis.' });
    }
    const sanitizedOwnerId = toCleanString(ownerId) || DEFAULT_OWNER_ID;
    const sanitizedChannel = toCleanString(channel) || 'email';
    const messageData = {
      tenantId: toCleanString(tenantId),
      tenantName: toCleanString(tenantName),
      channel: sanitizedChannel,
      subject: toCleanString(subject),
      body: toCleanString(body),
      ownerId: sanitizedOwnerId,
      sentAt: new Date().toISOString(),
    };
    const snapshot = await firebaseRequest('messages', { method: 'POST', body: messageData });
    const id = typeof snapshot?.name === 'string' ? snapshot.name : crypto.randomUUID();
    res.status(201).json({ ...messageData, id });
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

if (process.env.NODE_ENV !== 'test') {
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
}

module.exports = {
  app,
  ensureAdminUser,
  scheduleMonthlyReminder,
};
