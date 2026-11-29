import { describe, expect, it } from "vitest";
import { getCategoryImage, getEmojiForBrand, isImageSource } from "./categoryImages";

describe("getCategoryImage", () => {
  it("retourne une image pour les principales catégories du catalogue", () => {
    expect(getCategoryImage("Informatique")).toContain("images.unsplash.com");
    expect(getCategoryImage("Smartphones")).toContain("images.unsplash.com");
    expect(getCategoryImage("Multimédia")).toContain("images.unsplash.com");
    expect(getCategoryImage("Jeux vidéo & consoles")).toContain("images.unsplash.com");
  });
});

describe("isImageSource", () => {
  it("accepte les chemins internes et les URL distantes", () => {
    expect(isImageSource("/products/iphone.jpg")).toBe(true);
    expect(isImageSource("https://images.unsplash.com/photo-1")).toBe(true);
    expect(isImageSource("http://exemple.sn/photo.png")).toBe(true);
    expect(isImageSource("data:image/png;base64,iVBORw0KGgo=")).toBe(true);
    expect(isImageSource("blob:http://localhost:3000/abc")).toBe(true);
  });

  it("refuse les emojis utilisés comme image de démonstration", () => {
    expect(isImageSource("🍎")).toBe(false);
    expect(isImageSource("💻")).toBe(false);
    expect(isImageSource("🛡️")).toBe(false);
  });

  it("refuse une valeur vide ou absente", () => {
    expect(isImageSource("")).toBe(false);
    expect(isImageSource("   ")).toBe(false);
    expect(isImageSource(null)).toBe(false);
    expect(isImageSource(undefined)).toBe(false);
  });

  it("refuse un nom de fichier nu, qui ne dit pas où chercher", () => {
    expect(isImageSource("iphone.jpg")).toBe(false);
  });
});

describe("getEmojiForBrand", () => {
  it("donne le pictogramme propre à chaque marque référencée", () => {
    expect(getEmojiForBrand("Apple")).toBe("🍎");
    expect(getEmojiForBrand("Samsung")).toBe("📱");
    expect(getEmojiForBrand("HP")).toBe("💻");
    expect(getEmojiForBrand("Starlink")).toBe("📡");
  });

  it("retombe sur un colis générique pour une marque inconnue", () => {
    expect(getEmojiForBrand("Marque inconnue")).toBe("📦");
    expect(getEmojiForBrand("")).toBe("📦");
  });
});
