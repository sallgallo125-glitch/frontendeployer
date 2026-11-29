# Architecture du dépôt

Le site LO Multimédia est **une seule application TanStack Start** : le front
(React) et le back (le BFF) sont construits et déployés ensemble. Ils
partagent le même `package.json` et l'alias `@/` (`src/`).

On ne peut pas les découper en deux projets distincts, car Lovable et
TanStack Start imposent cette forme (`src/routes/`, `src/components/ui`,
etc.). La séparation repose donc sur **deux zones de dossiers et une
frontière vérifiée par ESLint**.

```
Navigateur ──fetch /api/...──> src/routes/api.*.ts ──> src/server/ (BFF) ──> ERP
   (front)                       (adaptateurs HTTP)       (seul à parler à l'ERP)
```

## Carte

```
.
├── src/
│   ├── routes/            TanStack : une page = un fichier (voir routes/README.md)
│   │   ├── *.tsx            pages du site                               FRONT
│   │   └── api.*.ts         routes HTTP du BFF, adaptateurs minces      FRONTIÈRE
│   │
│   ├── domains/           FRONT : un dossier par domaine métier (écrans, hooks, appels API)
│   ├── components/        FRONT : composants partagés (ui/ = shadcn, layout/, cart/…)
│   ├── lo/                FRONT : CSS de la charte, repris du prototype
│   ├── lib/               FRONT : client HTTP (api-client.ts), utilitaires
│   ├── hooks/ data/       FRONT : hooks génériques, données statiques
│   ├── mocks/             FRONT : faux back MSW, actif en dev uniquement
│   │
│   ├── types/             CONTRAT BFF ↔ FRONT : formes des réponses de /api (types seuls)
│   │
│   ├── server/            BACK : le BFF (voir server/README.md)
│   │
│   ├── router.tsx         entrées TanStack (routeur, SSR) : socle du framework,
│   ├── start.ts           ce n'est pas le BFF malgré le nom de server.ts
│   └── server.ts
│
├── e2e/                   tests Playwright (parcours navigateur)
├── public/                fichiers statiques, mockServiceWorker.js
└── docs/
    ├── ARCHITECTURE.md    ce fichier
    ├── back/              contrat ERP et règles du BFF : à lire avant de coder le back
    ├── contrats/          extensions du contrat d'API front (LO+, certifications)
    └── design/            prototype HTML de référence, specs d'images
```

## Front

- **Pages** : `src/routes/<url>.tsx`. Une page reste mince : elle assemble les
  composants d'un domaine.
- **Domaines** : `src/domains/<domaine>/`. Chaque domaine suit, selon ses
  besoins, ce découpage :

  | Fichier / dossier        | Rôle                                               |
  | ------------------------ | -------------------------------------------------- |
  | `api.ts`                 | appels HTTP vers `/api/...` via `@/lib/api-client` |
  | `queries/`, `mutations/` | hooks React Query                                  |
  | `components/`, `pages/`  | écrans du domaine                                  |
  | `schemas.ts`             | validation des formulaires (zod)                   |
  | `types.ts`               | types propres au domaine                           |

- Le front ne parle **qu'à `/api/...`**. Il ne connaît ni l'ERP, ni sa clé
  de canal, ni les jetons client.

## Back (BFF)

- Tout le code serveur métier vit dans `src/server/`. Les règles détaillées
  sont dans [back/REGLES-BACKEND-SITE.md](back/REGLES-BACKEND-SITE.md) et le
  contrat ERP dans
  [back/CONTEXTE-ERP-ECOMMERCE.md](back/CONTEXTE-ERP-ECOMMERCE.md).
- Une route `src/routes/api.*.ts` ne contient **aucune logique** : elle lit
  la requête, appelle un service de `src/server/` et renvoie la réponse.
  - Ces routes sont à plat dans `src/routes/` parce que TanStack Start
    l'impose.
  - Le nom suit l'URL : `api.v1.products.$slug.ts` → `/api/v1/products/:slug`.

## Frontière front / back (vérifiée par `npm run lint`)

| Qui                   | Peut importer `@/server/*` | Peut importer le front    |
| --------------------- | -------------------------- | ------------------------- |
| Pages, domaines, lib… | **non**                    | oui                       |
| `src/routes/api.*.ts` | oui                        | non (par convention)      |
| `src/server/**`       | oui                        | **non**, sauf `@/types/*` |

La règle `no-restricted-imports` de [eslint.config.js](../eslint.config.js)
fait échouer le lint en cas de violation.

## Mocks MSW et passage à l'ERP

- En dev, MSW (`src/mocks/`) intercepte les appels `/api/...` du navigateur
  et répond avec des données fictives. Le front peut ainsi avancer sans
  back.
- Un domaine branché sur le BFF est **laissé passer** par MSW grâce à un
  interrupteur (voir `src/mocks/browser.ts`) :

  | Variable                    | Domaine                                               |
  | --------------------------- | ----------------------------------------------------- |
  | `VITE_CATALOGUE_SOURCE=erp` | catalogue                                             |
  | `VITE_COMPTES_SOURCE=erp`   | connexion, inscription, session, profil, mot de passe |
  | (suit le catalogue)         | panier : identifiants produits du catalogue ERP       |
  | (comptes **et** catalogue)  | tunnel de commande et suivi des commandes             |

- Le front lit l'interrupteur dans `src/lib/sources.ts` quand l'affichage
  diffère (ex. lien « mot de passe oublié », hors v1 côté ERP).
- Un mock garde **le même contrat que le BFF** (`src/types/`) : le front ne
  connaît qu'une forme de réponse, quel que soit le mode.
- Pendant la transition, un client connecté via l'ERP n'est pas reconnu par
  les mocks des domaines pas encore branchés (commandes, fidélité…) : leurs
  sections affichent une erreur, sans le déconnecter.
- Chaque domaine du BFF suit le même schéma : un interrupteur, puis la
  suppression du mock une fois le branchement validé.

## Qui fait quoi

| Zone                                                             | Responsable |
| ---------------------------------------------------------------- | ----------- |
| Catalogue (BFF + écrans)                                         | Galo        |
| Comptes, livraison, panier/validation, commandes, paiement (BFF) | Soda        |
| Contrat d'API ERP                                                | Fadel       |
