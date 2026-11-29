# Paiement en ligne (`modules/paiement`)

Paiement des commandes `EN_LIGNE` par **Wave** et **Orange Money**, en
intégration directe (sans agrégateur). Le paiement appartient au site : le BFF
encaisse chez le prestataire, reçoit son webhook, puis **déclare** le paiement
à l'ERP (contrat §8). L'ERP n'appelle jamais un prestataire.

> **État au 2026-10-06 : en pause, en attente des vrais comptes.** Tout le code
> est écrit et testé (tests unitaires, démonstration de bout en bout sur l'ERP
> local). Aucun paiement réel n'a encore abouti chez Wave ni chez Orange Money.
> La suite est la section [Passer aux vraies API](#passer-aux-vraies-api).

## Parcours du client

1. Au tunnel de commande, le client choisit **Wave** ou **Orange Money** (une
   option par moyen, à côté du paiement à la livraison). Le choix se fait une
   seule fois : le panier n'en propose plus.
2. La commande est créée à l'ERP (`EN_LIGNE`, statut `EN_ATTENTE_PAIEMENT`,
   échéance `paiementEnLigneAvant`).
3. Le site ouvre une session chez le prestataire du moyen choisi, au montant
   **exact** `montantAPayerEnLigne`, et **redirige** le client vers la page du
   prestataire, qui affiche le QR code (ordinateur) ou ouvre l'application
   (téléphone). Comme sur l'ancien site : pas de page QR maison.
4. Le prestataire appelle le webhook du site. Le BFF vérifie son authenticité,
   relit le paiement chez le prestataire quand c'est possible, puis le déclare
   à l'ERP (commande → `EN_ATTENTE_CONFIRMATION`, paiement `PAYEE`).
5. Le client revient sur `/commande/:reference/paiement`, qui **relit la
   commande à l'ERP** : le retour du navigateur n'est jamais une preuve.

**Règle métier : avec Wave et Orange Money, le client ne paie que le montant
de la commande**, ni frais ni taxe. Le BFF n'ajuste jamais le montant envoyé ;
un surcoût affiché par un prestataire se règle avec lui (compte marchand).

## Fichiers

| Fichier                       | Rôle                                                                        |
| ----------------------------- | --------------------------------------------------------------------------- |
| `prestataire.ts`              | Port `PrestatairePaiement` et moyens proposés (`MOYENS_PAIEMENT`)           |
| `config-paiement.ts`          | Lecture de l'environnement ; échec fermé moyen par moyen                    |
| `paiement.module.ts`          | Assemblage : chaque moyen → son prestataire                                 |
| `paiement.service.ts`         | Ouverture de session, traitement du webhook, déclaration ERP, remboursement |
| `journal-paiements.ts`        | Journal en ajout seul, clé d'idempotence des webhooks (**en mémoire**)      |
| `signature.ts`                | HMAC-SHA256 : format `t.corps` (démo) et `t` + corps (Wave)                 |
| `prestataire-demo.ts`         | Prestataire simulé (page `/paiement/demo/:id`, webhook signé)               |
| `prestataire-wave.ts`         | Wave Checkout                                                               |
| `prestataire-orange-money.ts` | Orange Money (API Sonatel)                                                  |

Routes : `POST /api/v1/orders/:reference/payment-session` (`{ method }`),
`GET /api/v1/payments/methods`, `POST /api/v1/payments/webhook/:provider`
(`demo`, `wave`, `orange_money`), et `/api/v1/payments/demo/:sessionId`.

Garanties du service, valables pour tout prestataire :

- une transaction déjà traitée n'a plus d'effet (journal) ; deux webhooks
  identiques simultanés ne font qu'un traitement ;
- refus de l'ERP alors que l'argent est pris (`PAIEMENT_NON_ATTENDU`,
  `PAIEMENT_DEJA_ENREGISTRE`, `MONTANT_PAIEMENT_INCORRECT`…) → remboursement
  **chez le prestataire qui a encaissé**, tracé ;
- ERP, prestataire ou remboursement injoignable → réponse en erreur, pour que
  le prestataire renvoie le webhook ;
- événement sans rapport (test du portail…) → acquitté sans effet.

## Configuration (`.env`)

`PAIEMENT_MOYENS` associe chaque moyen à son prestataire, dans l'ordre
d'affichage. Un moyen dont le prestataire est mal configuré n'est pas proposé
(le serveur écrit « moyen écarté : … » avec la raison) ; sans aucun moyen, le
paiement en ligne est désactivé.

