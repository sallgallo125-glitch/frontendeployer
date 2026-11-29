/**
 * Copie du catalogue ERP pour le développement sans ERP (`ERP_INSTANTANE=1`) : le BFF
 * lit `instantane-catalogue.json` à la place de l'ERP. Le fichier se régénère avec
 * `node scripts/instantane-catalogue.mjs`, ERP démarré. Lecture seule.
 */
import { ErreurErp, type MetaPaginationErp, type ReponseErp } from "./erp-catalogue";

interface ProduitCopie {
  id: string;
  slug: string;
  designation: string;
  marque: { slug: string; libelle?: string };
  prix: { montant: number };
  disponibilite: { statut?: string } | null;
  dateMiseEnLigne?: string;
}

interface Copie {
  configuration: unknown;
  categories: unknown[];
  marques: unknown[];
  produits: ProduitCopie[];
  details: Record<string, ProduitCopie & { filAriane?: { slug: string }[]; codeArticle?: string }>;
}

type Parametres = Record<string, string | number | boolean | undefined>;

const normaliser = (texte: string) =>
  texte.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Filtres, tri et pagination du catalogue, pour une copie déjà chargée. Fonction pure. */
export function filtrerProduits(copie: Pick<Copie, "produits" | "details">, p: Parametres = {}) {
  const mots = normaliser(String(p["recherche"] ?? "")).split(/\s+/).filter(Boolean);
  const liste = copie.produits.filter((produit) => {
    const texte = normaliser(`${produit.designation} ${produit.marque.libelle ?? ""}`);
    if (!mots.every((mot) => texte.includes(mot))) return false;
    if (p["marque"] && produit.marque.slug !== p["marque"]) return false;
    if (p["categorie"] && !copie.details[produit.slug]?.filAriane?.some((c) => c.slug === p["categorie"])) return false;
    if (p["prixMin"] !== undefined && produit.prix.montant < Number(p["prixMin"])) return false;
    if (p["prixMax"] !== undefined && produit.prix.montant > Number(p["prixMax"])) return false;
    return !p["disponibleUniquement"] || produit.disponibilite?.statut !== "RUPTURE";
  });
  const tris: Record<string, (a: ProduitCopie, b: ProduitCopie) => number> = {
    PRIX_CROISSANT: (a, b) => a.prix.montant - b.prix.montant,
    PRIX_DECROISSANT: (a, b) => b.prix.montant - a.prix.montant,
    NOM_A_Z: (a, b) => a.designation.localeCompare(b.designation, "fr"),
    NOUVEAUTES: (a, b) => String(b.dateMiseEnLigne).localeCompare(String(a.dateMiseEnLigne)),
  };
  const tri = tris[String(p["tri"])];
  if (tri) liste.sort(tri);
  const limit = Number(p["limit"]) || 20;
  const page = Number(p["page"]) || 1;
  const meta: MetaPaginationErp = { page, limit, total: liste.length, totalPages: Math.max(1, Math.ceil(liste.length / limit)) };
  return { data: liste.slice((page - 1) * limit, page * limit), meta };
}

export async function lireInstantane<T>(chemin: string, parametres?: Parametres, corps?: unknown): Promise<ReponseErp<T>> {
  const copie = (await import("./instantane-catalogue.json")).default as unknown as Copie;
  const reponse = (data: unknown, meta?: MetaPaginationErp) =>
    ({ success: true, data, ...(meta ? { meta } : {}) }) as ReponseErp<T>;

  if (chemin === "/configuration") return reponse(copie.configuration);
  if (chemin === "/catalogue/categories") return reponse(copie.categories);
  if (chemin === "/catalogue/marques") return reponse(copie.marques);
  if (chemin === "/catalogue/produits") {
    const { data, meta } = filtrerProduits(copie, parametres);
    return reponse(data, meta);
  }
  if (chemin === "/catalogue/disponibilites") {
    const demandes = (corps as { produits?: { produitId: string; varianteId?: string }[] }).produits ?? [];
    return reponse(
      demandes.map(({ produitId, varianteId }) => {
        const produit = copie.produits.find((p) => p.id === produitId);
        return { produitId, varianteId: varianteId ?? null, trouve: !!produit, disponibilite: produit?.disponibilite ?? null };
      }),
    );
  }
  if (chemin.startsWith("/catalogue/produits/")) {
    const cle = decodeURIComponent(chemin.slice("/catalogue/produits/".length));
    const detail = copie.details[cle] ?? Object.values(copie.details).find((d) => d.codeArticle === cle);
    if (detail) return reponse(detail);
    throw new ErreurErp(404, "PRODUIT_INTROUVABLE", "Produit introuvable.");
  }
  throw new ErreurErp(503, "ERP_INDISPONIBLE", "Service indisponible sans ERP.");
}
