# Configuration du Webhook Stripe

## 📋 Vue d'ensemble

Le système de webhook Stripe permet de recevoir automatiquement les notifications de paiement et d'envoyer les factures aux locataires.

## 🚀 Guide Rapide - Développement Local

**Vous n'avez pas de domaine ? Pas de problème !** Utilisez Stripe CLI pour développer en local.

### Installation rapide (5 minutes)

1. **Installez Stripe CLI** :
   ```bash
   # Windows (PowerShell)
   scoop install stripe
   
   # macOS
   brew install stripe/stripe-cli/stripe
   ```

2. **Connectez-vous** :
   ```bash
   stripe login
   ```

3. **Démarrez le forward** (dans un terminal séparé) :
   ```bash
   stripe listen --forward-to localhost:4000/api/payments/webhook
   ```

4. **Copiez le secret affiché** et ajoutez-le dans `backend/.env` :
   ```env
   STRIPE_WEBHOOK_SECRET=whsec_xxxxxxxxxxxxx
   ```

5. **Redémarrez votre serveur backend**

6. **Testez** :
   ```bash
   stripe trigger checkout.session.completed
   ```

✅ **C'est tout !** Votre webhook fonctionne maintenant en local.

---

## 🔧 Configuration Détaillée

### ⚠️ IMPORTANT : Développement Local vs Production

**En développement local (sans domaine)** : Utilisez **Stripe CLI** pour forwarder les webhooks vers localhost  
**En production (avec domaine)** : Créez un webhook dans le Dashboard Stripe

---

## 🏠 Configuration en Développement Local (Sans Domaine)

### Étape 1 : Installation de Stripe CLI

Stripe CLI permet de recevoir les webhooks Stripe sur votre machine locale sans avoir besoin d'un domaine public.

#### Windows

**Option 1 : Avec Scoop (recommandé)**
```powershell
# Installer Scoop si pas déjà installé
Set-ExecutionPolicy RemoteSigned -Scope CurrentUser
irm get.scoop.sh | iex

# Installer Stripe CLI
scoop install stripe
```

**Option 2 : Téléchargement manuel**
1. Allez sur https://github.com/stripe/stripe-cli/releases/latest
2. Téléchargez `stripe_X.X.X_windows_x86_64.zip`
3. Extrayez le fichier `stripe.exe`
4. Ajoutez le dossier au PATH ou placez `stripe.exe` dans un dossier accessible

#### macOS

```bash
# Avec Homebrew
brew install stripe/stripe-cli/stripe

# Ou téléchargez depuis https://github.com/stripe/stripe-cli/releases/latest
```

#### Linux

```bash
# Téléchargez depuis https://github.com/stripe/stripe-cli/releases/latest
# Ou avec votre gestionnaire de paquets
```

### Étape 2 : Connexion à Stripe

Ouvrez un terminal et connectez-vous à votre compte Stripe :

```bash
stripe login
```

Cette commande va :
1. Ouvrir votre navigateur
2. Vous demander d'autoriser Stripe CLI
3. Connecter votre terminal à votre compte Stripe

### Étape 3 : Démarrer le Forward des Webhooks

Dans un terminal, démarrez le forward des webhooks vers votre serveur local :

```bash
stripe listen --forward-to localhost:4000/api/payments/webhook
```

**⚠️ IMPORTANT** : Laissez ce terminal ouvert pendant que vous développez !

Vous verrez quelque chose comme :
```
> Ready! Your webhook signing secret is whsec_xxxxxxxxxxxxx (^C to quit)
```

### Étape 4 : Configurer le Secret Webhook

1. **Copiez le secret** affiché dans le terminal (commence par `whsec_`)
2. **Ajoutez-le dans votre fichier `.env` du backend** :

```env
STRIPE_WEBHOOK_SECRET=whsec_xxxxxxxxxxxxx
```

3. **Redémarrez votre serveur backend** pour prendre en compte la nouvelle variable

### Étape 5 : Tester le Webhook

Dans un **nouveau terminal**, déclenchez un événement de test :

```bash
stripe trigger checkout.session.completed
```

Vous devriez voir :
- Dans le terminal Stripe CLI : La requête reçue et forwardée
- Dans les logs de votre serveur : `[Webhook] Paiement réussi : ...`
- Dans les logs : `[Webhook] Facture envoyée à ...`

