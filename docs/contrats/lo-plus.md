# Extension du contrat : programme LO+ et cartes cadeaux

**Version : 2026-09-22** · complète `02_API_CONTRACTS.md` (kit contract-first, §9 et §10).

Source fonctionnelle : cahier des charges LMIH « Programme de fidélité LO+ et cartes cadeaux »
v1.0 et son prototype HTML. Toutes les règles de calcul vivent dans les handlers MSW
(`src/mocks/loyalty-engine.ts`, `src/mocks/loyalty-members.ts`, `src/mocks/handlers/giftcard.ts`),
qui deviendront les services NestJS. Aucun calcul de points, de palier ou de solde dans React.

Enveloppe et codes d'erreur : identiques au §1 du contrat (`{ data }`, `{ error: { code, message, fields? } }`).

## 1. Changements sur les routes existantes

### `GET /api/v1/loyalty/program`

Les paliers suivent le cahier (§5.2) et remplacent Bronze / Argent / Or / Platine.

| Code | Nom | Achats sur 12 mois | Multiplicateur | Validité des points |
|---|---|---|---|---|
| `BLEU` | Bleu | 0 F | ×1 | 12 mois |
| `SILVER` | Silver | 2 000 000 F | ×1,2 | 12 mois |
| `GOLD` | Gold | 3 000 000 F | ×1,5 | 24 mois |
| `PLATINUM` | Platinium | 5 000 000 F | ×2 | 24 mois |

- `tiers[]` : `code, name, icon, minSpendXof, thresholdLabel, multiplier, pointsValidityMonths, birthdayVoucherXof, shipping, sav, benefits[]`.
  Les champs `minPoints` et `discountRate` sont supprimés (le cahier ne prévoit pas de remise permanente).
- `rewards[]` : le catalogue d'échange, articles actifs seulement :
  `id, icon, category, title, points, description, stock (null = illimité), freeValue`.
- `rules` : `pointValueXof (100), trancheXof (10 000), referrerPoints (50), refereePoints (20), referralMinPurchaseXof (100 000), creditDelayHours (24), note`.
- `events[]` : multiplicateurs d'événement du §5.3, `code, label, multiplier, condition`
  (première transaction ×2, anniversaire ×5 le jour même et ×3 à ±7 jours, Journée LO+ ×2,
  rangement ×1,5, streak ×1,5). La page publique les affiche sans jamais les recalculer.
- `pointsPayment` : bornes du paiement en points (§5.4) — `minPoints (10)`,
  `maxPercent (100)`, `pointValueXof (100)`, `combineRule ("max" | "produit")`.
- `userAccount` reste `null` sur cette route publique (§9 du contrat).

### `POST /api/v1/loyalty/simulations`

- Entrée : `{ annualBudget, referrals }` (le champ `purchaseKind` est supprimé).
- Sortie : `{ points, tierCode, tierName, multiplier, pointsValueXof, birthdayVoucherXof, shipping, note }`.
- Calcul : 12 achats mensuels égaux, cascade du §5.3 avec reliquat de tranche, promotion de palier immédiate.

### `POST /api/v1/loyalty/memberships`

- Sortie : `{ status, cardNumber, tierCode: "BLEU" }` (le champ `welcomePoints` est supprimé).
- `cardNumber` : 12 chiffres avec clé de Luhn, formaté `4052 1800 3219`.

### `GET /api/v1/gift-cards/config` (nouveau, public)

Règles affichées sur la page Carte cadeau, toutes issues de la configuration LO+ :
`minXof (5 000)`, `maxXof (1 000 000)`, `stepXof (1 000)`, `messageMaxLength (200)`,
`validityMonths (12)`, `homeDeliveryFeeXof (2 500)` et
`security { enabled, otpThresholdXof (100 000), otpValidityMinutes (5), maxAttempts (3) }`.
Une modification dans le back-office change immédiatement ce que la page annonce.

### `POST /api/v1/gift-cards`

- Bornes : 5 000 à 1 000 000 FCFA, multiple de 1 000 ; message de 200 caractères au plus.
- Nouveaux champs obligatoires : `buyerName`, `buyerPhone` (9 chiffres au moins), cahier §5.10.1.
- Nouveau canal `deliveryChannel: "HOME"`, réservé au format `PHYSICAL`, avec 2 500 F de frais.
- Sortie : ajout de `deliveryFeeXof` et `totalXof`.
- Statuts de carte : ajout de `SUSPENDED` (suspendue par le client) et `FROZEN` (gelée après 3 contrôles échoués).

## 2. Nouvelles routes : espace membre (session requise, sinon 401)

