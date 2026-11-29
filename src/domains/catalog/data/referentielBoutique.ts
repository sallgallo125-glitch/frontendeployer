/**
 * Référentiel d'affichage des filtres de la boutique (catégories,
 * sous-catégories, marques) — liste validée par Galo le 2026-10-01
 * (`listes-boutique.md`), revue le 2026-10-23 (`demande-referentiels-boutique.md`),
 * affichée même pour les entrées sans produit.
 *
 * Données écrites en dur côté site (option B), en attendant que l'ERP ait ces
 * référentiels (demande faite à Fadel le 2026-10-23) : À RETIRER quand il les
 * fournira lui-même.
 *
 * `erp` : slug de la catégorie équivalente côté ERP quand le nom diffère
 * (ex. « Ordinateur portable » ↔ `ordinateurs-portables`), pour que la
 * sélection renvoie bien ses produits.
 */

export interface EntreeReferentiel {
  nom: string;
  erp?: string;
}

export interface CategorieReferentiel extends EntreeReferentiel {
  sousCategories: EntreeReferentiel[];
}

const liste = (...noms: string[]): EntreeReferentiel[] => noms.map((nom) => ({ nom }));

export const CATEGORIES_BOUTIQUE: CategorieReferentiel[] = [
  {
    nom: "Informatique",
    erp: "informatique",
    sousCategories: [
      { nom: "Ordinateur portable", erp: "ordinateurs-portables" },
      { nom: "Ordinateur de bureau", erp: "ordinateurs-de-bureau" },
      { nom: "All in One" },
      { nom: "Écran", erp: "ecrans" },
      ...liste(
        "Stockage | RAM",
        "Carte graphique",
        "Clavier | Souris",
        "Webcam",
        "Docking | Connectique",
        "Licence | Logiciel",
        "CD",
        "Cordon d'extension",
        "Sac",
        "Support",
        "Accessoires informatique",
      ),
    ],
  },
  {
    nom: "Réseaux",
    sousCategories: liste(
      "Câble LAN",
      "Clé wifi & carte réseau",
      "Switch",
      "Kit Switch",
      "Routeur Wifi",
      "Routeur & Outdoor",
      "Access point & répétiteur",
      "Modem",
      "Coffret réseau",
      "Panneaux de brassage",
      "Testeur | Pince",
      "Kit de fusion | transfert",
      "Accessoires réseau",
    ),
  },
  {
    nom: "Multimédia",
    sousCategories: liste(
      "Télévision",
      "Vidéoprojecteur | Écran de projection",
      "Enceinte Bluetooth & casque",
      "Écouteur Bluetooth",
      "Casque",
      "Baffle",
      "Microphone",
      "Caméra | Photographie",
      "Objectif",
      "Stabilisateur | Trépied",
      "Pointeur laser",
      "Accessoires multimédia",
    ),
  },
  {
    nom: "Smartphone & Tablette",
    erp: "telephonie",
    sousCategories: [
      { nom: "Téléphone portable", erp: "smartphones" },
      ...liste(
        "Tablette",
        "Téléphone fixe",
        "Montre connectée",
        "Pencil",
        "Chargeur & câble",
        "Power bank",
        "Pochette | Blindé",
        "Cover",
      ),
      { nom: "Accessoires téléphonie", erp: "accessoires-telephonie" },
    ],
  },
  {
    nom: "Fourniture & Consommable",
    sousCategories: liste(
      "Imprimante | Scanner",
      "Cartouche originale",
      "Cartouche compatible",
      "Ruban | Tambour",
      "Papeterie",
      "Horloge murale",
    ),
  },
  { nom: "Consoles & Jeux", sousCategories: liste("PlayStation", "Xbox", "Nintendo", "Accessoires jeux") },
  { nom: "Sécurité", sousCategories: liste("Caméra de surveillance", "NVR & DVR", "Contrôle d'accès", "Coffre-fort") },
  {
    nom: "Électroménager",
    sousCategories: liste(
      "Réfrigérateur",
      "Congélateur",
      "Lave-linge",
      "Sèche-linge",
      "Lave-vaisselle",
      "Cuisinière et four",
      "Micro-ondes",
      "Friteuse | Air fryer",
      "Machine à café",
      "Bouilloire",
      "Mixeur | Blender",
      "Fer à repasser",
      "Aspirateur",
      "Ventilateur",
      "Split",
      "Chauffe-eau",
      "Fontaine",
      "Petits appareils ménagers",
    ),
  },
  { nom: "Onduleur & Régulateur", sousCategories: liste("Onduleur", "Régulateur", "Multiprise", "Rallonge") },
];

export const MARQUES_BOUTIQUE: string[] = [
  "Acer", "Adlink", "Advance Media", "AFOX", "Airsky", "AKG", "Amazon", "AMD", "AOC", "APC", "Apple", "Aruba",
  "Astech", "Asus", "Baseus", "Belkin", "Biboshi", "Bochara", "Bose", "Boya", "Brother", "Canon", "Cisco", "Citizen",
  "CMF by Nothing", "Comfast", "Coteetci", "Crucial", "D-Link", "Datalogic", "Dell", "Diling", "DJI", "Dobe",
  "Duracell", "Dymo", "EA Sports", "Earldom", "EasyCap", "Elactron", "Epson", "Evolis", "EZVIZ", "Fjgear",
  "Fosvision", "Garmin", "Giga 360", "Google", "Goop", "Grandstream", "Handboss", "Harman Kardon", "Hikvision",
  "HIKSEMI", "HiTi", "Hollyland", "HP", "Huawei", "Hutixi", "Imation", "IMOU", "Ingelec", "Insta360", "Intel",
  "Jabra", "Jakemy", "JBL", "JC Tech", "JQMEI", "Kaspersky", "Kensington", "Kisonli", "Kodak", "Kunst", "LaCie",
  "Ldnio", "Legrand", "Lenovo", "Lexar", "Lexmark", "LG", "LightWave", "Lindy", "Linksys", "Logitech", "Mancro",
  "Manli", "Mercurys", "Meta", "Microsoft", "MPower", "MSI", "Netgear", "Nexans", "Nikon", "Nintendo", "NO.ONE",
  "NVIDIA", "Omnpak", "Onten", "Optoma", "Orico", "Panasonic", "Philips", "Piblue", "PlayStation", "Premax",
  "Puloka", "Qualitec", "Razer", "Redmi", "reMarkable", "Ricoh", "ROG", "Samsung", "SanDisk", "Seagate",
  "Shengpeng", "Shokz", "Simax", "Smart Technology", "Sony", "Sophos", "Syong", "Targus", "TeamGroup", "Tenda",
  "Toshiba", "TP-Link", "Transcend", "Ubiquiti", "Unomat", "Vierex", "Western Digital", "Whoop", "Winning Star",
  "WIWU", "WKUK", "Xbox", "Xiaomi", "Xprinter", "Yealink", "Zebra", "Zhiyun", "Zotac", "Zyxel",
];
