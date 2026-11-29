import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { dureeVideo, GalerieProduit, type MediaGalerie } from "./GalerieProduit";

const photo = (n: number): MediaGalerie => ({ type: "image", url: `https://exemple.test/photo-${n}.jpg` });
const video: MediaGalerie = { type: "video", url: "https://exemple.test/presentation.mp4", title: "Présentation", durationSeconds: 168 };

const rendre = (medias: MediaGalerie[]) => renderToStaticMarkup(<GalerieProduit medias={medias} nom="Produit" />);
/** Éléments dont la classe commence exactement par `classe` (pas « pd-miniatures » pour « pd-miniature »). */
const compter = (html: string, classe: string) => (html.match(new RegExp(`class="${classe}[" ]`, "g")) ?? []).length;

describe("GalerieProduit — colonne de gauche", () => {
  it("3 photos, sans vidéo : 3 miniatures et aucune pastille vidéo", () => {
    const html = rendre([photo(1), photo(2), photo(3)]);
    expect(compter(html, "pd-miniature")).toBe(3);
    expect(html).not.toContain("pd-pastille-video");
  });

  it("3 photos et une vidéo : 3 miniatures puis la pastille vidéo, avec titre et durée", () => {
    const html = rendre([photo(1), photo(2), photo(3), video]);
    expect(compter(html, "pd-miniature")).toBe(3);
    expect(compter(html, "pd-pastille-video")).toBe(1);
    expect(html).toContain("Voir la vidéo « Présentation » (2:48)");
    expect(html.indexOf("pd-pastille-video")).toBeGreaterThan(html.lastIndexOf('class="pd-miniature"'));
  });

  it("5 photos : 5 miniatures, sans « +N »", () => {
    const html = rendre([photo(1), photo(2), photo(3), photo(4), photo(5)]);
    expect(compter(html, "pd-miniature")).toBe(5);
    expect(html).not.toContain("autres images");
  });

  it("plus de 5 photos : 4 miniatures et une 5e en « +N »", () => {
    const html = rendre([photo(1), photo(2), photo(3), photo(4), photo(5), photo(6), photo(7), video]);
    expect(compter(html, "pd-miniature")).toBe(5);
    expect(html).toContain("+3");
    expect(html).toContain("Voir les 3 autres images");
    expect(compter(html, "pd-pastille-video")).toBe(1);
  });

  it("affiche l'étiquette sur la photo seulement si elle existe", () => {
    expect(renderToStaticMarkup(<GalerieProduit medias={[photo(1)]} nom="Produit" etiquette="Promo" />)).toContain("Promo");
    expect(rendre([photo(1)])).not.toContain("pd-etiquette");
  });

  it("une seule photo : pas de colonne de miniatures", () => {
    expect(rendre([photo(1)])).not.toContain("pd-miniatures");
  });

  it("aucune photo : un cadre neutre, jamais une image d'un autre produit", () => {
    const html = rendre([]);
    expect(html).toContain("Photo bientôt disponible");
    expect(html).not.toContain("<img");
  });
});

describe("dureeVideo", () => {
  it("formate en minutes:secondes", () => {
    expect(dureeVideo(168)).toBe("2:48");
    expect(dureeVideo(65)).toBe("1:05");
    expect(dureeVideo(9)).toBe("0:09");
  });
});
