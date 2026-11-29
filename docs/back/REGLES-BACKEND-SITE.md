# Règles d'architecture et de développement — backend du site (BFF)

> Inspiré de la doctrine du dépôt `ERP_backend`
> (`docs/ARCHITECTURE_back.md`, `docs/REGLES-DE-DEVELOPPEMENT_back.md`),
> **adapté à un BFF** : ce backend ne possède pas les données métier, il
> sert le site et dialogue avec l'ERP. Rédigé le 2026-10-01.
>
> Complément de [`CONTEXTE-ERP-ECOMMERCE.md`](CONTEXTE-ERP-ECOMMERCE.md), qui décrit le contrat avec
> l'ERP. Si une règle d'ici entre en conflit avec ce contrat, **le contrat
> l'emporte**.
>
> Les exemples de code sont en TypeScript ; le principe vaut quel que soit
> le framework du dépôt. Si le dépôt a déjà une convention établie et
> cohérente, la garder et signaler l'écart plutôt que tout réécrire.

---

## 1. Principe directeur

- **Un seul déployable, découpé en modules par domaine, strictement
  isolés.** Pas de microservices, pas de complexité « au cas où ».
- **Chaque outil ou couche ajouté doit résoudre un problème réel qu'on a
  déjà**, pas un problème qu'on pourrait avoir un jour. Ne pas répliquer une
  couche (use-cases, CQRS, événements…) sur un module qui n'en a pas besoin.
- **Le BFF expose, l'ERP décide.**
  - Prix, disponibilité, frais, totaux, statuts et règles d'annulation
    viennent de l'ERP et ne sont **jamais recalculés** ici.
  - Le BFF possède uniquement ce qui est propre au site : session web,
    panier temporaire, favoris, UTM, contenu éditorial et intégration des
    prestataires de paiement.

## 2. Structure du projet

```
src/server/                  # dans ce dépôt, le BFF entier vit sous src/server/
├── core/                    # infrastructure vivante, a un état
│   ├── config/                # lecture et validation des variables d'environnement au démarrage
│   ├── session/               # session web (cookie httpOnly) + stockage serveur (Redis…)
│   ├── erp/                   # LE client HTTP vers l'ERP (un seul) — voir §4
│   └── logger/                # logs structurés, X-Request-Id
│
├── common/                  # utilitaires réutilisables SANS état, zéro logique métier
│   ├── errors/                # classes d'erreur, gestionnaire d'erreurs global
│   ├── middlewares/           # request-id, enveloppe de réponse, auth de session
│   └── validation/            # helpers de validation des entrées
│
├── shared/                  # uniquement des types/interfaces (dont les types générés de l'ERP)
│   └── erp-types/             # générés depuis /docs/ecommerce-json — jamais édités à la main
│
└── modules/                 # un dossier par domaine
    ├── comptes/               # inscription, connexion, profil, adresses
    ├── panier/                # panier temporaire + validation via l'ERP
    ├── commandes/             # création, suivi, annulation
    ├── paiement/              # prestataires + webhooks + déclaration à l'ERP
    └── <domaine>/
        ├── <domaine>.routes.ts      # (ou .controller.ts) HTTP uniquement
        ├── <domaine>.service.ts     # règles et orchestration
        ├── sources/                 # accès externe : ERP, prestataire, base locale
        ├── dto/                     # schémas de validation entrée/sortie
        └── <domaine>.service.spec.ts
```

**Trois dossiers transverses, trois rôles à ne pas mélanger :**

| Dossier   | Contenu                                              | Interdit                    |
| --------- | ---------------------------------------------------- | --------------------------- |
| `core/`   | infrastructure qui a un état (connexions, session)   | logique métier              |
| `common/` | utilitaires sans état (middlewares, erreurs)         | logique métier, état        |
| `shared/` | types et interfaces uniquement                       | tout code exécutable        |

**Règles de dépendance entre modules :**

- Un module qui a besoin d'un autre appelle **son service**, jamais ses
  sources ni ses données internes. Exemple : `commandes` appelle
  `PanierService`, jamais le stockage du panier.
- Pas de dépendance circulaire : si deux modules s'appellent mutuellement,
  il manque un troisième module ou un événement.

## 3. Les couches (non négociable)

1. **Routes / contrôleurs : aucune logique métier.**
   - Ils reçoivent la requête, valident le DTO, appellent le service et
     renvoient la réponse.
   - Toute décision (calcul, vérification, branchement) vit dans un
     service.
