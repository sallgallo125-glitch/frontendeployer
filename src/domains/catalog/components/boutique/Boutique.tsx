import { CaretLeft, CaretLineLeft, CaretLineRight, CaretRight, Funnel, X } from "@phosphor-icons/react";
import * as Dialog from "@radix-ui/react-dialog";
import { type ReactNode, useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { CarteProduit } from "@/components/catalog/CarteProduit";
import { useBrands } from "@/domains/catalog/queries/useBrands";
import { useCategories } from "@/domains/catalog/queries/useCategories";
import { useProducts } from "@/domains/catalog/queries/useProducts";
import { useAddToCart } from "@/domains/cart/mutations/useAddToCart";
import { useToggleFavorite } from "@/domains/customer/mutations/useToggleFavorite";
import { useFavorites } from "@/domains/customer/queries/useFavorites";
import {
  categoriesDeLaMarque,
  categoriesDemandees,
  construireCategoriesBoutique,
  construireMarquesBoutique,
  ecrireSelection,
  type FiltreCategorie,
  lireSelection,
  trouverFiltre,
  trouverRacineFiltre,
} from "@/domains/catalog/utils/filtresBoutique";
import type { ProductsQueryParams } from "@/types/catalog";
import { messageIndisponibiliteCatalogue } from "@/domains/catalog/utils/messageIndisponibiliteCatalogue";
import { ApiError } from "@/lib/api-client";

const PRIX_MAX = 5_000_000;
const PAS_PRIX = 5_000;
const PAR_PAGE = 12;

/** Texte de l'adresse : le routeur lit « 123 » comme un nombre, on le garde comme texte. */
function texteAdresse() {
  return z
    .preprocess((valeur) => (typeof valeur === "number" || typeof valeur === "boolean" ? String(valeur) : valeur), z.string().optional())
    .catch(undefined);
}

// Tous les filtres vivent dans l'URL : une boutique filtrée se partage et le
// bouton « retour » du navigateur restaure exactement les mêmes résultats.
// Une valeur illisible (lien ancien, modifié à la main) est ignorée champ par champ :
// jamais une page d'erreur pour un paramètre de trop.
export const rechercheBoutiqueSchema = z.object({
  /** Texte tapé dans la barre de recherche de l'en-tête (seule page de résultats du site). */
  q: texteAdresse(),
  category: texteAdresse(),
  brand: texteAdresse(),
  // « Mieux notés » retiré : le contrat ERP ne sait pas trier par note (un ancien ?sort=rating est ignoré).
  sort: z.enum(["price_asc", "price_desc", "newest"]).optional().catch(undefined),
  page: z.coerce.number().int().positive().optional().catch(undefined),
  maxPrice: z.coerce.number().int().positive().optional().catch(undefined),
  // Seuls true / 1 activent le filtre (`z.coerce.boolean` prenait « false » pour vrai).
  inStock: z.preprocess((valeur) => (valeur === true || valeur === "true" || valeur === 1 || valeur === "1" ? true : undefined), z.boolean().optional()),
  view: z.enum(["grid", "list"]).optional().catch(undefined),
});

export type RechercheBoutique = z.infer<typeof rechercheBoutiqueSchema>;

export interface BoutiqueProps {
  recherche: RechercheBoutique;
  /** Écrit la recherche dans l'adresse de la page (en remplaçant l'entrée d'historique). */
  naviguer: (maj: (courant: RechercheBoutique) => RechercheBoutique) => void;
  /**
   * Page d'une marque : la marque est fixée (pas de filtre Marques ni de recherche texte),
   * aucun nombre de produits n'est affiché et seuls les rayons de ses produits (`rayons`, slugs) sont proposés.
   */
  marqueFixe?: { slug: string; rayons: string[] };
  /** Fil d'Ariane de la page, prolongé par la catégorie seule cochée (racine puis sous-catégorie). */
  filAriane: (etapes: FiltreCategorie[]) => ReactNode;
  /** Tête de la page (titre de la boutique, en-tête de la marque), au-dessus des filtres et des résultats. */
  entete: (titre: string) => ReactNode;
}

const formatPrix = (montant: number) => `${new Intl.NumberFormat("fr-FR").format(montant)} FCFA`;

/**
 * Boutique : filtres (colonne sur bureau, tiroir sur mobile), tri, vue, grille et pagination.
 * Utilisée par `/shop` et par la page d'une marque (`marqueFixe`).
 */
export function Boutique({ recherche, naviguer, marqueFixe, filAriane: rendreFilAriane, entete }: BoutiqueProps) {
  const page = recherche.page ?? 1;
  const vue = recherche.view ?? "grid";
  const afficherNombres = !marqueFixe;

  // Met à jour l'URL ; tout changement de filtre revient en page 1.
  const changer = (modif: Partial<RechercheBoutique>, garderPage = false) => {
    naviguer((courant) => {
      const suivant: RechercheBoutique = { ...courant, ...modif };
      if (!garderPage) delete suivant.page;
      for (const cle of Object.keys(suivant) as (keyof RechercheBoutique)[]) {
        if (suivant[cle] === undefined || suivant[cle] === "" || suivant[cle] === false) delete suivant[cle];
      }
      return suivant;
    });
  };

  // Le curseur de prix suit la souris, la requête ne part qu'au relâchement.
  const [prixAffiche, setPrixAffiche] = useState(recherche.maxPrice ?? PRIX_MAX);
  useEffect(() => setPrixAffiche(recherche.maxPrice ?? PRIX_MAX), [recherche.maxPrice]);
  const appliquerPrix = () => changer({ maxPrice: prixAffiche >= PRIX_MAX ? undefined : prixAffiche });

  const { data: categories } = useCategories();
  const { data: marques } = useBrands();
  const arbre = useMemo(() => {
    // Catégories : le référentiel de la boutique (affiché même vide, « (0) ») relié au
    // catalogue par slug, puis les catégories du catalogue qu'il ne couvre pas.
    // Page marque : seulement les rayons où la marque a des produits.
    const tout = construireCategoriesBoutique(categories ?? []);
    return marqueFixe ? categoriesDeLaMarque(tout, marqueFixe.rayons) : tout;
  }, [categories, marqueFixe]);
  const listeMarques = useMemo(
    // Marques : le référentiel (même sans produit) et celles du catalogue absentes de la liste.
    () => construireMarquesBoutique(marques ?? []),
    [marques],
  );
  // Plusieurs cases par filtre : « OU » dans un filtre, « ET » entre les filtres.
  const categoriesCochees = lireSelection(recherche.category);
  const marquesCochees = marqueFixe ? [] : lireSelection(recherche.brand);
  const categoriesEnvoyees = categoriesDemandees(arbre, categoriesCochees);
  const marquesEnvoyees = marqueFixe
    ? [marqueFixe.slug]
    : marquesCochees.filter((slug) => listeMarques.find((marque) => marque.slug === slug)?.connue);
  const racinesCochees = arbre.filter(
    (categorie) =>
      categoriesCochees.includes(categorie.slug) ||
      categorie.sousCategories.some((sous) => categoriesCochees.includes(sous.slug)),
  );
  // Uniquement des entrées du référentiel inconnues du catalogue : 0 produit, sans requête vouée à l'erreur.
  const sansProduit =
    (categoriesCochees.length > 0 && categoriesEnvoyees.length === 0) ||
    (marquesCochees.length > 0 && marquesEnvoyees.length === 0);

  // Filtres envoyés à l'API (catégories, marques, prix, stock) : le total et la
  // pagination restent justes ; plusieurs valeurs partent séparées par des virgules.
  const texteRecherche = marqueFixe ? undefined : recherche.q?.trim() || undefined;
  const parametres: ProductsQueryParams = {
    ...(texteRecherche ? { q: texteRecherche } : {}),
    ...(recherche.sort ? { sort: recherche.sort } : {}),
    ...(categoriesEnvoyees.length > 0 ? { category: categoriesEnvoyees.join(",") } : {}),
    ...(marquesEnvoyees.length > 0 ? { brand: marquesEnvoyees.join(",") } : {}),
    ...(recherche.maxPrice ? { maxPrice: recherche.maxPrice } : {}),
    ...(recherche.inStock ? { availability: "IN_STOCK" as const } : {}),
    page,
    pageSize: PAR_PAGE,
  };
  const { data: productsData, isLoading: chargement, error } = useProducts(parametres, { enabled: !sansProduit });
  const isLoading = chargement && !sansProduit;
  const addToCart = useAddToCart();
  const toggleFavorite = useToggleFavorite();
  const { data: favoritesData } = useFavorites();
  const [addingProductId, setAddingProductId] = useState<string | null>(null);
  const [localFavorites, setLocalFavorites] = useState<Set<string>>(new Set());
  // Tiroir des filtres (mobile).
  const [filtresOuverts, setFiltresOuverts] = useState(false);
  // Marques sans produit (référentiel) : repliées derrière un bouton, la liste restait illisible.
  const [toutesMarques, setToutesMarques] = useState(false);

  // Une seule catégorie (ou une seule marque) cochée : elle donne le titre et le fil d'Ariane.
  const slugTitre =
    categoriesEnvoyees.length === 1 ? categoriesEnvoyees[0] : categoriesCochees.length === 1 ? categoriesCochees[0] : undefined;
  const categorieTitre = slugTitre ? trouverFiltre(arbre, slugTitre) : undefined;
  const seuleMarque = marquesCochees.length === 1 ? listeMarques.find((marque) => marque.slug === marquesCochees[0]) : undefined;
  const titre = texteRecherche
    ? `Résultats pour « ${texteRecherche} »`
    : categorieTitre && marquesCochees.length === 0
      ? categorieTitre.nom
      : seuleMarque && categoriesCochees.length === 0
        ? seuleMarque.nom
        : "Boutique";
  const total = sansProduit ? 0 : (productsData?.meta?.total ?? 0);
  const nbFiltres =
    categoriesCochees.length + marquesCochees.length + [recherche.maxPrice, recherche.inStock].filter(Boolean).length;

  // Pastilles des filtres actifs, chacune retirable.
  const nomCategorie = (slug: string) => trouverFiltre(arbre, slug)?.nom ?? slug;
  const nomMarque = (slug: string) => listeMarques.find((marque) => marque.slug === slug)?.nom ?? slug;
  const basculerCategorie = (slug: string) => {
    const racineCible = arbre.find((categorie) => categorie.slug === slug);
    const suivantes = categoriesCochees.includes(slug)
      ? categoriesCochees.filter(
          // Décocher une catégorie retire aussi ses sous-catégories cochées.
          (choisie) => choisie !== slug && !racineCible?.sousCategories.some((sous) => sous.slug === choisie),
        )
      : [...categoriesCochees, slug];
    changer({ category: ecrireSelection(suivantes) });
  };
  const basculerMarque = (slug: string) =>
    changer({
      brand: ecrireSelection(
        marquesCochees.includes(slug) ? marquesCochees.filter((choisie) => choisie !== slug) : [...marquesCochees, slug],
      ),
    });

  // En cas d'erreur, jamais de produits fictifs : le message d'erreur s'affiche.
  const products = sansProduit ? [] : (productsData?.data ?? []);
  const favorites = favoritesData?.data ?? [];
  const estFavori = (id: string) => favorites.some((f) => f.productId === id) || localFavorites.has(id);

  const etapesFilAriane = useMemo(() => {
    if (!categorieTitre) return [];
    const racine = trouverRacineFiltre(arbre, categorieTitre.slug);
    if (!racine) return [];
    return racine.slug === categorieTitre.slug ? [racine] : [racine, categorieTitre];
  }, [arbre, categorieTitre]);

  // Pagination : jusqu'à 5 numéros autour de la page courante.
  const nbPages = Math.max(1, Math.ceil(total / PAR_PAGE));
  const premiereVisible = Math.min(Math.max(1, page - 2), Math.max(1, nbPages - 4));
  const pagesVisibles = Array.from(
    { length: Math.min(5, nbPages) },
    (_, index) => premiereVisible + index,
  );
  const allerPage = (numero: number) => {
    changer({ page: numero > 1 ? Math.min(numero, nbPages) : undefined }, true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Retire les filtres (catégorie, marque, prix, stock) ; garde le tri et la vue.
  const effacerFiltres = () =>
    changer({ category: undefined, brand: undefined, maxPrice: undefined, inStock: undefined });

  const basculerFavori = (productId: string) => {
    const favori = estFavori(productId);
    const suivants = new Set(localFavorites);
    if (favori) suivants.delete(productId);
    else suivants.add(productId);
    setLocalFavorites(suivants);
    toggleFavorite.mutate({ productId, favorite: !favori });
  };

  const ajouterAuPanier = (productId: string) => {
    setAddingProductId(productId);
    addToCart.mutate(
      { productId, quantity: 1 },
      { onSuccess: () => setAddingProductId(null), onError: () => setAddingProductId(null) },
    );
  };

  // Groupes de filtres, rendus dans la colonne (bureau) et dans le tiroir (mobile) ; `prefixe` garde les id uniques.
  const rendreFiltres = (prefixe: string) => (
    <>
      <div className="bf-groupe">
        <h3>Prix maximum</h3>
        <input
          type="range"
          min={0}
          max={PRIX_MAX}
          step={PAS_PRIX}
          value={prixAffiche}
          aria-label="Prix maximum"
          onChange={(event) => setPrixAffiche(Number(event.target.value))}
          onMouseUp={appliquerPrix}
          onTouchEnd={appliquerPrix}
          onKeyUp={appliquerPrix}
        />
        <div className="bf-bornes">
          <span>0 FCFA</span>
          <span>{formatPrix(PRIX_MAX)}</span>
        </div>
        <p className="bf-aide">Afficher les produits de 0 à {formatPrix(prixAffiche)}</p>
      </div>

      <div className="bf-groupe">
        <h3>{marqueFixe ? "Rayons" : "Catégories"}</h3>
        <ul className="bf-liste">
          {arbre.map((categorie) => (
            <li key={categorie.slug} className={afficherNombres && categorie.nombre === 0 ? "bf-vide" : undefined}>
              <label>
                <input
                  type="checkbox"
                  checked={racinesCochees.includes(categorie)}
                  onChange={() =>
                    // Une racine cochée via ses seules sous-catégories se décoche entièrement.
                    racinesCochees.includes(categorie) && !categoriesCochees.includes(categorie.slug)
                      ? changer({
                          category: ecrireSelection(
                            categoriesCochees.filter(
                              (choisie) => !categorie.sousCategories.some((sous) => sous.slug === choisie),
                            ),
                          ),
                        })
                      : basculerCategorie(categorie.slug)
                  }
                />
                {categorie.nom}
                {afficherNombres && <span className="bf-nombre">({categorie.nombre})</span>}
              </label>
            </li>
          ))}
        </ul>
      </div>

      {/* Un seul bloc pour toutes les catégories cochées : un intertitre par catégorie,
          hauteur limitée (défilement) pour que la colonne ne s'allonge pas. */}
      {racinesCochees.some((racine) => racine.sousCategories.length > 0) && (
        <div className="bf-groupe">
          <h3>Sous-catégories</h3>
          <div className="bf-defile bf-sous-groupes">
            {racinesCochees
              .filter((racine) => racine.sousCategories.length > 0)
              .map((racine) => (
                <div key={racine.slug} role="group" aria-labelledby={`${prefixe}-sous-${racine.slug}`}>
                  <h4 id={`${prefixe}-sous-${racine.slug}`} className="bf-intertitre">{racine.nom}</h4>
                  <ul className="bf-liste">
                    {racine.sousCategories.map((sous) => (
                      <li key={sous.slug}>
                        <label>
                          <input
                            type="checkbox"
                            checked={categoriesCochees.includes(sous.slug)}
                            onChange={() => basculerCategorie(sous.slug)}
                          />
                          {sous.nom}
                          {afficherNombres && <span className="bf-nombre">({sous.nombre})</span>}
                        </label>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
          </div>
        </div>
      )}

      {!marqueFixe && (
        <div className="bf-groupe">
          <h3>Marques</h3>
          <ul className="bf-liste bf-defile">
            {listeMarques
              .filter((marque) => toutesMarques || marque.nombre > 0 || marquesCochees.includes(marque.slug))
              .map((marque) => (
              <li key={marque.slug}>
                <label>
                  <input
                    type="checkbox"
                    checked={marquesCochees.includes(marque.slug)}
                    onChange={() => basculerMarque(marque.slug)}
                  />
                  {marque.nom}
                  <span className="bf-nombre">({marque.nombre})</span>
                </label>
              </li>
            ))}
          </ul>
          {listeMarques.some((marque) => marque.nombre === 0) && (
            <button type="button" className="bf-plus" aria-expanded={toutesMarques} onClick={() => setToutesMarques((v) => !v)}>
              {toutesMarques
                ? "Masquer les marques sans produit"
                : `Afficher les ${listeMarques.filter((marque) => marque.nombre === 0).length} autres marques`}
            </button>
          )}
        </div>
      )}

      <div className="bf-groupe">
        <h3>Disponibilité</h3>
        <ul className="bf-liste">
          <li>
            <label>
              <input
                type="checkbox"
                checked={Boolean(recherche.inStock)}
                onChange={() => changer({ inStock: !recherche.inStock })}
              />
              En stock seulement
            </label>
          </li>
        </ul>
      </div>
    </>
  );

  return (
    <>
      <div className="fil">
        <div className="container">{rendreFilAriane(etapesFilAriane)}</div>
      </div>

      <section>
        <div className="container">
          {entete(titre)}

          <div className="boutique">
            {/* Bureau : colonne de filtres. Mobile (≤ 900 px) : masquée, les mêmes filtres s'ouvrent dans un tiroir. */}
            <aside className="boutique-filtres" aria-label="Filtres">
              <div className="bf-tete">
                <h2>Filtres</h2>
                {nbFiltres > 0 && (
                  <button
                    type="button"
                    className="bf-effacer"
                    onClick={effacerFiltres}
                  >
                    Effacer
                  </button>
                )}
              </div>

              {rendreFiltres("bf")}
            </aside>

            <div className="boutique-resultats">
              <div className="br-barre">
                <Dialog.Root open={filtresOuverts} onOpenChange={setFiltresOuverts}>
                  <Dialog.Trigger className="br-filtres-mobile">
                    <Funnel size={18} aria-hidden="true" />
                    Filtres{nbFiltres > 0 ? ` (${nbFiltres})` : ""}
                  </Dialog.Trigger>
                  <Dialog.Portal>
                    <Dialog.Overlay className="bf-tiroir-fond" />
                    <Dialog.Content className="bf-tiroir" aria-describedby={undefined}>
                      <div className="bf-tete">
                        <Dialog.Title asChild>
                          <h2>Filtres</h2>
                        </Dialog.Title>
                        {nbFiltres > 0 && (
                          <button type="button" className="bf-effacer" onClick={effacerFiltres}>
                            Effacer
                          </button>
                        )}
                        <Dialog.Close className="bf-tiroir-fermer" aria-label="Fermer les filtres">
                          <X size={20} aria-hidden="true" />
                        </Dialog.Close>
                      </div>
                      <div className="bf-tiroir-corps">{rendreFiltres("bf-tiroir")}</div>
                      <div className="bf-tiroir-pied">
                        <Dialog.Close className="bf-tiroir-voir">
                          {isLoading ? "Voir les produits" : `Voir ${total > 1 ? `les ${total} produits` : total === 1 ? "le produit" : "les résultats"}`}
                        </Dialog.Close>
                      </div>
                    </Dialog.Content>
                  </Dialog.Portal>
                </Dialog.Root>
                <span className="br-badge">
                  {total} résultat{total > 1 ? "s" : ""}
                </span>
                <div className="br-actions">
                  <label className="catalog-sort">
                    <span className="sr-only">Trier les produits</span>
                    <select
                      value={recherche.sort ?? ""}
                      onChange={(event) =>
                        changer({ sort: (event.target.value || undefined) as RechercheBoutique["sort"] })
                      }
                    >
                      <option value="">Pertinence</option>
                      <option value="price_asc">Prix croissant</option>
                      <option value="price_desc">Prix décroissant</option>
                      <option value="newest">Nouveautés</option>
                    </select>
                  </label>
                  <div className="br-vues" role="group" aria-label="Affichage">
                    <button
                      type="button"
                      className={vue === "grid" ? "on" : ""}
                      aria-pressed={vue === "grid"}
                      aria-label="Affichage en grille"
                      onClick={() => changer({ view: undefined }, true)}
                    >
                      ▦
                    </button>
                    <button
                      type="button"
                      className={vue === "list" ? "on" : ""}
                      aria-pressed={vue === "list"}
                      aria-label="Affichage en liste"
                      onClick={() => changer({ view: "list" }, true)}
                    >
                      ☰
                    </button>
                  </div>
                </div>
              </div>

              {nbFiltres > 0 || texteRecherche ? (
                <ul className="br-pastilles" aria-label="Filtres actifs">
                  {texteRecherche && (
                    <li>
                      <button
                        type="button"
                        onClick={() => changer({ q: undefined })}
                        aria-label={`Retirer la recherche « ${texteRecherche} »`}
                      >
                        « {texteRecherche} » <X size={12} weight="bold" aria-hidden="true" />
                      </button>
                    </li>
                  )}
                  {categoriesCochees
                    // Une racine affinée par ses sous-catégories n'a pas sa propre pastille.
                    .filter(
                      (slug) =>
                        !arbre
                          .find((categorie) => categorie.slug === slug)
                          ?.sousCategories.some((sous) => categoriesCochees.includes(sous.slug)),
                    )
                    .map((slug) => (
                    <li key={`c-${slug}`}>
                      <button type="button" onClick={() => basculerCategorie(slug)} aria-label={`Retirer ${nomCategorie(slug)}`}>
                        {nomCategorie(slug)} <X size={12} weight="bold" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                  {marquesCochees.map((slug) => (
                    <li key={`m-${slug}`}>
                      <button type="button" onClick={() => basculerMarque(slug)} aria-label={`Retirer ${nomMarque(slug)}`}>
                        {nomMarque(slug)} <X size={12} weight="bold" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                  {recherche.maxPrice ? (
                    <li>
                      <button type="button" onClick={() => changer({ maxPrice: undefined })} aria-label="Retirer le prix maximum">
                        Jusqu'à {formatPrix(recherche.maxPrice)} <X size={12} weight="bold" aria-hidden="true" />
                      </button>
                    </li>
                  ) : null}
                  {recherche.inStock ? (
                    <li>
                      <button type="button" onClick={() => changer({ inStock: undefined })} aria-label="Retirer le filtre En stock">
                        En stock <X size={12} weight="bold" aria-hidden="true" />
                      </button>
                    </li>
                  ) : null}
                  <li>
                    <button
                      type="button"
                      className="br-pastilles-effacer"
                      onClick={() => changer({ q: undefined, category: undefined, brand: undefined, maxPrice: undefined, inStock: undefined })}
                    >
                      Tout effacer
                    </button>
                  </li>
                </ul>
              ) : null}

              {isLoading ? (
                <div className="loading-state">Chargement des produits...</div>
              ) : error ? (
                <div className="error-state" role="alert">
                  {messageIndisponibiliteCatalogue(error) ??
                    (error instanceof ApiError && error.status === 400 ? error.message : "Impossible de charger la boutique.")}
                </div>
              ) : products.length === 0 ? (
                <div className="br-vide" role="status">
                  <svg className="br-vide-icone" viewBox="0 0 24 24" width="44" height="44" aria-hidden="true">
                    <path
                      d="M3 4h18l-7 8.5V19l-4 2v-8.5L3 4z"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <h3>Aucun produit trouvé</h3>
                  <p>
                    {texteRecherche
                      ? `Aucun produit ne correspond à « ${texteRecherche} » : vérifiez l'orthographe ou essayez un autre mot.`
                      : "Essayez de modifier vos critères de recherche"}
                  </p>
                  {nbFiltres > 0 && (
                    <button type="button" className="br-vide-bouton" onClick={effacerFiltres}>
                      Effacer tous les filtres
                    </button>
                  )}
                </div>
              ) : (
                <div className={`br-grille${vue === "list" ? " liste" : ""}`} id="prodsBoutique">
                  {products.map((product) => {
                    const id = String(product.id);
                    return (
                      <CarteProduit
                        key={id}
                        produit={product}
                        favori={estFavori(id)}
                        enAjout={addingProductId === id}
                        ajoutDesactive={addToCart.isPending}
                        masquerMarque={Boolean(marqueFixe)}
                        onFavori={() => basculerFavori(id)}
                        onAjouter={() => ajouterAuPanier(id)}
                      />
                    );
                  })}
                </div>
              )}

              {!isLoading && !error && total > PAR_PAGE && (
                <nav className="br-pagination" aria-label="Pagination catalogue">
                  <button
                    type="button"
                    disabled={page === 1}
                    aria-label="Première page"
                    onClick={() => allerPage(1)}
                  >
                    <CaretLineLeft size={16} weight="bold" aria-hidden="true" />
                  </button>
                  <button type="button" disabled={page === 1} onClick={() => allerPage(page - 1)}>
                    <CaretLeft size={16} weight="bold" aria-hidden="true" />
                    Précédent
                  </button>
                  {pagesVisibles.map((numero) => (
                    <button
                      key={numero}
                      type="button"
                      className={numero === page ? "on" : ""}
                      aria-current={numero === page ? "page" : undefined}
                      aria-label={`Page ${numero}`}
                      onClick={() => allerPage(numero)}
                    >
                      {numero}
                    </button>
                  ))}
                  <button type="button" disabled={page >= nbPages} onClick={() => allerPage(page + 1)}>
                    Suivant
                    <CaretRight size={16} weight="bold" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={page >= nbPages}
                    aria-label="Dernière page"
                    onClick={() => allerPage(nbPages)}
                  >
                    <CaretLineRight size={16} weight="bold" aria-hidden="true" />
                  </button>
                </nav>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
