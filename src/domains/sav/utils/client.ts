import type { ClientSav } from "../types";

/** Client du portail SAV, d'après le compte connecté. */
export function clientDepuisCompte(
  compte: { firstName: string; lastName: string; phone: string } | null | undefined,
): ClientSav {
  const prenom = compte?.firstName.trim() ?? "";
  const nomFamille = compte?.lastName.trim() ?? "";
  return {
    nom: [prenom, nomFamille].filter(Boolean).join(" "),
    prenom,
    telephone: compte?.phone.trim() ?? "",
    initiales: [prenom, nomFamille]
      .map((mot) => mot.charAt(0).toUpperCase())
      .join(""),
  };
}
