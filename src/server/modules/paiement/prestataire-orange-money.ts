/**
 * Prestataire ORANGE_MONEY (API Sonatel, https://developer.orange-sonatel.com).
 * Sources : collection Postman officielle de Sonatel et SDK @sonatel-os/juf.
 *
 * - Jeton : POST /oauth/v1/token (client_credentials), gardé jusqu'à expiration.
 * - Session : POST /api/v1/onlinePayment/prepare → `link`, page Orange Money
 *   hébergée (QR code Max it / Orange Money, ou paiement sur téléphone), comme
 *   la page Wave. Référence unique par tentative : `<commande>-<6 caractères>`.
 * - Webhook : son format et son authentification ne sont pas documentés
 *   publiquement. L'URL de rappel porte donc la référence de commande et un
 *   jeton HMAC (OM_SECRET_WEBHOOK) que seul le site sait calculer ; un contenu
 *   inattendu est refusé (NOTIFICATION_ILLISIBLE), sa forme est journalisée
 *   sans les chiffres pour l'identifier.
 * - Pas d'API de statut connue (pas de `confirmer`) ni de remboursement
 *   marchand : un remboursement nécessaire est signalé `A_REMBOURSER`.
 *   Pour ces deux raisons, la configuration n'accepte que le bac à sable.
 */
import { erreurBff } from "../../common/errors/erreur-api";
import type { EvenementPaiement, PrestatairePaiement } from "./prestataire";
import { egalesEnTempsConstant, hmacHex } from "./signature";

export const URL_API_ORANGE_MONEY = {
  sandbox: "https://api.sandbox.orange-sonatel.com",
  production: "https://api.orange-sonatel.com",
} as const;

const DELAI_ORANGE_MS = 15_000;
/** Marge avant l'expiration annoncée du jeton OAuth. */
const MARGE_JETON_MS = 60_000;
const STATUTS_ECHEC = new Set(["FAILED", "CANCELLED", "CANCELED", "EXPIRED", "REJECTED"]);

interface NotificationOrange {
  status?: unknown;
  transactionId?: unknown;
  reference?: unknown;
  amount?: unknown;
  date?: unknown;
  createdAt?: unknown;
}

/** Forme d'un contenu inconnu, sans les données : clés gardées, chiffres masqués. */
function forme(valeur: unknown): unknown {
  if (Array.isArray(valeur)) return valeur.map(forme);
  if (valeur && typeof valeur === "object") {
    return Object.fromEntries(Object.entries(valeur).map(([cle, v]) => [cle, forme(v)]));
  }
  if (typeof valeur === "string") return valeur.replace(/\d/g, "9");
  return typeof valeur;
}

function montantDe(amount: unknown): number | null {
  const brut =
    amount && typeof amount === "object" ? (amount as { value?: unknown }).value : amount;
  const montant = typeof brut === "string" ? Number(brut) : brut;
  return typeof montant === "number" && Number.isFinite(montant) ? montant : null;
}

function suffixeAleatoire(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return [...crypto.getRandomValues(new Uint8Array(6))]
    .map((octet) => alphabet[octet % alphabet.length])
    .join("");
}

