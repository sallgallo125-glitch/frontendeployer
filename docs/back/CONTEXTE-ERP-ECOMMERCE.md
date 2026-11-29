# Contexte ERP — branchement du site sur le canal e-commerce (Soda)

> À lire **avant** toute ligne de code touchant l'ERP depuis ce dépôt.
> Récapitulatif rédigé le 2026-10-01 à partir du dépôt `ERP_backend`
> (contrat d'API **v1.3.0**). Ce fichier résume ; en cas de doute, la
> source qui fait foi est le Swagger de l'ERP (voir §2).

## 1. Qui, quoi, pourquoi

- **Développeuse** : Soda (équipe CMS, avec Galo). Gérant du chantier côté
  ERP et propriétaire du contrat d'API : **Fadel**.
- **Chantier** : « hors-lot CMS e-commerce », un MVP de vitrine à livrer vers
  le **2026-10-24** : catalogue en lecture, compte client, commande simple.
  Pas de facturation TVA, pas de fidélité LO+, pas de cartes cadeaux, pas de
  B2B ni de SAV, pas d'OTP SMS et pas de réinitialisation de mot de passe.
- **Étape en cours : Étape 1, démarrage contre le contrat mocké**.
  - Point de contrôle : **vendredi 2026-10-03**.
  - L'ERP expose déjà toutes les routes, avec des **données fictives**
    (`donneesFictives: true` dans `/configuration`). La forme des réponses
    est **définitive** : le passage aux vraies données (Étapes 2-3)
    ne changera ni une route ni un champ.
- **Périmètre de Soda** : comptes clients, livraison, commandes et
  déclaration du paiement en ligne.
  - Le **catalogue** est le périmètre de Galo : ne pas le modifier ici
    sans coordination.
- **Le travail de l'Étape 1 se fait dans CE dépôt (le site / BFF)** :
  brancher le site sur l'ERP. Côté ERP, rien n'est à écrire.

### Ce que l'Étape 1 doit livrer (définition de « terminé »)

- [ ] Site branché sur les comptes clients et le tunnel de commande mock,
      **via le BFF** (jetons ERP conservés côté BFF uniquement).
- [ ] Enveloppe de réponse standard gérée ; `Idempotency-Key` envoyée et
      rejouée à l'identique lors d'un nouvel essai.
- [ ] Paiement en ligne de bout en bout contre le mock :
  - commande `EN_LIGNE`, puis déclaration du paiement ;
  - un webhook rejoué n'a aucun effet ;
  - les refus `PAIEMENT_NON_ATTENDU` et `PAIEMENT_DEJA_ENREGISTRE` sont
    traités par un remboursement côté site.
- [ ] Aucun besoin résolu en contournant le contrat (voir §9).

## 2. Lancer l'ERP en local et sources de vérité

Dans le dépôt `ERP_backend` :

```bash
# .env : ECOMMERCE_CLE_CANAL=<au moins 32 caractères>
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
mise run setup   # une seule fois : docker + dépendances + migrations + seed
mise run dev     # API sur http://localhost:3000
```

| Ressource                         | URL                                                       |
| --------------------------------- | --------------------------------------------------------- |
| Base du canal                     | `http://localhost:3000/api/v1/ecommerce`                  |
| Swagger (fait foi, champ à champ) | `http://localhost:3000/docs/ecommerce`                    |
| OpenAPI JSON (générer le client)  | `http://localhost:3000/docs/ecommerce-json`               |
| Test rapide                       | `curl -H "X-Cle-Canal: <cle>" <base>/configuration`       |

**Règle pour l'agent** : ne jamais deviner un nom de champ, une valeur
d'énumération ou un code d'erreur. Les lire dans l'OpenAPI JSON, et de
préférence **générer les types/le client** à partir de lui.

### Données de démonstration (recréées à chaque démarrage)

Mot de passe commun : `Demo-LOmultimedia-2026`.

| Compte            | Identifiant                             | Particularité                                                                       | Jeton fixe (Swagger)     |
| ----------------- | --------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------ |
| Awa Diop          | `+221770000001` / `awa.diop@exemple.sn` | 2 adresses avec zone, 4 commandes (livrée, en préparation, annulable, payée en ligne) | `demo-acces-awa-diop`    |
| Moussa Fall       | `+221780000002`                         | 1 adresse sans zone (tarif de la région Dakar), aucune commande                       | `demo-acces-moussa-fall` |
| Compte verrouillé | `+221760000003`                         | renvoie toujours `COMPTE_VERROUILLE`                                                  | —                        |

Références de commande au format `DEV-LMP-AAAA-NNNNNN`.

## 3. Architecture imposée

```
Navigateur ──(cookie de session BFF)──> BFF du site ──(X-Cle-Canal + Bearer client)──> ERP
                                            ▲
                         webhook prestataire de paiement (reçu par le site)
```

- **Seul le BFF appelle l'ERP.** Aucun appel direct depuis le navigateur
  ou le mobile. La clé de canal n'apparaît jamais dans le code front ni
  dans un bundle.
- **L'ERP décide, le BFF expose** : prix, disponibilité, frais de
  livraison, total et statut sont calculés par l'ERP. Le BFF ne les
  **recalcule jamais**. Restent au BFF : la session web, le panier
  temporaire, les favoris et les UTM.
- **Le paiement en ligne appartient au site** : le module de paiement du
  site (PayTech, NabooPay, Wave, Orange Money…) encaisse, reçoit les
  webhooks, puis **déclare** le paiement à l'ERP. L'ERP n'appelle jamais
  un prestataire.

## 4. Conventions de l'API ERP

| Sujet          | Règle                                                                                       |
| -------------- | ------------------------------------------------------------------------------------------- |
| Succès         | `{ "success": true, "data": …, "meta": null }`                                              |
| Liste          | `meta: { page, limit, total, totalPages }` ; `?page=1&limit=20`, `limit` ≤ 100              |
| Tri            | `?tri=<VALEUR>` (valeurs fermées, voir Swagger)                                             |
| Erreur         | `{ "success": false, "error": { "code", "message", "details" } }`                           |
| Erreur/champ   | `error.details.champs = { "lignes.0.quantite": ["…"] }`                                     |
| Montants       | entiers en **XOF**, sans centimes, TTC                                                      |
| Dates          | ISO 8601 UTC (`…Z`), qui est aussi l'heure de Dakar                                         |
| Identifiants   | UUID v4                                                                                     |
| Noms de champs | français camelCase (`quantite`, `fraisLivraison`) ; le BFF peut convertir s'il le souhaite  |
| Corrélation    | `X-Request-Id` envoyé par le BFF, renvoyé tel quel ; généré par l'ERP s'il manque           |
| Délais         | 5 s en lecture, 15 s pour `POST /commandes`                                                 |
| Version        | en-tête `X-Version-Contrat` sur chaque réponse                                              |

Compatibilité à respecter côté BFF :

- **ignorer tout champ de réponse inconnu** ;
- accepter les valeurs d'énumération réservées (`PAIEMENT_A_VERIFIER`,
  `A_VERIFIER`, `ECHOUEE`) ;