| Variable                    | Prestataire    | Rôle                                                                     |
| --------------------------- | -------------- | ------------------------------------------------------------------------ |
| `PAIEMENT_MOYENS`           | tous           | ex. `WAVE:wave,ORANGE_MONEY:orange_money` ; démo : `WAVE:demo,…`         |
| `SITE_URL_PUBLIQUE`         | tous           | URL publique du site (retours du client, webhooks) ; **https** pour Wave |
| `PAIEMENT_DEMO_SECRET`      | `demo`         | secret HMAC de la démonstration (≥ 32 caractères)                        |
| `WAVE_CLE_API`              | `wave`         | clé API du portail Wave Business                                         |
| `WAVE_SECRET_WEBHOOK`       | `wave`         | secret du webhook (`wave_sn_WHS_…`), stratégie « signing secret »        |
| `WAVE_SECRET_SIGNATURE_API` | `wave`         | facultatif : si la clé API exige des requêtes signées                    |
| `OM_CLIENT_ID`              | `orange_money` | « Clé ID » de l'application du portail Sonatel                           |
| `OM_CLIENT_SECRET`          | `orange_money` | « Clé secret » de l'application                                          |
| `OM_CODE_MARCHAND`          | `orange_money` | code marchand Orange Money (chiffres)                                    |
| `OM_NOM_SITE`               | `orange_money` | facultatif : nom affiché au client (défaut `LO Multimedia`)              |
| `OM_ENVIRONNEMENT`          | `orange_money` | `sandbox` (**seule valeur acceptée aujourd'hui**)                        |
| `OM_SECRET_WEBHOOK`         | `orange_money` | secret **du site** qui signe l'URL de rappel (`openssl rand -hex 32`)    |

En local, les webhooks réels ont besoin d'une URL publique : tunnel
`devtunnels` (`devtunnels host -p 8080 --allow-anonymous`) dans
`SITE_URL_PUBLIQUE`, et le navigateur ouvert **sur cette même URL** (sinon le
cookie de session ne suit pas au retour du paiement).

## État par prestataire

### Démonstration (`demo`)

Fonctionne de bout en bout contre l'ERP local, pour les deux moyens (commande
payée → `EN_ATTENTE_CONFIRMATION` / `PAYEE`). Sert aux tests et au
développement sans clés.

### Wave (`wave`) — prêt, jamais essayé avec une vraie clé

- Session : `POST https://api.wave.com/v1/checkout/sessions` (montant en
  chaîne, sans décimales ; `client_reference` = référence de commande) →
  `wave_launch_url` (`pay.wave.com/c/cos-…`, la page au QR code).
- Webhook `checkout.session.completed` / `payment_failed`, en-tête
  `Wave-Signature: t=…,v1=…` = HMAC-SHA256 de `t` + corps brut, **sans
  séparateur**, plusieurs `v1` possibles. URL déclarée **une fois** dans le
  portail : `<site>/api/v1/payments/webhook/wave`.
- Confirmation : la session est relue (`GET /v1/checkout/sessions/:id`) avant
  la déclaration ; ce sont les valeurs de Wave qui sont déclarées.
- Remboursement : `POST /v1/checkout/sessions/:id/refund` ; refus définitif →
  `A_REMBOURSER` (à la main) ; Wave injoignable → retenté au renvoi du webhook.
- Vérifié : signature conforme à l'exemple de la doc Wave ; l'API répond ses
  erreurs en `{ code, message }` à la racine (la doc annonce `{ error }`) ; les
  deux formes sont lues.
- Pas de bac à sable chez Wave : les essais se font en réel, à petit montant.

### Orange Money (`orange_money`) — bac à sable seulement, paiement non abouti

- Jeton : `POST /oauth/v1/token` (client_credentials), gardé jusqu'à
  expiration (le bac à sable donne 899 s).
- Session : `POST /api/v1/onlinePayment/prepare` (format du SDK officiel
  `@sonatel-os/juf`) → `link`, la page Orange avec QR code et paiement par SMS.
  Référence unique par tentative : `<commande>-<6 caractères>`.
- Webhook : **format et authentification non documentés publiquement**. L'URL
  de rappel porte la commande et un jeton HMAC que seul le site sait calculer
  (`?commande=…&jeton=…`). Un contenu non reconnu est refusé
  (`NOTIFICATION_ILLISIBLE`) et sa forme est écrite dans le journal du serveur,
  chiffres masqués. La lecture actuelle (`status`, `transactionId`, `amount`,
  `reference`) est une **hypothèse** à confirmer.
- Pas d'API de statut connue (pas de `confirmer`) ni de remboursement
  marchand (`A_REMBOURSER`) : la configuration refuse donc la production.
