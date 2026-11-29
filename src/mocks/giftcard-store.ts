/**
 * Cartes cadeaux de la session mockée : une seule liste, partagée par les
 * routes publiques (achat, solde, « mes cartes ») et par le back-office LO+.
 * Aucune persistance : tout repart au rechargement.
 */

import { adminGiftCardsFixture, type AdminGiftCardFixture } from "./fixtures/admin";

export type GiftCardRecord = AdminGiftCardFixture;

const clone = (card: GiftCardRecord): GiftCardRecord => ({
  ...card,
  usages: (card.usages ?? []).map((usage) => ({ ...usage })),
});

export const giftCards: GiftCardRecord[] = adminGiftCardsFixture.map(clone);

export const giftCardById = (id: string) => giftCards.find((card) => card.id === id) ?? null;

/** Réinitialisation pour les tests. */
export function resetGiftCards() {
  giftCards.splice(0, giftCards.length, ...adminGiftCardsFixture.map(clone));
}

/** Cartes dont le solde reste dû au client (passif du programme). */
export function giftCardLiability() {
  return giftCards
    .filter((card) => ["ACTIVE", "PENDING", "SUSPENDED", "FROZEN"].includes(card.status))
    .reduce((total, card) => total + card.remainingBalanceXof, 0);
}

/* ---------- Contrôle d'identité du porteur (cahier §5.10.2 et §5.10.3) ---------- */

export const digitsOnly = (value: string | undefined) => (value ?? "").replace(/\D/g, "");

export const normalizeName = (value: string | undefined) =>
  (value ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

/** Personnes connues sur la carte : acheteur et bénéficiaire. */
export function cardPeople(card: GiftCardRecord) {
  return [
    { role: "acheteur" as const, name: card.buyerName, phone: card.buyerPhone },
    { role: "bénéficiaire" as const, name: card.beneficiaryName, phone: card.beneficiaryPhone },
  ];
}

/**
 * Le nom et les 4 derniers chiffres du téléphone correspondent-ils à
 * l'acheteur ou au bénéficiaire ? `roles` restreint la recherche (la
 * réémission n'accepte que l'acheteur).
 */
export function matchCardIdentity(
  card: GiftCardRecord,
  fullName: string,
  phoneLast4: string,
  roles: ("acheteur" | "bénéficiaire")[] = ["acheteur", "bénéficiaire"],
) {
  return (
    cardPeople(card).find(
      (person) =>
        roles.includes(person.role) &&
        person.name &&
        person.phone &&
        normalizeName(person.name) === normalizeName(fullName) &&
        digitsOnly(person.phone).endsWith(phoneLast4),
    ) ?? null
  );
}

/**
 * Enregistre un contrôle échoué ; au-delà du nombre d'essais autorisés, la
 * carte est gelée « pour sécurité » jusqu'à la décision du responsable.
 */
export function registerFailedCheck(card: GiftCardRecord, maxAttempts: number, at: string) {
  card.failedChecks = (card.failedChecks ?? 0) + 1;
  if (card.failedChecks >= maxAttempts) {
    card.status = "FROZEN";
    delete card.suspendedFrom;
    delete card.suspension;
    card.freeze = {
      kind: "SECURITE",
      motif: `${card.failedChecks} contrôles d'identité échoués de suite`,
      by: "SYSTEME",
      at,
    };
    return { frozen: true, left: 0 };
  }
  return { frozen: false, left: maxAttempts - card.failedChecks };
}

export function nextGiftCardCode() {
  let code = "";
  do code = `LO-GC-${Math.floor(1000 + Math.random() * 9000)}`;
  while (giftCards.some((card) => card.code === code));
  return code;
}
