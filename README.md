# Locatus

Plateforme complète de gestion locative destinée aux bailleurs qui souhaitent suivre leurs biens, leurs locataires, les paiements Stripe et déclencher facilement des rappels automatisés par email. Le projet est composé d’un backend Express (API + rappels + Stripe) et d’un frontend Next.js 16/React 19 fortement typé (TypeScript + Tailwind CSS).

> **Objectif** : centraliser toutes les actions quotidiennes d’un bailleur (suivi des locations, ajout de locataires, encaissement, relances) dans une seule interface web responsive, tout en conservant un backend extensible et connecté à Firebase.

---

## Sommaire
1. [Architecture & composants](#architecture--composants)
2. [Fonctionnalités principales](#fonctionnalités-principales)
3. [Prérequis](#prérequis)
4. [Configuration des environnements](#configuration-des-environnements)
   - [Backend `.env`](#backend-env)
   - [Frontend `.env.local`](#frontend-envlocal)
5. [Installation & démarrage](#installation--démarrage)
6. [Scripts utiles](#scripts-utiles)
7. [API & intégrations](#api--intégrations)
8. [Qualité & tests](#qualité--tests)
9. [Roadmap rapide](#roadmap-rapide)

---

## Architecture & composants

| Couche     | Techno                                      | Rôle principal                                                                 |
|------------|---------------------------------------------|---------------------------------------------------------------------------------|
| Backend    | Node.js 22 + Express 5                      | API REST, orchestration Stripe/Nodemailer, rappels cron, persistance Firebase |
| Frontend   | Next.js 16 + React 19 + TypeScript          | Interface propriétaire, pages dashboard, intégration Stripe côté client       |
| UI         | TailwindCSS 4 + Daisy UI                    | Design system léger & responsive                                               |
| State      | Zustand 5                                   | Store centralisé pour locataires/propriétés/messages                           |
| Auth       | Firebase Auth                               | Session propriétaire + verification email                                     |
| Persistance| Firebase Realtime DB (+ JSON local users)   | Stocks propriétaires, locataires, propriétés (Firebase) + utilisateurs (JSON) |
| Paiement   | Stripe Checkout                             | Sessions de paiement et suivi historique                                      |
| Emails     | Nodemailer (SMTP)                           | Rappels automatiques + messages personnalisés via serveur SMTP                |
| Cron       | node-cron                                   | Relances automatiques 7 jours avant la prochaine échéance                     |

---

## Fonctionnalités principales

- **Vue tableau de bord** : vision synthétique des locataires, loyers, paiements et actions rapides.
- **Actions rapides** : raccourcis pour ajouter un locataire, configurer un paiement, envoyer un rappel, importer des documents.
- **Paiements Stripe** : création de sessions Checkout, calcul multi-mois (1 à 12), affichage du statut et des reçus, envoi automatique d’un mail de confirmation.
- **Messages de rappel** : envoyer des relances ciblées (manuelles) via Nodemailer/SMTP, gérer les modèles et voir l’historique des campagnes. Les rappels automatiques tournent via cron si l’envoi SMTP est configuré.
- **Locataires / Propriétés / Locations** : CRUD complet, association locataire ⇄ bien, statut, notes internes, cycles de paiement (1 à 12 mois) et date d’entrée.
- **Rappels programmés** : calcul d’échéance par locataire à partir de la date d’entrée + cycle, log des envois, interface dédiée dans `/dashbord/loyers`.
- **Responsivité** : barre latérale desktop, bottom-nav mobile, composants adaptatifs.

---

## Prérequis

- **Node.js** ≥ 20 (testé en 22.x)
- **npm** ≥ 10
- **Firebase** : projet actif (Realtime DB + Auth)
- **Stripe** : compte test + clé secrète (`sk_test...`)
- **SMTP** : serveur (Mailtrap, Gmail, Mailersend, etc.) + identifiants pour Nodemailer
- **Git** (optionnel mais recommandé)

---

## Configuration des environnements

### Backend `.env`
Créer `backend/.env` en vous basant sur l’exemple ci-dessous (toutes les clés sont nécessaires pour activer l’intégralité des fonctionnalités) :

```env
PORT=4000
JWT_SECRET=locatus_dev_secret
CLIENT_ORIGIN=http://localhost:3000

FIREBASE_DATABASE_URL=https://<project>.firebaseio.com/gestion-immobilier
FIREBASE_DATABASE_SECRET= # (optionnel si lecture publique)
DEFAULT_OWNER_ID=admin-1

STRIPE_SECRET_KEY=sk_test_xxx
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=mon-compte@gmail.com
SMTP_PASSWORD=motdepasse-secret
MAIL_FROM="Locatus <mon-compte@gmail.com>"
MAIL_REPLY_TO=support@locatus.com
APP_URL=http://localhost:3000
EMAIL_LOGO_URL=http://localhost:3000/logo.png
# (optionnel) Forcer ou désactiver manuellement le cron de rappels
REMINDER_ENABLED=true
```

> ⚠️ Le SMTP doit accepter les connexions depuis votre serveur (Mailtrap, Gmail App Password, etc.).
> `REMINDER_ENABLED` est facultatif : laissez-le vide pour déclencher automatiquement le cron si le SMTP est configuré.

### Frontend `.env.local`
Dans `frontend/.env.local` :

```env
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
NEXT_PUBLIC_FIREBASE_APP_ID=...
```

---

## Mise en route pour les développeurs : récupérer les secrets

1. **Cloner le dépôt / obtenir l’accès** (GitHub ou archive).
2. **Firebase**
   - Créer un projet ou demander l’ajout à celui existant.
   - Dans Console Firebase → *Realtime Database* → récupérer l’URL (ex. `https://...firebaseio.com/gestion-immobilier`).
   - Si la base n’est pas publique en lecture/écriture, générer un secret (“Database secret”) et le placer dans `FIREBASE_DATABASE_SECRET`.
   - Dans *Project settings* → *General* → *SDK setup and configuration* → récupérer les clés Web (`NEXT_PUBLIC_FIREBASE_*`).
3. **Stripe**
   - Ouvrir l’espace Stripe (mode test) → *Developers* → *API keys* → copier `sk_test_...` et le coller dans `STRIPE_SECRET_KEY`.
   - Vérifier que les webhooks test pointent vers `http://localhost:4000/api/payments/webhook` si besoin.
4. **SMTP / Nodemailer**
   - Utiliser un fournisseur SMTP (Mailtrap, Gmail, Mailersend, OVH…).
   - Créer un utilisateur/app password autorisé à envoyer des mails depuis le backend.
   - Reporter l’hôte, le port, l’utilisateur et le mot de passe dans `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, puis définir `MAIL_FROM` / `MAIL_REPLY_TO`.
5. **Fichiers `.env`**
   - `backend/.env` : dupliquer `backend/.env.example` (`cp backend/.env.example backend/.env`) puis remplir les valeurs ci-dessus.
   - `frontend/.env.local` : idem à partir de l’exemple fourni (`cp frontend/.env.example frontend/.env.local` si présent, sinon créer).

Une fois ces secrets obtenus, vous pouvez lancer les étapes suivantes.

---

## Installation & démarrage

1. **Cloner le dépôt**
   ```bash
   git clone <repo-url>
   cd gestion
   ```

2. **Installer backend**
   ```bash
   cd backend
   npm install
   npm run dev        # http://localhost:4000
   ```

3. **Installer frontend**
   ```bash
   cd ../frontend
   npm install
   npm run dev        # http://localhost:3000
   ```

4. **Connexion** : créer un utilisateur via `/api/auth/register` ou utiliser Firebase Auth pour créer un compte propriétaire (l’email doit être vérifié).

### Démarrage via Docker

Si vous préférez lancer l’application sans installer Node.js localement :

1. Assurez-vous que `backend/.env` et `frontend/.env.local` sont renseignés.
2. Construisez et démarrez les conteneurs :
   ```bash
   docker compose up --build
   ```
3. Les services seront disponibles sur `http://localhost:3000` (frontend) et `http://localhost:4000` (backend API).

---

## Scripts utiles

| Commande                  | Emplacement | Description                                                         |
|---------------------------|-------------|---------------------------------------------------------------------|
| `npm run dev`             | backend     | Express + nodemon (API + cron)                                      |
| `npm start`               | backend     | Express classique (prod)                                            |
| `npm test`                | backend     | Suite Vitest + Supertest (auth, locataires, paiements, rappels)     |
| `npm run dev`             | frontend    | Next.js (mode développement)                                        |
| `npm run build && start`  | frontend    | Build + production                                                  |
| `npm run lint`            | frontend    | ESLint (TypeScript + React)                                         |

---

## API & intégrations

- **Authentification** : `/api/auth/register`, `/api/auth/login`, `/api/auth/me`
- **Locataires** : `/api/tenants` (+ CRUD) – synchronisés avec Firebase `locataires`
- **Propriétés** : `/api/properties` (+ CRUD) – Firebase `proprietes`
- **Paiements** : `/api/payments/checkout`, `/api/payments/history`, webhook `/api/payments/webhook`
- **Rappels** :
  - `GET /api/reminders/upcoming` : renvoie la prochaine échéance pour chaque locataire (en fonction de `entryDate` + `paymentMonths`).
  - `POST /api/reminders/send` : envoie une relance personnalisée via Nodemailer (et loggue l’opération).
  - `GET /api/reminders/history` : retourne les 20 dernières campagnes.
  - Cron quotidien (9h) : déclenche les rappels automatiques si `REMINDER_ENABLED = true`.
- **Messages SMTP côté frontend** : `/dashbord/loyers` (section “Messages de rappel”) appelle `/api/messages/send` (Nodemailer) pour un envoi instantané.

---

## Qualité & tests

- **backend** : tests Vitest/Supertest (`npm test`) couvrant auth, locataires, paiements, rappels (upcoming + send + history). `node-cron` est mocké en test.
- **frontend** : lint (`npm run lint`). Pas encore de tests end-to-end → à envisager (Playwright ou Cypress).
- **Docs QA** : voir `TESTING.md` pour les scénarios manuels (auth, paiements, rappels, messages). Le document liste aussi les variables requises.

---

## Roadmap rapide

- [ ] Ajouter des tests E2E (Playwright) pour les parcours critiques (login, ajout locataire, paiement, relance).
- [ ] Mettre en place une persistance durable pour l’historique des messages (actuellement Firebase `remindersLogs` uniquement).
- [ ] Ajout d’un système de notifications in-app (LuBell bouton) et d’un export CSV des rappels envoyés.
- [ ] Ajouter un rate limiting sur l’API (express-rate-limit) et une validation stricte des variables d’environnement.
- [ ] Déploiement Docker (2 services : `backend`, `frontend`) avec secrets injectés.

---

## Support & contributions

- Les PR sont bienvenues pour améliorer la DX, renforcer la sécurité ou proposer de nouvelles intégrations (ex. SMS).
- Pour toute question sur la configuration (Stripe, Firebase, SMTP), se référer à `ANALYSE_PROJET.md` et `TESTING.md` (ils détaillent les flux et endpoints).

Bonne gestion locative avec **Locatus** !