- Vérifié le 2026-10-06 dans le bac à sable : jeton OK, page de paiement
  ouverte avec « LO Multimedia » et le montant exact. **Paiement non abouti** :
  le paiement par SMS demande un OTP (`#144#391#`), impossible à obtenir pour
  un numéro de test ; l'essai de génération par API
  (`POST /api/eWallet/v1/payments/otp`) a répondu « Customer account does not
  exist ». Le format réel du webhook reste donc inconnu.
- Comptes de test du bac à sable (marchand + client, valables quelques
  heures) : `npm run om:comptes-test`.

## Passer aux vraies API

### Wave

1. Portail Wave Business → Développeurs : créer une clé API (accès
   Checkout). Pour les essais, une clé **dédiée au développement** ; ne pas
   toucher à la configuration de l'ancien site.
2. Déclarer le webhook `<SITE_URL_PUBLIQUE>/api/v1/payments/webhook/wave`,
   stratégie **« signing secret »**, événements `checkout.session.completed` et
   `checkout.session.payment_failed`. Copier le secret (affiché une seule fois).
3. `.env` : `WAVE_CLE_API`, `WAVE_SECRET_WEBHOOK` (et
   `WAVE_SECRET_SIGNATURE_API` si la clé l'exige), `PAIEMENT_MOYENS=WAVE:wave,…`,
   `SITE_URL_PUBLIQUE` en https. Redémarrer : aucune ligne « moyen écarté : WAVE ».
4. Bouton de test du webhook dans le portail : le serveur ne doit signaler
   aucune signature refusée.
5. Essai réel à ~100 FCFA (produit bon marché dans l'ERP local, retrait
   gratuit), puis test du remboursement : payer deux fois la même commande
   (deux onglets) ; le second paiement doit être remboursé automatiquement.
6. Production : clé de production, `SITE_URL_PUBLIQUE` = domaine du site,
   webhook de production déclaré dans le portail.

Aucun changement de code attendu, sauf écart constaté pendant l'essai.

### Orange Money

À obtenir de Sonatel (portail connecté au compte LO, support, ou code de
l'ancien site s'il encaissait déjà Orange Money par API) :

- le **format du webhook** de paiement et son authentification ;
- l'**API de statut** d'une transaction ;
- une éventuelle **API de remboursement** marchand ;
- la suppression de la **« Taxe SN »** (0,5 %) ajoutée au client sur la page
  Orange (règle : le client ne paie que la commande) ;
- le rôle du `secret` renvoyé par `prepare`, le format du code marchand
  (nombre pour le SDK, chaîne `"047583"` dans la collection Postman), et
  l'acceptation des numéros en 71 si ce préfixe est bien Orange.

Remplacements dans le code, une fois ces réponses obtenues :

1. `prestataire-orange-money.ts`, `lireWebhook` : lire le format réel (et
   vérifier son authentification si Sonatel en fournit une) ; ajouter un
   exemple réel dans `prestataire-orange-money.test.ts`.
2. `prestataire-orange-money.ts` : ajouter `confirmer` (relecture par l'API de
   statut, comme `prestataire-wave.ts`) et, s'il existe, le remboursement.
3. `config-paiement.ts` : accepter `OM_ENVIRONNEMENT=production`
   (`z.literal("sandbox")` → `z.enum(["sandbox", "production"])`) une fois
   `confirmer` en place ; adapter le test correspondant.
4. Si le webhook n'arrive pas avec l'URL passée à `prepare` : enregistrer l'URL
   par `POST /api/notification/v1/merchantcallback` (corps à obtenir).

Puis `.env` de production : application basculée en « Production » dans le
portail Sonatel (nouvelles clés), vrai `OM_CODE_MARCHAND` de LO,
`OM_ENVIRONNEMENT=production`, `PAIEMENT_MOYENS=…,ORANGE_MONEY:orange_money`.

### Avant la production, pour tous

- **Stockage durable** du journal des paiements (traces financières), des
  sessions et des paniers : aujourd'hui en mémoire, perdu au redémarrage.
  **Bloquant.**
- `PAIEMENT_MOYENS` sans `demo` (la page de démonstration n'est active que si
  un moyen lui est routé).

## Points ouverts

- **Taxe SN Orange Money** : à régler avec Sonatel ; si le webhook porte le
  montant taxe comprise, l'ERP refusera la déclaration (`MONTANT_PAIEMENT_INCORRECT`)
  et le paiement sera marqué à rembourser.
- **Échéance Wave** : la session Wave peut survivre à l'échéance de l'ERP ; un
  paiement tardif est refusé par l'ERP puis remboursé automatiquement.
- **Free Money et carte bancaire** : hors de ce lot (il faudrait un
  agrégateur : PayTech, PayDunya…), à ajouter comme un prestataire de plus.
