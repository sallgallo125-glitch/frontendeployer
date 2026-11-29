export interface CatalogProductItem {
  id: string | number;
  slug: string;
  name: string;
  category: string;
  primaryImageUrl: string;
  /** Seconde vue (mode simple) : fondu croisé au survol de la carte. */
  secondaryImageUrl?: string;
  tags?: string[];
  brand: { name: string };
  salePriceXof: number;
  compareAtPriceXof?: number | null;
  ratingCount: number;
  shortDescription?: string;
}

export const UNIVERSE_PRODUCTS: CatalogProductItem[] = [
  // 💻 Informatique & Bureautique
  {
    id: "univ-1",
    slug: "macbook-air-m2-13-2023",
    name: "Apple MacBook Air 13\" M2 8Go / 256Go",
    category: "informatique",
    primaryImageUrl: "/products/macbook.jpg",
    secondaryImageUrl: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=600&auto=format&fit=crop&q=80",
    tags: ["M2 Apple", "Garantie 12 Mois"],
    brand: { name: "Apple" },
    salePriceXof: 790000,
    compareAtPriceXof: 850000,
    ratingCount: 42,
    shortDescription: "Puce M2, écran Retina 13.6\", autonomie 18h."
  },
  {
    id: "univ-2",
    slug: "hp-probook-450-g10",
    name: "HP ProBook 450 G10 - Core i7 16 Go",
    category: "informatique",
    primaryImageUrl: "/products/hp-pavilion.jpg",
    secondaryImageUrl: "https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?w=600&auto=format&fit=crop&q=80",
    tags: ["−25 %", "Top Pro"],
    brand: { name: "HP" },
    salePriceXof: 795000,
    compareAtPriceXof: 1060000,
    ratingCount: 58,
    shortDescription: "Processeur Intel Core i7 13e gén, 16Go RAM, SSD 512Go."
  },
  {
    id: "univ-3",
    slug: "canon-pixma-g540",
    name: "Imprimante Multifonction Canon PIXMA G540",
    category: "informatique",
    primaryImageUrl: "https://images.unsplash.com/photo-1612815154858-60aa4c59eaa6?w=600&auto=format&fit=crop&q=80",
    tags: ["Encre Incluse 2 ans"],
    brand: { name: "Canon" },
    salePriceXof: 145000,
    compareAtPriceXof: 175000,
    ratingCount: 31,
    shortDescription: "Réservoirs d'encre rechargeables MegaTank 6 couleurs."
  },
  {
    id: "univ-4",
    slug: "dell-latitude-3540",
    name: "Dell Latitude 3540 - i5 16Go SSD 512Go",
    category: "informatique",
    primaryImageUrl: "https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=600&auto=format&fit=crop&q=80",
    secondaryImageUrl: "https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?w=600&auto=format&fit=crop&q=80",
    tags: ["Entreprise"],
    brand: { name: "Dell" },
    salePriceXof: 520000,
    compareAtPriceXof: 590000,
    ratingCount: 27,
    shortDescription: "Châssis renforcé professionnel, écran 15.6\" Full HD."
  },
  {
    id: "univ-5",
    slug: "ecran-lg-27-4k",
    name: "Écran LG 27\" UltraFine 4K UHD IPS",
    category: "informatique",
    primaryImageUrl: "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=600&auto=format&fit=crop&q=80",
    secondaryImageUrl: "https://images.unsplash.com/photo-1547394765-185e1e68f34e?w=600&auto=format&fit=crop&q=80",
    tags: ["4K HDR"],
    brand: { name: "LG" },
    salePriceXof: 235000,
    compareAtPriceXof: 270000,
    ratingCount: 19,
    shortDescription: "Dalle IPS 4K 3840x2160, HDR10, USB-C Power Delivery."
  },
  {
    id: "univ-6",
    slug: "lenovo-thinkpad-e14",
    name: "Lenovo ThinkPad E14 Gen 5 Ryzen 7",
    category: "informatique",
    primaryImageUrl: "https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?w=600&auto=format&fit=crop&q=80",
    secondaryImageUrl: "https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=600&auto=format&fit=crop&q=80",
    tags: ["Robuste"],
    brand: { name: "Lenovo" },
    salePriceXof: 580000,
    compareAtPriceXof: null,
    ratingCount: 34,
    shortDescription: "AMD Ryzen 7 7730U, clavier rétroéclairé, certification militaire MIL-STD."
  },
  {
    id: "univ-7",
    slug: "disque-ssd-samsung-t7-1to",
    name: "SSD Externe Samsung T7 Shield 1 To",
    category: "informatique",
    primaryImageUrl: "https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?w=600&auto=format&fit=crop&q=80",
    tags: ["Ultra Rapide"],
    brand: { name: "Samsung" },
    salePriceXof: 95000,
    compareAtPriceXof: 115000,
    ratingCount: 63,
    shortDescription: "Vitesse 1050 Mo/s, résistant à l'eau IP65 et aux chutes."
  },
  {
    id: "univ-8",
    slug: "clavier-logitech-mx-keys",
    name: "Clavier Sans Fil Logitech MX Keys S",
    category: "informatique",
    primaryImageUrl: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600&auto=format&fit=crop&q=80",
    tags: ["Ergonomie"],
    brand: { name: "Logitech" },
    salePriceXof: 75000,
    compareAtPriceXof: 90000,
    ratingCount: 45,
    shortDescription: "Touches fluides, frappe silencieuse, rétroéclairage intelligent."
  },

  // ⚡ Électroménager & Maison
  {
    id: "univ-9",
    slug: "climatiseur-samsung-windfree-12000",
    name: "Climatiseur Split Inverter 12 000 BTU",
    category: "electromenager",
    primaryImageUrl: "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=600&auto=format&fit=crop&q=80",
    tags: ["Économie A++", "Installation Dispo"],
    brand: { name: "Samsung" },
    salePriceXof: 345000,
    compareAtPriceXof: 395000,
    ratingCount: 52,
    shortDescription: "Technologie WindFree rafraîchissement sans courant d'air direct."
  },
  {
    id: "univ-10",
    slug: "refrigerateur-lg-nofrost-350l",
    name: "Réfrigérateur No-Frost 350L Deux Portes",
    category: "electromenager",
    primaryImageUrl: "https://images.unsplash.com/photo-1584568694244-14fbdf83bd30?w=600&auto=format&fit=crop&q=80",
    tags: ["Garantie 2 ans"],
    brand: { name: "LG" },
    salePriceXof: 485000,
    compareAtPriceXof: 540000,
    ratingCount: 39,
    shortDescription: "Froid ventilé No-Frost, Inverter Linear Compressor."
  },
  {
    id: "univ-11",
    slug: "smart-tv-samsung-55-4k",
    name: "Smart TV Samsung 55\" Crystal UHD 4K",
    category: "electromenager",
    primaryImageUrl: "https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?w=600&auto=format&fit=crop&q=80",
    tags: ["4K HDR", "Promo"],
    brand: { name: "Samsung" },
    salePriceXof: 385000,
    compareAtPriceXof: 450000,
    ratingCount: 84,
    shortDescription: "Écran Crystal 4K, Tizen OS, HDR10+, Smart Hub."
  },
  {
    id: "univ-12",
    slug: "machine-laver-lg-8kg",
    name: "Lave-Linge Automatique Smart 8 kg",
    category: "electromenager",
    primaryImageUrl: "https://images.unsplash.com/photo-1626806787461-102c1bfaaea1?w=600&auto=format&fit=crop&q=80",
    tags: ["Inverter Direct Drive"],
    brand: { name: "LG" },
    salePriceXof: 360000,
    compareAtPriceXof: 410000,
    ratingCount: 28,
    shortDescription: "Moteur AI DD, lavage à la vapeur Steam anti-allergies."
  },
  {
    id: "univ-13",
    slug: "micro-ondes-midea-grill-25l",
    name: "Micro-ondes Grill 25L Inox Midea",
    category: "electromenager",
    primaryImageUrl: "https://images.unsplash.com/photo-1574269909862-7e1d70bb8078?w=600&auto=format&fit=crop&q=80",
    tags: ["Puissant 900W"],
    brand: { name: "Midea" },
    salePriceXof: 75000,
    compareAtPriceXof: 90000,
    ratingCount: 41,
    shortDescription: "Cavité inox 25L, grill 1000W, décongélation automatique."
  },
  {
    id: "univ-14",
    slug: "friteuse-air-fryer-philips-xl",
    name: "Friteuse sans huile Air Fryer XL 4.2L",
    category: "electromenager",
    primaryImageUrl: "https://images.unsplash.com/photo-1556911220-e15b29be8c8f?w=600&auto=format&fit=crop&q=80",
    tags: ["Cuisine Saine"],
    brand: { name: "Philips" },
    salePriceXof: 95000,
    compareAtPriceXof: 120000,
    ratingCount: 67,
    shortDescription: "Cuisine jusqu'à 90% de matière grasse en moins, écran tactile."
  },
  {
    id: "univ-15",
    slug: "ventilateur-rechargeable-solaire",
    name: "Ventilateur Rechargeable Solaire 16\"",
    category: "electromenager",
    primaryImageUrl: "https://images.unsplash.com/photo-1565151443833-29bf2ba5dd8d?w=600&auto=format&fit=crop&q=80",
    tags: ["Autonomie 12h", "Solaire"],
    brand: { name: "Binatone" },
    salePriceXof: 55000,
    compareAtPriceXof: 68000,
    ratingCount: 76,
    shortDescription: "Panneau solaire inclus, batterie longue durée 12 heures."
  },
  {
    id: "univ-16",
    slug: "cafetiere-expresso-delonghi",
    name: "Machine à Café Expresso DeLonghi 15 Bars",
    category: "electromenager",
    primaryImageUrl: "https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?w=600&auto=format&fit=crop&q=80",
    tags: ["15 Bars"],
    brand: { name: "DeLonghi" },
    salePriceXof: 135000,
    compareAtPriceXof: 160000,
    ratingCount: 33,
    shortDescription: "Pression 15 bars, buse vapeur Cappuccino, double filtre."
  },

  // 📱 Téléphonie & Tablettes
  {
    id: "univ-17",
    slug: "apple-iphone-15-pro-max",
    name: "Apple iPhone 15 Pro Max 256 Go",
    category: "smartphones",
    primaryImageUrl: "/products/iphone.jpg",
    secondaryImageUrl: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=600&auto=format&fit=crop&q=80",
    tags: ["Titane Naturel", "Top Vente"],
    brand: { name: "Apple" },
    salePriceXof: 1050000,
    compareAtPriceXof: 1190000,
    ratingCount: 114,
    shortDescription: "Puce A17 Pro, boîtier titane, appareil photo zoom 5x."
  },
  {
    id: "univ-18",
    slug: "samsung-galaxy-s24-ultra",
    name: "Samsung Galaxy S24 Ultra 5G AI",
    category: "smartphones",
    primaryImageUrl: "/products/samsung.jpg",
    secondaryImageUrl: "https://images.unsplash.com/photo-1580910051074-3eb694886505?w=600&auto=format&fit=crop&q=80",
    tags: ["Galaxy AI", "S-Pen Inclus"],
    brand: { name: "Samsung" },
    salePriceXof: 890000,
    compareAtPriceXof: 980000,
    ratingCount: 89,
    shortDescription: "Fonctionnalités IA avancées, capteur 200 MP, S-Pen intégré."
  },
  {
    id: "univ-19",
    slug: "samsung-galaxy-a55",
    name: "Samsung Galaxy A55 5G 128 Go",
    category: "smartphones",
    primaryImageUrl: "https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?w=600&auto=format&fit=crop&q=80",
    secondaryImageUrl: "https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=600&auto=format&fit=crop&q=80",
    tags: ["−15 %", "Super AMOLED"],
    brand: { name: "Samsung" },
    salePriceXof: 285000,
    compareAtPriceXof: 335000,
    ratingCount: 62,
    shortDescription: "Écran Super AMOLED 120Hz, triple capteur photo, batterie 5000 mAh."
  },
  {
    id: "univ-20",
    slug: "apple-ipad-air-m2",
    name: "Apple iPad Air 11\" M2 Wi-Fi 128 Go",
    category: "smartphones",
    primaryImageUrl: "https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=600&auto=format&fit=crop&q=80",
    tags: ["Puce M2", "Garantie Apple"],
    brand: { name: "Apple" },
    salePriceXof: 520000,
    compareAtPriceXof: 575000,
    ratingCount: 38,
    shortDescription: "Puce M2, écran Liquid Retina, compatible Apple Pencil Pro."
  },
  {
    id: "univ-21",
    slug: "xiaomi-redmi-note-13-pro",
    name: "Xiaomi Redmi Note 13 Pro+ 5G 256 Go",
    category: "smartphones",
    primaryImageUrl: "https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=600&auto=format&fit=crop&q=80",
    secondaryImageUrl: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=600&auto=format&fit=crop&q=80",
    tags: ["200 MP", "Charge 120W"],
    brand: { name: "Xiaomi" },
    salePriceXof: 260000,
    compareAtPriceXof: 295000,
    ratingCount: 47,
    shortDescription: "Capteur 200MP OIS, recharge ultra rapide 120W HyperCharge."
  },
  {
    id: "univ-22",
    slug: "apple-watch-series-9",
    name: "Apple Watch Series 9 GPS 45mm",
    category: "smartphones",
    primaryImageUrl: "https://images.unsplash.com/photo-1551816230-ef5deaed4a26?w=600&auto=format&fit=crop&q=80",
    tags: ["Écran Always-On"],
    brand: { name: "Apple" },
    salePriceXof: 345000,
    compareAtPriceXof: 380000,
    ratingCount: 29,
    shortDescription: "Puce S9 SiP, geste toucher deux fois, écran ultra lumineux."
  },
  {
    id: "univ-23",
    slug: "airpods-pro-2-usbc",
    name: "Apple AirPods Pro 2 avec boîtier USB-C",
    category: "smartphones",
    primaryImageUrl: "https://images.unsplash.com/photo-1600294037681-c80b4cb5b434?w=600&auto=format&fit=crop&q=80",
    secondaryImageUrl: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=80",
    tags: ["Réduction Bruit Pro"],
    brand: { name: "Apple" },
    salePriceXof: 195000,
    compareAtPriceXof: 220000,
    ratingCount: 88,
    shortDescription: "Réduction active du bruit 2x plus efficace, audio spatial personnalisé."
  },
  {
    id: "univ-24",
    slug: "chargeur-anker-ganprime-65w",
    name: "Chargeur Rapide Anker GaN 65W 3 Ports",
    category: "smartphones",
    primaryImageUrl: "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=600&auto=format&fit=crop&q=80",
    tags: ["Charge Ultra Rapide"],
    brand: { name: "Anker" },
    salePriceXof: 32000,
    compareAtPriceXof: 40000,
    ratingCount: 54,
    shortDescription: "Technologie GaNPrime, charge simultanée de 3 appareils."
  },

  // 📡 Réseau & Sécurité
  {
    id: "univ-25",
    slug: "starlink-kit-standard",
    name: "Kit Standard Starlink V2 Résidentiel",
    category: "reseau",
    primaryImageUrl: "https://images.unsplash.com/photo-1516849677043-ef67c9557e16?w=600&auto=format&fit=crop&q=80",
    tags: ["Haut Débit", "Installation Offerte"],
    brand: { name: "Starlink" },
    salePriceXof: 450000,
    compareAtPriceXof: null,
    ratingCount: 142,
    shortDescription: "Internet par satellite haut débit jusqu'à 250 Mbps à Dakar et en région."
  },
  {
    id: "univ-26",
    slug: "kaspersky-premium",
    name: "Kaspersky Premium 5 Postes - 1 An",
    category: "reseau",
    primaryImageUrl: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=600&auto=format&fit=crop&q=80",
    tags: ["Officiel", "Activation Immédiate"],
    brand: { name: "Kaspersky" },
    salePriceXof: 45000,
    compareAtPriceXof: 55000,
    ratingCount: 190,
    shortDescription: "Protection antivirus complète, VPN illimité et gestionnaire de mots de passe."
  },
  {
    id: "univ-27",
    slug: "routeur-tplink-archer-ax73",
    name: "Routeur TP-Link Archer AX73 Wi-Fi 6",
    category: "reseau",
    primaryImageUrl: "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=600&auto=format&fit=crop&q=80",
    secondaryImageUrl: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=600&auto=format&fit=crop&q=80",
    tags: ["Wi-Fi 6 Gigabit"],
    brand: { name: "TP-Link" },
    salePriceXof: 115000,
    compareAtPriceXof: 135000,
    ratingCount: 46,
    shortDescription: "Wi-Fi 6 double bande 5400 Mbps, 6 antennes externes."
  },
  {
    id: "univ-28",
    slug: "onduleur-apc-easy-ups-1200va",
    name: "Onduleur APC Easy UPS 1200VA AVR",
    category: "reseau",
    primaryImageUrl: "https://images.unsplash.com/photo-1621905252507-b35492cc74b4?w=600&auto=format&fit=crop&q=80",
    tags: ["Protection Surtension"],
    brand: { name: "Schneider Electric" },
    salePriceXof: 145000,
    compareAtPriceXof: 170000,
    ratingCount: 51,
    shortDescription: "Régulation automatique de tension (AVR), secours batterie."
  },
  {
    id: "univ-29",
    slug: "camera-hikvision-ip-4k",
    name: "Caméra Dôme IP 4K Hikvision Extérieure",
    category: "reseau",
    primaryImageUrl: "https://images.unsplash.com/photo-1557862921-37829c790f19?w=600&auto=format&fit=crop&q=80",
    tags: ["Vision Nocturne", "PoE"],
    brand: { name: "Hikvision" },
    salePriceXof: 65000,
    compareAtPriceXof: 80000,
    ratingCount: 37,
    shortDescription: "Résolution 8MP 4K, vision nocturne ColorVu 30m, étanche IP67."
  },
  {
    id: "univ-30",
    slug: "switch-cisco-8-ports-poe",
    name: "Switch Cisco Business 8 Ports Gigabit PoE",
    category: "reseau",
    primaryImageUrl: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=600&auto=format&fit=crop&q=80",
    secondaryImageUrl: "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=600&auto=format&fit=crop&q=80",
    tags: ["PoE+ 120W"],
    brand: { name: "Cisco" },
    salePriceXof: 125000,
    compareAtPriceXof: 145000,
    ratingCount: 23,
    shortDescription: "8 ports Gigabit PoE+, budget PoE 120W, administration web."
  },
  {
    id: "univ-31",
    slug: "starlink-cable-23m",
    name: "Câble Remplacement Starlink 23 Mètres",
    category: "reseau",
    primaryImageUrl: "https://images.unsplash.com/photo-1516849677043-ef67c9557e16?w=600&auto=format&fit=crop&q=80",
    tags: ["Accessoire Officiel"],
    brand: { name: "Starlink" },
    salePriceXof: 65000,
    compareAtPriceXof: null,
    ratingCount: 49,
    shortDescription: "Câble officiel d'origine 23 m résistant aux intempéries."
  },
  {
    id: "univ-32",
    slug: "repeteur-wifi-mesh-deco-x50",
    name: "Pack 2 TP-Link Deco X50 Wi-Fi Mesh",
    category: "reseau",
    primaryImageUrl: "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=600&auto=format&fit=crop&q=80",
    secondaryImageUrl: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=600&auto=format&fit=crop&q=80",
    tags: ["Couverture 450 m²"],
    brand: { name: "TP-Link" },
    salePriceXof: 165000,
    compareAtPriceXof: 190000,
    ratingCount: 35,
    shortDescription: "Réseau Mesh Wi-Fi 6 AX3000, itinérance transparente dans toute la maison."
  },

  // 🎮 Gaming & Multimédia
  {
    id: "univ-33",
    slug: "playstation-5-slim",
    name: "Console PlayStation 5 Slim 1 To",
    category: "gaming",
    primaryImageUrl: "https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?w=600&auto=format&fit=crop&q=80",
    secondaryImageUrl: "https://images.unsplash.com/photo-1578303512597-81e6cc155b3e?w=600&auto=format&fit=crop&q=80",
    tags: ["Pack Manette", "Garantie 1 An"],
    brand: { name: "Sony" },
    salePriceXof: 650000,
    compareAtPriceXof: 690000,
    ratingCount: 120,
    shortDescription: "Stockage SSD 1 To, manette DualSense sans fil, rendu Ray Tracing 4K."
  },
  {
    id: "univ-34",
    slug: "manette-dualsense-ps5",
    name: "Manette Sans Fil PS5 DualSense",
    category: "gaming",
    primaryImageUrl: "https://images.unsplash.com/photo-1592840496694-26d035b52b48?w=600&auto=format&fit=crop&q=80",
    secondaryImageUrl: "https://images.unsplash.com/photo-1578303512597-81e6cc155b3e?w=600&auto=format&fit=crop&q=80",
    tags: ["Retour Haptique"],
    brand: { name: "Sony" },
    salePriceXof: 58000,
    compareAtPriceXof: 65000,
    ratingCount: 77,
    shortDescription: "Retour haptique immersif, gâchettes adaptatives dynamiques."
  },
  {
    id: "univ-35",
    slug: "pc-gamer-asus-tuf-f15",
    name: "PC Gamer ASUS TUF Gaming F15 - RTX 4060",
    category: "gaming",
    primaryImageUrl: "https://images.unsplash.com/photo-1603302576837-37561b2e2302?w=600&auto=format&fit=crop&q=80",
    secondaryImageUrl: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=600&auto=format&fit=crop&q=80",
    tags: ["RTX 4060", "144Hz"],
    brand: { name: "ASUS" },
    salePriceXof: 920000,
    compareAtPriceXof: 1050000,
    ratingCount: 43,
    shortDescription: "Intel Core i7, NVIDIA GeForce RTX 4060 8Go, écran 144Hz FHD."
  },
  {
    id: "univ-36",
    slug: "casque-jbl-tune-760nc",
    name: "Casque Bluetooth JBL Tune 760NC",
    category: "gaming",
    primaryImageUrl: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=80",
    secondaryImageUrl: "https://images.unsplash.com/photo-1600294037681-c80b4cb5b434?w=600&auto=format&fit=crop&q=80",
    tags: ["−23 %", "Pure Bass"],
    brand: { name: "JBL" },
    salePriceXof: 85000,
    compareAtPriceXof: 110000,
    ratingCount: 65,
    shortDescription: "Son JBL Pure Bass, réduction de bruit active, 35h d'autonomie."
  },
  {
    id: "univ-37",
    slug: "ecran-gamer-samsung-odyssey-g5",
    name: "Écran Gamer Incurvé Samsung 27\" 165Hz",
    category: "gaming",
    primaryImageUrl: "https://images.unsplash.com/photo-1547394765-185e1e68f34e?w=600&auto=format&fit=crop&q=80",
    secondaryImageUrl: "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=600&auto=format&fit=crop&q=80",
    tags: ["WQHD 165Hz"],
    brand: { name: "Samsung" },
    salePriceXof: 245000,
    compareAtPriceXof: 280000,
    ratingCount: 53,
    shortDescription: "Écran incurvé 1000R WQHD 2560x1440, taux de rafraîchissement 165Hz, 1ms."
  },
  {
    id: "univ-38",
    slug: "xbox-series-x",
    name: "Console Microsoft Xbox Series X 1 To",
    category: "gaming",
    primaryImageUrl: "https://images.unsplash.com/photo-1621259182978-fbf93132d53d?w=600&auto=format&fit=crop&q=80",
    secondaryImageUrl: "https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?w=600&auto=format&fit=crop&q=80",
    tags: ["4K 120 FPS"],
    brand: { name: "Microsoft" },
    salePriceXof: 670000,
    compareAtPriceXof: 720000,
    ratingCount: 39,
    shortDescription: "La console Xbox la plus rapide et la plus puissante avec 12 TFLOPS."
  },
  {
    id: "univ-39",
    slug: "volant-logitech-g29",
    name: "Volant de Course Logitech G29 Force",
    category: "gaming",
    primaryImageUrl: "https://images.unsplash.com/photo-1511882150382-421056c89033?w=600&auto=format&fit=crop&q=80",
    tags: ["Pédalier Inclus"],
    brand: { name: "Logitech" },
    salePriceXof: 285000,
    compareAtPriceXof: 320000,
    ratingCount: 26,
    shortDescription: "Retour de force à deux moteurs, pédalier réglable, cuir cousu main."
  },
  {
    id: "univ-40",
    slug: "chaise-gamer-ergonomique",
    name: "Fauteuil Gamer Ergonomique Pro",
    category: "gaming",
    primaryImageUrl: "https://images.unsplash.com/photo-1598550476439-6847785fcea6?w=600&auto=format&fit=crop&q=80",
    tags: ["Coussins Lombaires"],
    brand: { name: "Corsair" },
    salePriceXof: 165000,
    compareAtPriceXof: 195000,
    ratingCount: 38,
    shortDescription: "Dossier inclinable 160°, accoudoirs 4D, mousse haute densité."
  },
  // Nouveaux produits pour atteindre 10 par catégorie
  {
    id: "univ-41",
    slug: "asus-zenbook-14-oled",
    name: "ASUS Zenbook 14 OLED - Core Ultra 7 16Go SSD 1To",
    category: "informatique",
    primaryImageUrl: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=600&auto=format&fit=crop&q=80",
    secondaryImageUrl: "https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=600&auto=format&fit=crop&q=80",
    tags: ["Écran OLED 3K", "Intel Evo"],
    brand: { name: "ASUS" },
    salePriceXof: 850000,
    compareAtPriceXof: 950000,
    ratingCount: 36,
    shortDescription: "Intel Core Ultra 7, écran OLED 3K 120Hz, fin et ultra portable."
  },
  {
    id: "univ-42",
    slug: "imprimante-hp-laserjet-pro-m404dn",
    name: "Imprimante Laser HP LaserJet Pro M404dn",
    category: "informatique",
    primaryImageUrl: "https://images.unsplash.com/photo-1612815154858-60aa4c59eaa6?w=600&auto=format&fit=crop&q=80",
    tags: ["Monochrome Rapide"],
    brand: { name: "HP" },
    salePriceXof: 298000,
    compareAtPriceXof: 330000,
    ratingCount: 50,
    shortDescription: "Vitesse d'impression 38 ppm, Recto-verso automatique, Ethernet."
  },
  {
    id: "univ-43",
    slug: "blender-chauffant-moulinex",
    name: "Blender Chauffant Moulinex Soup & Plus 1.8L",
    category: "electromenager",
    primaryImageUrl: "https://images.unsplash.com/photo-1570222094114-d054a817e56b?w=600&auto=format&fit=crop&q=80",
    tags: ["Bol Inox", "Soupe & Smoothies"],
    brand: { name: "Moulinex" },
    salePriceXof: 85000,
    compareAtPriceXof: 105000,
    ratingCount: 44,
    shortDescription: "Programmes automatiques, bol inox 1.8L, maintien au chaud 40 min."
  },
  {
    id: "univ-44",
    slug: "aspirateur-dyson-v12-detect",
    name: "Aspirateur Balai Sans Fil Dyson V12 Detect Slim",
    category: "electromenager",
    primaryImageUrl: "https://images.unsplash.com/photo-1558317374-067fb5f30001?w=600&auto=format&fit=crop&q=80",
    tags: ["Laser Optique", "Ultra Puissant"],
    brand: { name: "Dyson" },
    salePriceXof: 420000,
    compareAtPriceXof: 480000,
    ratingCount: 29,
    shortDescription: "Brosse avec lumière intégrée, écran LCD, 60 minutes d'autonomie."
  },
  {
    id: "univ-45",
    slug: "google-pixel-8-pro",
    name: "Google Pixel 8 Pro 5G 128 Go",
    category: "smartphones",
    primaryImageUrl: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=600&auto=format&fit=crop&q=80",
    secondaryImageUrl: "https://images.unsplash.com/photo-1580910051074-3eb694886505?w=600&auto=format&fit=crop&q=80",
    tags: ["Google AI", "Photo Pro"],
    brand: { name: "Google" },
    salePriceXof: 590000,
    compareAtPriceXof: 650000,
    ratingCount: 41,
    shortDescription: "Puce Google Tensor G3, écran Super Actua 120Hz, Retouche Magique IA."
  },
  {
    id: "univ-46",
    slug: "samsung-galaxy-z-flip-5",
    name: "Samsung Galaxy Z Flip 5 5G 256 Go",
    category: "smartphones",
    primaryImageUrl: "https://images.unsplash.com/photo-1580910051074-3eb694886505?w=600&auto=format&fit=crop&q=80",
    secondaryImageUrl: "https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=600&auto=format&fit=crop&q=80",
    tags: ["Pliable", "Flex Window"],
    brand: { name: "Samsung" },
    salePriceXof: 620000,
    compareAtPriceXof: 710000,
    ratingCount: 52,
    shortDescription: "Écran externe Flex Window 3.4\", processeur Snapdragon 8 Gen 2."
  },
  {
    id: "univ-47",
    slug: "point-acces-ubiquiti-unifi-u6-pro",
    name: "Point d'Accès Ubiquiti UniFi U6-Pro Wi-Fi 6",
    category: "reseau",
    primaryImageUrl: "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=600&auto=format&fit=crop&q=80",
    secondaryImageUrl: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=600&auto=format&fit=crop&q=80",
    tags: ["Wi-Fi 6 Pro", "PoE"],
    brand: { name: "Ubiquiti" },
    salePriceXof: 135000,
    compareAtPriceXof: 155000,
    ratingCount: 61,
    shortDescription: "Débit global 5.3 Gbps, jusqu'à 300+ clients connectés simultanés."
  },
  {
    id: "univ-48",
    slug: "serveur-nas-synology-ds224",
    name: "Serveur NAS Synology DiskStation DS224+ (2 Baies)",
    category: "reseau",
    primaryImageUrl: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=600&auto=format&fit=crop&q=80",
    secondaryImageUrl: "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=600&auto=format&fit=crop&q=80",
    tags: ["Cloud Privé", "Sauvegarde RAID"],
    brand: { name: "Synology" },
    salePriceXof: 290000,
    compareAtPriceXof: 330000,
    ratingCount: 38,
    shortDescription: "Processeur Intel Celeron quad-core, 2 Go RAM DDR4, double port LAN 1GbE."
  },
  {
    id: "univ-49",
    slug: "souris-logitech-g-pro-x-superlight",
    name: "Souris Gamer Logitech G Pro X Superlight 2",
    category: "gaming",
    primaryImageUrl: "https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?w=600&auto=format&fit=crop&q=80",
    tags: ["60 Grammes", "HERO 2"],
    brand: { name: "Logitech" },
    salePriceXof: 98000,
    compareAtPriceXof: 115000,
    ratingCount: 82,
    shortDescription: "Poids ultraléger de 60g, capteur HERO 2 32 000 DPI, switches hybrides LIGHTFORCE."
  },
  {
    id: "univ-50",
    slug: "console-nintendo-switch-oled",
    name: "Console Nintendo Switch Modèle OLED Blanc",
    category: "gaming",
    primaryImageUrl: "https://images.unsplash.com/photo-1578303512597-81e6cc155b3e?w=600&auto=format&fit=crop&q=80",
    secondaryImageUrl: "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=600&auto=format&fit=crop&q=80",
    tags: ["Écran OLED 7\"", "64 Go"],
    brand: { name: "Nintendo" },
    salePriceXof: 245000,
    compareAtPriceXof: 275000,
    ratingCount: 95,
    shortDescription: "Écran OLED vibrant 7\", large support ajustable, station d'accueil avec port LAN."
  }
];

