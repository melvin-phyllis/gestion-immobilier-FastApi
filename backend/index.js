'use strict';

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs/promises');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const Stripe = require('stripe');
require('dotenv').config();

const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'immosphere_dev_secret';
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || '';
const stripe = STRIPE_SECRET_KEY ? new Stripe(STRIPE_SECRET_KEY, { apiVersion: '2024-06-20' }) : null;
const CLIENT_ORIGINS = process.env.CLIENT_ORIGIN
  ? process.env.CLIENT_ORIGIN.split(',').map((origin) => origin.trim())
  : ['http://localhost:3000'];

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
    const { amount, tenantName, tenantEmail, propertyName, successUrl, cancelUrl } = req.body || {};
    if (!amount || Number(amount) <= 0) {
      return res.status(400).json({ message: 'Montant invalide.' });
    }
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      payment_method_types: ['card'],
      customer_email: tenantEmail,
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

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: 'Erreur serveur, veuillez reessayer plus tard.' });
});

ensureAdminUser()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`API Auth demarree sur http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error('Impossible de demarrer le serveur:', error);
    process.exit(1);
  });
