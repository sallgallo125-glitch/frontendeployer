Lire aussi [AGENTS.md](AGENTS.md) : dépôt synchronisé avec Lovable, ne jamais réécrire l'historique publié (pas de force push, pas de rebase de commits poussés).

## Principe de travail

plan -> test -> implement -> review -> verify -> remember -> improve

## Contexte

- **Utilisatrice** : Soda (équipe CMS). Elle travaille en français.
- **Ce que fait Soda** : brancher le site (BFF) sur le canal e-commerce de l'ERP (`ERP_backend`, contrat v1.3.0).
- **Son périmètre** : comptes clients, livraison, panier/validation, commandes, paiement en ligne.
- **Catalogue** : il appartient à **Galo**. Ne pas modifier ni reformater `src/server/erp/*` ni ses routes `api.v1.{products,brands,categories,search}*`. Sa branche `origin/gallo` a des commits non fusionnés.
- **Contrat d'API ERP** : il appartient à **Fadel**. Un besoin qui toucherait le contrat se remonte à Fadel ; on ne le contourne jamais dans le BFF.
- **Échéances** : MVP vers le 2026-10-24.
- **Branche de travail** : `soda/architecture`, pas encore poussée. Ne pas commiter sur `main`.

## À lire avant de coder

1. [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) : carte du dépôt, frontière front / back, interrupteurs mock ↔ ERP.
2. [docs/back/CONTEXTE-ERP-ECOMMERCE.md](docs/back/CONTEXTE-ERP-ECOMMERCE.md) : contrat ERP, règles métier, interdits (§9). À lire avant tout code qui appelle l'ERP.
3. [docs/back/REGLES-BACKEND-SITE.md](docs/back/REGLES-BACKEND-SITE.md) : règles d'architecture et de code du BFF.
4. [src/server/README.md](src/server/README.md) : structure et état du BFF.

## Conventions établies (à respecter)

### Frontière front / back

- Le BFF est dans `src/server/{core,common,shared,modules}`. Il n'importe rien du front, sauf `@/types/*`.
- Seules les routes `src/routes/api.*.ts` importent `@/server`. ESLint (`no-restricted-imports`) le vérifie.

### Routes du BFF

- **Enveloppe obligatoire** : toute route `api.*` passe par `routePublique()` ou `routeClient()` (`src/server/common/middlewares/routes.ts`), sinon le test `routes-protegees.test.ts` échoue. Ces enveloppes apportent :
  - le `X-Request-Id` ;
  - le refus CSRF des écritures venues d'un autre site ;
  - l'enveloppe d'erreur ;
  - le cookie de session effacé quand la session est perdue.
- **Réponses** : toujours `repondreSucces()` (`{ success, data, meta }`), et des erreurs `ErreurApi`.
- **Codes d'erreur** :
  - un code propre au BFF s'ajoute d'abord à `common/errors/codes-erreur.ts` (catalogue fermé) ;
  - un code de l'ERP est relayé tel quel.
- **Entrées** : validées avec `validerCorps(request, schemaZod)`.

### Appels à l'ERP

- **Un seul client** : uniquement via `clientErp()` (`core/erp/client-erp.ts`), qui gère clé de canal, délais et absence de nouvel essai automatique.
- **Routes « client »** : via `sessionsClient().appeler(idSession, …)`, qui rafraîchit les jetons de façon sérialisée par session. Ne jamais rafraîchir ailleurs.
- **Types** : générés dans `src/server/shared/erp-types/ecommerce.ts`. Régénérer avec `npm run erp:types` (ERP démarré) ; ne jamais éditer ce fichier à la main.
- **Pas de recalcul** : le BFF ne recalcule jamais prix, frais, totaux, disponibilité ni caractère annulable.
- **Codes, pas messages** : décider sur `code`, jamais sur `message`.

### Contrat BFF → front

- **En anglais camelCase**, dans `src/types/` (`account.ts`, `cart.ts`…). Le BFF convertit (renommage pur) dans `modules/<domaine>/convertir-*.ts`.
- **Champs fautifs** : renommés vers le front avec `renommerChampsErreur()`.

### Mocks MSW

- Ils gardent **le même contrat** que le BFF.
- Un domaine branché sur l'ERP est laissé passer dans `src/mocks/browser.ts`, selon un interrupteur lu dans `src/lib/sources.ts` :
  - `VITE_COMPTES_SOURCE=erp` pour les comptes ;
  - pour le panier, le même interrupteur que le catalogue : `VITE_CATALOGUE_SOURCE=erp`.

### Tunnel de commande

