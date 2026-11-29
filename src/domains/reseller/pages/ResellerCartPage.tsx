import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { apiErrorFields, apiErrorMessage } from "@/lib/api-client";

import {
  ResellerChargement,
  ResellerEnTete,
  ResellerErreur,
  ResellerVide,
} from "../components/ResellerStates";
import { formatXof } from "../format";
import {
  useCreateResellerOrder,
  useRemoveResellerCartItem,
  useResellerCart,
  useUpdateResellerCartItem,
} from "../hooks";
import { resellerOrderFormSchema, type ResellerOrderFormValues } from "../schemas";
import { RESELLER_DELIVERY_METHODS, RESELLER_ZONES } from "../types";

/** Panier revendeur + simulation de commande B2B. */
export function ResellerCartPage() {
  const panier = useResellerCart();
  const majLigne = useUpdateResellerCartItem();
  const supprimerLigne = useRemoveResellerCartItem();
  const commander = useCreateResellerOrder();
  const [recu, setRecu] = useState<{
    orderNumber: string;
    totalXof: number;
    paymentTermsDays: number;
  } | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ResellerOrderFormValues>({
    resolver: zodResolver(resellerOrderFormSchema),
    defaultValues: {
      deliveryMethodCode: RESELLER_DELIVERY_METHODS[0].code,
      zoneId: RESELLER_ZONES[0].id,
      address: "",
    },
  });

  const serveur = apiErrorFields(commander.error);
  const enCours = commander.isPending || isSubmitting;
  const vide = panier.isSuccess && panier.data.items.length === 0;

  return (
    <div className="admin-pile">
      <ResellerEnTete
        titre="Panier revendeur"
        intro="Ce panier est distinct du panier grand public : les prix affichés incluent déjà votre remise revendeur."
      />

      {recu && (
        <div className="msg succes" role="status">
          Commande <b>{recu.orderNumber}</b> enregistrée · {formatXof(recu.totalXof)} · paiement à{" "}
          {recu.paymentTermsDays} jours.{" "}
          <Link to="/revendeur/espace/commandes" className="admin-lien-inline">
            Suivre mes commandes
          </Link>
        </div>
      )}

      {panier.isPending && <ResellerChargement />}
      {panier.isError && (
        <ResellerErreur error={panier.error} onRetry={() => void panier.refetch()} />
      )}

      {panier.isSuccess && (
        <section className="carte-lo admin-pile">
          {vide ? (
            <>
              <ResellerVide>Votre panier revendeur est vide.</ResellerVide>
              <Link to="/revendeur/espace/catalogue" className="btn-lo">
                Parcourir le catalogue remisé
              </Link>
            </>
          ) : (
            <>
              <div className="admin-tbl-wrap">
                <table className="tbl-lo">
                  <thead>
                    <tr>
                      <th>Produit</th>
                      <th>Prix revendeur</th>
                      <th>Quantité</th>
                      <th>Total ligne</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {panier.data.items.map((ligne) => (
                      <tr key={ligne.id}>
                        <td>{ligne.productName}</td>
                        <td>{formatXof(ligne.unitPriceXof)}</td>
                        <td>
                          <label className="sr-only-lo" htmlFor={`ligne-${ligne.id}`}>
                            Quantité pour {ligne.productName}
                          </label>
                          <input
                            id={`ligne-${ligne.id}`}
                            type="number"
                            min={1}
                            max={999}
                            defaultValue={ligne.quantity}
                            onBlur={(event) => {
                              const quantity = Number(event.target.value);
                              if (quantity !== ligne.quantity) {
                                majLigne.mutate({ itemId: ligne.id, quantity });
                              }
                            }}
                          />
                        </td>
                        <td>{formatXof(ligne.lineTotalXof)}</td>
                        <td>
                          <button
                            type="button"
                            className="admin-lien-inline"
                            onClick={() => supprimerLigne.mutate(ligne.id)}
                          >
                            Retirer
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {(majLigne.isError || supprimerLigne.isError) && (
                <p className="msg erreur" role="alert">
                  {apiErrorMessage(
                    majLigne.error ?? supprimerLigne.error,
                    "Mise à jour du panier impossible.",
                  )}
                </p>
              )}

              <p className="rev-total">
                Sous-total revendeur : <b>{formatXof(panier.data.subtotalXof)}</b> ·{" "}
                {panier.data.itemCount} article(s)
              </p>
            </>
          )}
        </section>
      )}

      {!vide && (
        <section className="carte-lo admin-pile">
          <h2 className="admin-sous-titre">Valider la commande B2B</h2>

          {commander.isError && (
            <p className="msg erreur" role="alert">
              {apiErrorMessage(commander.error, "La commande n'a pas pu être enregistrée.")}
            </p>
          )}

          <form
            noValidate
            onSubmit={handleSubmit((values) =>
              commander
                .mutateAsync(values)
                .then((reponse) => {
                  setRecu({
                    orderNumber: reponse.orderNumber,
                    totalXof: reponse.totalXof,
                    paymentTermsDays: reponse.paymentTermsDays,
                  });
                  reset();
                })
                .catch(() => undefined),
            )}
          >
            <div className="champ">
              <label htmlFor="delivery">Mode de retrait</label>
              <select id="delivery" {...register("deliveryMethodCode")}>
                {RESELLER_DELIVERY_METHODS.map((mode) => (
                  <option key={mode.code} value={mode.code}>
                    {mode.label}
                  </option>
                ))}
              </select>
              {(errors.deliveryMethodCode?.message ?? serveur?.["deliveryMethodCode"]) && (
                <span className="champ-erreur">
                  {errors.deliveryMethodCode?.message ?? serveur?.["deliveryMethodCode"]}
                </span>
              )}
            </div>

            <div className="champ">
              <label htmlFor="zone">Zone</label>
              <select id="zone" {...register("zoneId")}>
                {RESELLER_ZONES.map((zone) => (
                  <option key={zone.id} value={zone.id}>
                    {zone.label}
                  </option>
                ))}
              </select>
              {(errors.zoneId?.message ?? serveur?.["zoneId"]) && (
                <span className="champ-erreur">
                  {errors.zoneId?.message ?? serveur?.["zoneId"]}
                </span>
              )}
            </div>

            <div className="champ">
              <label htmlFor="address">Adresse de livraison ou de retrait</label>
              <input
                id="address"
                type="text"
                placeholder="Rue 12 x Avenue Blaise Diagne, Dakar"
                aria-invalid={Boolean(errors.address ?? serveur?.["address"])}
                {...register("address")}
              />
              {(errors.address?.message ?? serveur?.["address"]) && (
                <span className="champ-erreur">
                  {errors.address?.message ?? serveur?.["address"]}
                </span>
              )}
            </div>

            <button type="submit" className="btn-lo" disabled={enCours}>
              {enCours ? "Envoi en cours…" : "Valider la commande revendeur"}
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
