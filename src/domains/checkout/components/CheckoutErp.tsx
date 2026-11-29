import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";

import { Header } from "@/components/layout/Header";
import { useAuth } from "@/domains/auth";
import { useRemoveFromCart } from "@/domains/cart/mutations/useRemoveFromCart";
import { useUpdateCartItem } from "@/domains/cart/mutations/useUpdateCartItem";
import { AdresseFormulaire } from "@/domains/customer/components/CarnetAdresses";
import { useAddresses } from "@/domains/customer/hooks";
import { useDeliveryOptions } from "@/domains/delivery/queries/useDeliveryOptions";
import { useCheckoutSummary, usePlaceOrder } from "@/domains/orders";
import { MODES_PAIEMENT, MOYENS_PAIEMENT_EN_LIGNE, statutCommande } from "@/domains/orders/statuts";
import { apiErrorCode, apiErrorDetails, apiErrorMessage } from "@/lib/api-client";
import { PaiementEnAttente } from "@/domains/payment/components/PaiementEnAttente";
import { estPayableEnLigne, useStartPayment } from "@/domains/payment";
import type { CartAnomaly, CartItem } from "@/types/cart";
import type { DeliveryMode, PaymentMode } from "@/types/delivery";
import type { CheckoutDelivery, OnlinePaymentMethod, Order } from "@/types/order";
import {
  doitRelireRecapitulatif,
  lignesEnCause,
  lireRefusStock,
  messageRefusCommande,
} from "../utils/refus-commande";
import { AlerteStockLigne } from "./AlerteStockLigne";
import "@/components/checkout/CheckoutPage.css";
import "@/components/cart/CartPage.css";

const formatXof = (montant: number) => `${new Intl.NumberFormat("fr-FR").format(montant)} FCFA`;

/** Une option du choix de paiement : un mode de l'ERP et, pour EN_LIGNE, le moyen (Wave…). */
interface OptionPaiement {
  cle: string;
  mode: PaymentMode;
  methode: OnlinePaymentMethod | null;
  label: string;
  aide: string;
}

function Anomalies({ anomalies }: { anomalies: CartAnomaly[] | undefined }) {
  if (!anomalies || anomalies.length === 0) return null;
  return (
    <ul className="panier-anomalies" role="alert">
      {anomalies.map((anomalie, index) => (
        <li key={`${anomalie.code}-${index}`}>{anomalie.message}</li>
      ))}
    </ul>
  );
}

/** Commande enregistrée : référence, statut et suite du parcours. */
function Confirmation({
  commande,
  paiement,
}: {
  commande: Order;
  /** Paiement en ligne lancé juste après la commande, avec le moyen choisi au tunnel. */
  paiement: { methode: OnlinePaymentMethod | null; enCours: boolean; erreur: unknown };
}) {
  const statut = statutCommande(commande.status);
  const magasin = commande.delivery.store;
  if (estPayableEnLigne(commande)) {
    const moyen = paiement.methode ? MOYENS_PAIEMENT_EN_LIGNE[paiement.methode].label : null;
    return (
      <div className="order-summary" style={{ maxWidth: 640, margin: "0 auto" }}>
        <h3>Commande {commande.reference} enregistrée</h3>
        {/* Le moyen est déjà choisi : pendant la redirection, rien à choisir de nouveau. */}
        {!paiement.erreur ? (
          <p role="status">
            {paiement.enCours
              ? `Redirection vers la page de paiement ${moyen ?? ""}…`
              : "Il reste à la payer en ligne."}
          </p>
        ) : (
          <p className="msg erreur" role="alert">
            {apiErrorMessage(paiement.erreur, "La redirection vers le paiement a échoué.")} Vous
            pouvez réessayer ci-dessous ou depuis « Mes commandes ».
          </p>
        )}
        {!paiement.enCours && <PaiementEnAttente commande={commande} libelle="Payer ma commande" />}
      </div>
    );
  }
  return (
    <div className="order-summary" style={{ maxWidth: 640, margin: "0 auto" }}>
      <h3>Merci, votre commande est enregistrée</h3>
      <p>
        Référence <b>{commande.reference}</b> —{" "}
        <span className={`etiquette ${statut.ton}`}>{statut.label}</span>
      </p>
      <p>
        Total : <b>{formatXof(commande.totalXof)}</b>
        {commande.deliveryFeeToConfirm && " (frais de livraison à confirmer par téléphone)"}
      </p>
      <p>
        {MODES_PAIEMENT[commande.paymentMode].label}. {MODES_PAIEMENT[commande.paymentMode].aide}
      </p>
      <p>
        {magasin
          ? `Retrait à ${magasin.name}, ${magasin.address} (${magasin.openingHours}).`
          : "Notre équipe vous appelle pour confirmer la commande avant de la préparer."}
      </p>
      <div className="checkout-actions" style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <Link to="/compte" search={{ section: "commandes" }} className="btn btn-r">
          Suivre mes commandes
        </Link>
        <Link to="/shop" className="btn btn-o">
          Continuer mes achats
        </Link>
      </div>
    </div>
  );
}