2. **Services : les règles.**
   - Ils ne dépendent pas du framework HTTP : ils doivent pouvoir être
     appelés depuis une route, un webhook, un job ou un test, sans
     duplication.
3. **Sources (ports + adaptateurs) : tout accès externe.**
   - Le service dépend d'une **interface** (`SourceComptes`), jamais
     directement de `fetch`, d'un SDK de prestataire ou d'un client de
     base.
   - L'implémentation est injectée : l'adaptateur ERP réel, un mock pour
     les tests, un adaptateur par prestataire de paiement.
   - Changer de source = changer **une ligne** d'injection. Aucune route
     et aucun DTO ne bouge.
   - Patron repris du module `ecommerce/` de l'ERP, où chaque domaine a
     son `sources/source-*.ts` et son `sources/mock/`.
4. **Base de données locale (si le site en a une).**
   - Le seul point d'accès est le repository du module concerné.
   - Les transactions sont obligatoires dès qu'une opération touche
     plusieurs tables.
   - **Jamais de copie locale de données qui appartiennent à l'ERP**
     (prix, stock, statut de commande) pour s'en servir comme vérité.

## 4. Le client ERP (un seul, dans `core/erp/`)

Tout appel vers l'ERP passe par ce client. Aucun module ne fait de
`fetch` vers l'ERP lui-même.

- **En-têtes** : envoie `X-Cle-Canal` (lu depuis la config) et un
  `X-Request-Id` sur chaque appel ; ajoute `Authorization: Bearer` sur
  les routes client.
- **Délais** : 5 s en lecture, 15 s pour la création de commande. Le
  nouvel essai automatique est **interdit**, sauf sur la création de
  commande avec la même `Idempotency-Key`.
- **Réponses** :
  - déballe l'enveloppe `{ success, data, meta }` ;
  - en cas d'échec, lève une **erreur typée** qui porte `code`, `message`,
    `details` et le statut HTTP ;
  - ne lit jamais `message` pour décider d'un comportement.
- **Session client** : gère le rafraîchissement des jetons, **sérialisé
  par session**. Un `refreshToken` réutilisé révoque toutes les sessions
  du client.
- **Types** : viennent de `shared/erp-types/`, générés depuis
  `/docs/ecommerce-json` et régénérés à chaque nouvelle version du contrat.
- **Compatibilité** : ignore les champs de réponse inconnus.

## 5. Les réponses de notre propre API (BFF → front)

Même enveloppe que l'ERP, pour que le front n'ait qu'un format à
connaître. Elle est **appliquée par un middleware/filtre global**, jamais
construite à la main dans une route.

```json
{ "success": true, "data": { "...": "..." }, "meta": null }
```

```json
{
  "success": false,
  "error": {
    "code": "QUANTITE_INSUFFISANTE",
    "message": "Stock insuffisant pour « HP 250 G9 » : 2 disponibles, 3 demandés",
    "details": { "produitId": "...", "quantiteDisponible": 2 }
  }
}
```

**Codes d'erreur :**

- `code` est stable, en `UPPER_SNAKE_CASE`, et c'est lui que le front
  utilise.
- `message` est en français, affichable et **précis** : il dit ce qui
  manque, jamais un simple « Erreur de validation ».
- `details` est structuré : le front y trouve où afficher l'erreur sans
  parser le texte.
- Une erreur de validation d'entrée renvoie `400 VALIDATION_INVALIDE`,
  avec `details.champs = { "chemin.du.champ": ["message"] }` (chemins
  pointés : `lignes.1.quantite`).
- Un code d'erreur venu de l'ERP est **relayé tel quel** au front, sans
  être renommé.
- Les codes propres au BFF vivent dans un **catalogue fermé**
  (`common/errors/codes-erreur.ts`) : code → statut HTTP + message par
  défaut. Un nouveau code s'ajoute d'abord au catalogue.
- Vocabulaire uniforme :
  - entité absente : suffixe **`_INTROUVABLE`** ;
  - suppression refusée parce que l'entité est référencée : **`_UTILISE`** ;
  - pas de synonymes (`_INCONNU`, `_NOT_FOUND`…).
- Une erreur inattendue renvoie `500 ERREUR_INTERNE` avec le
  `X-Request-Id`. Jamais de stack trace ni de message technique au front.

**Pagination** : `?page=1&limit=20` (`limit` ≤ 100), avec
`meta: { page, limit, total, totalPages }`.

