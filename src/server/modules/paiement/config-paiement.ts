/**
 * Configuration du paiement en ligne. Échec fermé, moyen par moyen : un moyen
 * n'est proposé que si le prestataire qui l'encaisse est entièrement configuré ;
 * sans aucun moyen valable, le paiement en ligne est désactivé (le mode EN_LIGNE
 * n'est pas proposé), jamais ouvert à moitié.
 *
 *   PAIEMENT_MOYENS=WAVE:wave,ORANGE_MONEY:demo   (moyen:prestataire, ordre d'affichage)
 *
 * Prestataires : `demo` (simulé, PAIEMENT_DEMO_SECRET) ; `wave` (WAVE_CLE_API,
 * WAVE_SECRET_WEBHOOK, WAVE_SECRET_SIGNATURE_API facultatif, site en https) ;
 * `orange_money` (OM_CLIENT_ID, OM_CLIENT_SECRET, OM_CODE_MARCHAND, OM_NOM_SITE
 * facultatif, OM_ENVIRONNEMENT=sandbox, OM_SECRET_WEBHOOK).
 */
import { z } from "zod";

import { lireEnvironnement } from "../../core/config/config-serveur";
import { MOYENS_PAIEMENT, type MoyenPaiement } from "./prestataire";

export const PRESTATAIRES = ["demo", "wave", "orange_money"] as const;
export type CodePrestataire = (typeof PRESTATAIRES)[number];

/** Réglages propres à chaque prestataire, présents seulement s'ils sont complets. */
export interface ConfigPrestataires {
  demo?: { secret: string } | undefined;
  wave?:
    | {
        cleApi: string;
        secretWebhook: string;
        /** Seulement si la clé API a été créée avec signature des requêtes obligatoire. */
        secretSignatureApi: string | null;
      }
    | undefined;
  orange_money?:
    | {
        clientId: string;
        clientSecret: string;
        codeMarchand: string;
        nomSite: string;
        environnement: "sandbox";
        secretWebhook: string;
      }
    | undefined;
}

export type ConfigPaiement =
  | { actif: false; raison: string }
  | {
      actif: true;
      /** URL publique du site : retours du client et webhooks des prestataires. */
      urlSite: string;
      /** Moyen proposé → prestataire qui l'encaisse, dans l'ordre d'affichage. */
      routage: { moyen: MoyenPaiement; prestataire: CodePrestataire }[];
      prestataires: ConfigPrestataires;
      /** Entrées de PAIEMENT_MOYENS écartées, avec la raison (pour le journal du serveur). */
      ecartes: string[];
    };

const SCHEMAS_PRESTATAIRES: {
  [K in CodePrestataire]: z.ZodType<NonNullable<ConfigPrestataires[K]>, z.ZodTypeDef, unknown>;
} = {
  demo: z
    .object({ PAIEMENT_DEMO_SECRET: z.string().min(32, "au moins 32 caractères") })
    .transform((env) => ({ secret: env.PAIEMENT_DEMO_SECRET })),
  wave: z
    .object({
      // Wave exige des URL de retour en https : en local, passer par un tunnel.
      SITE_URL_PUBLIQUE: z.string().startsWith("https://", "https obligatoire pour Wave"),
      WAVE_CLE_API: z.string().min(1, "requise"),
      WAVE_SECRET_WEBHOOK: z.string().min(1, "requis"),
      WAVE_SECRET_SIGNATURE_API: z.string().optional(),
    })
    .transform((env) => ({
      cleApi: env.WAVE_CLE_API,
      secretWebhook: env.WAVE_SECRET_WEBHOOK,
      // Vide dans le .env = absent.
      secretSignatureApi: env.WAVE_SECRET_SIGNATURE_API || null,
    })),
  orange_money: z
    .object({
      OM_CLIENT_ID: z.string().min(1, "requis"),
      OM_CLIENT_SECRET: z.string().min(1, "requis"),
      OM_CODE_MARCHAND: z.string().regex(/^\d+$/, "code marchand numérique attendu"),
      OM_NOM_SITE: z.string().optional(),
      // Ni API de statut ni remboursement marchand connus : bac à sable seulement.
      OM_ENVIRONNEMENT: z.literal("sandbox", {
        errorMap: () => ({
          message: "seul le bac à sable (sandbox) est accepté pour l'instant",
        }),
      }),
      OM_SECRET_WEBHOOK: z.string().min(32, "au moins 32 caractères"),
    })
    .transform((env) => ({
      clientId: env.OM_CLIENT_ID,
      clientSecret: env.OM_CLIENT_SECRET,
      codeMarchand: env.OM_CODE_MARCHAND,
      nomSite: env.OM_NOM_SITE || "LO Multimedia",
      environnement: env.OM_ENVIRONNEMENT,
      secretWebhook: env.OM_SECRET_WEBHOOK,
    })),
};