export const DEMO_PRODUCTS: CatalogProductItem[] = [
  {
    id: 1,
    slug: "hp-probook-450-g10",
    name: "HP ProBook 450 G10",
    category: "informatique",
    primaryImageUrl: "/products/hp-pavilion.jpg",
    secondaryImageUrl: "https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?w=600&auto=format&fit=crop&q=80",
    tags: ["−25 %"],
    brand: { name: "HP" },
    salePriceXof: 795000,
    compareAtPriceXof: 1060000,
    ratingCount: 42
  },
  {
    id: 2,
    slug: "samsung-galaxy-a55",
    name: "Samsung Galaxy A55",
    category: "smartphones",
    primaryImageUrl: "/products/samsung.jpg",
    secondaryImageUrl: "https://images.unsplash.com/photo-1580910051074-3eb694886505?w=600&auto=format&fit=crop&q=80",
    tags: ["−15 %"],
    brand: { name: "Samsung" },
    salePriceXof: 285000,
    compareAtPriceXof: 335000,
    ratingCount: 38
  },
  {
    id: 3,
    slug: "starlink-kit-standard",
    name: "Starlink Kit Standard",
    category: "reseau",
    primaryImageUrl: "https://images.unsplash.com/photo-1516849677043-ef67c9557e16?w=600&auto=format&fit=crop&q=80",
    tags: ["POPULAIRE"],
    brand: { name: "Starlink" },
    salePriceXof: 450000,
    compareAtPriceXof: null,
    ratingCount: 67
  },
  {
    id: 4,
    slug: "kaspersky-premium",
    name: "Kaspersky Premium 1 an",
    category: "reseau",
    primaryImageUrl: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=600&auto=format&fit=crop&q=80",
    tags: ["−18 %"],
    brand: { name: "Kaspersky" },
    salePriceXof: 45000,
    compareAtPriceXof: 55000,
    ratingCount: 124
  },
  {
    id: 5,
    slug: "playstation-5-slim",
    name: "PlayStation 5 Slim",
    category: "gaming",
    primaryImageUrl: "https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?w=600&auto=format&fit=crop&q=80",
    secondaryImageUrl: "https://images.unsplash.com/photo-1621259182978-fbf93132d53d?w=600&auto=format&fit=crop&q=80",
    tags: ["NOUVEAU"],
    brand: { name: "Sony" },
    salePriceXof: 650000,
    compareAtPriceXof: null,
    ratingCount: 89
  },
  {
    id: 6,
    slug: "canon-pixma-g540",
    name: "Canon PIXMA G540",
    category: "informatique",
    primaryImageUrl: "https://images.unsplash.com/photo-1612815154858-60aa4c59eaa6?w=600&auto=format&fit=crop&q=80",
    tags: ["−17 %"],
    brand: { name: "Canon" },
    salePriceXof: 125000,
    compareAtPriceXof: 150000,
    ratingCount: 31
  },
  {
    id: 7,
    slug: "jbl-tune-760nc",
    name: "JBL Tune 760NC",
    category: "gaming",
    primaryImageUrl: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=80",
    secondaryImageUrl: "https://images.unsplash.com/photo-1600294037681-c80b4cb5b434?w=600&auto=format&fit=crop&q=80",
    tags: ["−23 %"],
    brand: { name: "JBL" },
    salePriceXof: 85000,
    compareAtPriceXof: 110000,
    ratingCount: 56
  },
  {
    id: 8,
    slug: "apple-iphone-15",
    name: "Apple iPhone 15",
    category: "smartphones",
    primaryImageUrl: "/products/iphone.jpg",
    secondaryImageUrl: "https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?w=600&auto=format&fit=crop&q=80",
    tags: ["TOP"],
    brand: { name: "Apple" },
    salePriceXof: 890000,
    compareAtPriceXof: null,
    ratingCount: 92
  },
  {
    id: 9,
    slug: "asus-zenbook-14-oled",
    name: "ASUS Zenbook 14 OLED",
    category: "informatique",
    primaryImageUrl: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=600&auto=format&fit=crop&q=80",
    secondaryImageUrl: "https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?w=600&auto=format&fit=crop&q=80",
    tags: ["OLED"],
    brand: { name: "ASUS" },
    salePriceXof: 850000,
    compareAtPriceXof: 950000,
    ratingCount: 36
  },
  {
    id: 10,
    slug: "climatiseur-samsung-windfree-12000",
    name: "Climatiseur Samsung WindFree",
    category: "electromenager",
    primaryImageUrl: "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=600&auto=format&fit=crop&q=80",
    tags: ["INVERTER"],
    brand: { name: "Samsung" },
    salePriceXof: 345000,
    compareAtPriceXof: 395000,
    ratingCount: 52
  }
];

export function findCatalogProductBySlug(slug: string): CatalogProductItem | undefined {
  const matchUniverse = UNIVERSE_PRODUCTS.find((p) => p.slug === slug);
  if (matchUniverse) return matchUniverse;

  const matchDemo = DEMO_PRODUCTS.find((p) => p.slug === slug);
  if (matchDemo) return matchDemo;

  return undefined;
}

export function findCatalogProductById(id: string | number): CatalogProductItem | undefined {
  const strId = String(id);
  const matchUniverse = UNIVERSE_PRODUCTS.find((p) => String(p.id) === strId);
  if (matchUniverse) return matchUniverse;

  const matchDemo = DEMO_PRODUCTS.find((p) => String(p.id) === strId);
  if (matchDemo) return matchDemo;

  return undefined;
}
