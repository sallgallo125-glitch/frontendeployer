# LO Multimédia — site e-commerce

Boutique en ligne LO Multimédia, construite avec TanStack Start (React) et
connectée à l'ERP via un BFF (_backend for frontend_) intégré au même projet.

```
src/routes/   pages (*.tsx) et routes HTTP du BFF (api.*.ts)
src/domains/  FRONT : écrans et logique d'affichage par domaine
src/server/   BACK  : le BFF, seul à parler à l'ERP
src/types/    contrat BFF ↔ front
docs/         architecture, contrat ERP, règles du back, design
```

**Avant de commencer, lire [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**,
puis [docs/back/](docs/back/) si tu touches au back.

## Développement

```sh
npm i
cp .env.example .env   # renseigner ERP_CLE_CANAL (fournie par Infisical)
npm run dev
```

| Commande            | Rôle                                                |
| ------------------- | --------------------------------------------------- |
| `npm run dev`       | serveur de dev (MSW actif pour les domaines mockés) |
| `npm run lint`      | ESLint, frontière front / back comprise             |
| `npm run typecheck` | TypeScript                                          |
| `npm test`          | tests unitaires (Vitest)                            |
| `npm run test:e2e`  | parcours navigateur (Playwright)                    |

Pour brancher le site sur l'ERP local, lancer l'ERP depuis le dépôt
`ERP_backend` (voir [docs/back/CONTEXTE-ERP-ECOMMERCE.md](docs/back/CONTEXTE-ERP-ECOMMERCE.md) §2).

## Paiement en ligne

Wave et Orange Money, en intégration directe. Le code est prêt ; il attend les
vrais comptes pour les essais réels. En local, le prestataire de
démonstration (`PAIEMENT_MOYENS=WAVE:demo,ORANGE_MONEY:demo`) permet de
dérouler tout le parcours sans clés.

État, variables d'environnement et liste des remplacements à faire une fois
les vraies API disponibles :
[src/server/modules/paiement/README.md](src/server/modules/paiement/README.md).

## Lovable

Ce dépôt est synchronisé avec le
[projet Lovable](https://lovable.dev/projects/f302a27b-7ab8-40c3-a0f6-9236b9b27dd7).

- Les commits poussés sur `main` remontent dans l'éditeur Lovable.
- Ne jamais réécrire l'historique publié : pas de force push, pas de rebase
  de commits déjà poussés (voir [AGENTS.md](AGENTS.md)).
