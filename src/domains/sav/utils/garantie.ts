// Contrôle de garantie (fonctions pures) : n° de série ↔ justificatif ↔ date.
// Sans registre des ventes, la garantie est déclarée par le client et reste à confirmer.

import { ESPACES_CONSTRUCTEURS, FORMATS_SERIE } from "../data/referentiels";
import type {
  AppareilSav,
  CategorieAppareil,
  EtatControle,
  PointControle,
  SaisieAppareil,
  TypeJustificatif,
  VenteSav,
  VerdictGarantie,
} from "../types";

/** Numéro tel qu'il figure sur le document : le format dépend du vendeur. */
const MOTIF_JUSTIFICATIF = /^[A-Z0-9][A-Z0-9/._-]{3,39}$/;
/** Ventes connues : vide jusqu'au module SAV de l'ERP (lot 3). */
const REGISTRE_VENTES: VenteSav[] = [];

export interface ResultatSaisie {
  etat: EtatControle;
  message: string;
  /** Valeur normalisée (majuscules, sans espaces), si valide. */
  valeur?: string;
}

/** Clé de Luhn, utilisée par les IMEI. */
export function cleLuhnValide(chiffres: string): boolean {
  let total = 0;
  for (let i = 0; i < chiffres.length; i++) {
    let d = Number(chiffres[chiffres.length - 1 - i]);
    if (i % 2) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    total += d;
  }
  return total % 10 === 0;
}

export const estImei = (categorie: CategorieAppareil, serie: string) =>
  categorie === "phone" || (categorie === "tab" && /^\d+$/.test(serie));

export function verifierSerie(categorie: CategorieAppareil, marque: string, brut: string): ResultatSaisie {
  const v = brut.replace(/[\s-]/g, "").toUpperCase();
  if (!v) return { etat: "wait", message: "À renseigner" };
  if (estImei(categorie, v)) {
    if (!/^\d+$/.test(v)) return { etat: "bad", message: "L'IMEI ne contient que des chiffres." };
    if (v.length !== 15) return { etat: "bad", message: `L'IMEI fait 15 chiffres (${v.length} saisis).` };
    if (!cleLuhnValide(v))
      return { etat: "bad", message: "Clé de contrôle invalide : vérifiez les chiffres (*#06#)." };
    return { etat: "ok", message: "IMEI valide (format et clé de contrôle).", valeur: v };
  }
  const format = FORMATS_SERIE[marque] ?? FORMATS_SERIE["Autre"]!;
  if (!format.motif.test(v)) return { etat: "bad", message: `Format ${marque} attendu : ${format.aide}.` };
  return { etat: "ok", message: "Format de n° de série valide.", valeur: v };
}

export function verifierJustificatif(type: TypeJustificatif, brut: string): ResultatSaisie {
  if (type === "NONE") return { etat: "na", message: "" };
  const v = brut.trim().toUpperCase();
  if (!v) return { etat: "wait", message: "À renseigner" };
  if (!MOTIF_JUSTIFICATIF.test(v))
    return { etat: "bad", message: "Recopiez le numéro tel qu'il figure sur le document (4 caractères minimum)." };
  return { etat: "ok", message: "Numéro enregistré.", valeur: v };
}

/** Durée de garantie retenue avant confirmation : celle du constructeur, sinon selon l'appareil. */
export function moisGarantieDeclares(categorie: CategorieAppareil, marque: string): number {
  return ESPACES_CONSTRUCTEURS[marque]?.moisGarantie ?? (categorie === "phone" || categorie === "tab" ? 12 : 24);
}

export function ajouterMois(dateIso: string, mois: number): number {
  const d = new Date(dateIso);
  d.setMonth(d.getMonth() + mois);
  return d.getTime();
}

export const formatDate = (t: number | string) => new Date(t).toLocaleDateString("fr-FR");

export interface ControleGarantie {
  points: PointControle[];
  verdict: VerdictGarantie;
  /** Vente du registre correspondant à la fois au n° de série et au justificatif. */
  venteReconnue: VenteSav | null;
  serie: ResultatSaisie;
  justificatif: ResultatSaisie;
}

/** Verdict sans registre des ventes : la garantie déclarée reste à confirmer sur justificatif. */
function verdictDeclare(
  fin: number | null,
  justificatif: ResultatSaisie,
  conditions: string[],
  uneAttente: boolean,
  maintenant: number,
): VerdictGarantie {
  if (fin !== null && fin <= maintenant)
    return {
      ton: "crit",
      garantie: "hors",
      titre: "Garantie expirée : réparation sur devis",
      sousTitre: `Fin de garantie le ${formatDate(fin)}.`,
    };
  if (fin === null || uneAttente || justificatif.etat !== "ok")
    return { ton: "mute", garantie: "pending", titre: "Vérification en cours", sousTitre: "Complétez les éléments manquants." };
  if (conditions.length)
    return {
      ton: "warn",
      garantie: "verif",
      titre: "Garantie à confirmer par le technicien",
      sousTitre: "Les conditions déclarées peuvent exclure la garantie.",
    };
  return {
    ton: "warn",
    garantie: "verif",
    titre: "Garantie à confirmer",
    sousTitre: `Jusqu'au ${formatDate(fin)}, après contrôle de votre justificatif.`,
  };
}

