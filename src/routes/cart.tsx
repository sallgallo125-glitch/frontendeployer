import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Header } from "@/components/layout/Header";
import { useCart } from "@/domains/cart/queries/useCart";
import { useUpdateCartItem } from "@/domains/cart/mutations/useUpdateCartItem";
import { useRemoveFromCart } from "@/domains/cart/mutations/useRemoveFromCart";
import { PriceDisplay } from "@/components/catalog/PriceDisplay";
import { getOrCreateCartId } from "@/domains/cart/utils/cartSession";
import { useValidateCheckout } from "@/domains/checkout/mutations/useValidateCheckout";
import { PaymentBrand } from "@/components/ui/payment-brand";
import { panierViaErp } from "@/lib/sources";
import type { CartAnomaly } from "@/types/cart";
import type { CheckoutValidationResult } from "@/types/checkout";
import type { ProductAvailability } from "@/types/catalog";
import type { CartItem } from "@/types/cart";
import { apiClient, type ApiResponse } from "@/lib/api-client";
import { AlerteStockLigne } from "@/domains/checkout/components/AlerteStockLigne";
import { verifierDisponibilitesPanier } from "@/domains/cart/utils/verifierDisponibilites";
import "@/components/cart/CartPage.css";

const formatXof = (montant: number) => `${new Intl.NumberFormat("fr-FR").format(montant)} FCFA`;

/** Anomalies de l'ERP : toutes affichées, chacune avec son message (contrat §7.2). */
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

export const Route = createFileRoute("/cart")({
  component: CartPage,
});

