/**
 * Fixtures du blog (domaine content — phase 2), reprises de la ligne éditoriale
 * du prototype v5 (§ page « blog »).
 *
 * `02_API_CONTRACTS.md` §8 fige la forme de la liste
 * (id, slug, title, excerpt, coverUrl, publishedAt). Les champs `category`,
 * `readingMinutes` (affichés sur la carte du prototype) et `bodyHtml` (corps de
 * l'article, indispensable à `/blog/:slug`) sont des extensions documentées :
 * voir KNOWN_LIMITATIONS du rapport de tâche.
 */

export interface BlogArticleFixture {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  coverUrl: string;
  publishedAt: string;
  category: string;
  readingMinutes: number;
  bodyHtml: string;
}

function corps(paragraphes: string[], liste: string[]): string {
  return [
    ...paragraphes.map((p) => `<p>${p}</p>`),
    "<h2>À retenir</h2>",
    `<ul>${liste.map((li) => `<li>${li}</li>`).join("")}</ul>`,
  ].join("");
}

export const blogArticles: BlogArticleFixture[] = [
  {
    id: "art-pc-portable-2026",
    slug: "quel-pc-portable-choisir-2026-senegal",
    title: "Quel PC portable choisir en 2026 au Sénégal ?",
    excerpt:
      "Nos critères concrets pour arbitrer entre HP, Lenovo et ASUS selon l'usage et le budget en FCFA.",
    coverUrl: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=800&q=70",
    publishedAt: "2026-08-28",
    category: "Guides d'achat",
    readingMinutes: 12,
    bodyHtml: corps(
      [
        "Le bon PC portable n'est pas le plus puissant : c'est celui dont les pièces sont disponibles à Dakar et dont l'autonomie tient une journée de coupure.",
        "Pour la bureautique et les études, 8 Go de mémoire et un SSD de 512 Go suffisent largement. Pour la conception graphique ou la comptabilité multi-postes, visez 16 Go et un écran mat.",
        "Nos techniciens vérifient la garantie constructeur et la disponibilité des batteries de remplacement avant de référencer un modèle.",
      ],
      [
        "8 Go de RAM minimum, SSD obligatoire",
        "Vérifiez la disponibilité locale du chargeur et de la batterie",
        "Comptez un onduleur ou une prise parasurtenseur",
        "Demandez la facture : elle fait office de bon de garantie",
      ],
    ),
  },
  {
    id: "art-starlink-senegal",
    slug: "starlink-senegal-cout-reel-installation",
    title: "Starlink au Sénégal : coût réel et installation",
    excerpt:
      "Prix du kit, abonnement, débits mesurés et comparaison honnête avec la fibre et la 4G.",
    coverUrl: "https://images.unsplash.com/photo-1614730321146-b6fa6a46bcb4?w=800&q=70",
    publishedAt: "2026-08-20",
    category: "Connectivité",
    readingMinutes: 9,
    bodyHtml: corps(
      [
        "Starlink devient pertinent dès que la fibre n'est pas éligible : régions, chantiers, campements touristiques et sites industriels isolés.",
        "Le budget réel comprend le kit, l'abonnement mensuel, un support de fixation et, presque toujours, une solution de secours électrique.",
        "Nos équipes réalisent la pose, l'orientation et la mise en service du réseau local le même jour à Dakar.",
      ],
      [
        "Prévoyez un dégagement total vers le ciel",
        "Ajoutez un onduleur : la parabole coupe à chaque délestage",
        "La fibre reste moins chère quand elle est éligible",
        "Installation et configuration Wi-Fi réalisées par LO Multimédia",
      ],
    ),
  },
  {
    id: "art-videosurveillance-commerce",
    slug: "videosurveillance-equiper-commerce-dakar",
    title: "Vidéosurveillance : équiper un commerce à Dakar",
    excerpt:
      "Nombre de caméras, enregistreur, archivage, budget et obligations légales au Sénégal.",
    coverUrl: "https://images.unsplash.com/photo-1557597774-9d273605dfa9?w=800&q=70",
    publishedAt: "2026-08-12",
    category: "Sécurité",
    readingMinutes: 11,
    bodyHtml: corps(
      [
        "Une boutique de 60 m² se couvre correctement avec quatre caméras : entrée, caisse, réserve et façade.",
        "L'enregistreur doit conserver au moins quinze jours d'images ; c'est le délai utile en cas de litige ou de plainte.",
        "L'information des clients et des salariés est obligatoire : un affichage visible à l'entrée suffit, mais il ne doit pas manquer.",
      ],
      [
        "4 caméras et un enregistreur 2 To pour une boutique standard",
        "15 jours d'archivage minimum",
        "Affichage d'information obligatoire à l'entrée",
        "Prévoir un contrat de maintenance annuel",
      ],
    ),
  },
  {
    id: "art-tecno-infinix-xiaomi",
    slug: "tecno-infinix-xiaomi-lequel-dure-le-plus",
    title: "Tecno, Infinix ou Xiaomi : lequel dure le plus ?",
    excerpt:
      "Autonomie réelle, disponibilité des pièces au Sénégal et coût de réparation comparés.",
    coverUrl: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=800&q=70",
    publishedAt: "2026-08-05",
    category: "Comparatifs",
    readingMinutes: 8,
    bodyHtml: corps(
      [
        "Sur le terrain, la durée de vie dépend moins de la marque que de la disponibilité des écrans et batteries de remplacement.",
        "Tecno et Infinix offrent le meilleur rapport autonomie/prix et un réseau de pièces très large au Sénégal.",
        "Xiaomi conserve l'avantage sur la photo et les mises à jour logicielles, avec un coût de réparation supérieur.",
      ],
      [
        "Autonomie : avantage Tecno et Infinix",
        "Photo et mises à jour : avantage Xiaomi",
        "Coût de remplacement d'écran le plus bas : Infinix",
        "Tous nos modèles sont neufs, scellés et garantis",
      ],
    ),
  },
  {
    id: "art-imprimante-pannes",
    slug: "imprimante-six-pannes-courantes",
    title: "Imprimante : 6 pannes courantes à régler soi-même",
    excerpt:
      "Bourrage, tête obstruée, cartouche non reconnue : les gestes sûrs avant de venir à l'atelier.",
    coverUrl: "https://images.unsplash.com/photo-1587202372775-e229f172b9d7?w=800&q=70",
    publishedAt: "2026-07-24",
    category: "Astuces SAV",
    readingMinutes: 7,
    bodyHtml: corps(
      [
        "La majorité des pannes que nous recevons à l'atelier de la Médina se règlent en dix minutes sans outil.",
        "Un bourrage se retire toujours dans le sens du passage du papier, imprimante éteinte et débranchée.",
        "Une cartouche non reconnue est le plus souvent un problème de contacts : un chiffon sec suffit.",
      ],
      [
        "Éteignez et débranchez avant toute manipulation",
        "Nettoyez les contacts de la cartouche à sec",
        "Lancez un nettoyage de tête depuis le pilote, pas plus de deux fois",
        "Bruit métallique ou fumée : arrêtez et apportez l'appareil",
      ],
    ),
  },
  {
    id: "art-bureau-10-postes",
    slug: "equiper-bureau-10-postes-budget",
    title: "Équiper un bureau de 10 postes : budget détaillé",
    excerpt:
      "Postes, réseau, impression, onduleurs, licences : un chiffrage complet en FCFA, poste par poste.",
    coverUrl: "https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&q=70",
    publishedAt: "2026-07-15",
    category: "Entreprises",
    readingMinutes: 14,
    bodyHtml: corps(
      [
        "Un bureau de dix personnes se chiffre en cinq lignes : postes de travail, réseau, impression, énergie et licences.",
        "L'erreur la plus fréquente consiste à économiser sur le réseau et l'onduleur, puis à payer les interruptions en productivité.",
        "Nous établissons un devis nominatif, avec bon de commande accepté pour les entreprises, ONG et administrations.",
      ],
      [
        "Prévoir 10 à 15 % du budget pour le réseau",
        "Un onduleur par poste critique, un pour le serveur",
        "Imprimante multifonction réseau plutôt que six modèles isolés",
        "Contrat de maintenance annuel recommandé",
      ],
    ),
  },
];

/** Catégories dérivées des articles publiés (le filtre « Tous » est ajouté côté UI). */
export const blogCategories: string[] = [...new Set(blogArticles.map((a) => a.category))];