/** Rend un verdict de garantie, en recoupant la saisie avec les ventes quand elles sont connues. */
export function controlerGarantie(
  saisie: SaisieAppareil,
  maintenant = Date.now(),
  ventes: VenteSav[] = REGISTRE_VENTES,
): ControleGarantie {
  const { categorie, marque, justificatif: type, dateAchat, fichier } = saisie;
  const serie = verifierSerie(categorie, marque, saisie.serie);
  const justificatif = verifierJustificatif(type, saisie.numeroJustificatif);
  const points: PointControle[] = [
    { etat: serie.etat, titre: estImei(categorie, saisie.serie) ? "IMEI" : "N° de série", detail: serie.message },
  ];

  const vente = serie.valeur ? (ventes.find((x) => x.serie === serie.valeur) ?? null) : null;
  const venteJustif = justificatif.valeur
    ? (ventes.find((x) => x.facture === justificatif.valeur || x.bonLivraison === justificatif.valeur) ?? null)
    : null;
  const nomJustif = type === "FAC" ? "Facture" : "Bon de livraison";
  const registre = ventes.length > 0;

  if (serie.etat === "ok" && registre)
    points.push(
      vente
        ? { etat: "ok", titre: "Appareil reconnu", detail: `${vente.marque} ${vente.modele}, vendu par LO Multimédia.` }
        : { etat: "warn", titre: "Appareil reconnu", detail: "Absent de nos ventes : acheté ailleurs ou vente non saisie." },
    );
  if (type === "NONE")
    points.push({ etat: "warn", titre: "Preuve d'achat", detail: "Aucun justificatif : réparation sur devis." });
  else if (justificatif.etat !== "ok") points.push({ etat: justificatif.etat, titre: nomJustif, detail: justificatif.message });
  else if (!registre)
    points.push({
      etat: "ok",
      titre: `${nomJustif} ${justificatif.valeur}`,
      detail: "Numéro enregistré : notre équipe contrôlera votre justificatif.",
    });
  else if (!venteJustif)
    points.push({
      etat: vente ? "bad" : "warn",
      titre: `${nomJustif} ${justificatif.valeur}`,
      detail: "Introuvable dans la facturation LO Multimédia.",
    });
  else if (venteJustif !== vente)
    points.push({ etat: "bad", titre: `${nomJustif} ${justificatif.valeur}`, detail: "Ce justificatif concerne un autre appareil." });
  else
    points.push({
      etat: "ok",
      titre: `${nomJustif} ${justificatif.valeur}`,
      detail: `Correspond au n° de série. Achat du ${formatDate(vente!.date)}.`,
    });

  const reconnue = vente && venteJustif === vente ? vente : null;
  let fin: number | null = null;
  if (reconnue) {
    fin = ajouterMois(reconnue.date, reconnue.moisGarantie);
    if (dateAchat && dateAchat !== reconnue.date)
      points.push({
        etat: "warn",
        titre: "Date d'achat",
        detail: `Saisie ${formatDate(dateAchat)}, registre ${formatDate(reconnue.date)} : le registre fait foi.`,
      });
    points.push(
      fin > maintenant
        ? { etat: "ok", titre: `Garantie ${reconnue.moisGarantie} mois`, detail: `Valable jusqu'au ${formatDate(fin)}.` }
        : { etat: "bad", titre: `Garantie ${reconnue.moisGarantie} mois`, detail: `Expirée le ${formatDate(fin)}.` },
    );
  } else if (type !== "NONE" && dateAchat) {
    const mois = moisGarantieDeclares(categorie, marque);
    fin = ajouterMois(dateAchat, mois);
    points.push({
      etat: fin > maintenant ? "warn" : "bad",
      titre: `Garantie ${mois} mois (déclarée)`,
      detail:
        fin > maintenant
          ? `Jusqu'au ${formatDate(fin)} si le justificatif est confirmé.`
          : `Expirée le ${formatDate(fin)}.`,
    });
  }
  if (type !== "NONE" && fichier !== undefined)
    points.push(
      fichier
        ? { etat: "ok", titre: "Justificatif joint", detail: fichier }
        : { etat: "wait", titre: "Justificatif joint", detail: "Photo ou PDF à ajouter." },
    );
  const conditions = saisie.conditions ?? [];
  if (conditions.length)
    points.push({ etat: "bad", titre: "Exclusion possible", detail: `${conditions.join(", ")} : contrôle par le technicien.` });

  const unRefus = points.some((p) => p.etat === "bad");
  const uneAttente = points.some((p) => p.etat === "wait");
  let verdict: VerdictGarantie;
  if (serie.etat !== "ok")
    verdict = { ton: "mute", garantie: "pending", titre: "Vérification en attente", sousTitre: "Renseignez un n° de série valide." };
  else if (type === "NONE")
    verdict = {
      ton: "warn",
      garantie: "hors",
      titre: "Hors garantie : réparation sur devis",
      sousTitre: "Diagnostic puis devis envoyé avant toute intervention.",
    };
  else if (!registre) verdict = verdictDeclare(fin, justificatif, conditions, uneAttente, maintenant);
  else if (reconnue && fin! > maintenant && conditions.length)
    verdict = {
      ton: "warn",
      garantie: "verif",
      titre: "Garantie à confirmer par le technicien",
      sousTitre: "Les conditions déclarées peuvent exclure la garantie.",
    };
  else if (reconnue && fin! > maintenant && !uneAttente)
    verdict = {
      ton: "ok",
      garantie: "ok",
      titre: "Sous garantie : prise en charge validée",
      sousTitre: `Garantie ${ESPACES_CONSTRUCTEURS[reconnue.marque] ? `constructeur ${reconnue.marque}` : "LO Multimédia"} jusqu'au ${formatDate(fin!)}.`,
    };
  else if (reconnue && fin! <= maintenant)
    verdict = {
      ton: "crit",
      garantie: "hors",
      titre: "Garantie expirée : réparation sur devis",
      sousTitre: `Fin de garantie le ${formatDate(fin!)}.`,
    };
  else if (unRefus)
    verdict = {
      ton: "crit",
      garantie: "refus",
      titre: "Incohérence : garantie non validée",
      sousTitre: "Un agent vérifiera le justificatif original.",
    };
  else if (uneAttente)
    verdict = { ton: "mute", garantie: "pending", titre: "Vérification en cours", sousTitre: "Complétez les éléments manquants." };
  else
    verdict = {
      ton: "warn",
      garantie: "verif",
      titre: "À vérifier manuellement",
      sousTitre: "Appareil ou justificatif absent de nos ventes : contrôle du document joint.",
    };

  return { points, verdict, venteReconnue: reconnue, serie, justificatif };
}