function CartPage() {
  const navigate = useNavigate();
  const cartId = getOrCreateCartId();
  const { data: cartData, isLoading, error } = useCart(cartId);
  const updateQuantity = useUpdateCartItem();
  const removeItem = useRemoveFromCart();
  const validateCheckout = useValidateCheckout();
  const [promoCode, setPromoCode] = useState("");
  const [promoResult, setPromoResult] = useState<CheckoutValidationResult | null>(null);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState("");
  const [disponibilites, setDisponibilites] = useState<ProductAvailability[] | null>(null);
  const [erreurDisponibilite, setErreurDisponibilite] = useState(false);
  const [commandeEnCours, setCommandeEnCours] = useState(false);
  const [messageRupturesRetirees, setMessageRupturesRetirees] = useState(false);

  const cart = cartData?.data;

  const cleLignes = useMemo(
    () => cart?.items.map((item) => `${item.productId}:${item.variantId ?? ""}:${item.quantity}`).join("|") ?? "",
    [cart?.items],
  );

  const verifierDisponibilites = async (lignes: CartItem[]) => {
    const resultat = await verifierDisponibilitesPanier(lignes, (body) =>
      apiClient.post<ApiResponse<ProductAvailability[]>>("/v1/products/availability", body),
    );
    if (resultat) {
      setErreurDisponibilite(false);
      setDisponibilites(resultat);
      return resultat;
    } else {
      setErreurDisponibilite(true);
      setDisponibilites(null);
      return null;
    }
  };

  useEffect(() => {
    if (cart?.items.length) void verifierDisponibilites(cart.items);
    else setDisponibilites(null);
    // La signature inclut quantité et variantes pour recontrôler après édition.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart?.id, cleLignes]);

  const disponibiliteDe = (item: CartItem) =>
    disponibilites?.find((disponibilite) =>
      disponibilite.productId === item.productId && disponibilite.variantId === (item.variantId ?? null),
    );
  const estEnRupture = (item: CartItem) => disponibiliteDe(item)?.availabilityState === "OUT_OF_STOCK";
  const peutContinuerAvecRupture = Boolean(
    cart?.items.some(estEnRupture) &&
    !cart.anomalies?.length &&
    cart.items.filter((item) => !estEnRupture(item)).every((item) => !item.anomalies?.length),
  );
  const sousTotalDisponible = cart?.items.reduce(
    (total, item) => total + (estEnRupture(item) ? 0 : item.lineTotalXof ?? 0), 0,
  ) ?? 0;

  const continuerVersCommande = async () => {
    if (!cart) return;
    setCommandeEnCours(true);
    setMessageRupturesRetirees(false);
    try {
      const resultat = await verifierDisponibilites(cart.items);
      // Une indisponibilité réseau reste neutre : l'ERP revérifie à la commande.
      if (resultat) {
        const lignesEnRupture = cart.items.filter((item) =>
          resultat.some((disponibilite) =>
            disponibilite.productId === item.productId &&
            disponibilite.variantId === (item.variantId ?? null) &&
            disponibilite.availabilityState === "OUT_OF_STOCK",
          ),
        );
        // Le tunnel revalide toutes les lignes. Retirer explicitement les ruptures
        // après le clic de poursuite permet de commander le reste du panier.
        for (const item of lignesEnRupture) await removeItem.mutateAsync(item.id);
        if (lignesEnRupture.length > 0) setMessageRupturesRetirees(true);
      }
      await navigate({ to: "/checkout" });
    } catch {
      // Le panier reste sur place si son retrait a échoué ; le message de la
      // mutation précise l'action à recommencer.
    } finally {
      setCommandeEnCours(false);
    }
  };

  const handleQuantityChange = (itemId: string, newQuantity: number) => {
    if (newQuantity < 1) return;
    updateQuantity.mutate({ itemId, quantity: newQuantity });
  };

  const handleRemoveItem = (itemId: string) => {
    removeItem.mutate(itemId);
  };

  const handleApplyPromo = () => {
    if (!promoCode.trim()) return;
    validateCheckout.mutate(
      {
        cartId,
        deliveryMethodCode: "STANDARD",
        zoneId: "dakar-centre",
        address: {
          line1: "",
          city: "Dakar",
          phone: "",
          firstName: "",
          lastName: "",
        },
        promoCode,
      },
      { onSuccess: (result) => setPromoResult(result) }
    );
  };

  if (isLoading) {
    return (
      <>
        <Header />
        <main className="page on">
          <div className="container">
            <div className="loading-state">Chargement du panier...</div>
          </div>
        </main>
      </>
    );
  }

  if (error) {
    return (
      <>
        <Header />
        <main className="page on">
          <div className="container">
            <div className="error-state">
              Erreur lors du chargement du panier
            </div>
          </div>
        </main>
      </>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <>
        <Header />
        <main className="page on">
          <div className="container">
            <div className="panier-vide">
              <span>🛒</span>
              <b>Votre panier est vide</b>
              <p>Ajoutez des produits pour commencer vos achats.</p>
              <Link to="/shop" className="btn btn-b">
                Découvrir nos produits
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
              <h1>Mon panier</h1>
              <p>
                {cart.itemCount} article{cart.itemCount > 1 ? "s" : ""} dans votre
                panier
              </p>
            </div>
          </div>

        <div className="panier-lay">
          <div>
            <Anomalies anomalies={cart.anomalies} />
            {cart.items.map((item) => {
              const disponibilite = disponibiliteDe(item);
              const motif = disponibilite?.availabilityState === "OUT_OF_STOCK"
                ? "RUPTURE"
                : disponibilite?.availabilityState === "UNKNOWN" || (disponibilite && !disponibilite.found)
                  ? "INCONNUE"
                  : disponibilite?.availableQuantity !== null && disponibilite?.availableQuantity !== undefined && disponibilite.availableQuantity < item.quantity
                    ? "QUANTITE_INSUFFISANTE"
                    : undefined;
              return (
              <div key={item.id} className={`panier-ligne${motif === "RUPTURE" ? " panier-ligne--rupture" : ""}`}>
                <div className="vig">
                  {item.imageUrl ? <img src={item.imageUrl} alt={item.productName} /> : <span aria-hidden="true">📦</span>}
                </div>
                <div>
                  <h4>
                    {item.productSlug ? (
                      <Link to="/products/$slug" params={{ slug: item.productSlug }}>
                        {item.productName}
                      </Link>
                    ) : (
                      item.productName
                    )}
                  </h4>
                  {item.variantLabel && <small>{item.variantLabel}</small>}
                  {item.selectedOptions && item.selectedOptions.length > 0 && (
                    <small>
                      {item.selectedOptions.map((option, index) => (
                        <span key={index}>
                          {option.groupName}: {option.label}
                          {index < (item.selectedOptions?.length || 0) - 1 && ", "}
                        </span>
                      ))}
                    </small>
                  )}
                  {item.addons && item.addons.length > 0 && (
                    <small>
                      {item.addons.map((addon, index) => (
                        <span key={index}>
                          +{addon.name}
                          {index < (item.addons?.length || 0) - 1 && ", "}
                        </span>
                      ))}
                    </small>
                  )}
                  {item.servicePlan && (
                    <small>
                      +{item.servicePlan.name}
                    </small>
                  )}
                  <div className="qte">
                    <button
                      onClick={() =>
                        handleQuantityChange(item.id, item.quantity - 1)
                      }
                      disabled={item.quantity <= 1}
                    >
                      −
                    </button>
                    <span>{item.quantity}</span>
                    <button
                      onClick={() =>
                        handleQuantityChange(item.id, item.quantity + 1)
                      }
                    >
                      +
                    </button>
                  </div>
                  <button
                    onClick={() => handleRemoveItem(item.id)}
                    className="btn-retirer"
                  >
                    Retirer
                  </button>
                  <Anomalies anomalies={item.anomalies} />
                  {motif && (
                    <AlerteStockLigne
                      ligne={item}
                      refus={{
                        articleId: item.productId,
                        productId: item.productId,
                        variantId: item.variantId ?? null,
                        requestedQuantity: item.quantity,
                        availableQuantity: disponibilite?.availableQuantity ?? null,
                      }}
                      motif={motif}
                      lignesProduit={cart.items.filter((ligne) => ligne.productId === item.productId)}
                      occupe={updateQuantity.isPending || removeItem.isPending}
                      onAjuster={(ligne, quantity) => handleQuantityChange(ligne.id, quantity)}
                      onRetirer={(ligne) => handleRemoveItem(ligne.id)}
                    />
                  )}
                </div>
                <div>
                  <span className="prix">
                    {estEnRupture(item)
                      ? "Exclu du total"
                      : item.lineTotalXof === null ? "Prix indisponible" : formatXof(item.lineTotalXof)}
                  </span>
                </div>
              </div>
              );
            })}
          </div>

          <div className="recap">
            <h3>Récapitulatif</h3>
            <div className="recap-ligne">
              <span>Sous-total</span>
              <span>{formatXof(sousTotalDisponible)}</span>
            </div>
            <div className="recap-ligne">
              <span>Livraison</span>
              <span>Calculée à l'étape suivante</span>
            </div>
            <div className="recap-total">
              <span>Total estimé</span>
              <span className="prix">
                {new Intl.NumberFormat("fr-FR").format(
                  sousTotalDisponible - (promoResult?.promoDiscountXof ?? 0)
                )} FCFA
              </span>
            </div>
            {/* Codes promo : hors v1 côté ERP. */}
            {!panierViaErp && (
              <>
            <div className="promo-champ">
              <input
                type="text"
                value={promoCode}
                onChange={(event) => setPromoCode(event.target.value)}
                placeholder="Code promo"
              />
              <button
                className="btn btn-sm"
                onClick={handleApplyPromo}
                disabled={validateCheckout.isPending || !promoCode.trim()}
              >
                {validateCheckout.isPending ? "Vérification..." : "Appliquer"}
              </button>
            </div>
            {promoResult?.promoStatus === "APPLIED" && (
              <p className="promo-success">
                Code appliqué : -{new Intl.NumberFormat("fr-FR").format(promoResult.promoDiscountXof)} FCFA
              </p>
            )}
            {promoResult?.promoStatus === "INVALID_OR_EXPIRED" && (
              <p className="promo-error">Ce code promo est invalide ou expiré.</p>
            )}
              </>
            )}

            {/* Panier de l'ERP : le paiement se choisit une seule fois, au tunnel de commande
                (les moyens possibles dépendent de la livraison). */}
            {!panierViaErp && (
              <div className="paiement-section">
                <h4>Méthode de paiement</h4>
                <div className="paiement-options">
                  <button 
                    className={`paiement-option ${selectedPaymentMethod === 'wave' ? 'active' : ''}`}
                    onClick={() => setSelectedPaymentMethod('wave')}
                  >
                    <div className="paiement-icon">
                      <PaymentBrand name="wave" />
                    </div>
                    <span>Wave</span>
                  </button>
                  <button 
                    className={`paiement-option ${selectedPaymentMethod === 'orange-money' ? 'active' : ''}`}
                    onClick={() => setSelectedPaymentMethod('orange-money')}
                  >
                    <div className="paiement-icon">
                      <PaymentBrand name="orange" />
                    </div>
                    <span>Orange Money</span>
                  </button>
                  <button 
                    className={`paiement-option ${selectedPaymentMethod === 'card' ? 'active' : ''}`}
                    onClick={() => setSelectedPaymentMethod('card')}
                  >
                    <div className="paiement-icon">
                      <PaymentBrand name="visa" />
                    </div>
                    <span>Carte bancaire</span>
                  </button>
                  <button 
                    className={`paiement-option ${selectedPaymentMethod === 'cash' ? 'active' : ''}`}
                    onClick={() => setSelectedPaymentMethod('cash')}
                  >
                    <div className="paiement-icon">
                      <PaymentBrand name="cash" />
                    </div>
                    <span>Espèces</span>
                  </button>
                  <button 
                    className={`paiement-option ${selectedPaymentMethod === 'cheque' ? 'active' : ''}`}
                    onClick={() => setSelectedPaymentMethod('cheque')}
                  >
                    <div className="paiement-icon">📝</div>
                    <span>Chèque</span>
                  </button>
                  <button 
                    className={`paiement-option ${selectedPaymentMethod === 'virement' ? 'active' : ''}`}
                    onClick={() => setSelectedPaymentMethod('virement')}
                  >
                    <div className="paiement-icon">🏦</div>
                    <span>Virement</span>
                  </button>
                  <button 
                    className={`paiement-option ${selectedPaymentMethod === 'gift-card' ? 'active' : ''}`}
                    onClick={() => setSelectedPaymentMethod('gift-card')}
                  >
                    <div className="paiement-icon">🎁</div>
                    <span>Carte cadeau LO</span>
                  </button>
                  <button 
                    className={`paiement-option ${selectedPaymentMethod === 'loyalty-bonus' ? 'active' : ''}`}
                    onClick={() => setSelectedPaymentMethod('loyalty-bonus')}
                  >
                    <div className="paiement-icon">⭐</div>
                    <span>Bon d'achat LO+</span>
                  </button>
                </div>
              </div>
            )}
            
            {messageRupturesRetirees && <p className="panier-disponibilite-neutre" role="status">Les articles en rupture ont été retirés ; vous pouvez commander les autres articles.</p>}
            {erreurDisponibilite && <p className="panier-disponibilite-neutre" role="status">Disponibilité momentanément indisponible. Vous pouvez continuer ; le stock sera revérifié à la commande.</p>}
            {cart.valid === false && !peutContinuerAvecRupture ? (
              <p className="panier-blocage" role="status">
                Corrigez les points signalés dans votre panier pour continuer.
              </p>
            ) : (
              <button type="button" onClick={() => void continuerVersCommande()} className="btn btn-r" disabled={commandeEnCours || removeItem.isPending}>
                {commandeEnCours ? "Vérification..." : "Continuer vers le paiement"}
              </button>
            )}
            <Link to="/shop" className="btn btn-o">
              Continuer mes achats
            </Link>
            <div>
              <p>
                {panierViaErp
                  ? "💳 Paiement sécurisé avec Wave ou Orange Money, ou à la livraison"
                  : "💳 Paiement sécurisé avec Wave, Orange Money, carte bancaire ou espèces"}
              </p>
              <p>🚚 Livraison 24h à Dakar, 48-72h en régions</p>
            </div>
          </div>
        </div>
      </div>
    </main>
    </>
  );
}
