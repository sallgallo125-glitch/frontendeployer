/**
 * Paiement en ligne (contrat §8, REGLES §7-8).
 *
 * 1. `ouvrirSession` : la commande EN_LIGNE est relue à l'ERP ; la session est
 *    ouverte chez le prestataire du moyen choisi (Wave, Orange Money…), pour
 *    `montantAPayerEnLigne` EXACT, avant l'échéance.
 * 2. `traiterWebhook` : signature vérifiée d'abord ; une transaction déjà
 *    traitée ne l'est jamais deux fois (journal) ; le paiement est relu chez le
 *    prestataire (`confirmer`), puis DÉCLARÉ à l'ERP ; un refus (argent déjà
 *    pris) déclenche un remboursement tracé.
 * 3. La page de retour du client n'est jamais une preuve : seul l'ERP fait foi.
 */
import { ErreurApi, erreurBff } from "../../common/errors/erreur-api";
import type { ClientErp } from "../../core/erp/client-erp";
import type { SessionsClient } from "../../core/session/sessions-client";
import type { CommandeErp } from "../commandes/convertir-commandes";
import type { JournalPaiements, TraitementTransaction } from "./journal-paiements";
import type {
  EvenementPaiement,
  EvenementTransaction,
  MoyenPaiement,
  PrestatairePaiement,
} from "./prestataire";

/**
 * Refus de l'ERP après encaissement : rien n'est enregistré côté ERP alors que
 * l'argent est pris. Le site rembourse (contrat §8.6).
 */
const REFUS_A_REMBOURSER = new Set([
  "PAIEMENT_NON_ATTENDU",
  "PAIEMENT_DEJA_ENREGISTRE",
  "MONTANT_PAIEMENT_INCORRECT",
  "COMMANDE_INTROUVABLE",
]);

export interface SessionPaiementFront {
  paymentUrl: string;
  expiresAt: string;
}

export interface ReponseWebhook {
  /** Ce que le prestataire reçoit : 200 = traité (ne pas renvoyer). */
  traitement: TraitementTransaction;
  rejoue: boolean;
}