### 🎯 Workflow de Développement Local

1. **Terminal 1** : Démarrer le serveur backend
   ```bash
   cd backend
   npm run dev
   ```

2. **Terminal 2** : Démarrer Stripe CLI (laisser ouvert)
   ```bash
   stripe listen --forward-to localhost:4000/api/payments/webhook
   ```

3. **Terminal 3** (optionnel) : Démarrer le frontend
   ```bash
   cd frontend
   npm run dev
   ```

4. **Tester** : Effectuez un paiement de test ou utilisez `stripe trigger`

---

## 🌐 Configuration en Production (Avec Domaine)

### Étape 1 : Créer un Webhook dans Stripe Dashboard

1. **Connectez-vous à votre tableau de bord Stripe** : https://dashboard.stripe.com
2. **Allez dans "Developers" > "Webhooks"**
3. **Cliquez sur "Add endpoint"**
4. **Configurez l'endpoint** :
   - **URL** : `https://votre-domaine.com/api/payments/webhook`
   - **Description** : "Webhook pour les paiements locatifs"
   - **Événements à écouter** : Sélectionnez `checkout.session.completed`

### Étape 2 : Récupérer le Signing Secret

1. Après la création du webhook, cliquez dessus
2. Dans la section "Signing secret", cliquez sur "Reveal"
3. **Copiez le secret** (commence par `whsec_`)

### Étape 3 : Configurer la Variable d'Environnement

Ajoutez dans votre fichier `.env` de production :

```env
STRIPE_WEBHOOK_SECRET=whsec_votre_secret_webhook_production
```

### Étape 4 : Redéployer

Redéployez votre application pour prendre en compte la nouvelle configuration.

## 🎯 Fonctionnement

### Flux de paiement

1. **Le locataire effectue un paiement** via Stripe Checkout
2. **Stripe envoie un webhook** à votre serveur avec l'événement `checkout.session.completed`
3. **Le serveur vérifie la signature** du webhook pour s'assurer qu'il provient de Stripe
4. **Si le paiement est réussi** :
   - Le serveur récupère les détails du paiement (montant, locataire, propriété)
   - Le serveur envoie automatiquement une facture par email au locataire
   - La facture contient :
     - Le montant payé
     - La période facturée
     - La date d'échéance
     - La date de paiement
     - Le lien vers le reçu Stripe (si disponible)

### Sécurité

- ✅ **Vérification de la signature** : Le webhook vérifie que la requête provient bien de Stripe
- ✅ **Validation des données** : Les données sont validées avant l'envoi de la facture
- ✅ **Gestion des erreurs** : Les erreurs sont loggées sans exposer d'informations sensibles

## 📧 Template de facture

Le système utilise le template EmailJS configuré dans `EMAILJS_REMINDER_TEMPLATE_ID` pour envoyer les factures.

### Paramètres du template

Le template reçoit les paramètres suivants :

- `to_email` : Email du locataire
- `to_name` : Nom du locataire
- `email_subject` : Sujet de l'email ("Facture - Paiement reçu pour {propertyName}")
- `message_body` : Corps du message avec les détails du paiement
- `property_name` : Nom de la propriété
- `amount_due` : Montant payé (formaté en EUR)
- `due_date` : Date d'échéance
- `dashboard_link` : Lien vers le dashboard
- `logo_url` : URL du logo
- `tenant_name` : Nom du locataire
- `tenant_email` : Email du locataire

## 🧪 Tester avec de Vrais Paiements (Mode Test)

Pour tester avec de vrais paiements en mode test :

1. **Assurez-vous d'utiliser les clés de test Stripe** :
   - `STRIPE_SECRET_KEY` doit commencer par `sk_test_`
   - `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` doit commencer par `pk_test_`

2. **Utilisez des cartes de test Stripe** :
   - Carte valide : `4242 4242 4242 4242`
   - Date d'expiration : N'importe quelle date future
   - CVC : N'importe quel 3 chiffres
   - Code postal : N'importe quel code postal

3. **Effectuez un paiement depuis votre application** :
   - Le paiement sera traité en mode test
   - Stripe CLI recevra le webhook et le forwardera à votre serveur
   - Votre serveur enverra la facture par email

## 🐛 Dépannage

