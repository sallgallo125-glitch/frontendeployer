const CATEGORY_IMAGE_URLS: Record<string, string> = {
  Informatique:
    "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&auto=format&fit=crop&q=80",
  Smartphones:
    "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=800&auto=format&fit=crop&q=80",
  Multimédia:
    "https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=800&auto=format&fit=crop&q=80",
  "Réseau et connectivité":
    "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=800&auto=format&fit=crop&q=80",
  Sécurité:
    "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800&auto=format&fit=crop&q=80",
  Électroménager:
    "https://images.unsplash.com/photo-1585518419759-7fe2e0fbf8a6?w=800&auto=format&fit=crop&q=80",
  "Papeterie & fournitures":
    "https://images.unsplash.com/photo-1455390582262-044cdead277a?w=800&auto=format&fit=crop&q=80",
  "Jeux vidéo & consoles":
    "https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800&auto=format&fit=crop&q=80",
};

export function getCategoryImage(categoryName: string): string {
  return (
    CATEGORY_IMAGE_URLS[categoryName] ??
    "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&auto=format&fit=crop&q=80"
  );
}

/**
 * Une valeur est-elle exploitable comme source d'image ?
 *
 * Certains jeux de données de démonstration rangent un emoji à la place d'une
 * URL. Poser cet emoji dans un `src` déclenche une requête vouée à l'échec :
 * mieux vaut le savoir avant de rendre la balise.
 */
export function isImageSource(value: string | null | undefined): boolean {
  if (!value) return false;
  return /^(https?:\/\/|data:image\/|blob:|\/)/.test(value.trim());
}

const BRAND_EMOJIS: Record<string, string> = {
  HP: "💻",
  Lenovo: "💻",
  Samsung: "📱",
  Starlink: "📡",
  Kaspersky: "🛡️",
  Sony: "🎮",
  Canon: "🖨️",
  JBL: "🎧",
  Apple: "🍎",
  ASUS: "💻",
  Dell: "💻",
  Tecno: "📱",
  Infinix: "📱",
  Xiaomi: "📱",
};

/**
 * Emoji de repli affiché à la place d'une image produit absente ou illisible.
 *
 * Partagé par l'accueil, la boutique et les cartes produit : une marque doit
 * montrer le même pictogramme partout où son visuel manque.
 */
export function getEmojiForBrand(brandName: string): string {
  return BRAND_EMOJIS[brandName] ?? "📦";
}
