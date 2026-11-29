import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { EquivalentDevise } from "@/components/catalog/EquivalentDevise";
import { libelleFinPromotion } from "@/domains/catalog/utils/promotion";
import { useEffect, useMemo, useState } from "react";
import { Header } from "@/components/layout/Header";
import { useProduct } from "@/domains/catalog/queries/useProduct";
import { useProducts } from "@/domains/catalog/queries/useProducts";
import { useAddToCart } from "@/domains/cart/mutations/useAddToCart";
import { ProductCard } from "@/components/catalog/ProductCard";
import { GalerieProduit, type MediaGalerie } from "@/domains/catalog/components/fiche/GalerieProduit";
import { SectionsFiche } from "@/domains/catalog/components/fiche/SectionsFiche";
import { FicheEssentielle } from "@/domains/catalog/components/fiche/CaracteristiquesCles";
import { ConfigurateurFiche, type GroupeConfigurateur } from "@/domains/catalog/components/fiche/ConfigurateurFiche";
import { AccessoiresFiche, IlsDevraientVousPlaire } from "@/domains/catalog/components/fiche/RecommandationsFiche";
import { useAccessoiresCompatibles } from "@/domains/catalog/queries/useAccessoiresCompatibles";
import {
  findInitialVariant,
  getOptionState,
  getVariantPricing,
  getVariantStockStatus,
  pickVariantForOption,
} from "@/domains/catalog/utils/productVariants";
import {
  ArrowRight,
  CaretDown,
  CaretRight,
  CheckCircle,
  Clock,
  Package,
  SealCheck,
  ShieldCheck,
  ShoppingCart,
  SquaresFour,
  Storefront,
  Tag,
  WhatsappLogo,
  WarningCircle,
  Wrench,
  XCircle,
} from "@phosphor-icons/react";
import type { AvailabilityDetail, ProductDetail, ProductMedia, ProductVariant, StockStatus } from "@/types/catalog";
import { isImageSource } from "@/lib/categoryImages";
import { ApiError } from "@/lib/api-client";
import { catalogueInstantane, panierViaErp } from "@/lib/sources";
import { messageIndisponibiliteCatalogue } from "@/domains/catalog/utils/messageIndisponibiliteCatalogue";
import { aDesElements, completerProduits, resumeDistinct, type OngletFiche } from "@/domains/catalog/utils/sectionsFiche";
import { caracteristiquesEssentielles, compatibilite } from "@/domains/catalog/utils/resumeFiche";
import { referencementFiche } from "@/domains/catalog/utils/referencementFiche";

interface ProductSearch {
  // SKU de la configuration choisie : un lien partagé rouvre la même configuration.
  variante?: string | undefined;
}

export const Route = createFileRoute("/products/$slug")({
  // Mode simple : les produits viennent de MSW, qui ne tourne que dans le navigateur.
  // Rendue côté serveur, la fiche y interrogerait l'ERP et afficherait « Produit introuvable ».
  ssr: panierViaErp,
  validateSearch: (search: Record<string, unknown>): ProductSearch => ({
    variante: typeof search["variante"] === "string" ? search["variante"] : undefined,
  }),
  component: ProductDetailPage,
});

/** Texte de disponibilité à partir du détail fourni par l'ERP. */
function libelleDisponibilite(disponibilite: AvailabilityDetail): string {
  switch (disponibilite.state) {
    case "IN_STOCK":
      return "En stock";
    case "LOW_STOCK":
      return disponibilite.availableQuantity
        ? `Plus que ${disponibilite.availableQuantity} en stock`
        : "Stock limité";
    case "BACKORDER":
      return disponibilite.leadTimeDays
        ? `Sur commande — expédié sous ${disponibilite.leadTimeDays} jours`
        : "Sur commande";
    case "OUT_OF_STOCK":
      return "Rupture de stock";
    case "UNKNOWN":
      return "Disponibilité confirmée à la commande";
  }
}

/** Disponibilité sans détail ERP : le seul statut de stock. */
const LIBELLES_STOCK: Record<StockStatus, string> = {
  IN_STOCK: "En stock",
  LOW_STOCK: "Stock limité",
  OUT_OF_STOCK: "Rupture de stock",
};

/** Quantité maximale d'une ligne de panier (contrôlée aussi par le BFF). */
const QUANTITE_MAX_PANIER = 999;

/** Cartes d'une rangée de recommandations sur grand écran. */
const PRODUITS_PAR_RANGEE = 5;

