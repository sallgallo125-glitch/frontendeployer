import { Link } from "@tanstack/react-router";

import { ResellerChargement, ResellerEnTete, ResellerErreur } from "../components/ResellerStates";
import { formatDate, formatXof } from "../format";
import { useResellerOrder } from "../hooks";
import { RESELLER_DELIVERY_METHODS, RESELLER_ORDER_STATUS_LABELS, RESELLER_ZONES } from "../types";

/** Détail d'une commande revendeur. */
export function ResellerOrderDetailPage({ id }: { id: string }) {
  const commande = useResellerOrder(id);

  const modeLabel = (code: string) =>
    RESELLER_DELIVERY_METHODS.find((mode) => mode.code === code)?.label ?? code;
  const zoneLabel = (zoneId: string) =>
    RESELLER_ZONES.find((zone) => zone.id === zoneId)?.label ?? zoneId;

  return (
    <div className="admin-pile">
      <ResellerEnTete titre="Détail de la commande" intro="Lignes, conditions et livraison." />

      <p>
        <Link to="/revendeur/espace/commandes" className="admin-lien-inline">
          ← Retour aux commandes
        </Link>
      </p>

      {commande.isPending && <ResellerChargement />}
      {commande.isError && (
        <ResellerErreur error={commande.error} onRetry={() => void commande.refetch()} />
      )}

      {commande.isSuccess && (
        <section className="carte-lo admin-pile">
          <h2 className="admin-sous-titre">{commande.data.orderNumber}</h2>
          <p>
            Passée le {formatDate(commande.data.createdAt)} · Statut{" "}
            <b>{RESELLER_ORDER_STATUS_LABELS[commande.data.status] ?? commande.data.status}</b> ·
            Paiement à {commande.data.paymentTermsDays} jours
          </p>
          <p className="admin-note">
            {modeLabel(commande.data.deliveryMethodCode)} · {zoneLabel(commande.data.zoneId)} ·{" "}
            {commande.data.address}
          </p>

          <div className="admin-tbl-wrap">
            <table className="tbl-lo">
              <thead>
                <tr>
                  <th>Produit</th>
                  <th>Quantité</th>
                  <th>Prix unitaire</th>
                </tr>
              </thead>
              <tbody>
                {commande.data.items.map((ligne) => (
                  <tr key={ligne.id}>
                    <td>{ligne.productName}</td>
                    <td>{ligne.quantity}</td>
                    <td>{formatXof(ligne.unitPriceXof)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="rev-total">
            Total commande : <b>{formatXof(commande.data.totalXof)}</b>
          </p>
        </section>
      )}
    </div>
  );
}
