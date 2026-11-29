import { MOYENS_PAIEMENT_EN_LIGNE } from "@/domains/orders/statuts";
import { apiErrorMessage } from "@/lib/api-client";
import type { Order } from "@/types/order";

import { estPayableEnLigne, usePaymentMethods, useStartPayment } from "..";

const formatXof = (montant: number) => `${new Intl.NumberFormat("fr-FR").format(montant)} FCFA`;
const formatHeure = (iso: string) =>
  new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Africa/Dakar",
  }).format(new Date(iso));

/**
 * Paiement en ligne à faire : montant exact de l'ERP, échéance, et un bouton
 * par moyen (Wave, Orange Money…) qui ouvre la session chez son prestataire.
 * Le BFF revérifie tout côté serveur.
 */
export function PaiementEnAttente({
  commande,
  libelle = "Payer",
}: {
  commande: Order;
  /** Début du libellé des boutons, complété par « avec Wave », « avec Orange Money »… */
  libelle?: string;
}) {
  const payable = estPayableEnLigne(commande) && commande.onlinePaymentAmountXof !== null;
  const moyens = usePaymentMethods(payable);
  const paiement = useStartPayment();
  if (!payable || commande.onlinePaymentAmountXof === null) return null;
  const occupe = paiement.isPending || paiement.isSuccess;

  return (
    <div className="msg info" role="status">
      <p style={{ margin: 0 }}>
        À payer en ligne : <b>{formatXof(commande.onlinePaymentAmountXof)}</b>, avant le{" "}
        {formatHeure(commande.onlinePaymentDeadline ?? "")}. Passé ce délai, la commande expire.
      </p>
      {commande.deliveryFeeToConfirm && (
        <p style={{ margin: "6px 0 0" }}>
          Les frais de livraison restant à confirmer se régleront au livreur.
        </p>
      )}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 10 }}>
        {moyens.data?.methods.map((method) => (
          <button
            key={method}
            type="button"
            className="btn btn-r"
            disabled={occupe}
            onClick={() => paiement.mutate({ reference: commande.reference, method })}
          >
            {occupe && paiement.variables?.method === method
              ? "Redirection vers le paiement…"
              : `${libelle} avec ${MOYENS_PAIEMENT_EN_LIGNE[method].label}`}
          </button>
        ))}
      </div>
      {moyens.isSuccess && moyens.data.methods.length === 0 && (
        <p className="msg erreur" role="alert" style={{ marginTop: 8 }}>
          Le paiement en ligne est momentanément indisponible. Réessayez plus tard.
        </p>
      )}
      {moyens.isError && (
        <p className="msg erreur" role="alert" style={{ marginTop: 8 }}>
          {apiErrorMessage(moyens.error, "Les moyens de paiement n'ont pas pu être chargés.")}
        </p>
      )}
      {paiement.isError && (
        <p className="msg erreur" role="alert" style={{ marginTop: 8 }}>
          {apiErrorMessage(paiement.error, "Le paiement n'a pas pu être ouvert. Réessayez.")}
        </p>
      )}
    </div>
  );
}