- pour un code d'erreur ou d'anomalie inconnu, afficher `message`.

Les évolutions mineures (1.x) arrivent sans préavis. Une évolution
majeure passe en `/api/v2` avec un préavis de 30 jours.

### Correspondance avec les noms initialement proposés par l'équipe CMS

| Proposition CMS                                   | Contrat ERP                                         |
| ------------------------------------------------- | --------------------------------------------------- |
| `customerId`                                      | `client.id`                                         |
| `items[].productId` / `quantity`                  | `lignes[].produitId` / `quantite` (+ `varianteId`)  |
| `deliveryMethod: "HOME"`                          | `livraison.mode: "LIVRAISON_DOMICILE"` / `RETRAIT_BOUTIQUE` |
| `deliveryAddress`                                 | `livraison.adresseId` (ou `region` / `zoneLivraisonCode` en anonyme) |
| `subtotal` / `deliveryFee` / `total` / `currency` | `sousTotal` / `fraisLivraison` / `total` / `devise` |
| `validUntil` / `stockValid`                       | `valideJusqua` / `valide` + `anomalies`             |
| `orderId` / `status` / `amount`                   | `id` / `statut` / `total`                           |
| `error.fields`                                    | `error.details.champs`                              |
| `meta.pageSize`                                   | `meta.limit`                                        |

## 5. Authentification

### 5.1 Canal (BFF → ERP)

