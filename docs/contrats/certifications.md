# Extension du contrat : documents d'agrément (certifications)

**Version : 2026-09-23** · complète `02_API_CONTRACTS.md`.

Objectif : afficher les certificats de LO Multimédia sans jamais livrer le fichier d'origine, et
permettre à un tiers de vérifier un document qui lui est présenté.

Enveloppe et codes d'erreur : identiques au §1 du contrat (`{ data }`, `{ error: { code, message } }`).

## 1. Principes (à conserver dans NestJS)

1. **Aucune adresse publique.** Les fichiers ne sont plus dans `public/` ; ils sont hors de la
   racine web. Aucune réponse d'API ne contient leur chemin.
2. **Adresse d'aperçu à usage unique**, valable 120 secondes, liée à un document précis. Rejouer
   l'adresse, la partager ou changer l'identifiant répond 403.
3. **Image filigranée et jamais mise en cache** : `Cache-Control: no-store`,
   `X-Robots-Tag: noindex, noimageindex`.
4. **Définition réduite** : l'aperçu est servi en basse définition, jamais l'original.
5. **Pas d'agrandissement** : les certificats ne sont montrés qu'en vignette filigranée, sans
   vue plein écran ni ouverture du document dans un nouvel onglet.
6. **Zones sensibles masquées** : signatures, numéros de référence et identifiants de société
   sont couverts par pixellisation sur l'affichage public. La réponse d'aperçu inclut
   `maskedAreas` (tableau de `{ x, y, w, h, label }` en proportions du document). **Au mois 2,
   ce masquage doit être appliqué côté serveur sur l'image avant envoi.**

Dans les mocks du mois 1, le filigrane est dessiné par le navigateur (canevas) faute de serveur
d'images. **Au mois 2, il doit être incrusté côté serveur avant l'envoi des octets** : c'est la
seule façon d'empêcher qu'une capture réseau donne le document nu.

## 2. Routes

| Route                                             | Rôle                                                                                                                                                                                                                                                               |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET /api/v1/certifications`                      | Métadonnées publiques : `id, brand, name, number, holder, issuedOn, validUntil, status, landscape, alt`. Jamais le chemin du fichier.                                                                                                                              |
| `POST /api/v1/certifications/:id/preview`         | Autorisation d'aperçu : `{ url, expiresAt, validitySeconds, reference, watermark, landscape, alt, maskedAreas }`. `reference` est la marque de traçabilité inscrite dans le filigrane. `maskedAreas` sont les zones à couvrir (signatures, numéros, identifiants). |
| `GET /api/v1/certifications/:id/image?token=…`    | Octets de l'image. Jeton à usage unique ; 403 s'il est inconnu, expiré, déjà consommé ou présenté sur un autre document.                                                                                                                                           |
| `POST /api/v1/certifications/verify` `{ number }` | Vérification publique. `{ found: false, message }`, ou `{ found: true, …métadonnées, message }`. Numéro insensible à la casse, aux espaces et aux points ; moins de 6 caractères → 400.                                                                            |

## 3. Ce que la protection ne couvre pas

Une capture d'écran ou une photo de l'écran restent possibles : aucune technique web ne les
empêche. Les mesures ci-dessus visent deux choses seulement :

- **rendre l'original inaccessible** (plus de téléchargement direct, adresse non devinable) ;
- **rendre une copie inutilisable et traçable** (filigrane daté, référence de consultation, et
  page publique de vérification qui révèle le vrai titulaire).

Les barrières d'interface (clic droit, glisser-déposer, appui long sur iOS, impression) sont des
gênes de surface, contournables par les outils de développement : elles ne remplacent aucune des
mesures ci-dessus.

## 4. À valider avec le client

- Les numéros d'agrément et les dates des fixtures sont des valeurs de démonstration : il faut les
  remplacer par les références réelles imprimées sur les documents.
- Décider si la liste « Nos agréments en cours » affiche les numéros complets ou partiellement
  masqués sur la page publique de vérification.

## 5. Repli local, en attendant NestJS

Les mocks ne tournent qu'en développement. Hors de ce mode, l'API des agréments n'existe pas
encore : le client retombe alors sur les métadonnées et les fichiers empaquetés
(`src/domains/certification/documents.ts`), afin que la section reste affichée sur le site
compilé. Le repli conserve l'absence d'adresse publique et le filigrane ; il perd seulement le
jeton à usage unique et sa durée de vie. **Ce repli doit être retiré dès que les routes NestJS
existent.**
