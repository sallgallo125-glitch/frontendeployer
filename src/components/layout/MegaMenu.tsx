import { useEffect, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, CaretDown, CaretRight, SquaresFour, X } from "@phosphor-icons/react";
import { useCategories } from "@/domains/catalog/queries/useCategories";
import { useProducts } from "@/domains/catalog/queries/useProducts";
import { categoriesAvecReferentiel } from "@/domains/catalog/utils/filtresBoutique";
import {
  categoriesRacines,
  marquesDesProduits,
  meilleurePromotion,
  photoSousCategorie,
  photosParSousCategorie,
  totalProduits,
  trouverContenuUnivers,
} from "@/domains/catalog/utils/megaMenu";
import { libelleFinPromotion } from "@/domains/catalog/utils/promotion";
import type { Category } from "@/types/catalog";

/** En dessous de cette hauteur d'écran (px), la barre de navigation remonte à l'ouverture (même valeur que mega-menu.css). */
const HAUTEUR_ECRAN_BASSE = 560;

/** Petits écrans : le menu s'ouvre en tiroir latéral (même valeur que mega-menu.css). */
const PLEIN_ECRAN = "(max-width: 860px)";

const formatNombre = (n: number) => new Intl.NumberFormat("fr-FR").format(n);
const libelleProduits = (n: number) => `${formatNombre(n)} produit${n > 1 ? "s" : ""}`;

/**
 * Méga-menu « rayonnage » : les univers à gauche, le contenu de l'univers survolé
 * au centre (sous-catégories, nouveautés, marques — tout vient du catalogue), une
 * offre mise en avant à droite et les engagements en pied.
 */