## 6. Validation des entrées

- **DTO / schéma de validation obligatoire** sur toute route qui reçoit
  des données (corps, paramètres, query, webhooks compris), avec
  class-validator, zod ou l'outil du dépôt.
- **Jamais de `any`** sur un payload.
- Un pipe/middleware de validation **global et unique**, jamais recréé
  route par route.
- Valider côté BFF sert l'**ergonomie**, pas à remplacer la validation de
  l'ERP : l'ERP reste juge et ses refus sont relayés.

## 7. Sécurité

- **Aucun secret dans le code** : clé de canal, secrets des webhooks et
  clés des prestataires vivent dans des variables d'environnement.
  - `.env` n'est jamais commité ; un `.env.example` documente les
    variables sans leur valeur.
  - Les secrets se partagent par l'outil de l'équipe (Infisical), jamais
    par message.
- **Configuration validée au démarrage** : une variable obligatoire
  absente ou invalide (clé de canal < 32 caractères…) **empêche le
  démarrage**. Jamais de mode ouvert par défaut : échec fermé.
- **Jetons ERP et clé de canal jamais exposés au navigateur** : session
  côté serveur, cookie `httpOnly` + `secure` + `sameSite`.
- **Toute route est protégée par défaut**, sauf exception publique
  explicite et justifiée (catalogue, inscription, connexion, webhooks
  signés).
  - Utiliser un décorateur ou middleware explicite (`routePublique()` /
    `routeClient()`).
  - **Un test vérifie mécaniquement** qu'aucune route n'est enregistrée
    sans l'un des deux. Dans l'ERP, ce test a attrapé un module entier
    resté sans authentification pendant 5 jours.
- **Webhooks de paiement** :
  - vérifier la signature du prestataire **avant** toute lecture du
    contenu ;
  - les traiter de façon idempotente : la référence de transaction sert
    de clé ;
  - les journaliser.
- **Aucune donnée sensible dans les logs** : pas de mot de passe, pas de
  jeton complet, pas de numéro de carte.

## 8. Idempotence et argent

- Toute opération qui crée quelque chose de coûteux (commande, paiement,
  remboursement) est **rejouable sans doublon** : `Idempotency-Key` côté
  ERP, référence de transaction côté prestataire.
- Le montant encaissé est **toujours** `montantAPayerEnLigne` renvoyé par
  l'ERP, jamais recalculé.
- Un paiement refusé par l'ERP (`PAIEMENT_NON_ATTENDU`,
  `PAIEMENT_DEJA_ENREGISTRE`, `MONTANT_PAIEMENT_INCORRECT`) déclenche un
  **remboursement tracé**. Jamais un abandon silencieux.
- **Aucune suppression physique** d'une trace financière (paiement reçu,
  webhook, remboursement). On ajoute une écriture de correction, on
  n'efface pas.

## 9. Cache

- **Peut être mis en cache** : la configuration de l'ERP (~5 min), les
  catégories et les marques, le contenu éditorial.
- **Ne doit jamais être mis en cache** : le stock, la disponibilité, les
  prix au moment de commander, le total d'un panier, le statut d'une
  commande. Ils sont relus à l'ERP à chaque fois. Un cache qui diverge
  silencieusement sur une valeur métier est pire que pas de cache.

## 10. Langue et nommage

| Contexte                                                     | Langue / convention                                                   |
| ------------------------------------------------------------ | --------------------------------------------------------------------- |
| Code technique (classes, infra, structure du framework)      | anglais                                                               |
| **Fonctions qui portent une règle ou une action métier**     | **français, verbe à l'infinitif** : `validerPanier()`, `declarerPaiement()`, `rembourserSiRefuse()` |
| Commentaires, messages d'erreur, documentation d'API         | français                                                              |
| Champs échangés avec l'ERP                                   | ceux du contrat, en français camelCase (`quantite`, `fraisLivraison`) |

- Fichiers en `kebab-case`, suffixés par leur rôle : `.routes.ts`,
  `.service.ts`, `.repository.ts`, `.dto.ts`, `.spec.ts`,
  `.e2e-spec.ts`.
- `PascalCase` pour les classes, `camelCase` pour les variables et
  fonctions, `UPPER_SNAKE_CASE` pour les constantes figées et les valeurs
  d'énumération.
- Pas d'abréviation obscure : `quantite` et non `qte`.
- **Lecture par clé** : `trouverParXxx()` peut renvoyer `null` ;
  `obtenirParXxx()` lève une erreur si l'élément est absent. Le
  comportement décide du nom, jamais l'inverse.
