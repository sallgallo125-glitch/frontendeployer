/**
 * BFF — accès au catalogue de l'ERP (contrat e-commerce, `/api/v1/ecommerce/catalogue`).
 *
 * Code serveur uniquement : la clé du canal (`X-Cle-Canal`) ne doit jamais
 * atteindre le navigateur. Les types ci-dessous recopient les DTO du contrat
 * ERP (version 1.2.0) — on ne les modifie pas ici, toute évolution passe par
 * le propriétaire du contrat côté ERP.
 */

export type StatutDisponibilite = "EN_STOCK" | "STOCK_LIMITE" | "SUR_COMMANDE" | "RUPTURE" | "INCONNUE";
export type TriCatalogue = "PERTINENCE" | "PRIX_CROISSANT" | "PRIX_DECROISSANT" | "NOUVEAUTES" | "NOM_A_Z";

/** 1.5.0 — promotion en cours : seule cause d'un prix barré. */
export interface PromotionErp {
  libelle: string | null;
  /** Fin de l'offre en UTC (ISO 8601), `null` si non communiquée. */
  finLe: string | null;
}

export interface PrixErp {
  montant: number;
  montantBarre: number | null;
  remisePourcentage: number | null;
  devise: "XOF";
  /** 1.5.0 — absent d'un ERP antérieur : traité comme `null`. */
  promotion?: PromotionErp | null;
}

export interface DisponibiliteErp {
  statut: StatutDisponibilite;
  quantiteDisponible: number | null;
  delaiApprovisionnementJours: number | null;
}

export interface ImageErp {
  url: string;
  texteAlternatif: string;
  principale: boolean;
  ordre: number;
}

/**
 * Vidéo de présentation d'un produit — champ PROPOSÉ à Fadel (demande du 2026-10-26),
 * absent du contrat publié : optionnel, la fiche n'affiche une vidéo que si l'ERP en envoie.
 */
export interface VideoErp {
  url: string;
  titre: string;
  vignetteUrl: string | null;
  dureeSecondes: number | null;
  ordre: number;
}

export interface CategorieResumeErp {
  id: string;
  libelle: string;
  slug: string;
}

export interface ProduitResumeErp {
  id: string;
  slug: string;
  codeArticle: string;
  designation: string;
  marque: { libelle: string; slug: string };
  categorie: CategorieResumeErp;
  prix: PrixErp;
  disponibilite: DisponibiliteErp;
  imagePrincipale: ImageErp | null;
  /** Seconde vue (survol), contrat Étape 3 E2 ; absente si une seule image. */
  imageSecondaireUrl?: string;
  nouveaute: boolean;
  aDesVariantes: boolean;
  /** 1.3.0 — absent d'un ERP en 1.2.0 : le BFF retombe sur « aucun avis ». */
  avis?: AvisResumeErp;
}

export interface VarianteErp {
  id: string;
  code: string;
  libelle: string;
  prix: PrixErp;
  disponibilite: DisponibiliteErp;
  /** 1.3.0 — valeur retenue dans chaque groupe d'options du produit. */
  options?: { groupe: string; valeur: string }[];
}

/** 1.3.0 — champs de la fiche produit enrichie (contrat e-commerce 1.3.0). */
export type TypeComplementErp = "LICENCE" | "STOCKAGE" | "ACCESSOIRE" | "SERVICE";

export interface AvisResumeErp {
  noteMoyenne: number | null;
  nombreAvis: number;
}

export interface FicheEnrichieErp {
  avisRecents: { auteur: string; note: number; commentaire: string; date: string }[];
  pointsForts: string[];
  disponibilitesParSite: { siteId: string; libelle: string; disponibilite: DisponibiliteErp }[];
  groupesOptions: { code: string; libelle: string; options: { code: string; libelle: string }[] }[];
  complements: { id: string; type: TypeComplementErp; libelle: string; description: string | null; prix: PrixErp }[];
  delaisLivraisonIndicatifs: { libelle: string; delai: string }[];
}

export interface ProduitDetailErp extends ProduitResumeErp, Partial<FicheEnrichieErp> {
  reference: string;
  description: string | null;
  caracteristiques: { groupe: string | null; libelle: string; valeur: string }[];
  images: ImageErp[];
  /** Proposé, pas encore au contrat (voir `VideoErp`). */
  videos?: VideoErp[];
  variantes: VarianteErp[];
  garantieJours: number | null;
  poidsKg: number | null;
  dimensions: string | null;
  filAriane: CategorieResumeErp[];
  dateMiseEnLigne: string;
}

