// Calculs purs sur les dossiers SAV (progression, devis, prochaine action).

import { ETAPES } from "../data/referentiels";
import type { DossierSav, EtapeSav, FactureSav, LigneDevis, LivraisonSav } from "../types";

export const indexEtape = (etape: EtapeSav) => ETAPES.findIndex((e) => e.cle === etape);

export const progression = (dossier: DossierSav) =>
  Math.round((indexEtape(dossier.etape) / (ETAPES.length - 1)) * 100);

export const totalLignes = (lignes: LigneDevis[]) =>
  lignes.reduce((somme, l) => somme + l.quantite * l.prixUnitaire, 0);

export const totalDevis = (devis: DossierSav["devis"]) => (devis ? totalLignes(devis.lignes) : 0);

/** Montant à payer d'une facture : nul quand la garantie couvre la réparation. */
export const totalFacture = (f: FactureSav) => (f.garantie ? 0 : totalLignes(f.lignes));

export const formatFcfa = (montant: number) =>
  `${new Intl.NumberFormat("fr-FR").format(Math.round(montant))} FCFA`;

export const estEnCours = (dossier: DossierSav) => dossier.etape !== "cloture";

/** Réparation ouverte d'un appareil : une seule à la fois. */
export const dossierEnCours = (dossiers: DossierSav[], serie: string) =>
  dossiers.find((d) => d.serie === serie && estEnCours(d));

/** Le client peut annuler tant que l'appareil n'est pas arrivé à l'atelier. */
export const estAnnulable = (dossier: DossierSav) => dossier.etape === "brouillon" || dossier.etape === "collecte";

/** Prochains jours d'enlèvement (minuit, heure locale) : jamais le dimanche, jour de fermeture. */
export function joursEnlevement(depuis: Date, nombre = 3): number[] {
  const jours: number[] = [];
  const jour = new Date(depuis.getFullYear(), depuis.getMonth(), depuis.getDate());
  while (jours.length < nombre) {
    jour.setDate(jour.getDate() + 1);
    if (jour.getDay() !== 0) jours.push(jour.getTime());
  }
  return jours;
}

export const libelleEtape = (etape: EtapeSav) => ETAPES[indexEtape(etape)]?.libelle ?? etape;

export const formatDateHeure = (t: number) =>
  new Date(t).toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

export const formatJourLong = (t: number) =>
  new Date(t).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

/** « aujourd'hui » ou « le lundi 26 octobre ». */
export const formatJourRelatif = (jour: number) => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return jour === d.getTime() ? "aujourd'hui" : `le ${formatJourLong(jour)}`;
};

/** Étapes affichées dans le suivi : on masque celles qui ne concernent pas ce dossier. */
export function etapesDuSuivi(dossier: DossierSav) {
  const courante = indexEtape(dossier.etape);
  return ETAPES.filter(
    (e) =>
      !(e.cle === "devis" && dossier.garantie === "ok" && !dossier.devis) &&
      !(e.cle === "pieces" && dossier.etape !== "pieces" && courante < indexEtape("pieces")) &&
      !(e.cle === "collecte" && dossier.collecte !== "enlevement") &&
      !(e.cle === "livraison" && dossier.retour !== "livraison"),
  ).map((e) => {
    const k = indexEtape(e.cle);
    return { ...e, etat: k < courante ? "done" : k === courante ? "cur" : "" } as const;
  });
}

/** Prochaine livraison ou enlèvement planifié pour ce dossier, s'il y en a un. */
/** Numéro du prochain dossier, d'après le nombre de dossiers déjà ouverts. */
export function numeroDossier(nombreDossiers: number, maintenant = Date.now()): string {
  return `LMIH-LO-${new Date(maintenant).getFullYear()}-${String(nombreDossiers + 1).padStart(4, "0")}`;
}

export function livraisonActive(dossier: DossierSav, livraisons: LivraisonSav[]): LivraisonSav | undefined {
  return livraisons
    .filter((l) => l.dossierId === dossier.id && (l.statut === "a_planifier" || l.statut === "assignee" || l.statut === "en_route"))
    .sort((a, b) => a.jour - b.jour)[0];
}