/**
 * Tunnel de commande branché sur l'ERP (contrat §7.3) : client connecté
 * uniquement ; destination → récapitulatif validé par l'ERP (frais, total,
 * anomalies) → commande avec `totalAttendu` et `Idempotency-Key`.
 */
export function CheckoutErp() {
  const navigate = useNavigate();
  const { isAuthenticated, isReady } = useAuth();
  const options = useDeliveryOptions();
  const adresses = useAddresses(isAuthenticated);
  const commande = usePlaceOrder();
  const paiement = useStartPayment();
  const ajusterLigne = useUpdateCartItem();
  const retirerLigne = useRemoveFromCart();

  const [mode, setMode] = useState<DeliveryMode>("LIVRAISON_DOMICILE");
  const [addressId, setAddressId] = useState<string | null>(null);
  const [storeId, setStoreId] = useState<string | null>(null);
  const [cleChoix, setCleChoix] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [ajoutAdresse, setAjoutAdresse] = useState(false);
  const [confirmee, setConfirmee] = useState<Order | null>(null);
  // Vrai le temps d'un ajustement du panier et de la relecture du récapitulatif.
  const [revalidation, setRevalidation] = useState(false);

  // Pas de commande sans compte en v1.
  useEffect(() => {
    if (isReady && !isAuthenticated && !confirmee) {
      void navigate({ to: "/auth", search: { redirect: "/checkout" }, replace: true });
    }
  }, [isReady, isAuthenticated, confirmee, navigate]);

  // Présélections : adresse par défaut du carnet, première boutique.
  useEffect(() => {
    const liste = adresses.data ?? [];
    if (!liste.some((adresse) => adresse.id === addressId)) {
      setAddressId((liste.find((adresse) => adresse.isDefault) ?? liste[0])?.id ?? null);
    }
  }, [adresses.data, addressId]);
  useEffect(() => {
    if (!storeId && options.data?.stores[0]) setStoreId(options.data.stores[0].id);
  }, [options.data, storeId]);

  const destination = useMemo<CheckoutDelivery | null>(() => {
    if (mode === "LIVRAISON_DOMICILE") return addressId ? { deliveryMode: mode, addressId } : null;
    return storeId ? { deliveryMode: mode, storeId } : null;
  }, [mode, addressId, storeId]);

  const recap = useCheckoutSummary(isAuthenticated ? destination : null);
  // Le BFF ne propose EN_LIGNE qu'avec les moyens que le site sait encaisser :
  // chacun (Wave, Orange Money) devient une option à part entière.
  const optionsPaiement = useMemo<OptionPaiement[]>(() => {
    const methodes = recap.data?.onlinePaymentMethods ?? [];
    return (recap.data?.paymentModes ?? []).flatMap<OptionPaiement>((mode) =>
      mode === "EN_LIGNE"
        ? methodes.map((methode) => ({
            cle: `EN_LIGNE:${methode}`,
            mode,
            methode,
            ...MOYENS_PAIEMENT_EN_LIGNE[methode],
          }))
        : [{ cle: mode, mode, methode: null, ...MODES_PAIEMENT[mode] }],
    );
  }, [recap.data]);
  const choix = optionsPaiement.find((option) => option.cle === cleChoix) ?? null;

  // Une option qui n'est plus possible (changement de livraison) est retirée.
  useEffect(() => {
    if (cleChoix && !optionsPaiement.some((option) => option.cle === cleChoix)) setCleChoix(null);
    if (!cleChoix && optionsPaiement.length === 1) setCleChoix(optionsPaiement[0]?.cle ?? null);
  }, [optionsPaiement, cleChoix]);

  if (confirmee) {
    return (
      <>
        <Header />
        <main className="page on">
          <div className="container">
            <Confirmation
              commande={confirmee}
              paiement={{
                methode: paiement.variables?.method ?? null,
                enCours: paiement.isPending || paiement.isSuccess,
                erreur: paiement.error,
              }}
            />
          </div>
        </main>
      </>
    );
  }

  if (!isReady || !isAuthenticated) {
    return (
      <>
        <Header />
        <main className="page on">
          <div className="container">
            <p className="msg info">Vérification de votre session…</p>
          </div>
        </main>
      </>
    );
  }

  // Une relecture en erreur (ex. PANIER_VIDE) garde l'ancienne donnée : ne pas l'afficher.
  const panier = recap.isSuccess ? recap.data.cart : undefined;
  const codeErreur = apiErrorCode(commande.error);
  const anomaliesRefus = (apiErrorDetails(commande.error)?.["anomalies"] ?? []) as CartAnomaly[];
  const refusStock =
    codeErreur === "STOCK_INSUFFISANT" ? lireRefusStock(apiErrorDetails(commande.error)) : null;
  const lignesStock = refusStock && panier ? lignesEnCause(refusStock, panier.items) : [];
  const ajustementEnCours = revalidation || ajusterLigne.isPending || retirerLigne.isPending;
  const peutCommander =
    recap.isSuccess &&
    panier?.valid !== false &&
    choix !== null &&
    !commande.isPending &&
    !ajustementEnCours;

  // Après un ajustement du panier : le récapitulatif (sous-total, frais, total) est
  // relu auprès de l'ERP, puis le refus est effacé. Le `expectedTotal` de la
  // prochaine commande est celui du récapitulatif relu.
  const revalider = async () => {
    setRevalidation(true);
    try {
      await recap.refetch();
    } finally {
      setRevalidation(false);
    }
    commande.reset();
  };
  const ajuster = (ligne: CartItem, quantite: number) =>
    ajusterLigne.mutate({ itemId: ligne.id, quantity: quantite }, { onSuccess: revalider });
  const retirer = (ligne: CartItem) => retirerLigne.mutate(ligne.id, { onSuccess: revalider });

  const commander = () => {
    if (!destination || !recap.data || !choix) return;
    const { mode: paymentMode, methode } = choix;
    commande.mutate(
      {
        ...destination,
        paymentMode,
        // Le total affiché au client, tel que l'ERP l'a calculé.
        expectedTotal: recap.data.totalXof,
        note,
      },
      {
        onSuccess: ({ order }) => {
          setConfirmee(order);
          // Paiement en ligne : la commande attend l'encaissement, on part chez le
          // prestataire du moyen choisi (page avec le QR code).
          if (estPayableEnLigne(order) && methode) {
            paiement.mutate({ reference: order.reference, method: methode });
          }
        },
        onError: (erreur) => {
          // Total modifié, anomalie ou rupture apparue : on relit le récapitulatif à jour.
          if (doitRelireRecapitulatif(apiErrorCode(erreur))) void recap.refetch();
        },
      },
    );
  };

  return (
    <>
      <Header />
      <main className="page on">
        <div className="container">
          <div className="sec-tete">
            <div>
              <h1>Finaliser ma commande</h1>
              <p>Choisissez la livraison et le paiement, puis confirmez.</p>
            </div>
          </div>

          <div className="checkout-layout">
            <div className="checkout-main">
              <div className="checkout-step">
                <section className="form-section">
                  <h3>1. Livraison</h3>
                  {options.isError && (
                    <p className="msg erreur">{apiErrorMessage(options.error)}</p>
                  )}
                  <div className="delivery-methods">
                    {options.data?.modes.map((option) => (
                      <label
                        key={option.code}
                        className={`delivery-method-option ${mode === option.code ? "selected" : ""}`}
                      >
                        <input
                          type="radio"
                          name="mode-livraison"
                          checked={mode === option.code}
                          onChange={() => setMode(option.code)}
                        />
                        <div className="method-info">
                          <span className="method-name">{option.name}</span>
                          <span className="method-eta">{option.description}</span>
                        </div>
                      </label>
                    ))}
                  </div>
                </section>

                {mode === "LIVRAISON_DOMICILE" && (
                  <section className="form-section">
                    <h3>2. Adresse de livraison</h3>
                    {adresses.isSuccess && adresses.data.length === 0 && !ajoutAdresse && (
                      <p className="msg info">Ajoutez une adresse pour être livré.</p>
                    )}
                    <div className="delivery-methods">
                      {adresses.data?.map((adresse) => (
                        <label
                          key={adresse.id}
                          className={`delivery-method-option ${addressId === adresse.id ? "selected" : ""}`}
                        >
                          <input
                            type="radio"
                            name="adresse"
                            checked={addressId === adresse.id}
                            onChange={() => setAddressId(adresse.id)}
                          />
                          <div className="method-info">
                            <span className="method-name">
                              {adresse.label ?? "Adresse"} — {adresse.recipient}
                            </span>
                            <span className="method-eta">
                              {adresse.street}, {adresse.district}, {adresse.city}
                              {adresse.deliveryZone ? ` (zone ${adresse.deliveryZone.name})` : ""}
                            </span>
                          </div>
                        </label>
                      ))}
                    </div>
                    {ajoutAdresse && options.data ? (
                      <AdresseFormulaire
                        adresse={null}
                        options={options.data}
                        onTermine={() => setAjoutAdresse(false)}
                      />
                    ) : (
                      <button
                        type="button"
                        className="btn-lo-mini"
                        style={{ marginTop: 10 }}
                        disabled={(adresses.data?.length ?? 0) >= 10}
                        onClick={() => setAjoutAdresse(true)}
                      >
                        + Ajouter une adresse
                      </button>
                    )}
                  </section>
                )}

                {mode === "RETRAIT_BOUTIQUE" && (
                  <section className="form-section">
                    <h3>2. Boutique de retrait</h3>
                    <div className="delivery-methods">
                      {options.data?.stores.map((boutique) => (
                        <label
                          key={boutique.id}
                          className={`delivery-method-option ${storeId === boutique.id ? "selected" : ""}`}
                        >
                          <input
                            type="radio"
                            name="boutique"
                            checked={storeId === boutique.id}
                            onChange={() => setStoreId(boutique.id)}
                          />
                          <div className="method-info">
                            <span className="method-name">{boutique.name}</span>
                            <span className="method-eta">
                              {boutique.address}, {boutique.city} · {boutique.openingHours} · prêt
                              en {boutique.preparationHours} h environ
                            </span>
                          </div>
                        </label>
                      ))}
                    </div>
                  </section>
                )}

                <section className="form-section">
                  <h3>3. Paiement</h3>
                  {recap.isSuccess && optionsPaiement.length === 0 && (
                    <p className="msg info">
                      Aucun mode de paiement disponible pour cette livraison.
                    </p>
                  )}
                  <div className="payment-methods">
                    {optionsPaiement.map((option) => (
                      <label
                        key={option.cle}
                        className={`payment-option ${cleChoix === option.cle ? "selected" : ""}`}
                      >
                        <input
                          type="radio"
                          name="paiement"
                          checked={cleChoix === option.cle}
                          onChange={() => setCleChoix(option.cle)}
                        />
                        <div className="payment-info">
                          <span className="payment-name">{option.label}</span>
                          <span className="payment-desc">{option.aide}</span>
                        </div>
                      </label>
                    ))}
                  </div>
                </section>

                <section className="form-section">
                  <h3>Note pour notre équipe (facultatif)</h3>
                  <div className="champ">
                    <textarea
                      rows={3}
                      maxLength={500}
                      value={note}
                      onChange={(event) => setNote(event.target.value)}
                      placeholder="Créneau de livraison, précision sur la commande…"
                      style={{ width: "100%" }}
                    />
                  </div>
                </section>
              </div>
            </div>

            <aside className="checkout-sidebar">
              <div className="order-summary">
                <h3>Récapitulatif</h3>

                {!destination && <p>Choisissez une destination pour voir les frais et le total.</p>}
                {recap.isFetching && !recap.data && <p>Calcul en cours…</p>}
                {recap.isError &&
                  (apiErrorCode(recap.error) === "PANIER_VIDE" ? (
                    <p className="msg info">
                      Votre panier est vide. <Link to="/shop">Découvrir nos produits</Link>
                    </p>
                  ) : (
                    <p className="msg erreur">{apiErrorMessage(recap.error)}</p>
                  ))}

                {panier && recap.data && (
                  <>
                    <Anomalies anomalies={panier.anomalies} />
                    <div className="summary-items">
                      {panier.items.map((ligne) => (
                        <div
                          key={ligne.id}
                          className={`summary-item${
                            lignesStock.includes(ligne) ? " summary-item--stock" : ""
                          }`}
                        >
                          <span>
                            {ligne.quantity}× {ligne.productName}
                            {ligne.variantLabel ? ` (${ligne.variantLabel})` : ""}
                          </span>
                          <span>
                            {ligne.lineTotalXof === null
                              ? "Prix indisponible"
                              : formatXof(ligne.lineTotalXof)}
                          </span>
                          <Anomalies anomalies={ligne.anomalies} />
                          {refusStock && lignesStock.includes(ligne) && (
                            <AlerteStockLigne
                              ligne={ligne}
                              refus={refusStock}
                              lignesProduit={lignesStock}
                              occupe={ajustementEnCours}
                              onAjuster={ajuster}
                              onRetirer={retirer}
                            />
                          )}
                        </div>
                      ))}
                    </div>
                    <div className="summary-totals">
                      <div className="summary-row">
                        <span>Sous-total</span>
                        <span>{formatXof(panier.subtotalXof)}</span>
                      </div>
                      <div className="summary-row">
                        <span>Livraison</span>
                        <span>
                          {recap.data.deliveryFeeXof === null
                            ? "À confirmer par téléphone"
                            : recap.data.deliveryFeeXof === 0
                              ? "Gratuite"
                              : formatXof(recap.data.deliveryFeeXof)}
                        </span>
                      </div>
                      <div className="summary-row">
                        <b>Total</b>
                        <b>{formatXof(recap.data.totalXof)}</b>
                      </div>
                    </div>
                  </>
                )}

                {commande.isError && (
                  <div className="msg erreur" role="alert">
                    {messageRefusCommande(
                      codeErreur,
                      apiErrorDetails(commande.error),
                      apiErrorMessage(commande.error, "La commande n'a pas pu être enregistrée."),
                    )}
                    <Anomalies anomalies={anomaliesRefus} />
                  </div>
                )}

                <button
                  type="button"
                  className="btn btn-r btn-block"
                  disabled={!peutCommander}
                  onClick={commander}
                >
                  {commande.isPending ? "Enregistrement…" : "Confirmer la commande"}
                </button>
                <Link to="/cart" className="btn btn-o btn-block">
                  Modifier mon panier
                </Link>
              </div>
            </aside>
          </div>
        </div>
      </main>
    </>
  );
}