/** Lignes de « L'essentiel » quand le retrait et la livraison le suivent : les deux tiennent à la hauteur de la galerie. */
const LIGNES_ESSENTIEL_AVEC_DISPONIBILITE = 4;

/** Pose titre, description, adresse canonique et image de partage ; rend les valeurs d'avant au départ de la fiche. */
function appliquerReferencement(referencement: ReturnType<typeof referencementFiche>): () => void {
  const titreAvant = document.title;
  document.title = referencement.titre;
  const restaurations = [
    poserBalise("meta", "name", "description", "content", referencement.description),
    poserBalise("meta", "property", "og:title", "content", referencement.titre),
    poserBalise("meta", "property", "og:description", "content", referencement.description),
    poserBalise("link", "rel", "canonical", "href", referencement.adresseCanonique),
    ...(referencement.image ? [poserBalise("meta", "property", "og:image", "content", referencement.image)] : []),
  ];
  return () => {
    document.title = titreAvant;
    restaurations.forEach((restaurer) => restaurer());
  };
}

function poserBalise(balise: "meta" | "link", cle: string, valeurCle: string, attribut: string, valeur: string): () => void {
  let element = document.head.querySelector<HTMLElement>(`${balise}[${cle}="${valeurCle}"]`);
  const creee = !element;
  const avant = element?.getAttribute(attribut) ?? null;
  if (!element) {
    element = document.createElement(balise);
    element.setAttribute(cle, valeurCle);
    document.head.appendChild(element);
  }
  element.setAttribute(attribut, valeur);
  return () => {
    if (creee) element.remove();
    else if (avant !== null) element.setAttribute(attribut, avant);
  };
}

function formatPrice(value: number) {
  return `${new Intl.NumberFormat("fr-FR").format(value).replace(/ /g, " ")} FCFA`;
}

const etoiles = (note: number) => "★".repeat(Math.round(note)) + "☆".repeat(5 - Math.round(note));

/** Disponibilité d'un showroom pour le retrait en magasin. */
const LIBELLES_SHOWROOM: Record<StockStatus, string> = {
  IN_STOCK: "En stock",
  LOW_STOCK: "Stock limité",
  OUT_OF_STOCK: "Indisponible",
};

function ProductDetailPage() {
  const navigateHere = useNavigate({ from: Route.fullPath });
  const { slug } = Route.useParams();
  const { data, isLoading, error } = useProduct(slug);

  // Ancien slug ou code article : l'API renvoie toujours le slug canonique,
  // on remplace l'adresse pour qu'une seule URL par produit reste en circulation.
  const slugCanonique = data?.data?.slug;
  useEffect(() => {
    if (slugCanonique && slugCanonique !== slug) {
      void navigateHere({
        to: "/products/$slug",
        params: { slug: slugCanonique },
        search: (courant) => courant,
        replace: true,
      });
    }
  }, [slugCanonique, slug, navigateHere]);

  // Produit absent du catalogue (404 de l'API) : jamais de fiche de secours
  // fictive, le visiteur doit savoir que ce produit n'existe pas ou plus.
  const introuvable = error instanceof ApiError && error.status === 404;

  if (introuvable) {
    return (
      <>
        <Header />
        <main id="fiche-produit" className="page on">
          <div className="container" style={{ minHeight: 300, display: "grid", placeItems: "center", textAlign: "center" }}>
            <div>
              <h1>Produit introuvable</h1>
              <p>Ce produit n'existe pas ou n'est plus proposé à la vente.</p>
              <Link to="/shop" className="btn-lo">Voir la boutique</Link>
            </div>
          </div>
        </main>
      </>
    );
  }

  const produit = data?.data;
  if (!produit && (isLoading || !error)) {
    return (
      <>
        <Header />
        <main id="fiche-produit" className="page on">
          <div className="container" style={{ minHeight: 300, display: "grid", placeItems: "center" }}>
            <div className="loading-state">Chargement de la fiche produit...</div>
          </div>
        </main>
      </>
    );
  }

  if (!produit) {
    return (
      <>
        <Header />
        <main id="fiche-produit" className="page on">
          <div className="container" role="alert" style={{ minHeight: 300, display: "grid", placeItems: "center", textAlign: "center" }}>
            {messageIndisponibiliteCatalogue(error) ?? "Cette fiche produit n'a pas pu être chargée. Réessayez dans un instant."}
          </div>
        </main>
      </>
    );
  }

  // Autre produit : la fiche repart de zéro (quantité, options et compléments choisis).
  return <FicheProduit key={produit.id} product={produit} />;
}