export function creerPrestataireOrangeMoney(dependances: {
  clientId: string;
  clientSecret: string;
  codeMarchand: string;
  /** Nom du commerce affiché par Orange Money au client. */
  nomSite: string;
  environnement: keyof typeof URL_API_ORANGE_MONEY;
  /** Secret du site (pas d'Orange) pour signer l'URL de rappel. */
  secretWebhook: string;
  envoyer?: typeof fetch;
  maintenant?: () => number;
}): PrestatairePaiement {
  const urlApi = URL_API_ORANGE_MONEY[dependances.environnement];
  const envoyer = dependances.envoyer ?? fetch;
  const maintenant = dependances.maintenant ?? Date.now;
  let jeton: { valeur: string; expireA: number } | null = null;

  async function appeler(chemin: string, init: RequestInit): Promise<unknown> {
    let reponse: Response;
    try {
      reponse = await envoyer(`${urlApi}${chemin}`, {
        ...init,
        signal: AbortSignal.timeout(DELAI_ORANGE_MS),
      });
    } catch (erreur) {
      throw new Error(`Orange Money injoignable (${chemin}) : ${String(erreur)}`);
    }
    const lu = await reponse.json().catch(() => null);
    if (!reponse.ok) {
      // Erreurs Sonatel : { type, title, status, code, detail } ; OAuth : { error, error_description }.
      const erreur = lu as { code?: string; detail?: string; error?: string } | null;
      throw new Error(
        `Orange Money ${reponse.status} (${chemin}) ${erreur?.code ?? erreur?.error ?? ""} ${erreur?.detail ?? ""}`.trim(),
      );
    }
    return lu;
  }

  async function jetonAcces(): Promise<string> {
    if (jeton && maintenant() < jeton.expireA - MARGE_JETON_MS) return jeton.valeur;
    const lu = (await appeler("/oauth/v1/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: dependances.clientId,
        client_secret: dependances.clientSecret,
        grant_type: "client_credentials",
      }).toString(),
    })) as { access_token: string; expires_in: number };
    jeton = { valeur: lu.access_token, expireA: maintenant() + lu.expires_in * 1000 };
    return jeton.valeur;
  }

  const signerCommande = (referenceCommande: string) =>
    hmacHex(dependances.secretWebhook, `orange-money:${referenceCommande}`);

  return {
    code: "ORANGE_MONEY",

    async creerSession(demande) {
      const reference = `${demande.referenceCommande}-${suffixeAleatoire()}`;
      const rappel = new URL(demande.urlWebhook);
      rappel.searchParams.set("commande", demande.referenceCommande);
      rappel.searchParams.set("jeton", await signerCommande(demande.referenceCommande));
      try {
        const lu = (await appeler("/api/v1/onlinePayment/prepare", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${await jetonAcces()}`,
            "Content-Type": "application/json",
          },
          // Format du SDK officiel @sonatel-os/juf (preparePaymentCheckout).
          body: JSON.stringify({
            merchantCode: Number(dependances.codeMarchand),
            sitename: dependances.nomSite,
            amount: demande.montant,
            reference,
            onProd: dependances.environnement === "production",
            onPProd: false,
            urls: {
              successUrl: demande.urlSucces,
              cancelUrl: demande.urlErreur,
              failedUrl: demande.urlErreur,
              callbackUrl: rappel.toString(),
            },
          }),
        })) as { link?: string };
        if (!lu.link) throw new Error("Orange Money : réponse sans lien de paiement");
        return { idSession: reference, urlPaiement: lu.link };
      } catch (erreur) {
        console.error(
          `[PAIEMENT] Orange Money ouverture de session ${demande.referenceCommande} :`,
          erreur instanceof Error ? erreur.message : erreur,
        );
        throw erreurBff("PRESTATAIRE_PAIEMENT_INDISPONIBLE");
      }
    },

    async lireWebhook(corpsBrut, _entetes, url): Promise<EvenementPaiement> {
      // L'URL signée d'abord : rien n'est lu d'un message non authentifié.
      const referenceCommande = url.searchParams.get("commande") ?? "";
      const recu = url.searchParams.get("jeton") ?? "";
      const attendu = await signerCommande(referenceCommande);
      if (!referenceCommande || !egalesEnTempsConstant(attendu, recu)) {
        throw erreurBff("SIGNATURE_WEBHOOK_INVALIDE");
      }

      const corps = JSON.parse(corpsBrut) as NotificationOrange;
      const statut = typeof corps.status === "string" ? corps.status.toUpperCase() : null;
      const idSession = typeof corps.reference === "string" ? corps.reference : null;
      const transaction = typeof corps.transactionId === "string" ? corps.transactionId : null;
      const montant = montantDe(corps.amount);
      const date = [corps.date, corps.createdAt].find((valeur) => typeof valeur === "string");
      const payeLe = typeof date === "string" ? date : new Date(maintenant()).toISOString();

      if (statut === "SUCCESS" && transaction && montant !== null) {
        return {
          type: "PAIEMENT_REUSSI",
          referenceTransaction: transaction,
          idSession,
          referenceCommande,
          montant,
          moyen: "ORANGE_MONEY",
          payeLe,
        };
      }
      if (statut && STATUTS_ECHEC.has(statut)) {
        return {
          type: "PAIEMENT_ECHOUE",
          referenceTransaction: transaction ?? idSession ?? referenceCommande,
          idSession,
          referenceCommande,
          montant: montant ?? 0,
          moyen: "ORANGE_MONEY",
          payeLe,
        };
      }
      console.warn(
        `[PAIEMENT] Orange Money : notification non reconnue pour ${referenceCommande}, forme :`,
        JSON.stringify(forme(corps)),
      );
      throw erreurBff("NOTIFICATION_ILLISIBLE");
    },

    async rembourser({ referenceTransaction, montant, motif }) {
      console.error(
        `[PAIEMENT] Orange Money : pas d'API de remboursement marchand, à rembourser à la main : ${referenceTransaction} (${montant} XOF, ${motif})`,
      );
      return { statut: "A_REMBOURSER", referenceRemboursement: null };
    },
  };
}
