import { CircleNotch, ShoppingCart, SlidersHorizontal } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { EquivalentDevise } from "@/components/catalog/EquivalentDevise";
import { libelleFinPromotion } from "@/domains/catalog/utils/promotion";
import type { AvailabilityDetail, PricePromotion, StockStatus } from "@/types/catalog";
import { BadgeDisponibiliteProduit } from "./BadgeDisponibiliteProduit";
import { ImageProduitCatalogue } from "./ImageProduitCatalogue";
import { obtenirBadgeDisponibiliteProduit } from "./disponibilite-produit";

/**
 * Carte produit commune à la boutique et à l'accueil (style :
 * `lo/composants/carte-produit.css`). Ne connaît que ce qu'elle affiche :
 * les pages gardent la main sur les favoris et l'ajout au panier.
 */
export interface ProduitCarte {
  id: string | number;
  slug: string;
  name: string;
  brand: { name: string };
  primaryImageUrl: string;
  /** Seconde vue (dos, détail) : fondu croisé au survol. Absente : micro-zoom seul. */
  secondaryImageUrl?: string;
  salePriceXof: number;
  compareAtPriceXof?: number | null;
  /** Remise envoyée par l'ERP : le site ne la calcule jamais. */
  discountPercent?: number;
  promotion?: PricePromotion | null;
  ratingCount: number;
  ratingAverage?: number;
  /** Produit à variantes : « Choisir » ouvre la fiche au lieu d'ajouter directement. */
  hasVariants?: boolean;
  stockStatus?: StockStatus;
  availability?: AvailabilityDetail;
}

interface CarteProduitProps {
  produit: ProduitCarte;
  favori: boolean;
  enAjout: boolean;
  ajoutDesactive?: boolean;
  /** Page d'une marque : la pastille de marque répéterait le titre de la page sur chaque carte. */
  masquerMarque?: boolean;
  onFavori: () => void;
  onAjouter: () => void;
}

const formatPrix = (montant: number) => `${new Intl.NumberFormat("fr-FR").format(montant).replace(/ /g, " ")} FCFA`;

export function CarteProduit({
  produit,
  favori,
  enAjout,
  ajoutDesactive = false,
  masquerMarque = false,
  onFavori,
  onAjouter,
}: CarteProduitProps) {
  const prixBarre =
    produit.compareAtPriceXof && produit.compareAtPriceXof > produit.salePriceXof ? produit.compareAtPriceXof : null;
  const finPromotion = prixBarre !== null ? libelleFinPromotion(produit.promotion) : null;
  const badgeDisponibilite = obtenirBadgeDisponibiliteProduit(produit.stockStatus, produit.availability);
  // Sans note moyenne (données de démonstration), 5 étoiles quand il y a des avis.
  const etoiles = Math.round(produit.ratingAverage ?? 5);

  return (
    <article className="br-carte">
      <div className="br-image">
        <Link to="/products/$slug" params={{ slug: produit.slug }} aria-label={produit.name}>
          <ImageProduitCatalogue
            imagePrincipaleUrl={produit.primaryImageUrl}
            imageSecondaireUrl={produit.secondaryImageUrl}
            alt={produit.name}
          />
        </Link>
        <BadgeDisponibiliteProduit badge={badgeDisponibilite} />
        <button
          type="button"
          className={`br-favori${favori ? " actif" : ""}`}
          aria-label={favori ? "Retirer des favoris" : "Ajouter aux favoris"}
          onClick={onFavori}
        >
          {favori ? "♥" : "♡"}
        </button>
        {prixBarre !== null && produit.discountPercent !== undefined && produit.discountPercent > 0 && (
          <span className="br-remise">-{produit.discountPercent} %</span>
        )}
      </div>
      <div className="br-corps">
        {!masquerMarque && <span className="br-marque">{produit.brand.name}</span>}
        <Link to="/products/$slug" params={{ slug: produit.slug }} className="br-nom">
          {produit.name}
        </Link>
        <div className="br-avis">
          {produit.ratingCount > 0 ? (
            <>
              <span className="etoiles">{"★".repeat(etoiles)}</span>
              <span>({produit.ratingCount})</span>
            </>
          ) : (
            <span>Aucun avis</span>
          )}
        </div>
        <div className="br-pied">
          <div className="br-prix">
            <b>{formatPrix(produit.salePriceXof)}</b>
            {prixBarre !== null && <s>{formatPrix(prixBarre)}</s>}
            {finPromotion && <small className="br-fin-promo">{finPromotion}</small>}
            <EquivalentDevise montantXof={produit.salePriceXof} />
          </div>
          <div className="br-boutons">
            {produit.hasVariants ? (
              <Link
                to="/products/$slug"
                params={{ slug: produit.slug }}
                className="br-panier br-choisir"
                aria-label={`Choisir une configuration : ${produit.name}`}
              >
                <SlidersHorizontal size={18} weight="bold" aria-hidden="true" />
                Choisir
              </Link>
            ) : (
            <button
              type="button"
              className={`br-panier${enAjout ? " loading" : ""}`}
              onClick={onAjouter}
              disabled={enAjout || ajoutDesactive || badgeDisponibilite?.estEnRupture === true}
              aria-label={`Ajouter au panier : ${produit.name}`}
            >
              {enAjout ? (
                <CircleNotch size={18} weight="bold" className="br-panier-attente" aria-hidden="true" />
              ) : (
                <ShoppingCart size={18} weight="bold" aria-hidden="true" />
              )}
              {enAjout ? "Ajout…" : "Ajouter"}
            </button>
            )}
            <Link
              to="/products/$slug"
              params={{ slug: produit.slug }}
              className="br-details"
              aria-label={`Voir les détails : ${produit.name}`}
            >
              Détails
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
