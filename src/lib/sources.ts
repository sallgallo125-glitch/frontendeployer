/**
 * Domaines servis par le BFF (et donc l'ERP) plutôt que par les mocks MSW.
 * Un domaine passe à "erp" une fois branché ; son mock est alors laissé passer
 * (src/mocks/browser.ts). Voir docs/ARCHITECTURE.md « Mocks MSW et passage à l'ERP ».
 */
/** Comptes, carnet d'adresses et options de livraison. */
export const comptesViaErp = import.meta.env["VITE_COMPTES_SOURCE"] === "erp";
/**
 * Le panier suit le catalogue : avec des produits de l'ERP, seuls le BFF et
 * l'ERP savent valider les lignes (les mocks ne connaissent pas leurs identifiants).
 */
export const panierViaErp = import.meta.env["VITE_CATALOGUE_SOURCE"] === "erp";

/** Mode simple sur la copie du catalogue : tout s'affiche, le panier n'étant pas joignable. */
export const catalogueInstantane = import.meta.env["VITE_CATALOGUE_INSTANTANE"] === "1";

/** Tunnel de commande et suivi : il faut à la fois le compte et le panier de l'ERP. */
export const commandesViaErp = comptesViaErp && panierViaErp;