- Les classes qui ont un homonyme côté ERP sont suffixées pour éviter la
  confusion (`ComptesSiteService` plutôt que `ClientsService`).

## 11. Tests

- **Au moins un test par règle bloquante** : refus, validation, calcul de
  ce qu'on affiche, idempotence, gestion de chaque code de refus de
  paiement. Pas d'objectif de couverture à 100 %, mais une règle qui
  protège l'argent ou les données ne doit jamais régresser en silence.
- **Unitaires** : les services, testés **contre des sources mockées**.
  C'est là que le patron des ports paie : aucun réseau dans un test
  unitaire.
- **Bout en bout** : le fil HTTP tel que le front le voit (enveloppe,
  codes, cookies), plus le test « aucune route sans protection » (§7).
- **Utilitaires de test centralisés** (`test/support/`, ou
  `src/server/common/testing/`) : capture d'erreur, constantes (préfixe d'URL,
  UUID inexistant), fabriques d'objets.
  - Vérifier qu'un utilitaire existe **avant** d'en écrire un : jamais
    redéclaré dans un `*.spec.ts`.
  - Dans l'ERP, un audit a trouvé le même helper de 6 lignes recopié dans
    13 fichiers.

## 12. Documentation d'API (si le BFF expose un Swagger au front)

Une route n'est **terminée** que si sa documentation couvre :

- chaque champ d'entrée, avec une description ou un exemple ;
- un schéma de réponse dédié, qui montre **la forme réelle sur le fil**
  (enveloppe comprise) ;
- un `string | null` déclaré explicitement nullable ;
- les erreurs réelles, avec **le code exact entre parenthèses** dans la
  description (`Commande inconnue (COMMANDE_INTROUVABLE)`), vérifiées
  contre le code et jamais devinées.

## 13. Git et organisation

- **Pas de push direct sur `main`** : Pull Request uniquement. La CI
  (tests + build) est bloquante ; le lint peut rester informatif.
- **Conventional Commits** : `feat:`, `fix:`, `refactor:`, `test:`,
  `docs:`.
- **Branches** :
  - nommées `<prenom>/<type>-<description-courte>`, ou scopées à une
    étape ;
  - **au moins un push par jour** ;
  - avant de reprendre, `git fetch && git rebase origin/main` ;
  - **une branche mergée ne se réutilise jamais** : avant chaque push,
    vérifier qu'elle n'a pas été fusionnée entre-temps, sinon ouvrir une
    branche neuve.
- **PR de taille raisonnable pour une relecture.** Un bloc sans lien avec
  la tâche part dans sa propre PR.
- **Une tâche bien cadrée avant de coder** :
  - le contexte ;
  - le périmètre exact, et ce qui n'est **pas** concerné ;
  - une définition de « terminé » vérifiable.
  - Une tâche floue se clarifie **avant** de coder, pas en cours de
    route.
- **Hors périmètre** : un changement nécessaire qui sort de la tâche se
  signale et se trace (dans la PR), jamais glissé silencieusement dans le
  même commit.

## 14. Exceptions

Contourner une règle bloquante, modifier une migration déjà appliquée ou
pousser un correctif urgent sans PR arrive parfois. Ces actions ne
deviennent jamais une habitude : chacune se **documente** (pourquoi, par
qui, ce qui a été contourné) dans la PR ou la carte associée, jamais en
silence.

## 15. Checklist avant de proposer une PR

- [ ] Aucune logique métier dans une route ; aucun `fetch` vers l'ERP hors
      de `core/erp/`.
- [ ] DTO de validation sur chaque entrée, aucun `any`.
- [ ] Enveloppe de réponse et codes d'erreur conformes (§5), codes ERP
      relayés tels quels.
- [ ] Toute nouvelle route est protégée, ou explicitement publique avec sa
      justification ; le test de sécurité des routes passe.
- [ ] Aucun prix, total, frais ou disponibilité recalculé ni mis en cache
      côté BFF.
- [ ] Aucun secret ni jeton dans le code, les logs ou le navigateur.
- [ ] Un test par règle bloquante ajoutée ; utilitaires de test réutilisés,
      pas redéclarés.
- [ ] Types ERP régénérés si le contrat a changé ; aucun champ ERP inventé.
- [ ] Commits au format Conventional Commits ; branche non mergée
      entre-temps.