- En-tête **`X-Cle-Canal: <clé>`** sur **toute** route, y compris les
  routes publiques.
- Clé absente ou fausse → `401 CANAL_NON_AUTHENTIFIE`. Clé non configurée
  côté ERP → `503 CANAL_NON_CONFIGURE`.
- La clé vit dans une variable d'environnement du BFF (`ERP_CLE_CANAL`).
  Elle est fournie par Infisical, jamais commitée.

### 5.2 Client final (session)

- Le **navigateur ne reçoit jamais les jetons ERP**. Il n'a qu'un cookie
  de session BFF (`httpOnly`, `secure`, `sameSite`).
- La session côté serveur conserve `accessToken`, `refreshToken` et
  `client.id`.
- Durées : `accessToken` **15 min** (voir aussi `expireDansSecondes`) ;
  `refreshToken` **30 jours**, rotatif et **à usage unique**.
- Routes client : `Authorization: Bearer <accessToken>`, en plus de la clé
  de canal.
- Si une route client répond `401 CLIENT_NON_AUTHENTIFIE` :
  1. appeler `POST /clients/rafraichir` ;
  2. remplacer **les deux** jetons ;
  3. rejouer la requête **une fois**.
  - Si le rafraîchissement échoue (`SESSION_INVALIDE`), détruire la
    session et renvoyer vers la connexion.