export interface CategorieErp {
  id: string;
  code: string;
  libelle: string;
  slug: string;
  nombreProduits: number;
  sousCategories: CategorieErp[];
}

/** 1.4.0 — devise d'affichage de `GET /ecommerce/configuration` (équivalent indicatif, jamais un montant à payer). */
export interface DeviseAffichageErp {
  code: string;
  libelle: string;
  symbole: string;
  tauxVersXof: number;
  dateEffet: string;
}

export interface MarqueErp {
  libelle: string;
  slug: string;
  nombreProduits: number;
}

export interface MetaPaginationErp {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ReponseErp<T> {
  success: boolean;
  data: T;
  meta?: MetaPaginationErp;
  error?: { code: string; message: string; details?: unknown; requestId?: string };
}

/** Erreur renvoyée par l'ERP, avec son statut HTTP et son code métier. */
export class ErreurErp extends Error {
  constructor(
    public readonly statut: number,
    public readonly code: string,
    message: string,
    /** Identifiant de la requête côté ERP (`error.requestId`, contrat 1.8.0), pour retrouver l'incident. */
    public readonly requestId: string | null = null,
  ) {
    super(message);
    this.name = "ErreurErp";
  }
}

/**
 * V2.1 — délai d'une lecture du catalogue (contrat §4 : 5 s en lecture),
 * réglable par `ERP_DELAI_LECTURE_MS` (500 à 60 000), lu une seule fois.
 * Une lecture lente, injoignable ou en 5xx est rejouée **une** fois après une
 * courte attente ; un 4xx (produit introuvable, requête invalide) jamais.
 */
const DELAI_LECTURE_PAR_DEFAUT_MS = 5_000;
const BORNES_DELAI_LECTURE_MS = { min: 500, max: 60_000 };
const REESSAIS_LECTURE = 1;
const ATTENTE_AVANT_REESSAI_MS = 300;

let delaiLectureMs: number | undefined;

/** Délai de lecture réglé ; une valeur illisible ou hors bornes est refusée clairement. */
export function lireDelaiLectureMs(): number {
  if (delaiLectureMs !== undefined) return delaiLectureMs;
  const brut = lireVariable("ERP_DELAI_LECTURE_MS")?.trim();
  if (!brut) return (delaiLectureMs = DELAI_LECTURE_PAR_DEFAUT_MS);
  const valeur = Number(brut);
  if (!Number.isInteger(valeur) || valeur < BORNES_DELAI_LECTURE_MS.min || valeur > BORNES_DELAI_LECTURE_MS.max) {
    throw new Error(
      `ERP_DELAI_LECTURE_MS = « ${brut} » : un nombre entier de millisecondes entre ${BORNES_DELAI_LECTURE_MS.min} et ${BORNES_DELAI_LECTURE_MS.max} est attendu.`,
    );
  }
  return (delaiLectureMs = valeur);
}

/** Pour les tests : oublie le délai lu, pour relire `ERP_DELAI_LECTURE_MS`. */
export function oublierReglagesErp(): void {
  delaiLectureMs = undefined;
}

/** V2.3 — identifiant transmis à l'ERP (8 à 64 caractères `A-Z a-z 0-9 . _ : -`, contrat 1.8.0). */
function nouvelIdentifiantRequete(): string {
  return `bff-${crypto.randomUUID()}`;
}

const attendre = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Une lecture qui n'a pas abouti à une réponse HTTP (délai dépassé, réseau). */
class EchecReseauErp extends Error {}

function lireVariable(nom: string): string | undefined {
  const processus = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
  return processus?.env?.[nom];
}

function configurationErp() {
  const url = lireVariable("ERP_API_URL") ?? "http://localhost:3000";
  const cle = lireVariable("ERP_CLE_CANAL");
  if (!cle) {
    throw new ErreurErp(503, "CANAL_NON_CONFIGURE", "La clé du canal ERP (ERP_CLE_CANAL) n'est pas configurée côté serveur.");
  }
  return { url: url.replace(/\/$/, ""), cle };
}

export interface DemandeDisponibiliteErp {
  produitId: string;
  varianteId?: string;
}

export interface DisponibiliteProduitErp {
  produitId: string;
  varianteId: string | null;
  trouve: boolean;
  disponibilite: DisponibiliteErp | null;
}

/**
 * Appelle une route du catalogue ERP et renvoie l'enveloppe complète.
 * Avec `corps`, la requête part en POST (lecture seule côté ERP, le POST ne
 * sert qu'à porter une liste — cf. consultation des disponibilités).
 */
export function appelerCatalogueErp<T>(
  chemin: string,
  parametres?: Record<string, string | number | boolean | undefined>,
  corps?: unknown,
): Promise<ReponseErp<T>> {
  return appelerCanalErp<T>(`/catalogue${chemin}`, parametres, corps);
}

/**
 * Appelle une route **de lecture** du canal ERP (`/api/v1/ecommerce${chemin}`)
 * avec la clé du canal : délai de lecture, un seul réessai (jamais sur un 4xx),
 * et un `X-Request-Id` du BFF, le même pour les deux essais (V2.1, V2.3).
 * La création de commande (15 s, `Idempotency-Key`) ne passe pas par ici.
 */
export async function appelerCanalErp<T>(
  chemin: string,
  parametres?: Record<string, string | number | boolean | undefined>,
  corps?: unknown,
): Promise<ReponseErp<T>> {
  // Développement sans ERP : copie locale du catalogue.
  if (process.env["ERP_INSTANTANE"] === "1") {
    const { lireInstantane } = await import("./instantane-catalogue");
    return lireInstantane<T>(chemin, parametres, corps);
  }
  const { url, cle } = configurationErp();
  const recherche = new URLSearchParams();
  for (const [nom, valeur] of Object.entries(parametres ?? {})) {
    if (valeur !== undefined && valeur !== "") recherche.append(nom, String(valeur));
  }
  const suffixe = recherche.toString();
  const adresse = `${url}/api/v1/ecommerce${chemin}${suffixe ? `?${suffixe}` : ""}`;
  const requestId = nouvelIdentifiantRequete();
  const delaiMs = lireDelaiLectureMs();

  for (let essai = 0; ; essai++) {
    try {
      return await lireUneFois<T>(adresse, cle, requestId, delaiMs, corps);
    } catch (erreur) {
      const reessayable = erreur instanceof EchecReseauErp || (erreur instanceof ErreurErp && erreur.statut >= 500);
      if (!reessayable || essai >= REESSAIS_LECTURE) {
        if (erreur instanceof EchecReseauErp) {
          throw new ErreurErp(503, "ERP_INDISPONIBLE", erreur.message, requestId);
        }
        throw erreur;
      }
      await attendre(ATTENTE_AVANT_REESSAI_MS);
    }
  }
}

async function lireUneFois<T>(
  adresse: string,
  cle: string,
  requestId: string,
  delaiMs: number,
  corps: unknown,
): Promise<ReponseErp<T>> {
  const controleur = new AbortController();
  const minuterie = setTimeout(() => controleur.abort(), delaiMs);
  try {
    let reponse: Response;
    try {
      reponse = await fetch(adresse, {
        headers: {
          Accept: "application/json",
          "X-Cle-Canal": cle,
          "X-Request-Id": requestId,
          ...(corps !== undefined ? { "Content-Type": "application/json" } : {}),
        },
        ...(corps !== undefined ? { method: "POST", body: JSON.stringify(corps) } : {}),
        signal: controleur.signal,
      });
    } catch (erreur) {
      throw new EchecReseauErp(
        controleur.signal.aborted
          ? `L'ERP n'a pas répondu en ${delaiMs} ms.`
          : `ERP injoignable : ${erreur instanceof Error ? erreur.message : String(erreur)}`,
      );
    }
    const enveloppe = (await reponse.json().catch(() => null)) as ReponseErp<T> | null;
    if (!reponse.ok || !enveloppe?.success) {
      throw new ErreurErp(
        reponse.status,
        enveloppe?.error?.code ?? "ERP_INDISPONIBLE",
        enveloppe?.error?.message ?? `L'ERP a répondu ${reponse.status}.`,
        enveloppe?.error?.requestId ?? reponse.headers.get("X-Request-Id") ?? requestId,
      );
    }
    return enveloppe;
  } finally {
    clearTimeout(minuterie);
  }
}