/** Premier motif bloquant l'enregistrement de l'appareil, ou null si la saisie est complète. */
export function motifRefusSaisie(saisie: SaisieAppareil, controle: ControleGarantie, maintenant = Date.now()): string | null {
  if (!saisie.modele.trim()) return "Indiquez le modèle.";
  if (controle.serie.etat !== "ok")
    return controle.serie.etat === "wait" ? "Le n° de série est obligatoire." : controle.serie.message;
  if (saisie.justificatif !== "NONE") {
    if (controle.justificatif.etat !== "ok")
      return controle.justificatif.etat === "wait"
        ? "Le n° du justificatif est obligatoire."
        : controle.justificatif.message;
    if (!saisie.dateAchat) return "Indiquez la date d'achat.";
    if (new Date(saisie.dateAchat).getTime() > maintenant) return "La date d'achat est dans le futur.";
    if (!saisie.fichier) return "Ajoutez la photo du justificatif.";
  }
  return null;
}

/** Appareil à ajouter à l'espace du client, à partir d'une saisie validée. */
export function appareilDepuisSaisie(saisie: SaisieAppareil, controle: ControleGarantie, maintenant = Date.now()): AppareilSav {
  const base = controle.venteReconnue;
  const nom = saisie.modele.trim();
  // Marque hors de la liste : elle est saisie avec le modèle (« Google Pixel 8 »).
  const [premierMot = "", ...suite] = nom.split(/\s+/);
  const marqueLibre = saisie.marque === "Autre";
  return {
    serie: controle.serie.valeur ?? saisie.serie,
    categorie: saisie.categorie,
    marque: marqueLibre ? premierMot : saisie.marque,
    modele: marqueLibre ? suite.join(" ") : nom,
    facture: saisie.justificatif === "FAC" ? (controle.justificatif.valeur ?? null) : null,
    bonLivraison: saisie.justificatif === "BL" ? (controle.justificatif.valeur ?? null) : null,
    date: base?.date ?? (saisie.dateAchat || new Date(maintenant).toISOString().slice(0, 10)),
    moisGarantie:
      base?.moisGarantie ?? (saisie.justificatif === "NONE" ? 0 : moisGarantieDeclares(saisie.categorie, saisie.marque)),
  };
}

/** Avancement de la garantie d'un appareil enregistré. */
export function etatGarantieAppareil(appareil: AppareilSav, maintenant = Date.now()) {
  const debut = new Date(appareil.date).getTime();
  const fin = ajouterMois(appareil.date, appareil.moisGarantie);
  const duree = fin - debut;
  return {
    fin,
    active: fin > maintenant,
    pourcentage: duree > 0 ? Math.max(0, Math.min(100, ((maintenant - debut) / duree) * 100)) : 100,
  };
}