- ⚠️ **Rafraîchissement concurrent interdit**. Réutiliser un
  `refreshToken` déjà consommé révoque **toutes** les sessions du client
  (l'ERP suppose un vol). Le rafraîchissement doit donc être
  **sérialisé par session**, avec un verrou ou une promesse partagée.
- Mot de passe : 12 à 128 caractères. Verrouillage de 15 min après 5
  échecs.
- Le message d'échec est identique pour un identifiant inconnu et pour un
  mauvais mot de passe : ne pas chercher à les distinguer.

## 6. Routes v1 (base `/api/v1/ecommerce`)

« public » = clé de canal seule ; « client » = clé de canal **et** jeton
client.

| Méthode et chemin                                   | Accès  | Rôle                                                                 |
| --------------------------------------------------- | ------ | -------------------------------------------------------------------- |
| `GET /configuration`                                | public | Version, limites, durées, modes de paiement actifs : relire ~5 min   |
| `GET /livraison/options`                            | public | Modes, 14 régions (Dakar par défaut), zones, boutiques de retrait    |
| `POST /clients/inscription`                         | public | Crée le compte **et** ouvre la session                               |
| `POST /clients/connexion`                           | public | Téléphone **ou** e-mail + mot de passe                               |
| `POST /clients/rafraichir`                          | public | Rotation des jetons                                                  |
| `POST /clients/deconnexion`                         | client | Ferme la session du `refreshToken` fourni                            |
| `GET` / `PATCH /clients/moi`                        | client | Profil (le téléphone ne se modifie pas en v1), `consentements`       |
| `PATCH /clients/moi/mot-de-passe`                   | client | Change le mot de passe, renvoie une session neuve                    |
| `GET` / `POST /clients/moi/adresses`                | client | Carnet (10 max, une par défaut)                                      |
| `PATCH` / `DELETE /clients/moi/adresses/:adresseId` | client | Modifier / supprimer une adresse                                     |
| `POST /commandes/validation`                        | public | Revalide un panier : prix, dispo, frais, total, anomalies            |
| `POST /commandes`                                   | client | Passe la commande (`Idempotency-Key`, `totalAttendu`)                |
| `GET /commandes`                                    | client | Liste paginée, filtre `statut`                                       |
| `GET /commandes/:reference`                         | client | Détail + historique des statuts                                      |
| `POST /commandes/:reference/annulation`             | client | Annulation par le client (idempotente)                               |
| `POST /commandes/:reference/paiement-en-ligne`      | public | Déclaration d'un paiement encaissé par le site (depuis le webhook)   |

Les routes catalogue (`/catalogue/...`) relèvent de Galo.

## 7. Règles métier à respecter dans le site

### 7.1 Inscription, profil et adresses

- Inscription :
  - champs : prénom, nom, téléphone, ville, e-mail facultatif, première
    adresse facultative ;
  - le téléphone est normalisé en E.164 (`77 000 00 01` →
    `+221770000001`) et il n'existe **qu'un compte par numéro**.
- `COMPTE_CLIENT_EXISTANT` : `details.champ` vaut `telephone` ou `email`.
  Afficher l'erreur sous ce champ.
- Connexion :
  - `IDENTIFIANTS_INVALIDES` : message générique ;
  - `COMPTE_VERROUILLE` : afficher `details.deverrouillageLe`.
- Changement de mot de passe :
  - `MOT_DE_PASSE_ACTUEL_INCORRECT` (422) : la session reste valide ;
  - en cas de succès, **remplacer les jetons** par ceux de la réponse.
- Adresse, saisie en trois temps :
  1. région, Dakar présélectionnée, obligatoire ;
  2. **zone facultative**, filtrée sur la région choisie ;
  3. adresse tapée librement : `ville`, `commune`, `adresse`,
     `indications`, plus `destinataire`, `telephone` et `libelle`
     facultatifs.
- Les régions et les zones viennent **toujours** de
  `GET /livraison/options` : jamais de grille codée en dur.
- Erreurs d'adresse :
  - `ZONE_LIVRAISON_INTROUVABLE` : zone inconnue, ou appartenant à une
    autre région ;
  - `LIMITE_ADRESSES_ATTEINTE` : plus de 10 adresses ;
  - `ADRESSE_INTROUVABLE`.

### 7.2 Panier et validation

- Le panier vit dans le BFF. `POST /commandes/validation` est à appeler à
  chaque changement du panier et avant le paiement. Elle est accessible
  sans compte.
- Corps de la requête :
  - `lignes[]` : `produitId`, `varianteId` facultatif, `quantite` ;
  - `livraison` : `mode`, puis selon le cas :
    - `region` / `zoneLivraisonCode` (ceux de l'adresse choisie si le
      client est connecté) ;
    - `boutiqueId` (obligatoire en `RETRAIT_BOUTIQUE`).
  - `adresseId` ne s'utilise que dans `POST /commandes`.
- Les **anomalies** ne sont jamais une erreur HTTP. Elles sont toutes
  listées à la fois : **afficher toutes**, chacune sur sa ligne
  (`produitId` / `varianteId`, `null` pour une anomalie de commande).
  - Codes : `PRODUIT_INTROUVABLE`, `VARIANTE_INTROUVABLE`,
    `VARIANTE_OBLIGATOIRE`, `PRODUIT_EN_RUPTURE`, `QUANTITE_INSUFFISANTE`,
    `QUANTITE_MAX_DEPASSEE`, `LIGNE_EN_DOUBLE`,
    `NOMBRE_LIGNES_MAX_DEPASSE`, `ZONE_LIVRAISON_INTROUVABLE`,
    `BOUTIQUE_INTROUVABLE`, `ADRESSE_INTROUVABLE`,
    `MODE_PAIEMENT_INCOMPATIBLE`.
  - `QUANTITE_INSUFFISANTE` porte `details.quantiteDisponible`.
- Frais de livraison :
  - ce sont ceux de la zone si elle a un tarif, sinon ceux de la région ;
  - si `fraisLivraison: null` et `fraisLivraisonAConfirmer: true`,
    afficher « frais à confirmer par téléphone » ;
  - le retrait en boutique est gratuit.
- `valideJusqua` est indicatif (15 min). **Aucune réservation de stock**
  n'a lieu à la validation.
- Conserver le `total` affiché au client : ce sera le `totalAttendu`.

### 7.3 Création de commande

- **Pas de commande sans compte en v1** (décision arrêtée).
- **`Idempotency-Key` obligatoire** :
  - un UUID v4 **par tentative**, gardé en session jusqu'à la réponse ;
  - en cas de délai dépassé ou de coupure, rejouer avec **la même clé**.
    L'ERP renvoie la même commande (`201`, `Idempotent-Replayed: true`) ;
  - même clé avec un contenu différent → `422 CLE_IDEMPOTENCE_REUTILISEE`
    (bug du BFF) ;
  - après un refus, générer une **nouvelle** clé pour la commande corrigée.
- `totalAttendu` est obligatoire. S'il diffère du total recalculé →
  `409 TOTAL_MODIFIE` avec `details.totalActuel` : rien n'est créé, faire
  reconfirmer le client.
- Autres erreurs :
  - `COMMANDE_INVALIDE` avec `details.anomalies`, par exemple une rupture
    survenue entre la validation et la commande ;
  - `MODE_PAIEMENT_INDISPONIBLE` : mode désactivé côté ERP, en proposer un
    autre.
- Modes de paiement :

  | Mode             | Livraison              | Où se règle le paiement                                                                  |
  | ---------------- | ---------------------- | ---------------------------------------------------------------------------------------- |
  | `A_LA_LIVRAISON` | domicile uniquement    | tout au livreur                                                                          |
  | `EN_BOUTIQUE`    | retrait uniquement     | tout à la caisse                                                                         |
  | `EN_LIGNE`       | domicile **ou** retrait | sur le site, frais connus compris ; des frais encore « à confirmer » se règlent au livreur |

  Toute autre combinaison → anomalie `MODE_PAIEMENT_INCOMPATIBLE`. Les
  modes actifs sont donnés par `/configuration`.
- Une commande passée **fige l'adresse et les prix** : modifier ensuite le
  carnet ou le catalogue ne la change pas.

### 7.4 Statuts et suivi

```
EN_ATTENTE_PAIEMENT (EN_LIGNE seulement)
  → EN_ATTENTE_CONFIRMATION (statut initial des autres modes)
  → CONFIRMEE → EN_PREPARATION → PRETE_POUR_RETRAIT | EXPEDIEE → LIVREE
Avant préparation : ANNULEE. EN_LIGNE non payée dans le délai : EXPIREE.
Réservé : PAIEMENT_A_VERIFIER.
Paiement : EN_ATTENTE, PAYEE, REMBOURSEE (réservés : A_VERIFIER, ECHOUEE).
```

- Suivi **par interrogation** de `GET /commandes/:reference`. Il n'y a
  pas de webhook sortant en v1.
- Les statuts avancent côté ERP : l'équipe appelle le client, choisit le
  site de prélèvement, réserve le stock puis remet la commande au livreur.
  Le site ne fait que lire ces statuts.
- Annulation :
  - afficher le bouton **uniquement si `annulable === true`**, sans
    recalculer la règle ;
  - une commande payée en ligne n'est jamais annulable par le client :
    l'annulation passe par l'équipe, qui rembourse ;
  - `ANNULATION_IMPOSSIBLE` porte `details.statutActuel`.

## 8. Paiement en ligne (le plus sensible)

1. `POST /commandes` avec `modePaiement: EN_LIGNE` → `201`, statut
   `EN_ATTENTE_PAIEMENT`. Lire deux champs :
   - **`montantAPayerEnLigne`** : le montant exact à encaisser ;
   - **`paiementEnLigneAvant`** : l'échéance, 30 min.
2. Le module de paiement du site ouvre la session chez le prestataire
   **pour ce montant exact**, avec une expiration ≤ l'échéance.
3. Le webhook du prestataire est **reçu par le site**. Son secret reste
   dans le site et n'est jamais transmis à l'ERP.
4. Après vérification de la signature, le BFF appelle
   `POST /commandes/:reference/paiement-en-ligne`, avec la clé de canal
   seule (pas de jeton client). Corps :
   - `prestataire` et `moyen` : codes libres en majuscules (`PAYTECH`,
     `NABOOPAY`, `WAVE`, `ORANGE_MONEY`, `CARTE`…) ;
   - `referenceTransaction`, `montant`, `payeLe`.
   - Réponse `200` : commande `EN_ATTENTE_CONFIRMATION`, paiement `PAYEE`.
5. **Rejouable** : même prestataire, même référence et même montant →
   même réponse, sans effet. Pas d'`Idempotency-Key` ici :
   `referenceTransaction` sert de clé.
6. **Refus**, où rien n'est enregistré côté ERP :

   | Code                         | Cause                                                | Action du site                       |
   | ---------------------------- | ---------------------------------------------------- | ------------------------------------ |
   | `PAIEMENT_NON_ATTENDU`       | autre mode de paiement, commande annulée ou expirée  | **rembourser** via le prestataire    |
   | `PAIEMENT_DEJA_ENREGISTRE`   | une autre transaction a déjà payé la commande        | **rembourser**                       |
   | `MONTANT_PAIEMENT_INCORRECT` | montant ≠ `details.montantAttendu`                   | anomalie à tracer, puis rembourser   |

7. Un webhook en retard est accepté jusqu'à **15 min après l'échéance**.
   Au-delà, la commande passe `EXPIREE`.

## 9. Interdits (non négociables)

- **Ne jamais inventer, renommer ou contourner une route ou un champ de
  l'ERP.** Un besoin qui toucherait le contrat se **remonte à Fadel** (via
  Soda) : on ne le simule pas dans le BFF.
