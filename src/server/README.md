# src/server — le BFF

Seul code autorisé à appeler l'ERP. Il n'importe rien du front, à l'exception
des types de `@/types/*` (contrat BFF ↔ front). Les routes HTTP qui l'exposent
sont dans `src/routes/api.*.ts`.

À lire avant d'écrire du code ici :
[docs/back/REGLES-BACKEND-SITE.md](../../docs/back/REGLES-BACKEND-SITE.md) et
[docs/back/CONTEXTE-ERP-ECOMMERCE.md](../../docs/back/CONTEXTE-ERP-ECOMMERCE.md).

## Structure cible

```
server/
├── core/          infrastructure avec état
│   ├── config/      variables d'environnement (ERP_API_URL, ERP_CLE_CANAL…)
│   ├── erp/         LE client HTTP vers l'ERP (un seul)
│   └── session/     session web (cookie httpOnly) et jetons ERP du client
├── common/        utilitaires sans état : erreurs, enveloppe de réponse
├── shared/        types uniquement (erp-types/ : générés depuis l'OpenAPI de l'ERP)
└── modules/       un dossier par domaine : <domaine>.service.ts, sources/, dto/
    ├── comptes/     Soda
    ├── panier/      Soda
    ├── commandes/   Soda
    ├── paiement/    Soda
    └── catalogue/   Galo
```

Les dossiers sont créés au fil du code ; aucun dossier vide n'est versionné.

## État actuel

- `core/config/` : lecture et validation de `ERP_API_URL` / `ERP_CLE_CANAL`.
- `core/erp/` : le client ERP (`clientErp()`) et le cache de `/configuration`
  (`configurationErp()`).
- `core/session/` : session web (cookie httpOnly `lo_session`, stockage en
  mémoire pour l'instant) et appels ERP au nom du client, avec rafraîchissement
  des jetons sérialisé par session (`sessionsClient()`).
- `common/` : `ErreurApi` et catalogue fermé des codes du BFF, enveloppe de
  réponse, validation (`validerCorps()`), et `routePublique()` / `routeClient()`
  par lesquels passe **toute** route `src/routes/api.*.ts` (test
  `routes-protegees.test.ts`).
- `modules/comptes/` : connexion, inscription, déconnexion, session, profil,
  mot de passe — routes `/api/v1/auth/*` et `/api/v1/customer/{profile,password}`,
  contrat front dans `src/types/account.ts`.
- `modules/comptes/adresses.service.ts` : carnet relayé au canal ERP authentifié.
  En PATCH, `null` ou une chaîne vide efface le libellé ou les indications ; le
  BFF normalise les chaînes vides en `null`.
- `shared/erp-types/ecommerce.ts` : types générés, à régénérer avec
  `npm run erp:types` (ERP local démarré) à chaque version du contrat.
- `modules/panier/` : panier temporaire (cookie httpOnly `lo_panier`, lignes en
  mémoire) ; prix, montants et anomalies redemandés à l'ERP à chaque lecture
  (`POST /commandes/validation`). Routes `/api/v1/cart`, `/api/v1/cart/items[/:itemId]`.
- `modules/commandes/` : récapitulatif validé par l'ERP, commande idempotente
  (corps mémorisé par clé), liste, détail, annulation.
- `modules/paiement/` : paiement en ligne Wave et Orange Money derrière le port
  `PrestatairePaiement` (prestataires `demo`, `wave`, `orange_money`) ; webhook
  authentifié → déclaration ERP, remboursement sur refus, journal en ajout seul.
  **En pause en attendant les vrais comptes** : état, configuration et
  remplacements à faire dans [modules/paiement/README.md](modules/paiement/README.md).
- `erp/` contient le BFF **catalogue** de Galo, écrit avant cette structure.
  Il rejoindra `core/erp/` (client) et `modules/catalogue/` (conversion)
  quand sa branche `gallo` aura été fusionnée, en coordination avec lui.