- `/checkout` affiche `CheckoutErp` quand `commandesViaErp` (comptes **et** panier de l'ERP), sinon l'ancienne page des mocks.
- Le front génère une `Idempotency-Key` par tentative (`usePlaceOrder`), gardée tant qu'il n'y a pas de réponse définitive.
- Le BFF mémorise le corps envoyé par session et par clé (24 h, `tentatives-commande.ts`) : un rejeu après une réponse perdue renvoie la même commande, même si le panier a été vidé.

### Paiement en ligne

**Référence complète : [src/server/modules/paiement/README.md](src/server/modules/paiement/README.md)** (état par prestataire, variables, remplacements à faire). **En pause depuis le 2026-10-06, en attente des vrais comptes Wave et Orange Money.**

- Module `src/server/modules/paiement/` : port `PrestatairePaiement` (`prestataire.ts`), assemblage dans `paiement.module.ts`. Prestataires : `demo`, `wave`, `orange_money`.
- `PAIEMENT_MOYENS=WAVE:wave,ORANGE_MONEY:orange_money` (`moyen:prestataire`, ordre d'affichage). **Échec fermé, moyen par moyen** : un moyen mal configuré n'est pas proposé ; aucun moyen → paiement en ligne désactivé.
- Parcours voulu par Soda (comme l'ancien site) : choix du moyen **une seule fois**, au tunnel de commande (plus dans le panier) → **redirection vers la page du prestataire qui affiche le QR code**. Pas de page QR maison.
- **Règle de Soda : avec Wave et Orange Money, le client ne paie que le montant de la commande**, ni frais ni taxe. Le BFF n'ajuste jamais le montant (`montantAPayerEnLigne`) ; un surcoût du prestataire se règle avec lui. Ouvert : « Taxe SN » de 0,5 % ajoutée par la page Orange Money.
- **Webhook = notification, pas preuve** : authenticité vérifiée avant lecture (signature Wave ; URL signée pour Orange Money), puis `confirmer` (relecture chez le prestataire) avant de déclarer à l'ERP. Le remboursement part chez le prestataire **qui a encaissé**.
- Wave : signature = HMAC de `t` + corps **sans séparateur** (`FORMAT_WAVE`) ; erreurs de l'API en `{ code, message }` à la racine.
- Orange Money : format du webhook **inconnu** (hypothèse dans `lireWebhook`), pas de `confirmer` ni de remboursement par API → **bac à sable seulement** dans la config. Paiement de bac à sable non abouti (OTP impossible pour un numéro de test).
- La page de retour `/commande/:reference/paiement` n'est jamais une preuve : elle relit la commande à l'ERP.
- Démonstration : page `/paiement/demo/:sessionId`, active seulement si un moyen est routé vers `demo`. Pour un second serveur de test (port 4173), passer `PAIEMENT_MOYENS` et `SITE_URL_PUBLIQUE=http://127.0.0.1:4173` dans l'environnement du processus, sans toucher au `.env`.

### Stockage

- Sessions, paniers, tentatives de commande et journal des paiements sont en mémoire, derrière un port (`SourceSessions`, `SourcePaniers`, `TentativesCommande`, `JournalPaiements`).
- L'adaptateur de production (Redis ou KV) reste à décider quand la cible de déploiement sera connue.

### Nommage

- Code métier en français, verbe à l'infinitif (`ajouter`, `changerMotDePasse`).
- Fichiers en kebab-case.
- Tests `*.test.ts` à côté du code.

## Pièges déjà rencontrés

- **Formatage** : ne lancer `prettier --write` que sur les fichiers que tu as créés ou réécrits. Le dépôt n'est pas formaté uniformément, et reformater un fichier existant crée des conflits avec Galo. Si besoin, restaurer avec `git checkout -- <fichier>` puis réappliquer seulement ses propres modifications.
- **Rechargement à chaud en dev (Vite)** : ne garder sur `globalThis` que des **données** (Maps). Un objet porteur de code (service, client) gardé là mélange deux versions des modules et casse les `instanceof ErreurApi`, ce qui fait sortir une erreur métier en 500.
- **`exactOptionalPropertyTypes`** est actif. Un champ optionnel qui reçoit une sortie zod doit être typé `?: T | undefined`.
- **Mocks testés sous Node** : ils déclarent des chemins relatifs. Le test doit faire `vi.stubGlobal("location", new URL("http://localhost/"))` (voir `src/mocks/handlers/auth.test.ts`).
- **Arrêter le serveur de dev** : par son port, pas avec `pkill -f "...4173..."`, qui tue le shell courant. Commande :
  `kill $(ss -ltnp | grep ':4173' | grep -o 'pid=[0-9]*' | cut -d= -f2)`
- **Secrets** : ne jamais lire ni afficher la clé de canal (`ERP_backend/.env`, `Web_lo/.env`). Pour un essai, demander à Soda de lancer la commande elle-même.
- **Playwright** : il manque les bibliothèques système (`libnspr4`…). Il faut que Soda lance `sudo npx playwright install-deps chromium` pour pouvoir tester dans un navigateur.
- **Test préexistant en échec** : `src/mocks/handlers/certifications.test.ts`, test « refuse la même adresse une seconde fois ». Il échouait déjà avant ce travail ; ce n'est pas une régression.

## Vérifier un changement

```sh
npx tsc --noEmit
npx vitest run --config vitest.config.ts
npx eslint <fichiers modifiés>        # le lint global a ~2 900 erreurs prettier préexistantes
npm run dev -- --host 127.0.0.1 --port 4173
```

- **ERP local** : dans `../ERP_backend`, lancer `mise run dev` (API sur `http://localhost:3000`). Swagger : `/docs/ecommerce`.
- **Comptes de démo ERP** (mot de passe `Demo-LOmultimedia-2026`) :
  - Awa : `+221770000001`, jeton fixe `demo-acces-awa-diop` ;
  - Moussa : `+221780000002` ;
  - compte verrouillé : `+221760000003`.
- **Tester une route BFF** : avec `curl` et un fichier de cookies (`-c/-b`), sur `http://127.0.0.1:4173/api/v1/...`.

## Avancement (Étape 1 : branchement sur le contrat mocké)

| Commit    | Bloc                                                                                             |
| --------- | ------------------------------------------------------------------------------------------------ |
| `0485461` | Architecture : frontière front / back, docs, lint, `.env` ignoré                                 |
| `2ec2469` | Socle : client ERP, configuration, types générés                                                 |
| `afdd5e1` | BFF comptes : session (cookie `lo_session`), connexion, inscription, profil, mot de passe        |
| `ebb96d1` | Écrans de compte branchés (restauration de session, `isReady`, profil, mot de passe)             |
| `f80934f` | Panier BFF (cookie `lo_panier`) validé par `POST /commandes/validation`                          |
| `46ca0f2` | Carnet d'adresses (région → zone → adresse) et options de livraison de l'ERP                     |
| `9050946` | Tunnel de commande (récapitulatif, commande idempotente) et suivi (liste, détail, annulation)    |
| `e33a3b2` | Paiement en ligne : socle (port prestataire, démonstration, webhook, déclaration, remboursement) |
| `6ea953e` | Paiement en ligne : routes, redirection, page de retour, page de démonstration                   |
| `976bb11` | Paiement : plusieurs moyens (Wave, Orange Money), chacun routé vers son prestataire              |
| `202e1bb` | Paiement : prestataire Wave Checkout (code prêt, pas encore essayé avec une vraie clé)           |
| `ea60849` | Paiement : prestataire Orange Money / Sonatel (bac à sable seulement)                            |
| `9a9d607` | Paiement : un seul choix du moyen dans le parcours                                               |

Tous ces blocs ont été vérifiés contre l'ERP local. Les écrans n'ont pas encore été testés dans un vrai navigateur (voir Playwright ci-dessus).

## Prochaines étapes (dans l'ordre)

LO a des comptes marchands Wave et Orange Money avec accès API : intégration **directe, sans agrégateur**. Free Money et carte bancaire : hors de ce lot.

1. **Paiement réel (en pause)** : quand les vrais comptes seront disponibles, suivre « Passer aux vraies API » dans [src/server/modules/paiement/README.md](src/server/modules/paiement/README.md). Wave : configuration et essai seulement. Orange Money : obtenir de Sonatel le format du webhook, l'API de statut, le remboursement et la suppression de la Taxe SN, puis les remplacements de code listés.
2. **Stockage durable** du journal des paiements (traces financières), des sessions et des paniers : **bloquant avant la production**.
3. **Page publique `/livraison`** : elle utilise encore les mocks (zones, devis). La brancher sur `GET /api/v1/delivery/options`.

## Plus tard (avec Galo)

- Migrer `src/server/erp/*` vers `core/erp` et `modules/catalogue`, une fois sa branche fusionnée.
- Retirer ensuite ses routes de la liste `EXCEPTIONS_A_MIGRER`.

## Après chaque bloc terminé

Rappeler à Soda de mettre à jour, dans le dépôt `ERP_backend` :

- sa fiche `suivi/hors-lot-cms-ecommerce_2026-09-28/module-cms-ecommerce/tache-module-clients-commande-cms_soda.md` : cocher la sous-tâche et ajouter une entrée de journal datée ;
- sa ligne « Avancement » de l'Étape 1 dans `FEUILLE-DE-ROUTE.md` ;
- la liste des besoins de contrat à transmettre à Fadel. À ce jour :
  - le libellé d'une adresse ne peut plus être retiré une fois posé (`PATCH` refuse `""`, et le type n'accepte pas `null`) ;
  - des indications vidées reviennent `""` au lieu de `null` (le type annonce `string | null`) ;
  - `GET /commandes` renvoie une pagination (`meta`) sans paramètre documenté pour changer de page.