| Route | Rôle |
|---|---|
| `GET /api/v1/loyalty/me` | Carte, palier, solde, valeur en FCFA, points en attente, points qui expirent sous 30 jours, dette, progression vers le palier suivant |
| `GET /api/v1/loyalty/me/movements` | `{ pending[], movements[] }`, les 50 derniers mouvements, du plus récent au plus ancien |
| `POST /api/v1/loyalty/me/qr` | Jeton de QR dynamique `{ token, issuedAt, expiresAt, validityMinutes: 5 }` ; 403 si la carte est bloquée |
| `GET /api/v1/loyalty/me/exchange` | Catalogue avec `valueXof`, `available` et `unavailableReason` calculés par le serveur |
| `POST /api/v1/loyalty/me/conversions` | `{ rewardId, points? }` (`points` seulement pour un bon à valeur libre) → bon `{ code, title, valueXof, pointsUsed, newBalance, expiresOn }` ; débit FIFO (§5.5) |
| `GET /api/v1/loyalty/me/referrals` | Code de parrainage, règles, partages du mois, filleuls |
| `POST /api/v1/loyalty/me/shares` | `{ network }` : +5 points une fois par réseau et par mois, sinon 409 |
| `GET /api/v1/loyalty/me/challenges` | Défis (progression calculée côté serveur) et badges |

Sécurité (cahier §9.3) : le jeton du QR est émis côté serveur. En production, NestJS le
signe avec une clé qui ne quitte jamais le serveur. Le navigateur ne fait que dessiner le QR.

## 3. Nouvelles routes : cartes cadeaux du client (session requise)

| Route | Rôle |
|---|---|
| `GET /api/v1/gift-cards/mine` | Cartes achetées (`role: "BOUGHT"`) ou reçues (`"RECEIVED"`), avec historique d'utilisation et actions permises (`canSuspend`, `canReactivate`) |
| `POST /api/v1/gift-cards/mine/:id/suspension` | Suspension à la demande du client (carte `ACTIVE` ou `PENDING`), sinon 409 |
| `POST /api/v1/gift-cards/mine/:id/reactivation` | `{ fullName, phoneLast4 }` de l'acheteur ou du bénéficiaire ; 400 avec le nombre d'essais restants, puis 403 et statut `FROZEN` au 3e échec |

Une carte d'un autre client répond 404, comme une carte inexistante.

## 4. Points à valider avec le client (cahier §10)

- Seuil d'exclusion des accessoires : 10 000 F retenu (le texte source évoque aussi 5 000 F).
- Montants des bons d'anniversaire : valeurs du tableau 6.3 retenues (0 / 5 000 / 15 000 / 30 000 F).
- Mode de cumul des événements multiplicateurs : « max » retenu.

## 5. Back-office LO+ (`/api/v1/admin/lo-plus/*`)

Session administrateur requise (401 / 403). Chaque action vérifie, côté serveur, le droit du
**profil actif** parmi les 8 profils du cahier (§3) ; un refus répond 403 et s'inscrit au journal.
En démonstration, le profil se choisit par `PUT /me` ; en production il viendra de
l'authentification du personnel. L'administrateur système ne reçoit aucune donnée nominative
(noms abrégés, soldes `null`).

| Route | Rôle | Droit |
|---|---|---|
| `GET /me` · `PUT /me` `{ staffId }` | Profil actif, droits, matrice des profils, compteurs du menu | — |
| `GET /dashboard` | Indicateurs, rubriques « À traiter », répartition par palier, activité | — |
| `GET /clients?q&tier&status&flag` · `GET /clients/:id` | Liste et fiche Client 360° | — |
| `POST /clients/:id/adjustments` `{ points, motif }` | Appliqué sous `seuilAjustement`, sinon mis en attente | `adjust` |
| `POST /adjustments/:id/decision` `{ approve }` | Quatre yeux : le demandeur ne peut pas valider | `adjust_appr` |
| `POST /clients/:id/block` `{ type, motif }` | `doute`, `demande_client`, `perte`, `vol`, `fraude` | `block` (`gel` suffit pour `doute`) |
| `POST /clients/:id/unblock` | Doute : responsable + vérification ; demande du client : nom, 4 chiffres, naissance ; définitif : refusé | `block` (+ `litige_decide` pour `doute`) |
| `POST /clients/:id/migrate` `{ motif }` | Nouvelle carte, solde et historique conservés | `block` |
| `GET /gift-cards?status&q` · `GET /gift-cards/:id` | Indicateurs, liste, fiche avec actions permises | — |
| `POST /gift-cards/:id/{activate,suspend,reactivate,freeze,unfreeze,block,reissue}` | Cycle de vie de la carte cadeau (§5.10.3) | selon l'action |
| `GET /disputes?status` · `GET /disputes/:id` | Litiges, blocages en cours, dossier de preuves | — |
| `POST /disputes` · `POST /disputes/:id/notes` | Ouverture (carte gelée) et enquête | `litige` |
| `POST /disputes/:id/decision` `{ decision, text, block }` | Quatre yeux : l'ouvreur ne tranche pas | `litige_decide` |
| `GET /catalogue` · `PATCH /catalogue/:id` | Coût, stock, activation des articles | `catalogue` |
| `GET /referrals` · `GET /gamification` · `GET /rules` | Lecture | — |
| `POST /rules/simulate` | Cascade de calcul avec palier, événements et reliquat | — |
| `GET /config` · `POST /config/preview` · `PUT /config` · `PUT /config/tiers` | Paramètres du §5.1 et paliers ; désactiver `cadeauSecurite` exige `confirmSecurityOff: true` | `config` |