export function MegaMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data: categories } = useCategories();
  // Comme les filtres de la boutique : le référentiel (catégories vides comprises) relié au catalogue.
  const racines = categoriesRacines(categories ? categoriesAvecReferentiel(categories) : []);
  const total = totalProduits(racines);
  const [actif, setActif] = useState(0);
  // Tiroir mobile : univers déplié dans l'accordéon (aucun par défaut).
  const [deplie, setDeplie] = useState<string | null>(null);
  const survol = useRef<ReturnType<typeof setTimeout>>(undefined);
  const boutons = useRef<(HTMLButtonElement | null)[]>([]);
  const contenuRef = useRef<HTMLDivElement>(null);
  const panneauRef = useRef<HTMLDivElement>(null);

  useEffect(() => () => clearTimeout(survol.current), []);

  // Tiroir mobile : la page dessous ne défile plus tant qu'il est ouvert.
  useEffect(() => {
    if (!open || !window.matchMedia(PLEIN_ECRAN).matches) return;
    const avant = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = avant;
    };
  }, [open]);

  // Écran peu haut (téléphone en paysage) : l'en-tête occupe presque tout l'écran.
  // À l'ouverture, la barre de navigation remonte en haut pour laisser la place au menu.
  // Le haut de l'en-tête (logo, recherche) reste collé : la barre s'arrête juste dessous,
  // et le menu prend exactement la hauteur qui reste.
  useEffect(() => {
    const panneau = panneauRef.current;
    if (
      !open ||
      !panneau ||
      window.innerHeight >= HAUTEUR_ECRAN_BASSE ||
      window.matchMedia(PLEIN_ECRAN).matches
    )
      return;
    const barre = document.getElementById("btnMega")?.closest("nav");
    const entete = document.querySelector<HTMLElement>("header.entete");
    if (!barre) return;
    const hauteurCollee =
      entete && getComputedStyle(entete).position === "sticky" ? entete.offsetHeight : 0;
    window.scrollTo({ top: window.scrollY + barre.getBoundingClientRect().top - hauteurCollee });
    // Deux images d'attente : la page a fini de défiler avant la mesure.
    let raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => {
        const place = window.innerHeight - panneau.getBoundingClientRect().top - 8;
        panneau.style.maxHeight = `${Math.max(place, 160)}px`;
      });
    });
    return () => {
      cancelAnimationFrame(raf);
      panneau.style.maxHeight = "";
    };
  }, [open]);

  const index = Math.min(actif, Math.max(racines.length - 1, 0));
  const univers = racines[index];

  // Petit délai au survol : un trajet en diagonale vers le contenu ne change pas d'univers.
  const survoler = (i: number) => {
    clearTimeout(survol.current);
    survol.current = setTimeout(() => setActif(i), 90);
  };

  const clavier = (event: KeyboardEvent<HTMLButtonElement>, i: number) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const suivant = (i + (event.key === "ArrowDown" ? 1 : -1) + racines.length) % racines.length;
      boutons.current[suivant]?.focus();
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      contenuRef.current?.querySelector<HTMLAnchorElement>(".mm-subs a, .mm-seeall")?.focus();
    }
  };

  return (
    <div
      className={`mega mega-rayon ${open ? "on" : ""}`}
      id="mega"
      role="region"
      aria-label="Toutes les catégories"
      // Tiroir mobile : un appui sur le fond assombri (hors du panneau) ferme le menu.
      // pointerdown et non click : le clic qui suit le toucher d'ouverture tomberait sur le fond.
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="mm-panel" ref={panneauRef}>
        {/* En-tête du tiroir (petits écrans seulement, voir mega-menu.css). */}
        <div className="mm-mobile-tete">
          <span>Catégories</span>
          <button type="button" aria-label="Fermer le menu" onClick={onClose}>
            <X size={22} weight="bold" aria-hidden="true" />
          </button>
        </div>
        {/* Tiroir mobile : univers en accordéon, sous-catégories dépliées sous l'univers. */}
        <ul className="mm-accordeon">
          {racines.map((categorie) => {
            const contenu = trouverContenuUnivers(categorie);
            const ouvert = deplie === categorie.id;
            const enfants = categorie.children ?? [];
            return (
              <li key={categorie.id}>
                <button
                  type="button"
                  className={ouvert ? "on" : undefined}
                  aria-expanded={ouvert}
                  onClick={() => setDeplie(ouvert ? null : categorie.id)}
                >
                  <span className="mm-ci">
                    {contenu ? (
                      <img src={`/mega-menu/${contenu.image}-icone.webp`} alt="" loading="lazy" />
                    ) : categorie.imageUrl ? (
                      <img src={categorie.imageUrl} alt="" loading="lazy" />
                    ) : (
                      <SquaresFour size={20} aria-hidden="true" />
                    )}
                  </span>
                  <span className="mm-acc-nom">{categorie.name}</span>
                  <CaretDown className="mm-acc-caret" size={16} weight="bold" aria-hidden="true" />
                </button>
                {ouvert && (
                  <ul className="mm-acc-subs">
                    <li>
                      <Link to="/shop" search={{ category: categorie.slug }} className="mm-acc-tout" onClick={onClose}>
                        {typeof categorie.productCount === "number" && categorie.productCount > 0
                          ? `Tout voir (${formatNombre(categorie.productCount)})`
                          : "Tout voir"}
                        <ArrowRight size={14} weight="bold" aria-hidden="true" />
                      </Link>
                    </li>
                    {enfants.map((enfant) => (
                      <li key={enfant.id}>
                        <Link to="/shop" search={{ category: enfant.slug }} onClick={onClose}>
                          {enfant.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
          <li className="mm-acc-liens">
            <Link to="/shop" onClick={onClose}>
              Toute la boutique
            </Link>
            <Link to="/offres" className="rouge" onClick={onClose}>
              Promotions en cours
            </Link>
          </li>
        </ul>
        <div className="mm-rail" role="menu" aria-orientation="vertical">
          {racines.map((categorie, i) => {
            const contenu = trouverContenuUnivers(categorie);
            return (
              <button
                key={categorie.id}
                ref={(el) => {
                  boutons.current[i] = el;
                }}
                type="button"
                role="menuitem"
                className={i === index ? "on" : undefined}
                aria-current={i === index}
                onMouseEnter={() => survoler(i)}
                onMouseLeave={() => clearTimeout(survol.current)}
                onFocus={() => setActif(i)}
                onClick={() => setActif(i)}
                onKeyDown={(event) => clavier(event, i)}
              >
                <span className="mm-ci">
                  {contenu ? (
                    <img src={`/mega-menu/${contenu.image}-icone.webp`} alt="" loading="lazy" />
                  ) : categorie.imageUrl ? (
                    <img src={categorie.imageUrl} alt="" loading="lazy" />
                  ) : (
                    <SquaresFour size={22} aria-hidden="true" />
                  )}
                </span>
                <span className="mm-cn">
                  {categorie.name}
                  {typeof categorie.productCount === "number" && (
                    <small>{libelleProduits(categorie.productCount)}</small>
                  )}
                </span>
                <CaretRight className="mm-chev" size={16} weight="bold" aria-hidden="true" />
              </button>
            );
          })}
          <div className="mm-all">
            <Link to="/shop" onClick={onClose}>
              <ArrowRight size={16} weight="bold" aria-hidden="true" />
              {total === null
                ? "Toute la boutique"
                : `Toute la boutique, ${libelleProduits(total)}`}
            </Link>
            <Link to="/offres" className="rouge" onClick={onClose}>
              <ArrowRight size={16} weight="bold" aria-hidden="true" />
              Promotions en cours
            </Link>
          </div>
        </div>

        {univers ? (
          <ContenuUnivers
            categorie={univers}
            ouvert={open}
            onClose={onClose}
            contenuRef={contenuRef}
          />
        ) : (
          <div className="mm-content mm-large mm-vide">Chargement des catégories…</div>
        )}
      </div>
    </div>
  );
}

function ContenuUnivers({
  categorie,
  ouvert,
  onClose,
  contenuRef,
}: {
  categorie: Category;
  ouvert: boolean;
  onClose: () => void;
  contenuRef: RefObject<HTMLDivElement | null>;
}) {
  const contenu = trouverContenuUnivers(categorie);
  // Photos des sous-catégories et marques : lues dans les produits de l'univers, seulement menu
  // ouvert ; un univers vide (absent de l'ERP) n'est pas demandé.
  const { data } = useProducts(
    { category: categorie.slug, sort: "newest", pageSize: 100 },
    { enabled: ouvert && (categorie.productCount ?? 0) > 0 },
  );
  const produits = data?.data ?? [];
  const marques = marquesDesProduits(produits);
  // Offre : la vraie meilleure remise de l'univers (ERP) ; sans promotion en cours, le texte de l'univers.
  const promo = meilleurePromotion(produits);
  const enfants = categorie.children ?? [];
  const photos = photosParSousCategorie(
    produits,
    enfants.map((e) => e.slug),
  );
  const lienOffre = (
    <>
      {contenu?.offre.action} <ArrowRight size={16} weight="bold" aria-hidden="true" />
    </>
  );

  return (
    <>
      <div className={`mm-content${contenu ? "" : " mm-large"}`} ref={contenuRef}>
        <div className="mm-chead">
          <div>
            <h2>{categorie.name}</h2>
            {contenu && <p>{contenu.accroche}</p>}
          </div>
          <Link
            to="/shop"
            search={{ category: categorie.slug }}
            className="mm-seeall"
            onClick={onClose}
          >
            {categorie.productCount === 0
              ? "Voir la catégorie"
              : typeof categorie.productCount === "number"
                ? `Voir les ${libelleProduits(categorie.productCount)}`
                : "Voir les produits"}
            <ArrowRight size={16} weight="bold" aria-hidden="true" />
          </Link>
        </div>

        {enfants.length > 0 && (
          <ul className="mm-subs">
            {enfants.map((enfant) => {
              const photo = photoSousCategorie(enfant.name) ?? photos.get(enfant.slug);
              return (
                <li key={enfant.id}>
                  <Link
                    to="/shop"
                    search={{ category: enfant.slug }}
                    title={enfant.name}
                    onClick={onClose}
                  >
                    <span className="mm-ph">
                      {photo ? (
                        <img src={photo} alt="" loading="lazy" />
                      ) : contenu ? (
                        <img
                          className="mm-fb"
                          src={`/mega-menu/${contenu.image}-icone.webp`}
                          alt=""
                          loading="lazy"
                        />
                      ) : (
                        <SquaresFour className="mm-fb-ico" size={28} aria-hidden="true" />
                      )}
                    </span>
                    <span className="mm-lb">{enfant.name}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}

        {marques.length > 0 && (
          <div className="mm-brands">
            <span>Marques</span>
            {marques.map((marque) => (
              <Link
                key={marque.slug}
                to="/shop"
                search={{ category: categorie.slug, brand: marque.slug }}
                onClick={onClose}
              >
                {marque.name}
              </Link>
            ))}
          </div>
        )}
      </div>

      {contenu && promo && (
        <div className="mm-feature">
          <div className="mm-offer">
            <span className="mm-ring" />
            <svg className="mm-swoosh" viewBox="0 0 200 70" aria-hidden="true">
              <path d="M2 62C30 24 120-2 198 16 128 6 46 26 2 62Z" />
            </svg>
            <span className="mm-tag">Promotion en cours</span>
            <h3>
              –{promo.discountPercent} % sur {promo.name}
            </h3>
            <p>
              {formatNombre(promo.salePriceXof)} FCFA au lieu de {formatNombre(promo.compareAtPriceXof ?? 0)} FCFA
              {libelleFinPromotion(promo.promotion) ? ` · ${libelleFinPromotion(promo.promotion)}` : ""}
            </p>
            <img src={promo.primaryImageUrl || `/mega-menu/${contenu.image}-offre.webp`} alt="" loading="lazy" />
            <Link to="/products/$slug" params={{ slug: promo.slug }} onClick={onClose}>
              Voir le produit <ArrowRight size={16} weight="bold" aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}

      {contenu && !promo && (
        <div className="mm-feature">
          <div className="mm-offer">
            <span className="mm-ring" />
            <svg className="mm-swoosh" viewBox="0 0 200 70" aria-hidden="true">
              <path d="M2 62C30 24 120-2 198 16 128 6 46 26 2 62Z" />
            </svg>
            <span className="mm-tag">{contenu.offre.etiquette}</span>
            <h3>{contenu.offre.titre}</h3>
            <p>{contenu.offre.texte}</p>
            <img src={`/mega-menu/${contenu.image}-offre.webp`} alt="" loading="lazy" />
            {contenu.offre.lien ? (
              <a href={contenu.offre.lien} onClick={onClose}>
                {lienOffre}
              </a>
            ) : (
              <Link to="/shop" search={{ category: categorie.slug }} onClick={onClose}>
                {lienOffre}
              </Link>
            )}
          </div>
        </div>
      )}
    </>
  );
}
