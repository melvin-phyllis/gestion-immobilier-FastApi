# Modèle conceptuel & logique – ImmoSphere 360

Ce document synthétise la structure fonctionnelle des données manipulées par l’API Express et le front Next.js. Il illustre les entités métiers, leurs relations, ainsi que leur déclinaison logique dans les stockages actuels (Firebase Realtime Database + fichiers JSON locaux).

---

## 1. Modèle Conceptuel de Données (MCD)

```
Propriétaire (Owner)
    id, nom, email, phone, rôle
        │1
        │
        ├───< Gère >───┐
        │              │
        │              │N
Bien/Propriété (Property)
    id, name, adresse, rent, charges, status, ownerId
        │1
        │
        ├───< Occupé par >───┐
        │                    │
        │                    │N
Locataire (Tenant)
    id, name, email, phone, status, entryDate, paymentMonths, notes, propertyId, ownerId
        │1
        │
        ├───< Historise >────────────┐
        │                            │N
Paiement Stripe (PaymentSession)
    id, amount, currency, paymentStatus, dueDate, metadata(tenantId, ownerId, propertyId…)

Locataire
        │1
        │
        ├───< Reçoit >─────────────┐
        │                          │N
Message / Relance (ReminderMessage)
    id, ownerId, tenantId, channel, subject, body, sentAt, status

Campagne de relance (ReminderLog)
    id, ownerId, dueDate, total, sent, failed, templatePreview, results[]
        ▲
        │N
        └─── Regroupe les ReminderMessage envoyés lors d’une action manuelle ou automatique

Utilisateur API (User)
    id, name, email, passwordHash, role, phone, createdAt
        └── pilote les opérations côté back-office (sécurité JWT)
```

### Points clés
- **Owner** représente l’organisation/bailleur et fait office de pivot : toutes les ressources comportent `ownerId`.
- **Property ↔ Tenant** : relation 1:N (une propriété accueille plusieurs locataires successifs, un locataire est associé à un lot à un instant T).
- **Tenant ↔ PaymentSession** : les sessions Stripe conservent les métadonnées pour reconcilier les flux financiers.
- **Tenant ↔ ReminderMessage** : chaque message/email conserve la cible, le canal et la date d’envoi.
- **ReminderLog** agrège les résultats d’une campagne (manuelle via `/api/reminders/send` ou automatique via le cron).
- **User** (fichier `backend/data/users.json`) stocke l’accès back-office (admin ou utilisateur standard).

---

## 2. Modèle Logique de Données (MLD)

### 2.1 Firebase Realtime Database

| Collection | Clé | Champs principaux | Index / remarques |
|------------|-----|-------------------|-------------------|
| `locataires` | `tenantId` | `name`, `email`, `phone`, `status`, `entryDate`, `paymentMonths`, `propertyId`, `ownerId`, `notes` | filtrage par `ownerId`, `tenantId`, `propertyId` dans l’API |
| `proprietes` | `propertyId` | `name`, `address`, `rent`, `charges`, `status`, `ownerId`, `surface`, `notes` | joint via `propertyId` pour enrichir les locataires, paiements & rappels |
| `messages` | `messageId` | `tenantId`, `tenantName`, `ownerId`, `channel`, `subject`, `body`, `sentAt` | accessible via `/api/messages`, filtrable par `ownerId` / `tenantId` |
| `remindersLogs` | `logId` | `ownerId`, `total`, `sent`, `failed`, `dueDate`, `templatePreview`, `results[]` | persistance des campagnes manuelles ou auto |

> Les appels `firebaseRequest(resource, { method, body })` dans `backend/index.js` créent/patchent ces collections.

### 2.2 Stripe

- **Checkout Session** : crée via `/api/payments/checkout`. Métadonnées stockées :
  - `tenantId`, `tenantName`, `tenantEmail`
  - `propertyId`, `propertyName`, `ownerId`
  - `dueDate`, `paymentMonths`, `amount`
- **Webhook `/api/payments/webhook`** : enregistre la confirmation de paiement, enrichit les historiques (via Stripe API ou front).

### 2.3 SMTP / Nodemailer

- **Rappels automatiques** : `scheduleMonthlyReminder()` s’appuie sur Nodemailer pour envoyer les emails si `REMINDER_ENABLED` est vrai.
- **Messages manuels** : `/api/messages/send` et `/api/reminders/send` construisent un sujet/corps et appellent `sendMail` (Nodemailer).

### 2.4 Stockage local (`backend/data/users.json`)

| Champ | Description |
|-------|-------------|
| `id` | UUID utilisateur |
| `name`, `email`, `phone` | Profil |
| `passwordHash` | Hash bcrypt |
| `role` | `admin` / `user` |
| `createdAt` | ISO |

Ce fichier sert d’annuaire minimal pour l’authentification (`/api/auth/register|login`) avant d’adosser Firebase Auth.

---

## 3. Flux métier & usage des données

1. **Mise en route** : création d’un Owner + import Properties + Tenants (CSV/Firebase). Les relations `ownerId`/`propertyId` sont hydratées immédiatement.
2. **Paiements** : le front appelle `/api/payments/checkout`, la session Stripe contient les métadonnées pour rattacher le paiement aux entités locales.
3. **Rappels** :
   - **Automatiques** : cron `scheduleMonthlyReminder()` récupère Tenants + Properties, calcule la prochaine échéance (`computeNextDueDate`) et envoie les emails via Nodemailer si `REMINDER_ENABLED`.
   - **Manuels** : front `/dashbord/loyers` → `/api/reminders/send` -> enregistre `ReminderLog` + `Message` pour chaque locataire ciblé.
4. **Historique & support** : `/api/reminders/history` (logs de campagnes) + `/api/messages` pour garder une trace de toutes les communications.

---

## 4. Recommandations

- **Index Firebase** : créer des règles/index sur `ownerId` pour `locataires`, `proprietes`, `messages`, `remindersLogs` afin d’accélérer les filtrages.
- **Normalisation Owner** : si plusieurs propriétaires doivent partager la même instance, prévoir une collection dédiée `owners` (metadonnées, préférences, branding) et remplacer les IDs figés (`DEFAULT_OWNER_ID`) par une vraie relation FK.
- **Audit paiement** : persister un snapshot des sessions Stripe (dans Firebase `payments`) pour éviter de dépendre uniquement de Stripe lors des exports comptables.
- **Sécurité** : déléguer `User` à Firebase Auth ou un annuaire externe pour multi-tenant, et stocker les rôles/permissions applicatives dans `owners` + `users`.

Ce MCD/MLD doit servir de référence pour toute évolution du domaine (ajout d’états de bail, connecteurs comptables, etc.). N’hésitez pas à compléter ce document lors de l’introduction de nouvelles entités (ex. `contracts`, `workOrders`). 