La configuration est la source unique des règles : une modification (valeur du point, bornes des
cartes cadeaux, nombre d'essais…) s'applique immédiatement aux routes publiques.

## 6. Paiement de la commande en points et par carte cadeau (checkout)

Extension de `POST /api/v1/checkout/validate` et `POST /api/v1/orders` (§6 du contrat). Le calcul
vit dans `src/mocks/checkout-payments.ts`. Le checkout n'affiche que les montants renvoyés.

Ordre d'imputation : total de la commande (après promo, livraison comprise) → points → carte cadeau
→ reste payé par le mode choisi (`CASH_ON_DELIVERY` ce mois-ci).

### `POST /api/v1/checkout/validate`

- Entrée, champs ajoutés : `pointsToUse?` (entier) ; `giftCard?` `{ code, fullName?, phoneLast4?, otp?, authorizationId? }`.
- Sortie, champs ajoutés :
  - `loyalty` : `eligible, reason, balance, pointValueXof, minPoints, maxPoints, maxPercent, pointsApplied, pointsDiscountXof, pointsToEarn`.
    Minimum `ptsPaiementMin` (10), maximum `ptsPaiementMaxPct` % (100) du total, jamais plus que le solde ;
    session requise ; carte bloquée → non éligible. La part payée en points ne rapporte pas de points.
    Un nombre de points hors bornes répond 400 `VALIDATION_ERROR` avec `fields.pointsToUse`.
  - `giftCard` (`null` sans carte) : `code, status, message, balanceXof, payableXof, appliedXof, balanceAfterXof, validUntil, otpRequired, reasons[], otpDestination, attemptsLeft, authorizationId`.
    `status` : `IDENTITY_REQUIRED` → `OTP_REQUIRED` → `AUTHORIZED`, ou `REJECTED` (inconnue, en attente, suspendue, gelée, épuisée, expirée, sans téléphone connu).
  - `giftCardAppliedXof`, `amountToPayXof` (reste à payer).
- Contrôle du porteur (cahier §5.10.2) : nom et 4 derniers chiffres du téléphone de l'acheteur ou du bénéficiaire ;
  code SMS en plus si la carte a été offerte par une autre personne ou si le montant atteint `cadeauOtpSeuil` (100 000 F).
  Chaque nom, numéro ou code faux compte comme un échec ; au bout de `cadeauEssaisMax` (3), la carte passe `FROZEN`.
  Une fois la carte autorisée, les validations suivantes n'envoient plus que `{ code, authorizationId }` (15 min, lié au panier).

### `POST /api/v1/checkout/gift-card-otp`

- Entrée `{ code }` → `{ destination (masquée), channel: "SMS", validityMinutes, demoMessage }`.
- `demoMessage` n'existe que dans le mock (SMS simulé). En production, le code part par SMS et n'est jamais renvoyé.

### `POST /api/v1/orders`

- Entrée, champs ajoutés : `pointsToUse?`, `giftCardAuthorizationId?`.
- Le serveur recalcule tout. Les cas suivants répondent 409 `CONFLICT` : solde de points changé, autorisation expirée ou déjà utilisée, montant qui exige désormais un code SMS.
- Écritures : débit FIFO des points (mouvement `DEBIT`), débit de la carte (utilisation « Site web », statut `USED` si le solde tombe à 0, journal d'audit), points gagnés mis en attente pendant `delaiCreditH`.
- Sortie `Order`, champs ajoutés : `pointsUsed, pointsDiscountXof, giftCardCode, giftCardAppliedXof, amountToPayXof, pointsToEarn`.

## 7. Règles publiques affichées sur les pages LO+

Les pages publiques ne doivent écrire aucune règle en dur : tout vient du serveur, donc de la
configuration modifiable par le back-office (§5).

### `GET /api/v1/loyalty/program` — champs ajoutés

- `events[]` : `code, label, multiplier, condition` — les six multiplicateurs du §5.3
  (première transaction ×2, anniversaire ×5, fenêtre ±7 jours ×3, Journée LO+ ×2,
  rangement ×1,5, streak ×1,5).
- `pointsPayment` : `minPoints` (`ptsPaiementMin`), `maxPercent` (`ptsPaiementMaxPct`),
  `pointValueXof` (`valeurPoint`), `combineRule` (`cumulEvenements` : `max` ou `produit`).

### `GET /api/v1/gift-cards/config` (nouvelle route publique)

Sortie : `minXof`, `maxXof`, `stepXof`, `messageMaxLength`, `validityMonths`,
`homeDeliveryFeeXof`, et `security` `{ enabled, otpThresholdXof, otpValidityMinutes, maxAttempts }`.

Une modification de la configuration (valeur du point, bornes des cartes, seuil du code SMS)
change donc immédiatement le texte des pages Fidélité LO+ et Carte cadeau.