const estMoyen = (valeur: string): valeur is MoyenPaiement =>
  (MOYENS_PAIEMENT as readonly string[]).includes(valeur);
const estPrestataire = (valeur: string): valeur is CodePrestataire =>
  (PRESTATAIRES as readonly string[]).includes(valeur);

function decrire(erreur: z.ZodError): string {
  return erreur.issues
    .map((probleme) => `${probleme.path.join(".")} : ${probleme.message}`)
    .join(" ; ");
}

/** Lit les réglages d'un prestataire ; null (et la raison) s'ils sont incomplets. */
function lirePrestataire<K extends CodePrestataire>(
  code: K,
  environnement: Record<string, string | undefined>,
  prestataires: ConfigPrestataires,
): string | null {
  const resultat = SCHEMAS_PRESTATAIRES[code].safeParse(environnement);
  if (!resultat.success) return decrire(resultat.error);
  prestataires[code] = resultat.data;
  return null;
}

export function lireConfigPaiement(
  environnement: Record<string, string | undefined> = lireEnvironnement(),
): ConfigPaiement {
  const brut = environnement["PAIEMENT_MOYENS"]?.trim();
  if (!brut) {
    return {
      actif: false,
      raison: environnement["PAIEMENT_PRESTATAIRE"]
        ? "PAIEMENT_MOYENS absent (il remplace PAIEMENT_PRESTATAIRE)"
        : "PAIEMENT_MOYENS absent",
    };
  }
  const url = z.string().url().safeParse(environnement["SITE_URL_PUBLIQUE"]);
  if (!url.success) return { actif: false, raison: "SITE_URL_PUBLIQUE : URL attendue" };

  const ecartes: string[] = [];
  const demandes: { moyen: MoyenPaiement; prestataire: CodePrestataire }[] = [];
  for (const entree of brut.split(",").map((morceau) => morceau.trim())) {
    if (!entree) continue;
    const [moyen = "", prestataire = "", ...reste] = entree.split(":").map((mot) => mot.trim());
    if (reste.length > 0 || !estMoyen(moyen) || !estPrestataire(prestataire)) {
      ecartes.push(
        `${entree} : attendu MOYEN:prestataire (${MOYENS_PAIEMENT.join(", ")} ; ${PRESTATAIRES.join(", ")})`,
      );
    } else if (demandes.some((demande) => demande.moyen === moyen)) {
      ecartes.push(`${entree} : moyen déjà configuré`);
    } else {
      demandes.push({ moyen, prestataire });
    }
  }

  const prestataires: ConfigPrestataires = {};
  const incomplets = new Map<CodePrestataire, string>();
  for (const code of new Set(demandes.map((demande) => demande.prestataire))) {
    const raison = lirePrestataire(code, environnement, prestataires);
    if (raison) incomplets.set(code, raison);
  }
  const routage = demandes.filter((demande) => {
    const raison = incomplets.get(demande.prestataire);
    if (raison) ecartes.push(`${demande.moyen}:${demande.prestataire} : ${raison}`);
    return !raison;
  });

  if (routage.length === 0) {
    return { actif: false, raison: `aucun moyen utilisable — ${ecartes.join(" | ")}` };
  }
  return {
    actif: true,
    urlSite: url.data.replace(/\/$/, ""),
    routage,
    prestataires,
    ecartes,
  };
}