### Le webhook ne fonctionne pas en développement local

1. **Vérifiez que Stripe CLI est bien démarré** :
   - Le terminal doit afficher `Ready! Your webhook signing secret is...`
   - Le terminal doit rester ouvert pendant le développement

2. **Vérifiez que le serveur backend est démarré** :
   - Le serveur doit être accessible sur `http://localhost:4000`
   - Vérifiez les logs du serveur pour voir s'il reçoit les requêtes

3. **Vérifiez que le webhook secret est correct** :
   - Le secret doit commencer par `whsec_`
   - Vérifiez qu'il n'y a pas d'espaces ou de caractères supplémentaires
   - Le secret doit être celui affiché par `stripe listen`

4. **Vérifiez les logs Stripe CLI** :
   - Stripe CLI affiche chaque webhook reçu
   - Vérifiez qu'il n'y a pas d'erreurs de connexion

5. **Vérifiez les logs du serveur** :
   - Les erreurs sont loggées avec le préfixe `[Webhook]`
   - Vérifiez que le serveur reçoit bien les requêtes
   - Vérifiez les erreurs de validation de signature

### Le webhook ne fonctionne pas en production

1. **Vérifiez que le webhook secret est correct** :
   - Le secret doit commencer par `whsec_`
   - Vérifiez qu'il n'y a pas d'espaces ou de caractères supplémentaires
   - Utilisez le secret du webhook de production (pas celui de développement)

2. **Vérifiez les logs du serveur** :
   - Les erreurs sont loggées avec le préfixe `[Webhook]`
   - Vérifiez que le serveur reçoit bien les requêtes

3. **Vérifiez la configuration Stripe** :
   - L'URL du webhook doit être accessible publiquement (HTTPS)
   - Le webhook doit être activé dans Stripe
   - L'événement `checkout.session.completed` doit être sélectionné
   - Vérifiez que vous utilisez le bon mode (test ou live)

### Les factures ne sont pas envoyées

1. **Vérifiez la configuration EmailJS** :
   - `EMAILJS_SERVICE_ID` doit être configuré
   - `EMAILJS_REMINDER_TEMPLATE_ID` doit être configuré
   - `EMAILJS_PUBLIC_KEY` doit être configuré

2. **Vérifiez les logs** :
   - Les erreurs d'envoi d'email sont loggées
   - Vérifiez que l'email du locataire est valide

3. **Vérifiez le statut du paiement** :
   - Le webhook ne déclenche l'envoi que si `payment_status === 'paid'`
   - Vérifiez que le paiement est bien réussi dans Stripe

## 📚 Ressources

- [Documentation Stripe Webhooks](https://stripe.com/docs/webhooks)
- [Stripe CLI Documentation](https://stripe.com/docs/stripe-cli)
- [EmailJS Documentation](https://www.emailjs.com/docs/)

## ✅ Checklist

### Développement Local

- [ ] Stripe CLI installé
- [ ] Connecté avec `stripe login`
- [ ] `stripe listen` démarré et laissé ouvert
- [ ] Secret webhook copié dans `backend/.env`
- [ ] Serveur backend redémarré
- [ ] Test réussi avec `stripe trigger checkout.session.completed`
- [ ] Paiement de test effectué depuis l'application
- [ ] Facture reçue par email

### Production

- [ ] Variable `STRIPE_WEBHOOK_SECRET` configurée dans `.env` de production
- [ ] Webhook créé dans Stripe Dashboard avec l'URL de production
- [ ] Événement `checkout.session.completed` sélectionné
- [ ] Template EmailJS configuré pour les factures
- [ ] Variables EmailJS configurées (`EMAILJS_SERVICE_ID`, `EMAILJS_REMINDER_TEMPLATE_ID`, `EMAILJS_PUBLIC_KEY`)
- [ ] Test du webhook en production avec un paiement de test
- [ ] Vérification des logs pour confirmer le bon fonctionnement
- [ ] HTTPS activé sur le domaine (requis par Stripe)

---

## 📖 Documentation Complémentaire

- **Guide de développement local** : Voir [DEVELOPPEMENT_LOCAL.md](DEVELOPPEMENT_LOCAL.md)
- **Modifications apportées** : Voir [MODIFICATIONS.md](MODIFICATIONS.md)

