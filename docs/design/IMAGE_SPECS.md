# Spécifications d'images - LO Multimédia

Ce document définit les dimensions et formats standards pour toutes les images du site LO Multimédia.

## Guide des dimensions d'images

| Section | Description | Dimensions | Ratio | Format | CSS appliqué |
|---------|-------------|-------------|-------|--------|--------------|
| **Logo principal** | LO Multimédia - Header, footer | 240 × 240 px | 1:1 | PNG transparent | ✅ `aspect-ratio: 1/1` |
| **Hero principal accueil — Desktop** | Diaporama homepage | 1920 × 1200 px | 16:10 | WebP | ✅ `aspect-ratio: 16/10` |
| **Hero principal accueil — Mobile** | Homepage mobile | 900 × 1125 px | 4:5 | WebP | ✅ `aspect-ratio: 4/5` (mobile) |
| **Visuel catégorie produit** | Cartes catégories | 400 × 400 px | 1:1 | PNG transparent / WebP | ✅ `aspect-ratio: 1/1` |
| **Photo produit — fiche produit principale** | Grande image fiche produit | 1200 × 900 px | 4:3 | WebP | ✅ `aspect-ratio: 4/3` |
| **Illustration article de blog — contenu** | Images dans les articles | 1200 × 800 px | 3:2 | WebP | ✅ `aspect-ratio: 3/2` |
| **Bannière publicitaire — rail latéral** | Publicité verticale | 400 × 1065 px | ~1:2,66 | WebP | ✅ `aspect-ratio: 400/1065` |
| **Visuel showroom — Médina / Sandaga** | Contact / showrooms | 1600 × 900 px | 16:9 | WebP | ✅ `aspect-ratio: 16/9` |
| **Visuel carte fidélité Lo+** | Carte membre | 1000 × 630 px | 1,586:1 | PNG / WebP | ✅ `aspect-ratio: 1000/630` |
| **Visuel carte cadeau** | Carte cadeau | 1000 × 630 px | ~1:59:1 | PNG / WebP | ✅ `aspect-ratio: 1000/630` |
| **Visuel popup campagne** | Popup promotionnel | 800 × 600 px | 4:3 | WebP | ⏳ À implémenter |

## Modifications CSS appliquées

Les modifications suivantes ont été appliquées dans `src/lo/prototype.css` pour respecter les dimensions spécifiées :

1. **Logo principal** : Ajout de `aspect-ratio: 1/1` et `max-width: 58px` pour `.logo-mark`
2. **Catégories** : Ajout de `aspect-ratio: 1/1` pour `.cat-carte .em`
3. **Produits** : Ajout de `aspect-ratio: 4/3` pour `.prod-img`
4. **Fiche produit** : Ajout de `aspect-ratio: 4/3` pour `.fp-img`
5. **Hero desktop** : Ajout de `aspect-ratio: 16/10` et `max-width: 1920px` pour `.hd-piste`
6. **Hero mobile** : Ajout de `aspect-ratio: 4/5` pour `.hd-piste` en mobile
7. **Publicités verticales** : Ajout de `aspect-ratio: 400/1065` pour `.pub-rail` et `.pub-carrousel`
8. **Showroom** : Ajout de `aspect-ratio: 16/9` pour `.showroom-player`
9. **Carte fidélité** : Ajout de `aspect-ratio: 1000/630` pour `.carte-lo` et `.carte-lo.mini`
10. **Carte cadeau** : Ajout de `aspect-ratio: 1000/630` pour `.cadeau-vis`
11. **Blog** : Ajout de `aspect-ratio: 3/2` pour `.art-img`

## Notes importantes

- **Formats recommandés** : WebP pour les photos (meilleure compression), PNG pour les logos et graphiques avec transparence
- **Optimisation** : Compresser les images pour le web tout en maintenant la qualité
- **Responsive** : Fournir des versions desktop et mobile pour les hero sections
- **Accessibilité** : Toujours inclure des attributs alt descriptifs pour les images
- **CSS aspect-ratio** : Utilise CSS aspect-ratio pour maintenir les proportions automatiquement

## Emplacement des images

Les images doivent être placées dans le dossier `public/` avec une structure organisée :

```
public/
├── logos/
│   └── logo-white.png (240×240)
├── heroes/
│   ├── desktop/
│   │   └── hero-1.webp (1920×1200)
│   └── mobile/
│       └── hero-1.webp (900×1125)
├── categories/
│   └── informatique.webp (400×400)
├── products/
│   └── [product-slug].webp (1200×900)
├── blog/
│   └── [article-slug].webp (1200×800)
├── ads/
│   └── vertical-banner.webp (400×1065)
├── showrooms/
│   └── showroom-medina.webp (1600×900)
├── loyalty/
│   └── carte-lo-plus.webp (1000×630)
├── gift-cards/
│   └── carte-cadeau.webp (1000×630)
└── popups/
    └── promo-popup.webp (800×600)
```

## Conversions et outils

Pour convertir vos images aux formats et dimensions spécifiés :
- Utilisez des outils comme Squoosh, TinyPNG, ou ImageOptim
- Privilégiez le format WebP pour la compression
- Maintenez les ratios d'aspect pour éviter la distorsion
- Le CSS utilise maintenant `aspect-ratio` pour maintenir automatiquement les proportions

## Prochaines étapes

1. Remplacer les images existantes par des images aux dimensions correctes
2. Convertir les images au format WebP pour optimiser le chargement
3. Ajouter les images manquantes dans les dossiers correspondants
4. Tester l'affichage sur différents écrans (desktop et mobile)