- Pas d'appel à l'ERP depuis le navigateur. Pas de jeton ERP ni de clé de
  canal exposés au front, aux logs publics ou au bundle.
- Pas de recalcul côté BFF du prix, des frais, du total, de la
  disponibilité ou du caractère annulable.
- Pas de lecture du `message` d'erreur pour décider d'un comportement :
  seul `code` fait foi.
- Hors v1, à ne pas implémenter :
  - commande sans compte ;
  - codes promo, fidélité LO+, cartes cadeaux, tarifs B2B/revendeur ;
  - OTP SMS, réinitialisation de mot de passe ;
  - avis clients en écriture.

## 10. Plan de travail conseillé (retard d'environ 2 jours au 01/10)

1. **Socle du client ERP dans le BFF** :
   - configuration (`ERP_BASE_URL`, `ERP_CLE_CANAL`) ;
   - types/client générés depuis l'OpenAPI ;
   - client HTTP unique : clé de canal, `X-Request-Id`, délais,
     déballage de l'enveloppe, erreur typée sur `code` ;
   - cache de `/configuration`.
2. **Comptes** :
   - connexion et session BFF ;
   - rafraîchissement sérialisé ;
   - inscription, déconnexion, profil, mot de passe ;
   - carnet d'adresses (région → zone → adresse tapée).
