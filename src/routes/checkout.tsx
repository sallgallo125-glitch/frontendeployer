import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { Header } from "@/components/layout/Header";
import { useCart } from "@/domains/cart/queries/useCart";
import { useValidateCheckout } from "@/domains/checkout/mutations/useValidateCheckout";
import { useCreateOrder } from "@/domains/checkout/mutations/useCreateOrder";
import { useDeliveryQuote } from "@/domains/delivery/queries/useDeliveryQuote";
import { useDeliveryMethods } from "@/domains/delivery/queries/useDeliveryMethods";
import { useDeliveryZones } from "@/domains/delivery/queries/useDeliveryZones";
import { PriceDisplay } from "@/components/catalog/PriceDisplay";
import { clearCartId, getOrCreateCartId } from "@/domains/cart/utils/cartSession";
import {
  calculateCheckoutTotals,
  type DeliveryMethodCode,
} from "@/domains/checkout/utils/checkoutTotals";
import type {
  CheckoutGiftCardInput,
  CheckoutValidateInput,
  CheckoutValidationResult,
  Order,
  PaymentMethodCode,
} from "@/types/checkout";
import { checkoutDeliverySchema } from "@/domains/checkout/schemas/checkoutSchema";
import { CheckoutLoPlusPayment } from "@/components/checkout/CheckoutLoPlusPayment";
import { apiErrorMessage } from "@/lib/api-client";
import { commandesViaErp } from "@/lib/sources";
import { CheckoutErp } from "@/domains/checkout/components/CheckoutErp";
import "@/components/checkout/CheckoutPage.css";

// Avec l'ERP (compte et panier du BFF), tunnel dédié ; sinon, parcours des mocks.
export const Route = createFileRoute("/checkout")({
  component: commandesViaErp ? CheckoutErp : CheckoutPage,
});

const fcfaNumber = (n: number) => new Intl.NumberFormat("fr-FR").format(n);

