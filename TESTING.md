# Plan de tests

Ce document recense les scénarios manuels à exécuter pour couvrir les flux critiques évoqués (authentification, gestion locative, paiements Stripe, rappels automatisés, messagerie). Tous les tests supposent un environnement local avec le backend sur `http://localhost:4000` et le frontend sur `http://localhost:3000`.

## 0. Pré-requis généraux
- Fichier `backend/.env` renseigné : `FIREBASE_DATABASE_URL`, `FIREBASE_DATABASE_SECRET`, `STRIPE_SECRET_KEY` (clé test), `CLIENT_ORIGIN=http://localhost:3000`, `EMAILJS_*` si tests rappels/messagerie, `APP_URL` pour les liens email.
- Firebase Realtime Database prête avec les collections `proprietes`, `locataires`, `messages`.
- Stripe Dashboard (mode test) ouvert pour vérifier les paiements (onglet « Logs »).
- EmailJS : modèle transactionnel (ex. `template_trv2ozc`) comprenant les variables mentionnées dans le template HTML.
- Services lancés dans deux terminaux :
  ```bash
  # Terminal 1
  cd backend && npm install && npm run dev
  
  # Terminal 2
  cd frontend && npm install && npm run dev
  ```

## 1. Authentification (API `/api/auth`)
### Objectif
Vérifier la création d’un admin et la connexion utilisée par le frontend.
### Étapes
1. Créer un utilisateur via cURL :
   ```bash
   curl -X POST http://localhost:4000/api/auth/register \
     -H "Content-Type: application/json" \
     -d '{"name":"Test Owner","email":"owner@example.com","password":"Test123!","phone":"+33123456789"}'
   ```
2. Confirmer la réponse `201` et la présence de l’utilisateur dans `backend/data/users.json`.
3. Se connecter depuis le frontend (page `/login`) avec ces identifiants.
4. Vérifier que `authStorage` (localStorage) contient `token` + `user` et que les appels suivants utilisent bien l’`ownerId` retourné.
### Attendu
Token JWT valide, redirection vers `/dashbord`, absence d’erreurs réseau.

## 2. Chargement des biens et locataires
### Objectif
Garantir que la page `Locations` reflète les associations locataire ↔ bien.
### Étapes
1. Depuis le frontend, se rendre sur `/dashbord/locations`.
2. Observer l’état de chargement ; vérifier qu’aucune erreur toast ne s’affiche.
3. Affecter un locataire à une propriété via `/dashbord/locataires` (formulaire « Ajouter »).
4. Revenir sur `/dashbord/locations` et confirmer que le bien apparaît dans « Biens occupés » avec le nom du locataire.
5. Supprimer l’association (éditer le locataire et mettre « Non assigné ») puis vérifier que le bien repasse en « Biens à commercialiser ».
### Attendu
La liste reflète immédiatement les états (via `useGestionStore`), aucune valeur vide.

## 3. Validation ajout locataire
### Objectif
S’assurer que les restrictions côté backend empêchent les données invalides.
### Étapes
1. Tenter d’ajouter un locataire sans email ou avec un email invalide (`aaaaaaaaaaaa`) → toast d’erreur + réponse `400` (`email_invalid`).
2. Essayer de sélectionner une propriété déjà occupée par un autre locataire → message « Cette propriété est déjà attribuée » (store).
3. Tester les nouveaux champs (date d’entrée, nombre de mois à payer) avec des valeurs hors bornes (<1 ou >12) → erreur de validation.
### Attendu
Les messages côté frontend sont affichés, aucune donnée corrompue en base.

## 4. Paiement Stripe (Checkout)
### Objectif
Valider la création d’une session Checkout et la mise à jour du statut côté UI.
### Étapes
1. Depuis `/dashbord/paiements`, sélectionner un locataire, un nombre de mois (1–12) et lancer le paiement.
2. Stripe doit ouvrir la page de paiement (mode test). Utiliser une carte `4242 4242 4242 4242` pour valider.
3. Après redirection, vérifier que la section « Historique » met d’abord le statut « En attente », puis passe à « Payé » quand on rafraîchit (ou ajoute un `refresh` en cliquant sur le bouton prévu).
4. Dans Stripe Dashboard, confirmer la présence du paiement avec le `metadata.ownerId` et `propertyId` attendus.
5. Tester aussi un cas limite : montant > 999 999,99 € → vérifier que le message d’erreur Stripe s’affiche côté frontend (toast).
### Attendu
Session Checkout créée (`200`), paiement test accepté, historique mis à jour sans erreur console.

## 5. Rappels automatiques / Loyers automatisés
### Objectif
Tester l’endpoint `/api/reminders/upcoming` et la page `/dashbord/loyers`.
### Étapes
1. Dans `backend/.env`, s’assurer que `EMAILJS_SERVICE_ID`, `EMAILJS_REMINDER_TEMPLATE_ID`, `EMAILJS_PUBLIC_KEY` sont présents (sinon le scheduler ne s’exécute pas, mais l’endpoint reste accessible).
2. Appeler l’API manuellement :
   ```bash
   curl http://localhost:4000/api/reminders/upcoming
   ```
3. Vérifier que la réponse contient `reminderDate`, `dueDate`, `totalRecipients` et la liste `reminders`.
4. Aller sur `/dashbord/loyers` : les données doivent s’afficher dans le tableau, avec gestion des états de chargement/erreur.
5. (Optionnel) Forcer le cron : modifier temporairement l’expression dans `scheduleMonthlyReminder` ou utiliser `node -e "require('./backend/index').scheduleMonthlyReminder(true)"` pour tester l’envoi EmailJS (nécessite les secrets).
### Attendu
Retour JSON cohérent, page sans erreurs, emails envoyés en mode test EmailJS si déclenchés.

## 6. Messages de rappel (EmailJS côté web)
### Objectif
S’assurer que l’envoi manuel depuis `/dashbord/loyers` (section Messages de rappel) fonctionne avec le template inline.
### Étapes
1. Vérifier que `NEXT_PUBLIC_EMAILJS_SERVICE_ID`, `NEXT_PUBLIC_EMAILJS_TEMPLATE_ID` (= `template_trv2ozc`), `NEXT_PUBLIC_EMAILJS_PUBLIC_KEY` sont définis dans `frontend/.env.local`.
2. Dans l’interface “Messages de rappel”, sélectionner un ou plusieurs locataires, ajuster le message (variables `{{locataire}}`, etc.) puis envoyer.
3. Vérifier que la requête `POST https://api.emailjs.com/api/v1.0/email/send` répond `200` et que l’historique se met à jour.
4. Tester le cas d’erreur (supprimer un champ requis) → EmailJS renvoie `422`, le composant affiche un message « Impossible d’envoyer l’email » sans exposer la stack.
### Attendu
Email reçu (test EmailJS), UI claire, aucune fuite d’erreur technique à l’utilisateur final.

## 7. Scripts / automatisation
- `npm run lint` (frontend) : doit passer sans erreurs avant livraison.
- Backend : pour l’instant pas de tests automatisés. À envisager : ajouter Vitest + Supertest pour simuler `/api/tenants`, `/api/payments` avec des mocks (TODO).

## Notes & limites
- Les tests Stripe et EmailJS consomment la configuration de test ; ne jamais utiliser de données réelles.
- Le backend repose sur Firebase Realtime DB : purger/seed la base avant la session QA pour garantir un état connu.
- Le job cron n’est pas activable côté UI pour l’instant ; surveillance des logs serveur nécessaire pour confirmer l’envoi mensuel.