3. **Tunnel de commande** :
   - options de livraison ;
   - validation avec affichage de toutes les anomalies ;
   - commande (idempotence, `totalAttendu`, `TOTAL_MODIFIE`) ;
   - liste, détail, annulation.
4. **Paiement en ligne** :
   - commande `EN_LIGNE` ;
   - session prestataire au montant exact ;
   - webhook → déclaration ;
   - rejeu ;
   - remboursement sur refus.

### Scénarios à tester contre le mock

- Connexion d'Awa ; mauvais mot de passe ; compte `+221760000003`
  verrouillé.
- Inscription neuve, puis réinscription avec le même numéro
  (`COMPTE_CLIENT_EXISTANT`).
- Rafraîchissement : forcer un 401 puis vérifier la rotation. Deux
  requêtes simultanées ne doivent produire qu'un seul rafraîchissement.
- Adresse avec zone, sans zone, avec une zone d'une autre région
  (`ZONE_LIVRAISON_INTROUVABLE`).
- Validation d'un panier contenant une rupture, une quantité
  insuffisante et une variante manquante : toutes les anomalies
  s'affichent.
- Validation sans destination : frais « à confirmer ».
- Commande avec un `totalAttendu` faux → `TOTAL_MODIFIE`.
- Commande rejouée avec la même clé → `Idempotent-Replayed: true`, une
  seule commande.
- Paiement `EN_LIGNE` :
  - déclaration acceptée, puis webhook rejoué sans effet ;
  - paiement sur une commande `A_LA_LIVRAISON` → `PAIEMENT_NON_ATTENDU` ;
  - seconde transaction différente → `PAIEMENT_DEJA_ENREGISTRE` ;
  - montant faux → `MONTANT_PAIEMENT_INCORRECT`.
- Annulation d'une commande annulable, et d'une commande payée en ligne
  (bouton absent).

## 11. Ce que Soda doit reporter côté ERP

Le suivi du chantier vit dans le dépôt `ERP_backend` et non dans ce dépôt.
Après chaque bloc terminé, l'agent rappelle à Soda de mettre à jour :

- sa fiche de tâche
  `suivi/hors-lot-cms-ecommerce_2026-09-28/module-cms-ecommerce/tache-module-clients-commande-cms_soda.md` :
  cocher la sous-tâche et ajouter une entrée de journal datée ;
- sa ligne « Avancement » de l'Étape 1 dans
  `suivi/hors-lot-cms-ecommerce_2026-09-28/FEUILLE-DE-ROUTE.md`, avant le
  **2026-10-03** ;
- la liste des besoins de contrat découverts, à transmettre à Fadel.
