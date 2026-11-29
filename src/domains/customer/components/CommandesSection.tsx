import { useState } from "react";

import { useCancelOrder, useOrder, useOrders, type OrderSummary } from "@/domains/orders";
import { STATUTS_PAIEMENT, statutCommande } from "@/domains/orders/statuts";
import { PaiementEnAttente } from "@/domains/payment/components/PaiementEnAttente";
import { apiErrorMessage } from "@/lib/api-client";

import { formatDate, formatXof } from "../format";
import { EtatChargement, EtatErreur, EtatVide } from "./EtatsRequete";

/** Détail d'une commande : lignes, livraison, historique et annulation. */
function DetailCommande({ reference }: { reference: string }) {
  const commande = useOrder(reference);
  const annulation = useCancelOrder();

  if (commande.isPending) return <EtatChargement lignes={2} />;
  if (commande.isError) {
    return <EtatErreur error={commande.error} onRetry={() => void commande.refetch()} />;
  }

  const c = commande.data;
  const adresse = c.delivery.address;
  return (
    <div style={{ marginTop: 10, display: "grid", gap: 10 }}>
      <div>
        {c.lines.map((ligne) => (
          <small key={`${ligne.productId}-${ligne.variantId ?? ""}`} style={{ display: "block" }}>
            {ligne.quantity}× {ligne.productName}
            {ligne.variantLabel ? ` (${ligne.variantLabel})` : ""} — {formatXof(ligne.lineTotalXof)}
          </small>
        ))}
        <small style={{ display: "block" }}>
          Livraison :{" "}
          {c.deliveryFeeXof === null
            ? "frais à confirmer par téléphone"
            : formatXof(c.deliveryFeeXof)}
        </small>
      </div>

      <small>
        {c.delivery.mode === "RETRAIT_BOUTIQUE" && c.delivery.store
          ? `Retrait : ${c.delivery.store.name}, ${c.delivery.store.address} (${c.delivery.store.openingHours})`
          : adresse
            ? `Livraison : ${adresse.recipient}, ${adresse.street}, ${adresse.district}, ${adresse.city}`
            : null}
      </small>

      <ol style={{ margin: 0, paddingLeft: 18 }}>
        {c.history.map((evenement, index) => (
          <li key={`${evenement.status}-${index}`}>
            <small>
              {statutCommande(evenement.status).label} — {formatDate(evenement.date)}
              {evenement.comment ? ` · ${evenement.comment}` : ""}
            </small>
          </li>
        ))}
      </ol>

      <PaiementEnAttente commande={c} />

      {/* Le bouton n'existe que si l'ERP dit `cancellable` : la règle n'est jamais recalculée. */}
      {c.cancellable && (
        <div>
          <button
            type="button"
            className="btn-lo-mini"
            disabled={annulation.isPending}
            onClick={() => {
              if (window.confirm(`Annuler la commande ${c.reference} ?`)) {
                annulation.mutate({ reference: c.reference });
              }
            }}
          >
            {annulation.isPending ? "Annulation…" : "Annuler la commande"}
          </button>
        </div>
      )}
      {annulation.isError && (
        <p className="msg erreur" role="alert">
          {apiErrorMessage(annulation.error, "Annulation impossible.")}
        </p>
      )}
    </div>
  );
}

function LigneCommande({ commande }: { commande: OrderSummary }) {
  const [ouverte, setOuverte] = useState(false);
  const statut = statutCommande(commande.status);

  return (
    <article className="ligne-lo" style={{ flexWrap: "wrap" }}>
      <div className="principal">
        <b>{commande.reference}</b>
        <small>
          {formatDate(commande.createdAt)} · {commande.itemCount} article
          {commande.itemCount > 1 ? "s" : ""} ·{" "}
          {commande.deliveryMode === "RETRAIT_BOUTIQUE" ? "retrait en boutique" : "livraison"}
          {commande.paymentStatus !== "PAYEE" &&
            ` · ${STATUTS_PAIEMENT[commande.paymentStatus] ?? commande.paymentStatus}`}
        </small>
        <button
          type="button"
          className="auth-lien"
          aria-expanded={ouverte}
          onClick={() => setOuverte((valeur) => !valeur)}
        >
          {ouverte ? "Masquer le détail" : "Voir le détail"}
        </button>
        {ouverte && <DetailCommande reference={commande.reference} />}
      </div>
      {/* Payée en ligne, la commande reste « en attente de confirmation » (appel de
          l'équipe) : le badge évite de la lire comme un paiement en attente. */}
      <span style={{ display: "inline-flex", gap: 6, flexWrap: "wrap" }}>
        <span className={`etiquette ${statut.ton}`}>{statut.label}</span>
        {commande.paymentStatus === "PAYEE" && (
          <span className="etiquette vert">{STATUTS_PAIEMENT.PAYEE}</span>
        )}
      </span>
      <span className="prix-lo">{formatXof(commande.totalXof)}</span>
    </article>
  );
}

export function CommandesSection() {
  const commandes = useOrders();

  return (
    <div className="carte-lo">
      <h1 className="compte-titre">Mes commandes</h1>
      <p className="compte-intro">Historique complet de vos achats chez LO Multimédia.</p>

      {commandes.isPending && <EtatChargement />}
      {commandes.isError && (
        <EtatErreur error={commandes.error} onRetry={() => void commandes.refetch()} />
      )}
      {commandes.isSuccess && commandes.data.length === 0 && (
        <EtatVide>Aucune commande pour le moment.</EtatVide>
      )}

      {commandes.isSuccess && commandes.data.length > 0 && (
        <div className="liste-lo">
          {commandes.data.map((commande) => (
            <LigneCommande key={commande.id} commande={commande} />
          ))}
        </div>
      )}
    </div>
  );
}