/** Fiche d'un produit réellement chargé : jamais affichée avec des données de secours. */
function FicheProduit({ product }: { product: ProductDetail }) {
  const navigateHere = useNavigate({ from: Route.fullPath });
  const { variante } = Route.useSearch();
  const addToCart = useAddToCart();
  const [quantity, setQuantity] = useState(1);
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [selectedServicePlanId, setSelectedServicePlanId] = useState<string | undefined>();
  const [selectedHddId, setSelectedHddId] = useState<string>("hdd-none");
  const [selectedLicenceId, setSelectedLicenceId] = useState<string>("lic-none");
  const [onglet, setOnglet] = useState<OngletFiche>("description");

  // Titre, description, adresse canonique et image de partage de la fiche (posés côté navigateur).
  useEffect(() => appliquerReferencement(referencementFiche(product, window.location.origin)), [product]);

  const galleryItems = useMemo(() => {
    const medias = [...(product.media ?? [])]
      .filter((item) => item.url)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const fromMedia = medias.filter((item) => item.type !== "video").map((item) => item.url);

    // Un emoji rangé dans le champ image par les fixtures ne doit jamais
    // atteindre un src : on ne garde que les sources réellement chargeables.
    // Sans photo : aucune image d'un autre produit, la galerie affiche son état vide.
    const images = [...new Set([product.primaryImageUrl, ...fromMedia])].filter(isImageSource) as string[];
    // Photos seulement : pas de vidéo sur la fiche (choix de Galo).
    return images.map((url): MediaGalerie => ({ type: "image", url }));
  }, [product]);

  const selectedVariant = findInitialVariant(product, variante);
  const {
    priceXof: variantPriceXof,
    compareAtPriceXof,
    discountPercent,
    promotion,
  } = getVariantPricing(product, selectedVariant);
  const stockStatus = getVariantStockStatus(product, selectedVariant);
  // Remise affichée : uniquement celle que l'ERP envoie (contrat 1.5.0) ; le site ne calcule rien.
  const pourcentageRemise = discountPercent ?? 0;
  const finPromotion = libelleFinPromotion(promotion);
  const addonsTotal = product.addons
    ?.filter((addon) => selectedAddonIds.includes(addon.id))
    .reduce((sum, addon) => sum + addon.priceXof, 0) ?? 0;
  // Formule LMCare en pourcentage : calculée sur la configuration choisie, pas sur le prix d'entrée.
  const prixFormule = (plan: NonNullable<ProductDetail["servicePlans"]>[number]) =>
    plan.pricingType === "PERCENTAGE" ? Math.round((variantPriceXof * plan.pricingValue) / 100) : plan.pricingValue;
  const selectedServicePlan = product.servicePlans?.find((plan) => plan.id === selectedServicePlanId);
  const servicePlanPrice = selectedServicePlan ? prixFormule(selectedServicePlan) : 0;
  // Compléments (disque dur, licences, accessoires, services) : toujours ceux du produit, au prix
  // qu'il porte — jamais des listes codées en dur du site. Le panier de l'ERP ne sait pas encore les
  // commander (contrat v1) : en mode ERP ils sont masqués, pour qu'aucun prix affiché ne diffère du panier.
  const complementsCommandables = !panierViaErp || catalogueInstantane;
  const complementsProduit = complementsCommandables ? (product.addons ?? []) : [];
  const versSelecteur = (category: "STORAGE" | "LICENCE", aucun: { id: string; label: string }) => {
    const complements = complementsProduit.filter((addon) => addon.category === category);
    return complements.length === 0
      ? []
      : [
          { ...aucun, priceDelta: 0 },
          ...complements.map((addon) => ({ id: addon.id, label: addon.name, priceDelta: addon.priceXof })),
        ];
  };
  const optionsHdd = versSelecteur("STORAGE", { id: "hdd-none", label: "Sans disque dur" });
  const optionsLicence = versSelecteur("LICENCE", { id: "lic-none", label: "Sans licence" });
  // Licences et stockage sont déjà proposés en sélecteurs : pas en double dans « Complétez votre achat ».
  const complementsAchat = complementsProduit.filter(
    (addon) => addon.category !== "STORAGE" && addon.category !== "LICENCE",
  );
  const servicePlans = complementsCommandables ? product.servicePlans : [];
  const hddPrice = optionsHdd.find((o) => o.id === selectedHddId)?.priceDelta ?? 0;
  const licencePrice = optionsLicence.find((o) => o.id === selectedLicenceId)?.priceDelta ?? 0;
  // Tout ce qui est compté dans le prix part au panier : accessoires cochés, disque dur et licence choisis.
  const complementsChoisis = [...selectedAddonIds, selectedHddId, selectedLicenceId].filter((id) =>
    complementsProduit.some((addon) => addon.id === id),
  );

  // Quantité plafonnée au stock annoncé par l'ERP, sinon au maximum accepté par le panier.
  const disponibiliteChoisie = selectedVariant ? selectedVariant.availability : product.availability;
  const quantiteMax =
    disponibiliteChoisie?.availableQuantity && disponibiliteChoisie.availableQuantity > 0
      ? disponibiliteChoisie.availableQuantity
      : QUANTITE_MAX_PANIER;
  const quantite = Math.min(quantity, quantiteMax);

  const basePrice = variantPriceXof + addonsTotal + servicePlanPrice + hddPrice + licencePrice;
  // Total du produit (options et quantité comprises) ; les frais de livraison se calculent au paiement.
  const totalPrice = basePrice * quantite;
  // Les rangées restent pleines : ce qui manque vient du reste du catalogue, au prix voisin.
  const requeteCategorie = useProducts({ category: product.category.slug, pageSize: 6 });
  const requeteMarque = useProducts({ brand: product.brand.slug, pageSize: 24 });
  const memeCategorie = requeteCategorie.data?.data ?? [];
  const produitsDeLaMarque = requeteMarque.data?.data ?? [];
  // Le reste du catalogue (100 produits) ne se charge que si une rangée ne peut pas se remplir seule.
  const rangeesIncompletes =
    requeteCategorie.isFetched &&
    requeteMarque.isFetched &&
    (memeCategorie.filter((item) => item.id !== product.id).length < PRODUITS_PAR_RANGEE ||
      produitsDeLaMarque.filter((item) => item.id !== product.id).length < 2 * PRODUITS_PAR_RANGEE);
  const catalogue = useProducts({ pageSize: 100 }, { enabled: rangeesIncompletes }).data?.data ?? [];
  const accessoires = useAccessoiresCompatibles(product, true);
  const similarProducts = completerProduits(memeCategorie, catalogue, product.salePriceXof, new Set([product.id]), PRODUITS_PAR_RANGEE);
  // « Ils devraient bien vous plaire » : même marque, sans ce qui est déjà proposé ailleurs sur la fiche.
  const dejaProposes = new Set([product.id, ...similarProducts.map((item) => item.id), ...accessoires.map((item) => item.id)]);
  const suggestions = completerProduits(produitsDeLaMarque, catalogue, product.salePriceXof, dejaProposes, PRODUITS_PAR_RANGEE);

  const articlePanier = {
    productId: String(product.id),
    quantity: quantite,
    ...(selectedVariant ? { variantId: selectedVariant.id } : {}),
    ...(complementsChoisis.length > 0 ? { addonIds: complementsChoisis } : {}),
    // La formule LMCare comptée dans le total part aussi au panier.
    ...(selectedServicePlan && servicePlans.some((plan) => plan.id === selectedServicePlan.id)
      ? { servicePlanId: selectedServicePlan.id }
      : {}),
  };
  const handleAddToCart = () => addToCart.mutate(articlePanier);
  // « Acheter » : ajoute au panier, puis ouvre la commande.
  const acheterMaintenant = () =>
    addToCart.mutate(articlePanier, { onSuccess: () => void navigateHere({ to: "/checkout" }) });

  const selectVariant = (variant: ProductVariant | undefined) => {
    if (!variant) return;
    void navigateHere({ search: { variante: variant.sku }, replace: true, resetScroll: false });
  };

  const toggleAddon = (addonId: string) => {
    setSelectedAddonIds((current) =>
      current.includes(addonId) ? current.filter((id) => id !== addonId) : [...current, addonId]
    );
  };

  // Configurateur : variantes de l'ERP, puis disque dur supplémentaire et licences.
  const groupesConfigurateur: GroupeConfigurateur[] = [];
  if (product.variants.length > 0) {
    if (product.optionGroups.length > 0) {
      for (const group of product.optionGroups) {
        groupesConfigurateur.push({
          id: group.id,
          titre: group.name,
          options: group.options.map((option) => {
            const state = getOptionState(product, selectedVariant, group, option.id);
            // Prix affiché : celui de la variante que ce choix sélectionnerait (promotion comprise, ERP).
            const cible = pickVariantForOption(product, selectedVariant, option.id);
            const prixCible = cible ? getVariantPricing(product, cible).priceXof : undefined;
            return {
              id: option.id,
              label: option.label,
              detail:
                state === "soldOut"
                  ? "Épuisé"
                  : prixCible !== undefined
                    ? formatPrice(prixCible)
                    : state === "otherConfiguration"
                      ? "Autre configuration"
                      : "",
              ...(state !== "soldOut" && cible?.stockStatus === "LOW_STOCK" ? { note: "Stock limité" } : {}),
              selectionnee: state === "selected",
              desactivee: state === "soldOut",
              classe: state === "otherConfiguration" ? "autre-config" : state === "soldOut" ? "epuise" : "",
              ...(state === "otherConfiguration" ? { titre: "Disponible dans une autre configuration" } : {}),
              choisir: () => selectVariant(pickVariantForOption(product, selectedVariant, option.id)),
            };
          }),
        });
      }
    } else {
      // Variantes sans groupes d'options : on ne peut les présenter que par leur référence.
      groupesConfigurateur.push({
        id: "modele",
        titre: "Modèle",
        options: product.variants.map((variant) => ({
          id: variant.id,
          label: variant.sku,
          detail: variant.stockStatus === "OUT_OF_STOCK" ? "Épuisé" : formatPrice(getVariantPricing(product, variant).priceXof),
          selectionnee: selectedVariant?.id === variant.id,
          desactivee: variant.stockStatus === "OUT_OF_STOCK",
          choisir: () => selectVariant(variant),
        })),
      });
    }
  }
  const versGroupe = (
    id: string,
    titre: string,
    options: { id: string; label: string; priceDelta: number }[],
    choisi: string,
    choisir: (id: string) => void,
  ): GroupeConfigurateur => ({
    id,
    titre,
    options: options.map((option) => ({
      id: option.id,
      label: option.label,
      detail: option.priceDelta > 0 ? `+${formatPrice(option.priceDelta)}` : "Inclus",
      selectionnee: choisi === option.id,
      choisir: () => choisir(option.id),
    })),
  });
  // Disque dur supplémentaire (HDD) et licences : compléments du produit, à son prix ;
  // masqués s'il n'y en a pas (ou en mode ERP tant que le panier ne sait pas les commander).
  if (optionsHdd.length > 0) {
    groupesConfigurateur.push(
      versGroupe("hdd", "Disque dur (HDD)", optionsHdd, selectedHddId, setSelectedHddId),
    );
  }
  if (optionsLicence.length > 0) {
    groupesConfigurateur.push(
      versGroupe("licence", "Licences", optionsLicence, selectedLicenceId, setSelectedLicenceId),
    );
  }

  // Catalogue ERP : disponibilité exacte (quantité restante, délai, stock inconnu).
  const disponibiliteDetaillee = disponibiliteChoisie;
  const libelleStock = disponibiliteDetaillee
    ? libelleDisponibilite(disponibiliteDetaillee)
    : LIBELLES_STOCK[stockStatus];
  const etatStock =
    stockStatus === "OUT_OF_STOCK" ? " rupture" : stockStatus === "LOW_STOCK" ? " limite" : "";
  // Icône de stock selon l'état réel : jamais une coche verte pour un stock non confirmé.
  const etatDisponibilite = disponibiliteDetaillee?.state ?? stockStatus;
  const IconeStock =
    etatDisponibilite === "IN_STOCK"
      ? CheckCircle
      : etatDisponibilite === "LOW_STOCK"
        ? WarningCircle
        : etatDisponibilite === "OUT_OF_STOCK"
          ? XCircle
          : Clock;
  const etatStockClasse =
    etatDisponibilite === "BACKORDER" || etatDisponibilite === "UNKNOWN" ? " limite" : etatStock;
  const resume = resumeDistinct(product.shortDescription || product.description, product.description);
  const aDesAvis = product.reviews.count > 0 || product.reviews.items.length > 0;
  const reference = product.manufacturerReference ?? selectedVariant?.sku;
  const compatibleAvec = compatibilite(product.specifications);
  // Délais venus des données seulement : jamais un délai écrit en dur (V1).
  const delaisLivraison = (product.deliveryEstimates ?? []).filter((delai) => delai.label && delai.delay);
  // Un seul total partout (prix, barre mobile, panier) : variante, disque dur, licence,
  // accessoires et LMCare choisis, multipliés par la quantité.
  const supplementsChoisis = basePrice - variantPriceXof;
  const lienWhatsapp = `https://wa.me/221779980404?text=${encodeURIComponent(
    `Bonjour, je suis intéressé(e) par : ${product.name}${reference ? ` (réf. ${reference})` : ""}.`,
  )}`;
  const indisponible = stockStatus === "OUT_OF_STOCK" || addToCart.isPending;
  const aDesComplements = aDesElements(complementsAchat) || aDesElements(servicePlans);
  // Retrait annoncé dès qu'un showroom a le produit (disponibilité par site, ERP).
  const retraitPossible = product.showroomAvailability.some((site) => site.stockStatus !== "OUT_OF_STOCK");
  const essentielles = caracteristiquesEssentielles(product.specifications, 6);
  const etiquette = compareAtPriceXof !== undefined ? "Promo" : product.tags.includes("Nouveauté") ? "Nouveau" : undefined;
  const nombreComplementsChoisis = selectedAddonIds.length + (selectedServicePlanId ? 1 : 0);
  // Avec des variantes, le devis se propose sous les options plutôt que sous le bouton.
  const aDesVariantes = product.variants.length > 0;
  // Sans choix à faire, la colonne d'achat est courte : la disponibilité la complète.
  const disponibiliteSousAchat = essentielles.length === 0 || (groupesConfigurateur.length === 0 && !aDesComplements);
  const ouvrirOnglet = (nom: OngletFiche) => {
    setOnglet(nom);
    document.getElementById("pd-onglets")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  // Retrait en showroom (disponibilité par site) et délais de l'ERP.
  const retraitEtLivraison =
    aDesElements(product.showroomAvailability) || delaisLivraison.length > 0 ? (
      <div className="pd-disponibilite">
        <h2>Retrait et livraison</h2>
        <ul className="pd-livraisons">
          {product.showroomAvailability.map((site) => (
            <li key={site.siteId}>
              <span>{site.siteName}</span>
              <b className={`pd-dispo ${site.stockStatus.toLowerCase()}`}>{LIBELLES_SHOWROOM[site.stockStatus]}</b>
            </li>
          ))}
          {delaisLivraison.map((delai) => (
            <li key={delai.label}>
              <span>{delai.label}</span>
              <b>{delai.delay}</b>
            </li>
          ))}
        </ul>
      </div>
    ) : null;

  return (
    <>
      <Header />

      <main id="fiche-produit" className="page on pd">
        <div className="pd-wrap">
          <nav className="pd-fil" aria-label="Fil d'Ariane">
            <Link to="/">Accueil</Link>
            {product.breadcrumb?.map((categorie) => (
              <span key={categorie.slug} className="pd-fil-el">
                <CaretRight size={12} aria-hidden="true" />
                <Link to="/shop" search={{ category: categorie.slug }}>{categorie.name}</Link>
              </span>
            ))}
            <span className="pd-fil-el">
              <CaretRight size={12} aria-hidden="true" />
              <span className="pd-fil-courant" aria-current="page">{product.name}</span>
            </span>
          </nav>

          {/* ===== Zone principale : galerie, achat, puis caractéristiques essentielles s'il y en a ===== */}
          <div className={`pd-haut${essentielles.length > 0 ? " avec-atouts" : ""}`}>
            {/* Colonne de la galerie : elle reste collante sans déborder sur la suite. */}
            <div className="pd-col-galerie">
              <div className="pd-galerie-colle">
                <GalerieProduit medias={galleryItems} nom={product.name} etiquette={etiquette} />
                <ul className="pd-bandeau" aria-label="Nos engagements">
                  <li><SealCheck size={20} aria-hidden="true" />Authentique</li>
                  {product.warrantyMonths > 0 && (
                    <li><ShieldCheck size={20} aria-hidden="true" />Garantie {product.warrantyMonths} mois</li>
                  )}
                  <li><Wrench size={20} aria-hidden="true" />SAV agréé</li>
                  {retraitPossible && <li><Storefront size={20} aria-hidden="true" />Retrait showroom</li>}
                </ul>
              </div>
            </div>

            <div className="pd-col-infos">
              <div className="pd-marque-ligne">
                <Link to="/shop" search={{ brand: product.brand.slug }} className="pd-marque">{product.brand.name}</Link>
                {reference && <span className="pd-ref">Réf. {reference}</span>}
              </div>
              <h1 className="pd-titre">{product.name}</h1>
              <div className="pd-note-ligne">
                {product.ratingCount > 0 ? (
                  <button type="button" className="pd-note" onClick={() => ouvrirOnglet("avis")} disabled={!aDesAvis}>
                    <span className="pd-etoiles" aria-hidden="true">{etoiles(product.ratingAverage)}</span>
                    <b>{product.ratingAverage.toLocaleString("fr-FR", { maximumFractionDigits: 1 })}/5</b>
                    <span className="pd-note-nombre">({product.ratingCount} avis)</span>
                  </button>
                ) : (
                  <p className="pd-note vide">Aucun avis pour le moment</p>
                )}
                <p className={`pd-stock${etatStockClasse}`}>
                  <IconeStock size={16} weight="fill" aria-hidden="true" />
                  {libelleStock}
                </p>
              </div>

              <div className="pd-prix-bloc" aria-live="polite">
                <div className="pd-prix">
                  {/* Le prix affiché suit la quantité choisie. */}
                  <b>{formatPrice(totalPrice)}</b>
                  {pourcentageRemise > 0 && <span className="pd-remise">-{pourcentageRemise} %</span>}
                </div>
                {compareAtPriceXof !== undefined && (
                  <p className="pd-ancien-prix">
                    Au lieu de <s>{formatPrice((compareAtPriceXof + supplementsChoisis) * quantite)}</s>
                  </p>
                )}
                {promotion?.label ? (
                  <p className="pd-offre">
                    <Tag size={16} aria-hidden="true" />
                    <b>{promotion.label}</b>
                    {finPromotion && <span>{finPromotion}</span>}
                  </p>
                ) : (
                  finPromotion && <p className="pd-promotion">{finPromotion}</p>
                )}
                <EquivalentDevise montantXof={totalPrice} className="pd-equivalent" />
              </div>

              {resume && <p className="pd-resume">{resume}</p>}

              {/* Consommables et accessoires : la compatibilité, première question du client. */}
              {compatibleAvec && (
                <p className="pd-compatible">
                  <CheckCircle size={18} weight="fill" aria-hidden="true" />
                  <span>
                    Compatible avec <b>{compatibleAvec}</b>
                  </span>
                </p>
              )}

              {/* Déclinaisons, disque dur et licences. */}
              <ConfigurateurFiche groupes={groupesConfigurateur} />

              {aDesVariantes && (
                <p className="pd-autre-config">
                  Une autre configuration ? <Link to="/entreprise/devis">Demander un devis</Link>
                </p>
              )}

              {/* Accessoires et services du produit : repliés, avant le bouton car ils changent le total. */}
              {aDesComplements && (
                <details className="pd-plie">
                  <summary>
                    <Package size={20} aria-hidden="true" />
                    Accessoires et services
                    {nombreComplementsChoisis > 0 && (
                      <span className="pd-plie-nombre">{nombreComplementsChoisis} choisi{nombreComplementsChoisis > 1 ? "s" : ""}</span>
                    )}
                    <CaretDown className="pd-plie-caret" size={18} aria-hidden="true" />
                  </summary>
                  <div className="pd-complements">
                    {complementsAchat.map((addon) => {
                      const coche = selectedAddonIds.includes(addon.id);
                      return (
                        <label key={addon.id} className={`pd-compl${coche ? " on" : ""}`}>
                          <input type="checkbox" checked={coche} onChange={() => toggleAddon(addon.id)} />
                          <span className="pd-compl-ico" aria-hidden="true">
                            {addon.addonType === "SERVICE" ? <ShieldCheck size={22} /> : <Package size={22} />}
                          </span>
                          <span className="pd-compl-txt">
                            <small>{addon.addonType === "ACCESSORY" ? "Accessoire" : "Service"}</small>
                            <span>{addon.name}</span>
                            <b>
                              {formatPrice(addon.priceXof)}
                              {addon.compareAtPriceXof !== undefined && <s>{formatPrice(addon.compareAtPriceXof)}</s>}
                            </b>
                          </span>
                        </label>
                      );
                    })}
                    {/* LMCare : une seule formule à la fois (la garantie standard reste incluse). */}
                    {servicePlans.map((plan) => {
                      const coche = selectedServicePlanId === plan.id;
                      return (
                        <label key={plan.id} className={`pd-compl${coche ? " on" : ""}`}>
                          <input
                            type="checkbox"
                            checked={coche}
                            onChange={() => setSelectedServicePlanId(coche ? undefined : plan.id)}
                          />
                          <span className="pd-compl-ico" aria-hidden="true"><ShieldCheck size={22} /></span>
                          <span className="pd-compl-txt">
                            <small>Service</small>
                            <span>{plan.name} — extension de garantie {plan.durationMonths} mois</span>
                            <b>{formatPrice(prixFormule(plan))}</b>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                  <p className="pd-sous-total">
                    <span>
                      Total avec vos choix <small>(hors livraison)</small>
                    </span>
                    <b>{formatPrice(totalPrice)}</b>
                  </p>
                </details>
              )}

              <div className="pd-achat">
                <div role="group" aria-label="Quantité" className="pd-stepper">
                  <button type="button" onClick={() => setQuantity(Math.max(1, quantite - 1))} aria-label="Diminuer la quantité" disabled={quantite <= 1}>−</button>
                  <span aria-live="polite">{quantite}</span>
                  <button type="button" onClick={() => setQuantity(Math.min(quantiteMax, quantite + 1))} aria-label="Augmenter la quantité" disabled={quantite >= quantiteMax}>+</button>
                </div>
                <button type="button" className="pd-btn principal" onClick={handleAddToCart} disabled={indisponible}>
                  <ShoppingCart size={20} aria-hidden="true" />
                  {addToCart.isPending ? "Ajout..." : stockStatus === "OUT_OF_STOCK" ? "Épuisé" : "Ajouter au panier"}
                </button>
                <a href={lienWhatsapp} target="_blank" rel="noreferrer" className="pd-btn contour">
                  <WhatsappLogo size={20} weight="fill" className="pd-whatsapp" aria-hidden="true" />
                  WhatsApp
                </a>
                <button type="button" className="pd-btn acheter" onClick={acheterMaintenant} disabled={indisponible}>
                  Acheter
                </button>
              </div>
              <p className="pd-vendu">
                Produit neuf vendu &amp; expédié par <b>LO Multimédia</b>
                {!aDesVariantes && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <Link to="/entreprise/devis">Demander un devis</Link>
                  </>
                )}
              </p>

              {disponibiliteSousAchat && retraitEtLivraison}
            </div>

            {essentielles.length > 0 && (
              <div className="pd-col-atouts">
                <FicheEssentielle
                  items={disponibiliteSousAchat ? essentielles : essentielles.slice(0, LIGNES_ESSENTIEL_AVEC_DISPONIBILITE)}
                  onVoirTout={() => ouvrirOnglet("description")}
                />
                {!disponibiliteSousAchat && retraitEtLivraison}
              </div>
            )}
          </div>

          <SectionsFiche product={product} onglet={onglet} onChangerOnglet={setOnglet} />

          <IlsDevraientVousPlaire produits={suggestions} />
          <AccessoiresFiche accessoires={accessoires} />

          {/* Produits similaires : dernière section de la fiche (demande de Galo). */}
          {similarProducts.length > 0 && (
            <div className="pd-similaires">
              <div className="pd-section-tete">
                <h2>
                  <SquaresFour size={24} aria-hidden="true" />
                  Produits similaires
                </h2>
                <Link to="/shop" search={{ category: product.category.slug }} className="pd-lien">
                  Voir tout
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
              <div className="prods pd-prods">
                {similarProducts.map((similarProduct) => <ProductCard key={similarProduct.id} product={similarProduct} />)}
              </div>
            </div>
          )}
        </div>
        {/* Barre d'achat fixe sur mobile (comme Boulanger) : barre blanche en bas de l'écran,
            bouton « Ajouter au panier • prix » en pleine largeur (choix de Galo). */}
        <div className="pd-barre-mobile">
          <button
            type="button"
            className="pd-achat-mobile"
            onClick={handleAddToCart}
            disabled={indisponible}
          >
            {addToCart.isPending ? (
              "Ajout..."
            ) : stockStatus === "OUT_OF_STOCK" ? (
              "Épuisé"
            ) : (
              <>
                Ajouter au panier
                <span aria-hidden="true">•</span>
                <b>{formatPrice(totalPrice)}</b>
              </>
            )}
          </button>
        </div>
      </main>
    </>
  );
}