export function creerServicePaiement(dependances: {
  /**
   * Moyen proposé → prestataire qui l'encaisse, dans l'ordre d'affichage. Vide :
   * paiement en ligne désactivé (configuration absente ou incomplète).
   */
  routage: ReadonlyMap<MoyenPaiement, PrestatairePaiement>;
  urlSite: string;
  client: ClientErp;
  sessions: SessionsClient;
  journal: JournalPaiements;
  maintenant?: () => number;
}) {
  const { routage, urlSite, client, sessions, journal } = dependances;
  /** Prestataires par code en minuscules, celui de l'URL de leur webhook. */
  const prestataires = new Map(
    [...routage.values()].map((prestataire) => [prestataire.code.toLowerCase(), prestataire]),
  );
  const maintenant = dependances.maintenant ?? Date.now;
  /** Deux webhooks identiques simultanés : un seul traitement (jamais deux remboursements). */
  const enCours = new Map<string, Promise<ReponseWebhook>>();

  async function rembourserEtTracer(
    actif: PrestatairePaiement,
    evenement: EvenementTransaction,
    codeErp: string,
    requestId: string,
  ): Promise<TraitementTransaction> {
    const trace = {
      prestataire: actif.code,
      referenceCommande: evenement.referenceCommande,
      referenceTransaction: evenement.referenceTransaction,
      montant: evenement.montant,
      requestId,
    };
    try {
      const remboursement = await actif.rembourser({
        referenceTransaction: evenement.referenceTransaction,
        idSession: evenement.idSession,
        montant: evenement.montant,
        motif: `Refus ERP ${codeErp} pour ${evenement.referenceCommande}`,
      });
      await journal.ajouter({
        ...trace,
        type: "REMBOURSEMENT",
        detail: `${remboursement.statut} ${remboursement.referenceRemboursement ?? ""}`.trim(),
      });
      if (remboursement.statut === "A_REMBOURSER") {
        console.error(
          `[PAIEMENT] ${requestId} À REMBOURSER À LA MAIN : ${evenement.referenceTransaction} (${codeErp})`,
        );
      }
      return {
        resultat: remboursement.statut === "REMBOURSE" ? "REMBOURSE" : "A_REMBOURSER",
        codeErp,
      };
    } catch (erreur) {
      // Non conclu : le prestataire renverra le webhook, et le remboursement sera retenté.
      await journal.ajouter({ ...trace, type: "REMBOURSEMENT_ECHOUE", detail: codeErp });
      console.error(
        `[PAIEMENT] ${requestId} remboursement impossible pour ${evenement.referenceTransaction}`,
        erreur,
      );
      throw erreurBff("ERP_INDISPONIBLE", {
        message: "Remboursement non abouti : webhook à renvoyer.",
        requestId,
      });
    }
  }

  /** Relit le paiement chez le prestataire ; sans confirmation, rien n'est conclu. */
  async function confirmer(
    actif: PrestatairePaiement,
    evenement: EvenementTransaction,
    requestId: string,
  ): Promise<EvenementTransaction> {
    if (!actif.confirmer) return evenement;
    try {
      return await actif.confirmer(evenement);
    } catch (erreur) {
      const code = erreur instanceof ErreurApi ? erreur.code : "PRESTATAIRE_PAIEMENT_INDISPONIBLE";
      await journal.ajouter({
        type: "CONFIRMATION_IMPOSSIBLE",
        prestataire: actif.code,
        referenceCommande: evenement.referenceCommande,
        referenceTransaction: evenement.referenceTransaction,
        montant: evenement.montant,
        detail: code,
        requestId,
      });
      throw erreur instanceof ErreurApi ? erreur : erreurBff("PRESTATAIRE_PAIEMENT_INDISPONIBLE");
    }
  }

  async function traiterEvenement(
    actif: PrestatairePaiement,
    signale: EvenementTransaction,
    requestId: string,
  ): Promise<ReponseWebhook> {
    const deja = await journal.trouverTraitement(actif.code, signale.referenceTransaction);
    if (deja) return { traitement: deja, rejoue: true };
    const evenement = await confirmer(actif, signale, requestId);

    const trace = {
      prestataire: actif.code,
      referenceCommande: evenement.referenceCommande,
      referenceTransaction: evenement.referenceTransaction,
      montant: evenement.montant,
      requestId,
    };
    await journal.ajouter({ ...trace, type: "WEBHOOK_RECU", detail: evenement.type });

    let traitement: TraitementTransaction;
    try {
      await client.appeler<CommandeErp>({
        methode: "POST",
        chemin: `/commandes/${encodeURIComponent(evenement.referenceCommande)}/paiement-en-ligne`,
        corps: {
          prestataire: actif.code,
          ...(evenement.moyen ? { moyen: evenement.moyen } : {}),
          referenceTransaction: evenement.referenceTransaction,
          montant: evenement.montant,
          payeLe: evenement.payeLe,
        },
        requestId,
      });
      await journal.ajouter({ ...trace, type: "DECLARATION_ACCEPTEE", detail: null });
      traitement = { resultat: "DECLARE", codeErp: null };
    } catch (erreur) {
      if (!(erreur instanceof ErreurApi) || !REFUS_A_REMBOURSER.has(erreur.code)) {
        // ERP injoignable, délai dépassé… : rien n'est conclu, le prestataire réessaiera.
        throw erreur;
      }
      await journal.ajouter({ ...trace, type: "DECLARATION_REFUSEE", detail: erreur.code });
      if (erreur.code === "MONTANT_PAIEMENT_INCORRECT") {
        console.error(
          `[PAIEMENT] ${requestId} ANOMALIE montant ${evenement.montant} ≠ attendu pour ${evenement.referenceCommande}`,
          erreur.details,
        );
      }
      traitement = await rembourserEtTracer(actif, evenement, erreur.code, requestId);
    }

    await journal.enregistrerTraitement(actif.code, evenement.referenceTransaction, traitement);
    return { traitement, rejoue: false };
  }

  return {
    /** Moyens que le site sait encaisser ; aucun : le mode EN_LIGNE n'est pas proposé. */
    moyens: (): MoyenPaiement[] => [...routage.keys()],

    async ouvrirSession(
      idSession: string,
      reference: string,
      moyen: MoyenPaiement,
      requestId: string,
    ): Promise<SessionPaiementFront> {
      if (routage.size === 0) throw erreurBff("PAIEMENT_EN_LIGNE_INDISPONIBLE");
      const prestataire = routage.get(moyen);
      if (!prestataire) {
        throw erreurBff("MOYEN_PAIEMENT_INDISPONIBLE", {
          details: { availableMethods: [...routage.keys()] },
        });
      }

      const { data: commande } = await sessions.appeler<CommandeErp>(idSession, {
        chemin: `/commandes/${encodeURIComponent(reference)}`,
        requestId,
      });
      const echeance = commande.paiementEnLigneAvant;
      if (
        commande.modePaiement !== "EN_LIGNE" ||
        commande.statut !== "EN_ATTENTE_PAIEMENT" ||
        commande.montantAPayerEnLigne === null ||
        !echeance ||
        Date.parse(echeance) <= maintenant()
      ) {
        throw erreurBff("PAIEMENT_IMPOSSIBLE", {
          details: { currentStatus: commande.statut, paymentDeadline: echeance },
        });
      }

      const retour = `${urlSite}/commande/${encodeURIComponent(reference)}/paiement`;
      const session = await prestataire.creerSession({
        referenceCommande: reference,
        moyen,
        montant: commande.montantAPayerEnLigne,
        devise: "XOF",
        expireA: echeance,
        urlSucces: `${retour}?retour=succes`,
        urlErreur: `${retour}?retour=erreur`,
        urlWebhook: `${urlSite}/api/v1/payments/webhook/${prestataire.code.toLowerCase()}`,
      });
      await journal.ajouter({
        type: "SESSION_OUVERTE",
        prestataire: prestataire.code,
        referenceCommande: reference,
        referenceTransaction: null,
        montant: commande.montantAPayerEnLigne,
        detail: `${moyen} ${session.idSession}`,
        requestId,
      });
      return { paymentUrl: session.urlPaiement, expiresAt: echeance };
    },

    async traiterWebhook(
      codePrestataire: string,
      corpsBrut: string,
      entetes: Headers,
      requestId: string,
      /** URL appelée : certains prestataires l'authentifient (jeton signé en paramètre). */
      url: URL,
    ): Promise<ReponseWebhook> {
      const prestataire = prestataires.get(codePrestataire.toLowerCase());
      if (!prestataire) throw erreurBff("PRESTATAIRE_INCONNU");

      let evenement: EvenementPaiement;
      try {
        evenement = await prestataire.lireWebhook(corpsBrut, entetes, url);
      } catch (erreur) {
        const code = erreur instanceof ErreurApi ? erreur.code : "SIGNATURE_WEBHOOK_INVALIDE";
        await journal.ajouter({
          type:
            code === "NOTIFICATION_ILLISIBLE" ? "WEBHOOK_ILLISIBLE" : "WEBHOOK_SIGNATURE_INVALIDE",
          prestataire: prestataire.code,
          referenceCommande: null,
          referenceTransaction: null,
          montant: null,
          detail: null,
          requestId,
        });
        console.warn(`[PAIEMENT] ${requestId} webhook ${prestataire.code} refusé : ${code}`);
        throw erreur instanceof ErreurApi ? erreur : erreurBff("SIGNATURE_WEBHOOK_INVALIDE");
      }

      if (evenement.type === "EVENEMENT_IGNORE") {
        await journal.ajouter({
          type: "WEBHOOK_IGNORE",
          prestataire: prestataire.code,
          referenceCommande: null,
          referenceTransaction: null,
          montant: null,
          detail: evenement.description,
          requestId,
        });
        return { traitement: { resultat: "IGNORE", codeErp: null }, rejoue: false };
      }

      if (evenement.type === "PAIEMENT_ECHOUE") {
        await journal.ajouter({
          type: "PAIEMENT_ECHOUE",
          prestataire: prestataire.code,
          referenceCommande: evenement.referenceCommande,
          referenceTransaction: evenement.referenceTransaction,
          montant: evenement.montant,
          detail: null,
          requestId,
        });
        return { traitement: { resultat: "ECHEC_PRESTATAIRE", codeErp: null }, rejoue: false };
      }

      const cle = `${prestataire.code}:${evenement.referenceTransaction}`;
      const existant = enCours.get(cle);
      if (existant) return existant;
      const promesse = traiterEvenement(prestataire, evenement, requestId).finally(() =>
        enCours.delete(cle),
      );
      enCours.set(cle, promesse);
      return promesse;
    },
  };
}

export type ServicePaiement = ReturnType<typeof creerServicePaiement>;