function CheckoutPage() {
  const navigate = useNavigate();
  const cartId = getOrCreateCartId();
  const { data: cartData } = useCart(cartId);
  const { data: deliveryMethodsData } = useDeliveryMethods();
  const { data: deliveryZonesData } = useDeliveryZones();
  const validateCheckout = useValidateCheckout();
  const createOrder = useCreateOrder();

  const [currentStep, setCurrentStep] = useState(1);
  const [selectedDeliveryMethod, setSelectedDeliveryMethod] =
    useState<DeliveryMethodCode>("STANDARD");
  const [selectedZone, setSelectedZone] = useState("zone-dakar-centre");
  const [address, setAddress] = useState({
    line1: "",
    city: "Dakar",
    phone: "",
    firstName: "",
    lastName: "",
  });
  const [promoCode, setPromoCode] = useState("");
  const [selectedPayment, setSelectedPayment] = useState<PaymentMethodCode>(
    "CASH_ON_DELIVERY"
  );
  const [deliveryFee, setDeliveryFee] = useState(2500);
  const [checkoutValidation, setCheckoutValidation] =
    useState<CheckoutValidationResult | null>(null);
  const deliveryMethods = deliveryMethodsData?.data ?? [];
  const deliveryZones = deliveryZonesData?.data ?? [];
  const [order, setOrder] = useState<Order | null>(null);
  const [formError, setFormError] = useState("");
  const [orderError, setOrderError] = useState("");
  // Paiement LO+ : ce que le client a demandé ; les montants viennent du serveur.
  const [pointsToUse, setPointsToUse] = useState(0);
  const [giftCardInput, setGiftCardInput] = useState<CheckoutGiftCardInput | null>(null);
  const { data: deliveryQuoteData } = useDeliveryQuote({
    cartId,
    methodId: selectedDeliveryMethod,
    zoneId: selectedZone,
  });

  const cart = cartData?.data;

  useEffect(() => {
    setCheckoutValidation(null);
    setDeliveryFee(
      deliveryQuoteData?.data?.feeXof ??
        calculateCheckoutTotals(0, selectedDeliveryMethod, selectedZone).deliveryFeeXof
    );
  }, [deliveryQuoteData, selectedDeliveryMethod, selectedZone]);

  const handleValidateCheckout = () => {
    const validation = checkoutDeliverySchema.safeParse({
      address,
      zoneId: selectedZone,
    });

    if (!validation.success) {
      setFormError(validation.error.issues[0]?.message ?? "Vérifiez les informations saisies.");
      return;
    }

    setFormError("");
    runValidation({})
      .then(() => setCurrentStep(3))
      .catch((error: unknown) =>
        setFormError(apiErrorMessage(error, "Validation impossible."))
      );
  };

  /**
   * Revalide la commande côté serveur avec les points et la carte cadeau
   * demandés. Une carte autorisée n'est plus renvoyée qu'avec son
   * `authorizationId` : l'identité du porteur ne circule qu'une fois.
   */
  const runValidation = async (next: {
    pointsToUse?: number;
    giftCard?: CheckoutGiftCardInput | null;
  }) => {
    const points = next.pointsToUse ?? pointsToUse;
    const giftCard = next.giftCard === undefined ? giftCardInput : next.giftCard;
    const input: CheckoutValidateInput = {
      cartId,
      deliveryMethodCode: selectedDeliveryMethod,
      zoneId: selectedZone,
      address,
      promoCode,
      ...(points > 0 ? { pointsToUse: points } : {}),
      ...(giftCard ? { giftCard } : {}),
    };
    const data = await validateCheckout.mutateAsync(input);
    setCheckoutValidation(data);
    setDeliveryFee(data.deliveryFeeXof);
    setPointsToUse(data.loyalty.pointsApplied);
    const quote = data.giftCard;
    setGiftCardInput(
      !quote || quote.status === "REJECTED"
        ? null
        : quote.status === "AUTHORIZED" && quote.authorizationId
          ? { code: quote.code, authorizationId: quote.authorizationId }
          : { code: quote.code }
    );
    return data;
  };

  const handleCreateOrder = () => {
    const authorizationId =
      checkoutValidation?.giftCard?.status === "AUTHORIZED"
        ? checkoutValidation.giftCard.authorizationId
        : null;
    setOrderError("");
    createOrder.mutate(
      {
        cartId,
        deliveryMethodCode: selectedDeliveryMethod,
        zoneId: selectedZone,
        address,
        paymentMethod: selectedPayment,
        promoCode,
        ...(pointsToUse > 0 ? { pointsToUse } : {}),
        ...(authorizationId ? { giftCardAuthorizationId: authorizationId } : {}),
      },
      {
        onSuccess: (data) => {
          setOrder(data);
          clearCartId();
          setCurrentStep(4);
        },
        onError: (error) =>
          setOrderError(apiErrorMessage(error, "La commande n'a pas pu être enregistrée.")),
      }
    );
  };

  // Passer commande vide le panier. Sans cette exception, le client perdrait
  // la confirmation et son numéro de commande au profit du panier vide.
  if (!order && (!cart || cart.items.length === 0)) {
    return (
      <>
        <Header />
        <main className="page on">
          <div className="container">
            <div className="empty-cart">
              <h1>Votre panier est vide</h1>
              <Link to="/shop" className="btn btn-r">
                Retour à la boutique
              </Link>
            </div>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <Header />
      <main className="page on">
        <div className="container">
          <div className="sec-tete">
            <div>
              <h1>Finaliser ma commande</h1>
              <p>Completez les informations pour finaliser votre commande</p>
            </div>
          </div>

        <div className="checkout-progress">
          <div className={`step ${currentStep >= 1 ? "active" : ""}`}>
            <span className="step-number">1</span>
            <span className="step-label">Panier</span>
          </div>
          <div className={`step ${currentStep >= 2 ? "active" : ""}`}>
            <span className="step-number">2</span>
            <span className="step-label">Livraison</span>
          </div>
          <div className={`step ${currentStep >= 3 ? "active" : ""}`}>
            <span className="step-number">3</span>
            <span className="step-label">Paiement</span>
          </div>
          <div className={`step ${currentStep >= 4 ? "active" : ""}`}>
            <span className="step-number">4</span>
            <span className="step-label">Confirmation</span>
          </div>
        </div>

        <div className="checkout-layout">
          <div className="checkout-main">
            {currentStep === 1 && (
              <div className="checkout-step">
                <h2>Étape 1 : Récapitulatif de votre commande</h2>
                <div className="cart-summary-checkout">
                  {cart?.items.map((item) => (
                    <div key={item.id} className="cart-item-checkout">
                      <div className="item-image">
                        <img src={item.imageUrl} alt={item.productName} />
                      </div>
                      <div className="item-details">
                        <h4>{item.productName}</h4>
                        <p>Quantité : {item.quantity}</p>
                        {item.unitPriceXof !== null && (
                          <PriceDisplay salePriceXof={item.unitPriceXof} />
                        )}
                      </div>
                      <div className="item-total">
                        {item.lineTotalXof === null ? (
                          "Prix indisponible"
                        ) : (
                          <PriceDisplay salePriceXof={item.lineTotalXof} />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="checkout-actions">
                  <Link to="/cart" className="btn btn-o">
                    ← Retour au panier
                  </Link>
                  <button
                    onClick={() => setCurrentStep(2)}
                    className="btn btn-r"
                  >
                    Continuer →
                  </button>
                </div>
              </div>
            )}

            {currentStep === 2 && (
              <div className="checkout-step">
                <h2>Étape 2 : Informations de livraison</h2>
                
                <div className="livr-lay">
                  {/* Carte interactive des showrooms */}
                  <div className="mapbox">
                    <div className="mapbox-tete">
                      <h3>📍 Nos showrooms au Sénégal</h3>
                      <small>Cliquez sur un point pour voir les détails</small>
                    </div>
                    <div className="carte-visu">
                      <div className="zone24">
                        <span>Zone 24h</span>
                      </div>
                      {/* Siège social - Médina */}
                      <div className="pin siege" style={{ top: "45%", left: "40%" }}>
                        <div className="dot"></div>
                        <em>Siège</em>
                      </div>
                      {/* Showroom Sandaga */}
                      <div className="pin bout" style={{ top: "55%", left: "60%" }}>
                        <div className="dot"></div>
                        <em>Sandaga</em>
                      </div>
                    </div>
                    <div className="legende">
                      <span><i className="r"></i> Siège social</span>
                      <span><i className="b"></i> Showrooms</span>
                      <span><i className="z"></i> Zone 24h livraison</span>
                    </div>
                    <div className="boutique-fiche">
                      <span className="bic">🏢</span>
                      <span>
                        <b>Showroom Médina</b>
                        <small>Face marché Médina, Dakar · +221 77 998 04 04</small>
                        <span className="ouvert">🟢 Ouvert 9h-19h</span>
                      </span>
                    </div>
                    <div className="boutique-fiche">
                      <span className="bic">🏪</span>
                      <span>
                        <b>Showroom Sandaga</b>
                        <small>Avenue Léopold Sédar Senghor, Dakar · +221 77 662 11 11</small>
                        <span className="ouvert">🟢 Ouvert 9h-19h</span>
                      </span>
                    </div>
                  </div>

                  {/* Calculateur de livraison */}
                  <div className="calcbox">
                    <h3>🚚 Calculateur de livraison</h3>
                    <p className="st">Sélectionnez votre zone et le mode de livraison pour connaître les frais.</p>
                    
                    <div className="form-section">
                      <h3>Coordonnées</h3>
                      <div className="form-grid">
                        <div className="form-group">
                          <label htmlFor="checkout-prenom">Prénom *</label>
                          <input
                            id="checkout-prenom"
                            type="text"
                            value={address.firstName}
                            onChange={(e) =>
                              setAddress({ ...address, firstName: e.target.value })
                            }
                            required
                          />
                        </div>
                        <div className="form-group">
                          <label htmlFor="checkout-nom">Nom *</label>
                          <input
                            id="checkout-nom"
                            type="text"
                            value={address.lastName}
                            onChange={(e) =>
                              setAddress({ ...address, lastName: e.target.value })
                            }
                            required
                          />
                        </div>
                        <div className="form-group">
                          <label htmlFor="checkout-telephone">Téléphone *</label>
                          <input
                            id="checkout-telephone"
                            type="tel"
                            value={address.phone}
                            onChange={(e) =>
                              setAddress({ ...address, phone: e.target.value })
                            }
                            required
                          />
                        </div>
                      </div>
                    </div>

                    <div className="form-section">
                      <h3>Adresse de livraison</h3>
                      <div className="form-group">
                        <label htmlFor="checkout-adresse">Adresse *</label>
                        <input
                          id="checkout-adresse"
                          type="text"
                          value={address.line1}
                          onChange={(e) =>
                            setAddress({ ...address, line1: e.target.value })
                          }
                          placeholder="Numéro, rue, quartier..."
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label htmlFor="checkout-ville">Ville *</label>
                        <input
                          id="checkout-ville"
                          type="text"
                          value={address.city}
                          onChange={(e) =>
                            setAddress({ ...address, city: e.target.value })
                          }
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label htmlFor="checkout-zone">Zone de livraison *</label>
                        <select
                          id="checkout-zone"
                          value={selectedZone}
                          onChange={(e) => setSelectedZone(e.target.value)}
                          required
                        >
                          <option value="">Sélectionnez une zone</option>
                          <option value="dakar-centre">Dakar Centre</option>
                          <option value="dakar-banlieue">Dakar Banlieue</option>
                          <option value="rufisque">Rufisque</option>
                          <option value="thies">Thiès</option>
                          <option value="regions">Régions</option>
                        </select>
                      </div>
                    </div>

                    <div className="form-section">
                      <h3>Mode de livraison</h3>
                      <div className="modes">
                        <label className={`mode ${selectedDeliveryMethod === "STANDARD" ? "on" : ""}`}>
                          <input
                            type="radio"
                            name="deliveryMethod"
                            value="STANDARD"
                            checked={selectedDeliveryMethod === "STANDARD"}
                            onChange={(e) =>
                              setSelectedDeliveryMethod(e.target.value as DeliveryMethodCode)
                            }
                          />
                          <span className="mem">🚚</span>
                          <b>Standard</b>
                          <small>24-48h</small>
                        </label>
                        <label className={`mode ${selectedDeliveryMethod === "EXPRESS" ? "on" : ""}`}>
                          <input
                            type="radio"
                            name="deliveryMethod"
                            value="EXPRESS"
                            checked={selectedDeliveryMethod === "EXPRESS"}
                            onChange={(e) =>
                              setSelectedDeliveryMethod(e.target.value as DeliveryMethodCode)
                            }
                          />
                          <span className="mem">⚡</span>
                          <b>Express</b>
                          <small>Le jour même</small>
                        </label>
                        <label className={`mode ${selectedDeliveryMethod === "PICKUP" ? "on" : ""}`}>
                          <input
                            type="radio"
                            name="deliveryMethod"
                            value="PICKUP"
                            checked={selectedDeliveryMethod === "PICKUP"}
                            onChange={(e) =>
                              setSelectedDeliveryMethod(e.target.value as DeliveryMethodCode)
                            }
                          />
                          <span className="mem">🏪</span>
                          <b>Retrait</b>
                          <small>Gratuit</small>
                        </label>
                      </div>
                    </div>

                    <div className="calc-recap">
                      <div className="cl">
                        <span>Sous-total commande</span>
                        <b>{new Intl.NumberFormat("fr-FR").format(cart?.subtotalXof || 0)} FCFA</b>
                      </div>
                      <div className="cl">
                        <span>Frais de livraison</span>
                        <b>{deliveryFee === 0 ? "Gratuit" : `${new Intl.NumberFormat("fr-FR").format(deliveryFee)} FCFA`}</b>
                      </div>
                      <div className="ctotal">
                        <span>Total estimé</span>
                        <span className="prix">{new Intl.NumberFormat("fr-FR").format((cart?.subtotalXof || 0) + deliveryFee)} FCFA</span>
                      </div>
                    </div>
                    
                    {/* Les points gagnés et le paiement en points sont calculés par
                        le serveur et affichés à l'étape 3, jamais estimés ici. */}
                    <div className="calc-pts">
                      <span>🎁 Vos points LO+ et le paiement en points</span>
                      <span>→ calculés à l'étape suivante</span>
                    </div>
                  </div>
                </div>

                <div className="checkout-actions">
                  {formError && <p className="error-state">{formError}</p>}
                  <button
                    onClick={() => setCurrentStep(1)}
                    className="btn btn-o"
                  >
                    ← Retour
                  </button>
                  <button
                    onClick={handleValidateCheckout}
                    disabled={validateCheckout.isPending}
                    className="btn btn-r"
                  >
                    {validateCheckout.isPending
                      ? "Validation..."
                      : "Continuer →"}
                  </button>
                </div>
              </div>
            )}

            {currentStep === 3 && (
              <div className="checkout-step">
                <h2>Étape 3 : Paiement</h2>
                <div className="payment-section">
                  <h3>Code promo</h3>
                  <div className="promo-input">
                    <input
                      type="text"
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value)}
                      placeholder="Entrez votre code promo"
                    />
                    <button onClick={handleValidateCheckout} className="btn btn-sm">
                      Appliquer
                    </button>
                  </div>
                </div>

                {checkoutValidation && (
                  <CheckoutLoPlusPayment
                    validation={checkoutValidation}
                    pending={validateCheckout.isPending}
                    onPoints={(points) => runValidation({ pointsToUse: points })}
                    onGiftCard={(giftCard) => runValidation({ giftCard })}
                  />
                )}

                <div className="payment-section">
                  <h3>Mode de paiement</h3>
                  <div className="payment-methods">
                    <label
                      className={`payment-option ${
                        selectedPayment === "CASH_ON_DELIVERY" ? "selected" : ""
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="CASH_ON_DELIVERY"
                        checked={selectedPayment === "CASH_ON_DELIVERY"}
                        onChange={(e) =>
                          setSelectedPayment(e.target.value as PaymentMethodCode)
                        }
                      />
                      <div className="payment-info">
                        <span className="payment-icon">💵</span>
                        <div>
                          <span className="payment-name">Paiement à la livraison</span>
                          <span className="payment-desc">
                            Espèces au retrait ou à la livraison
                          </span>
                        </div>
                      </div>
                    </label>
                    <label className="payment-option disabled">
                      <input type="radio" name="paymentMethod" disabled />
                      <div className="payment-info">
                        <span className="payment-icon">🌊</span>
                        <div>
                          <span className="payment-name">Wave</span>
                          <span className="payment-desc">
                            Disponible au lancement
                          </span>
                        </div>
                      </div>
                    </label>
                    <label className="payment-option disabled">
                      <input type="radio" name="paymentMethod" disabled />
                      <div className="payment-info">
                        <span className="payment-icon">🟠</span>
                        <div>
                          <span className="payment-name">Orange Money</span>
                          <span className="payment-desc">
                            Disponible au lancement
                          </span>
                        </div>
                      </div>
                    </label>
                    <label className="payment-option disabled">
                      <input type="radio" name="paymentMethod" disabled />
                      <div className="payment-info">
                        <span className="payment-icon">💳</span>
                        <div>
                          <span className="payment-name">Carte bancaire</span>
                          <span className="payment-desc">
                            Disponible au lancement
                          </span>
                        </div>
                      </div>
                    </label>
                  </div>
                </div>

                <div className="checkout-actions">
                  {orderError && (
                    <p className="error-state" role="alert">
                      {orderError}
                    </p>
                  )}
                  <button
                    onClick={() => setCurrentStep(2)}
                    className="btn btn-o"
                  >
                    ← Retour
                  </button>
                  <button
                    onClick={handleCreateOrder}
                    disabled={createOrder.isPending}
                    className="btn btn-r"
                  >
                    {createOrder.isPending
                      ? "Traitement..."
                      : "Confirmer la commande"}
                  </button>
                </div>
              </div>
            )}

            {currentStep === 4 && (
              <div className="checkout-step">
                <h2>Étape 4 : Confirmation</h2>
                <div className="confirmation-message">
                  <div className="success-icon">✅</div>
                  <h3>Commande confirmée !</h3>
                  <p>
                    Votre commande a été enregistrée avec succès. Vous recevrez
                    une confirmation par email et SMS.
                  </p>
                </div>

                <div className="order-details">
                  <h4>Détails de la commande</h4>
                  <div className="detail-row">
                    <span>Numéro de commande :</span>
                      <strong>{order?.orderNumber ?? "Commande en cours de traitement"}</strong>
                  </div>
                  <div className="detail-row">
                    <span>Mode de livraison :</span>
                    <strong>
                      {selectedDeliveryMethod === 'STANDARD' && 'Livraison standard (24-48h)'}
                      {selectedDeliveryMethod === 'EXPRESS' && 'Livraison express (le jour même)'}
                      {selectedDeliveryMethod === 'PICKUP' && 'Retrait en showroom'}
                    </strong>
                  </div>
                  <div className="detail-row">
                    <span>Adresse de livraison :</span>
                    <strong>
                      {address.firstName} {address.lastName}<br />
                      {address.line1}, {address.city}<br />
                      {address.phone}
                    </strong>
                  </div>
                  <div className="detail-row">
                    <span>Mode de paiement :</span>
                    <strong>
                      {order && order.amountToPayXof === 0
                        ? 'Réglée en points LO+ et carte cadeau'
                        : selectedPayment === 'CASH_ON_DELIVERY' && 'Paiement à la livraison'}
                    </strong>
                  </div>
                  {order && order.pointsUsed > 0 && (
                    <div className="detail-row">
                      <span>Payé en points LO+ :</span>
                      <strong>
                        {fcfaNumber(order.pointsUsed)} pts (− {fcfaNumber(order.pointsDiscountXof)} FCFA)
                      </strong>
                    </div>
                  )}
                  {order?.giftCardCode && (
                    <div className="detail-row">
                      <span>Carte cadeau {order.giftCardCode} :</span>
                      <strong>− {fcfaNumber(order.giftCardAppliedXof)} FCFA</strong>
                    </div>
                  )}
                  {order && (order.pointsUsed > 0 || order.giftCardCode) && (
                    <div className="detail-row">
                      <span>Reste à payer à la livraison :</span>
                      <strong>{fcfaNumber(order.amountToPayXof)} FCFA</strong>
                    </div>
                  )}
                  {order && order.pointsToEarn > 0 && (
                    <div className="detail-row">
                      <span>Points LO+ à venir :</span>
                      <strong>
                        {fcfaNumber(order.pointsToEarn)} pts, crédités après le délai de rétractation
                      </strong>
                    </div>
                  )}
                </div>

                <div className="checkout-actions">
                  <Link to="/" className="btn btn-r">
                    Retour à l'accueil
                  </Link>
                  <Link to="/shop" className="btn btn-o">
                    Continuer mes achats
                  </Link>
                </div>
              </div>
            )}
          </div>

          {currentStep !== 4 && (
          <div className="checkout-sidebar">
            <div className="order-summary">
              <h3>Récapitulatif de commande</h3>
              <div className="summary-items">
                {cart?.items.map((item) => (
                  <div key={item.id} className="summary-item">
                    <span>
                      {item.productName} x{item.quantity}
                    </span>
                    <span>
                      {item.lineTotalXof === null
                        ? "Prix indisponible"
                        : `${new Intl.NumberFormat("fr-FR").format(item.lineTotalXof)} FCFA`}
                    </span>
                  </div>
                ))}
              </div>
              <div className="summary-totals">
                <div className="summary-row">
                  <span>Sous-total</span>
                  <span>
                    {new Intl.NumberFormat("fr-FR").format(cart?.subtotalXof ?? 0)} FCFA
                  </span>
                </div>
                <div className="summary-row">
                  <span>Livraison</span>
                  <span>
                    {deliveryFee === 0
                      ? "Gratuite"
                      : `${new Intl.NumberFormat("fr-FR").format(deliveryFee)} FCFA`}
                  </span>
                </div>
                <div className="summary-row discount">
                  <span>Remise promo</span>
                  <span>
                    - {new Intl.NumberFormat("fr-FR").format(checkoutValidation?.promoDiscountXof ?? 0)} FCFA
                  </span>
                </div>
                <div className="summary-row total">
                  <span>Total</span>
                  <span>
                    {new Intl.NumberFormat("fr-FR").format(
                      checkoutValidation?.totalXof ?? (cart?.subtotalXof ?? 0) + deliveryFee
                    )}{" "}
                    FCFA
                  </span>
                </div>
                {checkoutValidation && checkoutValidation.loyalty.pointsApplied > 0 && (
                  <div className="summary-row discount">
                    <span>Points LO+ ({fcfaNumber(checkoutValidation.loyalty.pointsApplied)} pts)</span>
                    <span>- {fcfaNumber(checkoutValidation.loyalty.pointsDiscountXof)} FCFA</span>
                  </div>
                )}
                {checkoutValidation && checkoutValidation.giftCardAppliedXof > 0 && (
                  <div className="summary-row discount">
                    <span>Carte cadeau</span>
                    <span>- {fcfaNumber(checkoutValidation.giftCardAppliedXof)} FCFA</span>
                  </div>
                )}
                {checkoutValidation &&
                  (checkoutValidation.loyalty.pointsApplied > 0 ||
                    checkoutValidation.giftCardAppliedXof > 0) && (
                    <div className="summary-row to-pay">
                      <span>Reste à payer</span>
                      <span>{fcfaNumber(checkoutValidation.amountToPayXof)} FCFA</span>
                    </div>
                  )}
                {checkoutValidation && checkoutValidation.loyalty.pointsToEarn > 0 && (
                  <p className="summary-points">
                    🎁 Cette commande vous rapportera {fcfaNumber(checkoutValidation.loyalty.pointsToEarn)} points LO+
                  </p>
                )}
              </div>
            </div>
          </div>
          )}
        </div>
      </div>
    </main>
    </>
  );
}
