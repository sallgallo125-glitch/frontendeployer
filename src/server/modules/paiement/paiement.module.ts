/**
 * Assemblage du paiement en ligne : chaque moyen est routé vers le prestataire
 * que la configuration lui associe ; journal et sessions de démonstration en
 * mémoire. Pour un nouveau prestataire, ajouter son adaptateur ici (et ses
 * réglages dans config-paiement.ts).
 */
import { clientErp } from "../../core/erp/client-erp";
import { sessionsClient } from "../../core/session/sessions-client";
import { lireConfigPaiement } from "./config-paiement";
import { creerJournalMemoire, type DonneesJournal } from "./journal-paiements";
import { creerServicePaiement, type ServicePaiement } from "./paiement.service";
import type { MoyenPaiement, PrestatairePaiement } from "./prestataire";
import { creerPrestataireDemo, type PrestataireDemo, type SessionsDemo } from "./prestataire-demo";
import { creerPrestataireOrangeMoney } from "./prestataire-orange-money";
import { creerPrestataireWave } from "./prestataire-wave";

// Seules les données survivent au rechargement à chaud de Vite (cf. sessions-client.ts).
const memoire = globalThis as {
  __loJournalPaiements?: DonneesJournal;
  __loSessionsDemo?: SessionsDemo;
};

let assemblage: { service: ServicePaiement; demo: PrestataireDemo | null } | undefined;

function assembler() {
  if (assemblage) return assemblage;
  const config = lireConfigPaiement();
  if (!config.actif) console.warn(`[PAIEMENT] paiement en ligne désactivé : ${config.raison}`);

  memoire.__loJournalPaiements ??= { entrees: [], traitements: new Map() };
  memoire.__loSessionsDemo ??= new Map();
  const routage = new Map<MoyenPaiement, PrestatairePaiement>();
  let demo: PrestataireDemo | null = null;
  if (config.actif) {
    for (const ecarte of config.ecartes) console.warn(`[PAIEMENT] moyen écarté : ${ecarte}`);
    if (config.prestataires.demo) {
      demo = creerPrestataireDemo({
        secret: config.prestataires.demo.secret,
        urlSite: config.urlSite,
        sessions: memoire.__loSessionsDemo,
      });
    }
    const wave = config.prestataires.wave ? creerPrestataireWave(config.prestataires.wave) : null;
    const orangeMoney = config.prestataires.orange_money
      ? creerPrestataireOrangeMoney(config.prestataires.orange_money)
      : null;
    const parCode = { demo, wave, orange_money: orangeMoney };
    for (const { moyen, prestataire } of config.routage) {
      const adaptateur = parCode[prestataire];
      if (adaptateur) routage.set(moyen, adaptateur);
    }
  }

  assemblage = {
    demo,
    service: creerServicePaiement({
      routage,
      urlSite: config.actif ? config.urlSite : "",
      client: clientErp(),
      sessions: sessionsClient(),
      journal: creerJournalMemoire({ donnees: memoire.__loJournalPaiements }),
    }),
  };
  return assemblage;
}

export function servicePaiement(): ServicePaiement {
  return assembler().service;
}

/** Prestataire de démonstration, s'il encaisse au moins un moyen (sinon null). */
export function prestataireDemo(): PrestataireDemo | null {
  return assembler().demo;
}
