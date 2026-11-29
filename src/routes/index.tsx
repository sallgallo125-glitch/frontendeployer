import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Header } from "@/components/layout/Header";
import { OrderTrackingCard } from "@/domains/delivery/components/OrderTrackingCard";
import { CertificatePreview, useCertifications } from "@/domains/certification";
import { useCategories } from "@/domains/catalog/queries/useCategories";
import { useProducts } from "@/domains/catalog/queries/useProducts";
import { useBrands } from "@/domains/catalog/queries/useBrands";
import { BrandLogo } from "@/components/catalog/BrandLogo";
import { ProductCard } from "@/components/catalog/ProductCard";
import { CarteProduit } from "@/components/catalog/CarteProduit";
import { AnimatedCarousel } from "@/components/ui/AnimatedCarousel";
import { InfiniteMarquee } from "@/components/ui/InfiniteMarquee";
import { useAddToCart } from "@/domains/cart/mutations/useAddToCart";
import { useToggleFavorite } from "@/domains/customer/mutations/useToggleFavorite";
import { useFavorites } from "@/domains/customer/queries/useFavorites";
import { getCategoryImage, getEmojiForBrand, isImageSource } from "@/lib/categoryImages";
import {
  Truck,
  ShieldCheck,
  CreditCard,
  Wrench,
  ArrowCounterClockwise,
  Handshake,
  Certificate,
  CheckCircle,
  Star,
  Desktop,
  Lightning,
  DeviceMobile,
  Broadcast,
  GameController,
  Fire,
  Sparkle,
  Tag,
  SquaresFour,
} from "@phosphor-icons/react";

export const Route = createFileRoute("/")({
  component: HomePage,
});

import { UNIVERSE_PRODUCTS } from "@/data/universeProducts";
import { useApparitionAuDefilement } from "@/lib/useApparitionAuDefilement";

// Liste complète des 11 partenaires officiels certifiés
const PARTENAIRES_OFFICIELS = [
  {
    id: "hp",
    name: "HP",
    slug: "hp",
    logoUrl: "/logos/partenaires/hp.svg",
    label: "Partenaire Amplify Power",
    theme: "amplify",
  },
  {
    id: "mpower",
    name: "mPower",
    slug: "mpower",
    logoUrl: "/logos/partenaires/mpower.svg",
    label: "Partenaire Amplify Power",
    theme: "amplify",
  },
  {
    id: "adlink",
    name: "ADLINK",
    slug: "adlink",
    logoUrl: "/logos/partenaires/adlink.svg",
    label: "Partenaire Amplify Power",
    theme: "amplify",
  },
  {
    id: "canon",
    name: "Canon",
    slug: "canon",
    logoUrl: "/logos/marques/canon.svg",
    label: "Partenaire Gold",
    theme: "gold",
  },
  {
    id: "lenovo",
    name: "Lenovo",
    slug: "lenovo",
    logoUrl: "/logos/partenaires/lenovo.svg",
    label: "Partenaire Gold",
    theme: "gold",
  },
  {
    id: "epson",
    name: "Epson",
    slug: "epson",
    logoUrl: "/logos/marques/epson.svg",
    label: "Partenaire Agréé",
    theme: "agree",
  },
  {
    id: "apple",
    name: "Apple",
    slug: "apple",
    logoUrl: "/logos/partenaires/apple.svg",
    label: "Revendeur Authorised",
    theme: "authorised",
  },
  {
    id: "kaspersky",
    name: "Kaspersky",
    slug: "kaspersky",
    logoUrl: "/logos/partenaires/kaspersky.svg",
    label: "Revendeur Agréé",
    theme: "agree",
  },
  {
    id: "hikvision",
    name: "Hikvision",
    slug: "hikvision",
    logoUrl: "/logos/marques/hikvision.svg",
    label: "Distributeur Agréé National",
    theme: "national",
  },
  {
    id: "hiksemi",
    name: "Hiksemi",
    slug: "hiksemi",
    logoUrl: "/logos/partenaires/hiksemi.svg",
    label: "Distributeur Agréé National",
    theme: "national",
  },
  {
    id: "endan",
    name: "Endan",
    slug: "endan",
    logoUrl: "/logos/partenaires/endan.svg",
    label: "Distributeur Agréé National",
    theme: "national",
  },
];

// Liste des 8 certificats officiels au format PNG
// isLandscape = true → image stockée en portrait mais contenu paysage (texte pivoté 90°)
/* Les agréments sont servis par GET /v1/certifications : aucune adresse de
   fichier ne transite par la page. */



function HomePage() {
  const navigate = useNavigate();
  const { data: productsData, isLoading, error } = useProducts({});
  const addToCart = useAddToCart();
  const toggleFavorite = useToggleFavorite();
  const { data: favoritesData } = useFavorites();
  // Marques, partenaires et bandeaux viennent tous de la même source (GET /brands).
  const { data: brandsData } = useBrands();
  const marques = brandsData ?? [];
  const partenaires = marques.filter((marque) => Boolean(marque.partnerLabel) && marque.slug !== 'samsung');
  const moitieMarques = Math.ceil(marques.length / 2);
  const rubansMarques = [marques.slice(0, moitieMarques), marques.slice(moitieMarques)];

  const [addingProductId, setAddingProductId] = useState<string | null>(null);
  const [localFavorites, setLocalFavorites] = useState<Set<string>>(new Set());
  const [heroSlide, setHeroSlide] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const duoRef = useRef<HTMLDivElement>(null);
  // Sections qui apparaissent au défilement (animations de l'accueil, référence Apple).
  const accueilRef = useRef<HTMLElement>(null);
  useApparitionAuDefilement(accueilRef);

  // Mobile : les cartes Fidélité / Carte cadeau défilent seules toutes les 5 s
  // (pause dès que l'utilisateur touche le carrousel, désactivé si « réduire les animations »).
  useEffect(() => {
    const piste = duoRef.current;
    if (!piste) return;
    const mobile = window.matchMedia("(max-width: 768px)");
    const calme = window.matchMedia("(prefers-reduced-motion: reduce)");
    let pauseJusqua = 0;
    const pause = () => {
      pauseJusqua = Date.now() + 8000;
    };
    // Échelle des visuels posés sur les images (largeur de carte ÷ 570 px, largeur desktop de référence).
    const echelle = new ResizeObserver(() => {
      for (const carte of Array.from(piste.children) as HTMLElement[]) {
        carte.style.setProperty("--dp-echelle", String(Math.min(1, carte.offsetWidth / 570)));
      }
    });
    echelle.observe(piste);
    piste.addEventListener("pointerdown", pause, { passive: true });
    piste.addEventListener("touchstart", pause, { passive: true });
    piste.addEventListener("wheel", pause, { passive: true });
    const timer = window.setInterval(() => {
      if (!mobile.matches || calme.matches || Date.now() < pauseJusqua || document.hidden) return;
      const cartes = Array.from(piste.children) as HTMLElement[];
      if (cartes.length < 2) return;
      const centre = piste.scrollLeft + piste.clientWidth / 2;
      const actuelle = cartes.reduce((meilleure, carte, i) =>
        Math.abs(carte.offsetLeft + carte.offsetWidth / 2 - centre) <
        Math.abs(cartes[meilleure]!.offsetLeft + cartes[meilleure]!.offsetWidth / 2 - centre)
          ? i
          : meilleure, 0);
      const suivante = cartes[(actuelle + 1) % cartes.length]!;
      piste.scrollTo({
        left: suivante.offsetLeft - (piste.clientWidth - suivante.offsetWidth) / 2,
        behavior: "smooth",
      });
    }, 5000);
    return () => {
      window.clearInterval(timer);
      echelle.disconnect();
      piste.removeEventListener("pointerdown", pause);
      piste.removeEventListener("touchstart", pause);
      piste.removeEventListener("wheel", pause);
    };
  }, []);
  const [promosPaused, setPromosPaused] = useState(false);

  const scrollPromos = (direction: 'left' | 'right') => {
    const grid = document.getElementById('promosGrid');
    if (grid) {
      const scrollAmount = 300;
      const maxScroll = grid.scrollWidth - grid.clientWidth;

      if (direction === 'left') {
        grid.scrollBy({ left: -scrollAmount, behavior: 'smooth' });
      } else {
        if (grid.scrollLeft >= maxScroll - 10) {
          grid.scrollTo({ left: 0, behavior: 'smooth' });
        } else {
          grid.scrollBy({ left: scrollAmount, behavior: 'smooth' });
        }
      }
    }
  };

  useEffect(() => {
    if (heroPaused) return;
    const timer = window.setInterval(() => {
      setHeroSlide((current) => (current + 1) % 3);
    }, 4800);
    return () => window.clearInterval(timer);
  }, [heroPaused]);

  useEffect(() => {
    if (promosPaused) return;
    const timer = window.setInterval(() => {
      scrollPromos('right');
    }, 4000);
    return () => window.clearInterval(timer);
  }, [promosPaused]);

  // Produits de l'API uniquement : jamais de produits de démonstration inventés
  // si l'API échoue ou ne renvoie rien (la section affiche alors son état vide).
  const products = productsData?.data ?? [];

  type ProductFilter = "bestsellers" | "new" | "promos" | "top_rated";
  const [activeFilter, setActiveFilter] = useState<ProductFilter>("bestsellers");

  // Filtre pour la seconde section de 8 produits par catégorie/univers
  type UniverseCategory = "all" | "informatique" | "electromenager" | "smartphones" | "reseau" | "gaming";
  const [categoryTab, setCategoryTab] = useState<UniverseCategory>("all");

  // Onglet actif pour la section Partenaires & Certifications
  const [trustTab, setTrustTab] = useState<"partenaires" | "certifications">("partenaires");
  // Certificat sélectionné pour la modale grand format (Lightbox)
  const certifications = useCertifications().data ?? [];

  // Mode ERP : la section « rayons » lit le catalogue de l'ERP (catégories
  // principales et produits par catégorie) au lieu de la sélection codée en dur.
  const catalogueViaErp = import.meta.env["VITE_CATALOGUE_SOURCE"] === "erp";
  const [rayonErp, setRayonErp] = useState("");
  const { data: categoriesErp } = useCategories();
  const { data: produitsRayonErp } = useProducts({ ...(rayonErp ? { category: rayonErp } : {}), pageSize: 10 });

  const universeDisplayProducts = useMemo(() => {
    let list: Array<NonNullable<(typeof UNIVERSE_PRODUCTS)[number]>> = [];
    if (categoryTab === "all") {
      list = [
        UNIVERSE_PRODUCTS[0],
        UNIVERSE_PRODUCTS[8],
        UNIVERSE_PRODUCTS[16],
        UNIVERSE_PRODUCTS[24],
        UNIVERSE_PRODUCTS[32],
        UNIVERSE_PRODUCTS[10],
        UNIVERSE_PRODUCTS[1],
        UNIVERSE_PRODUCTS[25],
        UNIVERSE_PRODUCTS[33],
        UNIVERSE_PRODUCTS[17],
      ].filter((p): p is NonNullable<(typeof UNIVERSE_PRODUCTS)[number]> => p != null);
    } else {
      list = UNIVERSE_PRODUCTS.filter((p): p is NonNullable<(typeof UNIVERSE_PRODUCTS)[number]> => p != null && p.category === categoryTab);
    }
    return list.slice(0, 10);
  }, [categoryTab]);

  const filteredProducts = useMemo(() => {
    const list = [...products];

    switch (activeFilter) {
      case "bestsellers":
        return [...list].sort((a, b) => {
          const isTopA = a.tags?.some((t: string) => /top|vente|populaire/i.test(t)) ? 1 : 0;
          const isTopB = b.tags?.some((t: string) => /top|vente|populaire/i.test(t)) ? 1 : 0;
          if (isTopB !== isTopA) return isTopB - isTopA;
          return (b.ratingCount || 0) - (a.ratingCount || 0);
        });

      case "new":
        return [...list].sort((a, b) => {
          const isNewA = a.tags?.some((t: string) => /nouvea|new/i.test(t)) ? 1 : 0;
          const isNewB = b.tags?.some((t: string) => /nouvea|new/i.test(t)) ? 1 : 0;
          if (isNewB !== isNewA) return isNewB - isNewA;
          return String(b.id).localeCompare(String(a.id));
        });

      case "promos":
        return [...list].sort((a, b) => {
          const hasPromoA = Boolean(
            (a.compareAtPriceXof && a.compareAtPriceXof > a.salePriceXof) ||
            a.tags?.some((t: string) => /promo|%|remise/i.test(t))
          );
          const hasPromoB = Boolean(
            (b.compareAtPriceXof && b.compareAtPriceXof > b.salePriceXof) ||
            b.tags?.some((t: string) => /promo|%|remise/i.test(t))
          );
          if (hasPromoA && !hasPromoB) return -1;
          if (!hasPromoA && hasPromoB) return 1;

          const discountA = a.compareAtPriceXof && a.compareAtPriceXof > a.salePriceXof
            ? (a.compareAtPriceXof - a.salePriceXof) / a.compareAtPriceXof
            : 0;
          const discountB = b.compareAtPriceXof && b.compareAtPriceXof > b.salePriceXof
            ? (b.compareAtPriceXof - b.salePriceXof) / b.compareAtPriceXof
            : 0;
          return discountB - discountA;
        });

      case "top_rated":
        return [...list].sort((a, b) => {
          const ratingA = (a as any).ratingAverage ?? (a.ratingCount > 50 ? 4.9 : 4.6);
          const ratingB = (b as any).ratingAverage ?? (b.ratingCount > 50 ? 4.9 : 4.6);
          if (ratingB !== ratingA) return ratingB - ratingA;
          return (b.ratingCount || 0) - (a.ratingCount || 0);
        });

      default:
        return list;
    }
  }, [products, activeFilter]);

  const displayProducts = useMemo(() => {
    if (filteredProducts.length === 0) return [];
    if (filteredProducts.length <= 5) {
      return [...filteredProducts, ...filteredProducts, ...filteredProducts].slice(0, 10);
    }
    return filteredProducts.slice(0, 10);
  }, [filteredProducts]);

  const favorites = favoritesData?.data ?? [];
  // Actions des cartes produit (composant CarteProduit, commun avec la boutique).
  const estFavoriAccueil = (id: string) => favorites.some((f) => f.productId === id) || localFavorites.has(id);
  const basculerFavoriAccueil = (id: string) => {
    const favori = estFavoriAccueil(id);
    const suivants = new Set(localFavorites);
    if (favori) suivants.delete(id);
    else suivants.add(id);
    setLocalFavorites(suivants);
    toggleFavorite.mutate({ productId: id, favorite: !favori });
  };
  const ajouterAuPanierAccueil = (id: string) => {
    setAddingProductId(id);
    addToCart.mutate(
      { productId: id, quantity: 1 },
      { onSuccess: () => setAddingProductId(null), onError: () => setAddingProductId(null) },
    );
  };

  // Fonction helper pour obtenir un emoji selon la marque

  // Animation des carrousels publicitaires et rubans de marques
  useEffect(() => {
    const intervals: NodeJS.Timeout[] = [];

    const initCarousels = () => {
      const carousels = document.querySelectorAll('.pub-carrousel');

      carousels.forEach(carrousel => {
        const slides = carrousel.querySelectorAll('.pub-slide');
        const puces = carrousel.parentElement?.querySelector('.pub-puces')?.querySelectorAll('span');
        let currentIndex = 0;

        const showSlide = (index: number) => {
          slides.forEach((slide, i) => {
            slide.classList.toggle('on', i === index);
          });

          if (puces) {
            puces.forEach((puce, i) => {
              puce.classList.toggle('on', i === index);
            });
          }
        };

        const nextSlide = () => {
          currentIndex = (currentIndex + 1) % slides.length;
          showSlide(currentIndex);
        };

        const interval = setInterval(nextSlide, 4000);
        intervals.push(interval);
      });
    };

    // FAQ Accordion
    const initFAQ = () => {
      const faqItems = document.querySelectorAll('.faq-item');

      faqItems.forEach(item => {
        const question = item.querySelector('.faq-q') as HTMLButtonElement;
        if (question) {
          question.addEventListener('click', () => {
            const isOpen = item.classList.contains('on');

            // Fermer tous les autres items
            faqItems.forEach(otherItem => {
              if (otherItem !== item) {
                otherItem.classList.remove('on');
              }
            });

            // Toggle l'item actuel
            item.classList.toggle('on', !isOpen);
          });
        }
      });
    };

    // Attendre que le DOM soit prêt
    const timeout = setTimeout(() => {
      initCarousels();
      initFAQ();
    }, 100);

    return () => {
      clearTimeout(timeout);
      intervals.forEach(interval => clearInterval(interval));
    };
  }, []);

  return (
    <>
      <Header />

      <div className="alerte" id="alerte" role="status"></div>



      <div className="alerte" id="alerte" role="status"></div>

      <main id="accueil" className="page on" ref={accueilRef}>
        <section className="hero">
          <div className="container hero-in">
            <div
              className="hero-diapo"
              id="heroDiapo"
              onMouseEnter={() => setHeroPaused(true)}
              onMouseLeave={() => setHeroPaused(false)}
            >
              {/* Les 3 vues sont superposées et chargées d'emblée : le fondu ne montre jamais un cadre vide. */}
              <div className="hd-piste">
                <figure className={`hd-vue ${heroSlide === 0 ? "on" : ""}`} aria-hidden={heroSlide !== 0}>
                  <img
                    src="/logos/qqq.jpg"
                    alt="Showroom LO Multimédia"
                    fetchPriority="high"
                  />
                </figure>
                <figure className={`hd-vue ${heroSlide === 1 ? "on" : ""}`} aria-hidden={heroSlide !== 1}>
                  <img
                    src="/logos/tel.jpg"
                    alt="Showroom LO Multimédia à Dakar"
                  />
                </figure>
                <figure className={`hd-vue ${heroSlide === 2 ? "on" : ""}`} aria-hidden={heroSlide !== 2}>
                  <img
                    src="/logos/banner2.jpg"
                    alt="Sélection de produits high-tech"
                  />
                </figure>
              </div>
              <div className="hd-puces" id="hdPuces" aria-label="Vues du carrousel">
                {[0, 1, 2].map((index) => (
                  <span
                    key={index}
                    className={heroSlide === index ? "on" : undefined}
                    role="button"
                    tabIndex={0}
                    aria-label={`Afficher la vue ${index + 1}`}
                    onClick={() => setHeroSlide(index)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") setHeroSlide(index);
                    }}
                  />
                ))}
              </div>
            </div>
            {/* Seul titre principal de l'accueil : invisible, mais gardé pour les lecteurs d'écran et le référencement. */}
            <h1 className="sr-only-lo">Bienvenue dans votre boutique high-tech de confiance au Sénégal</h1>
          </div>
        </section>

        <div className="confiance">
          {/* Défile à l'horizontale sur mobile : atteignable au clavier. */}
          <div className="container" tabIndex={0} role="region" aria-label="Nos engagements">
            <div className="conf">
              <span className="ic" aria-hidden="true">
                <Truck size={22} weight="duotone" />
              </span>
              <span>
                <b>Livraison Sénégal</b>
                <small>Dakar en 24 h · Régions 48-72 h</small>
              </span>
            </div>
            <div className="conf">
              <span className="ic" aria-hidden="true">
                <ShieldCheck size={22} weight="duotone" />
              </span>
              <span>
                <b>Produits originaux</b>
                <small>Garantie constructeur incluse</small>
              </span>
            </div>
            <div className="conf">
              <span className="ic" aria-hidden="true">
                <CreditCard size={22} weight="duotone" />
              </span>
              <span>
                <b>Wave · Orange Money</b>
                <small>Ou espèces en showroom</small>
              </span>
            </div>
            <div className="conf">
              <span className="ic" aria-hidden="true">
                <Wrench size={22} weight="duotone" />
              </span>
              <span>
                <b>SAV agréé</b>
                <small>Atelier sur place à Dakar</small>
              </span>
            </div>
            <div className="conf">
              <span className="ic" aria-hidden="true">
                <ArrowCounterClockwise size={22} weight="duotone" />
              </span>
              <span>
                <b>Retour 7 jours</b>
                <small>Droit de rétractation garanti</small>
              </span>
            </div>
          </div>
        </div>

        <section>
          <div className="container">
            <div className="sec-tete">
              <div>
                <h2>Nos 8 univers produits</h2>
                <p>
                  Une organisation claire et simple : huit catégories principales,
                  chacune avec ses propres rayons détaillés et ses sous-catégories.
                </p>
              </div>
              <Link to="/shop" className="lien-plus">
                Voir toute la boutique →
              </Link>
            </div>
            <div className="cats">
              <Link to="/shop" search={{ category: "informatique" }} className="cat-carte">
                <span
                  className="em"
                  style={{
                    backgroundImage: `url(${getCategoryImage("Informatique")})`,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                    overflow: "hidden",
                  }}
                  aria-label="Informatique"
                />
                <b>Informatique</b>
              </Link>
              <Link to="/shop" search={{ category: "smartphones" }} className="cat-carte">
                <span
                  className="em"
                  style={{
                    backgroundImage: `url(${getCategoryImage("Smartphones")})`,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                    overflow: "hidden",
                  }}
                  aria-label="Smartphones"
                />
                <b>Smartphones</b>
              </Link>
              <Link to="/shop" search={{ category: "multimedia" }} className="cat-carte">
                <span
                  className="em"
                  style={{
                    backgroundImage: `url(${getCategoryImage("Multimédia")})`,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                    overflow: "hidden",
                  }}
                  aria-label="Multimédia"
                />
                <b>Multimédia</b>
              </Link>
              <Link to="/shop" search={{ category: "reseau" }} className="cat-carte">
                <span
                  className="em"
                  style={{
                    backgroundImage: `url(${getCategoryImage("Réseau et connectivité")})`,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                    overflow: "hidden",
                  }}
                  aria-label="Réseau et connectivité"
                />
                <b>Réseau et connectivité</b>
              </Link>
              <Link to="/shop" search={{ category: "securite" }} className="cat-carte">
                <span
                  className="em"
                  style={{
                    backgroundImage: `url(${getCategoryImage("Sécurité")})`,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                    overflow: "hidden",
                  }}
                  aria-label="Sécurité"
                />
                <b>Sécurité</b>
              </Link>
              <Link to="/shop" search={{ category: "electromenager" }} className="cat-carte">
                <span
                  className="em"
                  style={{
                    backgroundImage: `url(${getCategoryImage("Électroménager")})`,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                    overflow: "hidden",
                  }}
                  aria-label="Électroménager"
                />
                <b>Électroménager</b>
              </Link>
              <Link to="/shop" search={{ category: "papeterie" }} className="cat-carte">
                <span
                  className="em"
                  style={{
                    backgroundImage: `url(${getCategoryImage("Papeterie & fournitures")})`,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                    overflow: "hidden",
                  }}
                  aria-label="Papeterie & fournitures"
                />
                <b>Papeterie &amp; fournitures</b>
              </Link>
              <Link to="/shop" search={{ category: "gaming" }} className="cat-carte">
                <span
                  className="em"
                  style={{
                    backgroundImage: `url(${getCategoryImage("Jeux vidéo & consoles")})`,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                    overflow: "hidden",
                  }}
                  aria-label="Jeux vidéo & consoles"
                />
                <b>Jeux vidéo &amp; consoles</b>
              </Link>
            </div>
          </div>
        </section>

        <section className="fond-gris">
          <div className="container">
            <div className="sec-tete">
              <div>
                <h2>Meilleures ventes, nouveautés et promotions</h2>
                <p>
                  Découvrez notre sélection des produits high-tech et équipements les plus demandés à Dakar et au Sénégal.
                </p>
              </div>
              <Link to="/shop" className="lien-plus">
                Tout voir →
              </Link>
            </div>

            <div className="filtres" role="tablist" aria-label="Filtres des produits">
              <button
                type="button"
                className={activeFilter === "bestsellers" ? "on" : ""}
                onClick={() => setActiveFilter("bestsellers")}
                role="tab"
                aria-selected={activeFilter === "bestsellers"}
              >
                <Fire size={18} weight="duotone" style={{ marginRight: 6, verticalAlign: "middle" }} />
                Meilleures ventes
              </button>
              <button
                type="button"
                className={activeFilter === "new" ? "on" : ""}
                onClick={() => setActiveFilter("new")}
                role="tab"
                aria-selected={activeFilter === "new"}
              >
                <Sparkle size={18} weight="duotone" style={{ marginRight: 6, verticalAlign: "middle" }} />
                Nouveautés
              </button>
              <button
                type="button"
                className={activeFilter === "promos" ? "on" : ""}
                onClick={() => setActiveFilter("promos")}
                role="tab"
                aria-selected={activeFilter === "promos"}
              >
                <Tag size={18} weight="duotone" style={{ marginRight: 6, verticalAlign: "middle" }} />
                Promotions
              </button>
              <button
                type="button"
                className={activeFilter === "top_rated" ? "on" : ""}
                onClick={() => setActiveFilter("top_rated")}
                role="tab"
                aria-selected={activeFilter === "top_rated"}
              >
                <Star size={18} weight="duotone" style={{ marginRight: 6, verticalAlign: "middle" }} />
                Les mieux notés
              </button>
            </div>

            <div className="prods" id="prodsAccueil">
              {displayProducts.length > 0 ? (
                displayProducts.map((product, index) => (
                  <CarteProduit
                    key={`${product.id}-${index}-${activeFilter}`}
                    produit={product}
                    favori={estFavoriAccueil(String(product.id))}
                    enAjout={addingProductId === String(product.id)}
                    ajoutDesactive={addToCart.isPending}
                    onFavori={() => basculerFavoriAccueil(String(product.id))}
                    onAjouter={() => ajouterAuPanierAccueil(String(product.id))}
                  />
                ))
              ) : (
                <div
                  style={{
                    gridColumn: "1 / -1",
                    textAlign: "center",
                    padding: "48px 20px",
                    background: "#fff",
                    borderRadius: "14px",
                    border: "1px dashed var(--bordure)",
                    color: "var(--gris)",
                  }}
                >
                  <p style={{ fontSize: "16px", fontWeight: "600", marginBottom: "6px" }}>
                    Aucun produit trouvé pour ce filtre
                  </p>
                  <small>Sélectionnez un autre filtre ci-dessus pour découvrir nos articles.</small>
                </div>
              )}
            </div>

            {/* Bandeau promotionnel horizontal avec le design visuel original éclatant */}
            <div className="promos-bandeau-section">
              <div className="sec-tete" style={{ marginBottom: "16px" }}>
                <div>
                  <h3 style={{ fontSize: "18px", fontWeight: "750", color: "var(--bleu)", margin: "0 0 4px" }}>
                    Offres &amp; Sélections spéciales
                  </h3>
                  <p style={{ fontSize: "13px", color: "var(--gris)", margin: 0 }}>
                    Nos promotions exclusives et services certifiés du moment
                  </p>
                </div>
              </div>
              <div className="promos-bandeau-scroll-container">
                <button className="scroll-btn scroll-left" onClick={() => scrollPromos('left')}>
                  ‹
                </button>
                <div className="promos-bandeau-grid" id="promosGrid" style={{ marginTop: "10px" }}>
                <Link to="/shop" search={{ brand: "hp" }} className="promo-banner-card pub-s2" style={{
                  backgroundImage: 'url("/logos/ChatGPT Image 23 sept. 2026, 16_35_31.png"), linear-gradient(135deg, #1B3A8C, #2E56C0)',
                  backgroundSize: 'contain',
                  backgroundPosition: 'center center',
                  backgroundRepeat: 'no-repeat',
                  position: 'relative'
                }}>
                  <div className="ptag">PROMO</div>
                  <div style={{
                    background: 'white',
                    padding: '6px 12px',
                    borderRadius: '16px',
                    color: '#E4707F',
                    fontWeight: 'bold',
                    fontSize: '11px',
                    position: 'absolute',
                    bottom: '10px',
                    left: '50%',
                    transform: 'translateX(-50%)'
                  }}>
                    Voir l'offre
                  </div>
                </Link>

                <Link to="/shop" search={{ category: "gaming" }} className="promo-banner-card pub-s4" style={{
                  backgroundImage: 'url("/logos/playstation-promo-banner.jpg"), linear-gradient(135deg, #0f766e, #14b8a6)',
                  backgroundSize: 'cover',
                  backgroundPosition: 'center top',
                  backgroundRepeat: 'no-repeat',
                  position: 'relative'
                }}>
                  <div className="ptag">NOUVEAU</div>
                  <div style={{
                    background: 'white',
                    padding: '6px 12px',
                    borderRadius: '16px',
                    color: '#0070D2',
                    fontWeight: 'bold',
                    fontSize: '11px',
                    position: 'absolute',
                    bottom: '10px',
                    left: '50%',
                    transform: 'translateX(-50%)'
                  }}>
                    Découvrir
                  </div>
                </Link>

                <Link to="/shop" search={{ brand: "samsung" }} className="promo-banner-card pub-s5" style={{
                  backgroundImage: 'url("/logos/Sans titre - 12_Plan de travail 1.jpg.jpeg"), linear-gradient(135deg, #7c3aed, #a78bfa)',
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  backgroundRepeat: 'no-repeat',
                  position: 'relative'
                }}>
                  <div className="ptag">POPULAIRE</div>
                  <div style={{
                    background: 'white',
                    padding: '6px 12px',
                    borderRadius: '16px',
                    color: '#1428A0',
                    fontWeight: 'bold',
                    fontSize: '11px',
                    position: 'absolute',
                    bottom: '10px',
                    left: '50%',
                    transform: 'translateX(-50%)'
                  }}>
                    Voir l'offre
                  </div>
                </Link>

                <Link to="/shop" search={{ brand: "apple" }} className="promo-banner-card pub-s6" style={{
                  backgroundImage: 'url("/logos/MacBook.jpg.jpeg"), linear-gradient(135deg, #b45309, #f59e0b)',
                  backgroundSize: 'contain',
                  backgroundPosition: 'center',
                  backgroundRepeat: 'no-repeat',
                  position: 'relative'
                }}>
                  <div className="ptag">EXCLUSIF</div>
                  <div style={{
                    background: 'white',
                    padding: '6px 12px',
                    borderRadius: '16px',
                    color: '#1D1D1F',
                    fontWeight: 'bold',
                    fontSize: '11px',
                    position: 'absolute',
                    bottom: '10px',
                    left: '50%',
                    transform: 'translateX(-50%)'
                  }}>
                    Découvrir
                  </div>
                </Link>

                <Link to="/shop" search={{ category: "all" }} className="promo-banner-card pub-s9" style={{
                  backgroundImage: 'url("/logos/ççç_Plan de travail 1.jpg.jpeg"), linear-gradient(135deg, #0369a1, #38bdf8)',
                  backgroundSize: 'contain',
                  backgroundPosition: 'center',
                  backgroundRepeat: 'no-repeat',
                  position: 'relative'
                }}>
                  <div className="ptag">SÉLECTION</div>
                  <div style={{
                    background: 'white',
                    padding: '6px 12px',
                    borderRadius: '16px',
                    color: '#6B46C1',
                    fontWeight: 'bold',
                    fontSize: '11px',
                    position: 'absolute',
                    bottom: '10px',
                    left: '50%',
                    transform: 'translateX(-50%)'
                  }}>
                    Voir le rayon
                  </div>
                </Link>

                <Link to="/shop" search={{ brand: "sony" }} className="promo-banner-card pub-s8" style={{
                  backgroundImage: 'url("/logos/14_Plan de travail 1.jpg.jpeg"), linear-gradient(135deg, #D14356, #E4707F)',
                  backgroundSize: 'contain',
                  backgroundPosition: 'center',
                  backgroundRepeat: 'no-repeat',
                  position: 'relative'
                }}>
                  <div className="ptag">AUDIO</div>
                  <div style={{
                    background: 'white',
                    padding: '6px 12px',
                    borderRadius: '16px',
                    color: '#FF6B00',
                    fontWeight: 'bold',
                    fontSize: '11px',
                    position: 'absolute',
                    bottom: '10px',
                    left: '50%',
                    transform: 'translateX(-50%)'
                  }}>
                    Découvrir l'audio
                  </div>
                </Link>
              </div>
              <button className="scroll-btn scroll-right" onClick={() => scrollPromos('right')}>
                ›
              </button>
              </div>
            </div>
          </div>
        </section>

        <section style={{ paddingTop: "0" }}>
          <div className="container">
            <Link to="/shop" search={{ brand: "kaspersky" }} className="promo-image">
              <img
                src="/logos/KKK.jpg"
                onError={(e) => { e.currentTarget.style.display = 'none'; e.currentTarget.parentElement!.style.background = 'linear-gradient(135deg, #1B3A8C, #2E56C0)'; }}
                alt="Kaspersky — protégez tous vos appareils. Licences officielles Standard, Plus et Premium, activation immédiate par mail, facture conforme et assistance en français par nos techniciens à Dakar. Voir les licences."
                width={1920}
                height={200}
                loading="lazy"
              />
            </Link>
          </div>
        </section>

        <section className="fade-in">
          <div className="container">
            <div className="sec-tete">
              <div>
                <h2>Nos marques partenaires</h2>
                <p>
                  Revendeur agréé : chaque marque dispose désormais de sa page
                  dédiée, optimisée pour le référencement.
                </p>
              </div>
              <Link to="/marques" className="lien-plus">
                Toutes les marques →
              </Link>
            </div>
            {/* Chaque bandeau répète sa liste : la seconde copie assure le défilement sans coupure. */}
            {rubansMarques.map((liste, indexRuban) => (
              <div key={indexRuban} className={`mq-ruban${indexRuban === 1 ? " rev" : ""}`}>
                <div className="mq-piste">
                  {[...liste, ...liste].map((marque, index) => {
                    const copie = index >= liste.length;
                    return (
                      <Link
                        key={`${marque.id}-${index}`}
                        to="/marque/$slug"
                        params={{ slug: marque.slug }}
                        className="mq-mini"
                        title={`${marque.name} — ${marque.description}`}
                        aria-hidden={copie || undefined}
                        tabIndex={copie ? -1 : undefined}
                      >
                        <span className="mq-logo">
                          <BrandLogo brand={marque} />
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
            <p className="mq-note">
              {marques.length} marques distribuées · survolez le bandeau pour l'arrêter
            </p>
          </div>
        </section>

        <section className="fond-gris">
          <div className="container">
            <div className="sec-tete">
              <div>
                <h2>Fidélité Lo+ et carte cadeau</h2>
                <p>Payez moins cher toute l'année, ou offrez le choix à vos proches.</p>
              </div>
              <Link to="/fidelite" className="lien-plus">
                Tout savoir sur Lo+ →
              </Link>
            </div>
            <div className="duo-promo" ref={duoRef} tabIndex={0} role="region" aria-label="Fidélité LO+ et carte cadeau">
              {/* Contenu codé (plus d'image de fond) : net, lisible et traduisible sur tout écran. */}
              <div className="dp-fid dp-code">
                <div className="dpc-texte">
                  <span className="dpc-etiquette">✦ Programme VIP LO +</span>
                  <h3 className="dpc-titre">
                    Devenez membre et payez <em>jusqu'à 12&nbsp;% moins cher</em>
                  </h3>
                  <p className="dpc-desc">
                    1&nbsp;000 FCFA dépensés = 1 point : vos points deviennent des remises, des
                    livraisons offertes et un SAV prioritaire, sans engagement.
                  </p>
                  <div className="dpc-niveaux" aria-label="Niveaux Bleu, Silver, Gold et Platinum">
                    <div className="dpc-barre"><span /></div>
                    <ul>
                      <li>Bleu</li>
                      <li>Silver</li>
                      <li>Gold</li>
                      <li>Platinum</li>
                    </ul>
                  </div>
                  <ul className="dpc-pastilles">
                    <li><b>−12&nbsp;%</b> remise permanente</li>
                    <li><b>0 FCFA</b> de livraison</li>
                    <li><b>+6 mois</b> de garantie</li>
                    <li><b>SAV</b> prioritaire</li>
                  </ul>
                </div>
                <div className="dpc-visuel">
                  {/* Pile en éventail des 4 niveaux LO+, Gold au premier plan */}
                  <div className="fid-pile" aria-label="Cartes LO+ Bleu, Silver, Platinum et Gold" role="img">
                    <img className="fid-pile-carte n1" src="/loyalty/lo-plus-bleu.webp" alt="" width={600} height={374} loading="lazy" />
                    <img className="fid-pile-carte n2" src="/loyalty/lo-plus-silver.webp" alt="" width={600} height={374} loading="lazy" />
                    <img className="fid-pile-carte n3" src="/loyalty/lo-plus-platinum.webp" alt="" width={600} height={374} loading="lazy" />
                    <img className="fid-pile-carte n4" src="/loyalty/lo-plus-gold.webp" alt="" width={600} height={374} loading="lazy" />
                  </div>
                  <span className="fid-pastille">
                    +50 pts<small>de bienvenue</small>
                  </span>
                </div>
              </div>
              <div className="dp-carte dp-cadeau dp-code">
                <div className="dpc-texte">
                  <span className="dpc-etiquette">✦ Carte cadeau</span>
                  <h3 className="dpc-titre">
                    Offrez le choix, de <em>25&nbsp;000 à 500&nbsp;000 FCFA</em>
                  </h3>
                  <p className="dpc-desc">
                    Valable 12 mois sur tout le catalogue, en ligne comme dans nos deux showrooms de
                    Dakar. Envoi immédiat par e-mail ou WhatsApp, ou carte physique à retirer en
                    boutique.
                  </p>
                  <ul className="dpc-pastilles dpc-montants">
                    <li>25&nbsp;000</li>
                    <li>50&nbsp;000</li>
                    <li>100&nbsp;000</li>
                    <li>250&nbsp;000</li>
                    <li>500&nbsp;000</li>
                  </ul>
                </div>
                <div className="dpc-visuel">
                  <div className="cadeau-vis">
                    🎁<span>LO MULTIMÉDIA</span>
                    <small>Carte cadeau · valable 12 mois</small>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section style={{ paddingTop: "0" }}>
          <div className="container">
            <Link to="/shop" search={{ brand: "starlink" }} className="promo-image">
              <img
                src="/logos/starlink_bandeau.png"
                alt="Starlink — Internet haut débit partout au Sénégal. Kit standard ou Mini, installation incluse à Dakar."
                width={1920}
                height={200}
                loading="lazy"
              />
            </Link>
          </div>
        </section>


        <section className="fond-gris">
          <div className="container">
            <div className="sec-tete">
              <div>
                <h2>Ce que disent nos clients</h2>
                <p>
                  128 avis vérifiés · note moyenne 4,7/5 · avis collectés après
                  livraison par e-mail et WhatsApp.
                </p>
              </div>
              <Link to="/faq" className="lien-plus">
                Comment nous collectons les avis →
              </Link>
            </div>
            <div className="temoins">
              <div className="temoin">
                <div className="etoiles">★★★★★</div>
                <p>
                  J'ai commandé un ThinkPad pour mon cabinet. Livré le lendemain à
                  Almadies, facture en règle et garantie Lenovo activée sur place.
                  L'équipe connaît vraiment ses produits.
                </p>
                <div className="temoin-qui">
                  <span className="temoin-av">AD</span>
                  <span>
                    <b>Aminata Diop</b>
                    <small>Cabinet comptable · Dakar</small>
                  </span>
                  <span className="verif">✓ Vérifié</span>
                </div>
              </div>
              <div className="temoin">
                <div className="etoiles">★★★★★</div>
                <p>
                  Installation Starlink faite en deux heures à Saly, avec test de
                  débit devant moi. Paiement par Wave sans souci. Je recommande
                  pour toute la côte.
                </p>
                <div className="temoin-qui">
                  <span className="temoin-av">OF</span>
                  <span>
                    <b>Ousmane Fall</b>
                    <small>Hôtellerie · Saly</small>
                  </span>
                  <span className="verif">✓ Vérifié</span>
                </div>
              </div>
              <div className="temoin">
                <div className="etoiles">★★★★☆</div>
                <p>
                  Bon rapport qualité-prix sur les caméras IP et un vrai suivi
                  après-vente. Petit bémol sur le délai en région, mais j'ai été
                  prévenu par SMS à chaque étape.
                </p>
                <div className="temoin-qui">
                  <span className="temoin-av">MS</span>
                  <span>
                    <b>Mariama Sow</b>
                    <small>Commerce · Thiès</small>
                  </span>
                  <span className="verif">✓ Vérifié</span>
                </div>
              </div>
            </div>
            <div
              style={{
                marginTop: "24px",
                background: "#fff",
                border: "1px solid var(--bordure)",
                borderLeft: "4px solid var(--vert)",
                borderRadius: "var(--r)",
                padding: "18px 22px",
              }}
            >
              <b style={{ color: "var(--bleu)", fontSize: "14px" }}>
                🎁 Laissez un avis, gagnez 5 %
              </b>
              <p
                style={{ fontSize: "13px", color: "var(--gris)", marginTop: "5px" }}
              >
                Sept jours après votre livraison, nous vous envoyons une
                invitation à donner votre avis. En échange, un code promo de 5 %
                sur votre prochaine commande — et un tirage au sort mensuel d'une
                carte cadeau parmi tous les avis déposés.
              </p>
            </div>
          </div>
        </section>

        <section>
          <div className="container">
            <div className="sec-tete">
              <div>
                <h2>Visitez notre showroom en vidéo</h2>
                <p>
                  Un aperçu complet de nos espaces d'exposition, de l'atelier
                  SAV et de notre équipe à Dakar.
                </p>
              </div>
              <Link to="/a-propos" className="lien-plus">
                En savoir plus →
              </Link>
            </div>
            <div className="showroom">
              <div className="showroom-txt">
                <span className="showroom-badge">▶ Récapitulatif vidéo</span>
                <h3>
                  Notre showroom LO Multimédia, de l'accueil à l'atelier
                </h3>
                <p>
                  Découvrez en quelques minutes l'intégralité de notre espace :
                  le comptoir conseil, le mur d'exposition informatique, l'espace
                  smartphones et gaming, le rayon papeterie, ainsi que notre
                  atelier de réparation agréé. Nos conseillers vous présentent les
                  produits phares et répondent aux questions les plus fréquentes.
                </p>
                <div className="showroom-lieu">
                  📍 Avenue Blaise Diagne, Médina — Dakar · Lun-Sam 9h-19h
                </div>
                <div className="hero-btns" style={{ marginTop: 'auto' }}>
                  <Link to="/a-propos" className="btn btn-r">
                    ▶ Découvrir LO Multimédia
                  </Link>
                  <Link to="/contact" className="btn btn-ob">
                    🗺️ Venir nous voir
                  </Link>
                </div>
              </div>
              <div className="showroom-video">
                <div className="showroom-player">
                  <iframe
                    src="https://www.youtube.com/embed/GmqH4jaHa8Y?rel=0&modestbranding=1&playsinline=1"
                    title="Vidéo du showroom LO Multimédia"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    loading="lazy"
                  />
                </div>
                <span className="legende-v">
                  Vidéo du showroom LO Multimédia
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className="fond-gris fade-in" style={{ animationDelay: '0.02s' }}>
          <div className="container">
            <div className="sec-tete">
              <div>
                <h2>Partenaires officiels &amp; Certifications constructeurs</h2>
                <p>
                  Revendeur et distributeur agréé au Sénégal — authenticité 100 % garantie et service après-vente officiel.
                </p>
              </div>
              <Link to="/marques" className="lien-plus">
                Voir toutes les marques agréées →
              </Link>
            </div>

            {/* Conteneur unifié interactif avec onglets */}
            <div className="trust-unified-card">
              <div className="trust-tabs-header">
                <div className="trust-tabs-nav" role="tablist" aria-label="Onglets Partenaires et Certifications">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={trustTab === "partenaires"}
                    className={`trust-tab-btn ${trustTab === "partenaires" ? "on" : ""}`}
                    onClick={() => setTrustTab("partenaires")}
                  >
                    <Handshake size={16} weight="duotone" className="tab-icon" />
                    <span className="tab-title">Nos Partenaires Officiels</span>
                    <span className="tab-badge">{PARTENAIRES_OFFICIELS.length}</span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={trustTab === "certifications"}
                    className={`trust-tab-btn ${trustTab === "certifications" ? "on" : ""}`}
                    onClick={() => setTrustTab("certifications")}
                  >
                    <Certificate size={16} weight="duotone" className="tab-icon" />
                    <span className="tab-title">Nos Certifications Constructeurs</span>
                    <span className="tab-badge">{certifications.length}</span>
                  </button>
                </div>

                <div className="trust-tab-hint">
                  {trustTab === "partenaires"
                    ? "11 contrats directs signés avec les constructeurs mondiaux."
                    : "8 agréments officiels vérifiables. Cliquez sur un certificat pour l'agrandir."}
                </div>
              </div>

              {/* Vue 1 : Les 11 Partenaires Officiels */}
              {trustTab === "partenaires" && (
                <div className="trust-tab-content fade-in">
                  <div className="a5-grille-partenaires-full">
                    {PARTENAIRES_OFFICIELS.map((p) => (
                      <Link
                        key={p.id}
                        to="/shop"
                        search={{ brand: p.slug }}
                        className="a5 a5-partenaire-full"
                        title={`${p.name} — ${p.label}`}
                      >
                        <div className="a5-logo-wrap">
                          <img
                            src={p.logoUrl}
                            alt={p.name}
                            loading="lazy"
                            className="a5-logo-img"
                          />
                        </div>
                        <span className={`a5-label ${p.theme}`}>
                          {p.label}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Vue 2 : les 8 certifications. Aucun agrandissement : les documents
                  ne sont montrés qu'en vignette filigranée. */}
              {trustTab === "certifications" && (
                <div className="trust-tab-content fade-in">
                  <div className="a5-grille-cert-full">
                    {certifications.map((cert) => (
                      <div
                        key={cert.id}
                        className={`cert-card-full cert-card-fixe${cert.landscape ? " cert-landscape" : ""}`}
                      >
                        <div className="cert-img-container">
                          <CertificatePreview certification={cert} variant="thumbnail" />
                        </div>
                        <div className="cert-card-footer">
                          <b>{cert.name}</b>
                          <span>
                            <CheckCircle size={12} weight="fill" style={{ display: "inline-block", verticalAlign: "-1px", marginRight: "3px" }} />
                            Document officiel vérifié
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="cert-grille-note">
                    Documents filigranés, non téléchargeables.{" "}
                    <Link to="/verifier-agrement" className="lien-plus">
                      Vérifier un agrément →
                    </Link>
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* NOUVELLE SECTION : 10 PRODUITS SUR 2 LIGNES AVEC FILTRES DE CATÉGORISATION */}
        <section className="fond-blanc">
          <div className="container">
            <div className="sec-tete">
              <div>
                <h2>Nos rayons</h2>
                <p>
                  Explorez nos sélections par rayon, au meilleur prix à Dakar.
                </p>
              </div>
              <Link to="/shop" className="lien-plus">
                Tout voir →
              </Link>
            </div>

            <div className="filtres" role="tablist" aria-label="Filtres par univers et rayons">
              {catalogueViaErp ? (
                <>
                  <button
                    type="button"
                    className={rayonErp === "" ? "on" : ""}
                    onClick={() => setRayonErp("")}
                    role="tab"
                    aria-selected={rayonErp === ""}
                  >
                    <SquaresFour size={18} weight="duotone" style={{ marginRight: 6, verticalAlign: "middle" }} />
                    Tous les rayons
                  </button>
                  {(categoriesErp ?? []).map((categorie) => (
                    <button
                      key={categorie.slug}
                      type="button"
                      className={rayonErp === categorie.slug ? "on" : ""}
                      onClick={() => setRayonErp(categorie.slug)}
                      role="tab"
                      aria-selected={rayonErp === categorie.slug}
                    >
                      {categorie.name}
                    </button>
                  ))}
                </>
              ) : (
              <>
              <button
                type="button"
                className={categoryTab === "all" ? "on" : ""}
                onClick={() => setCategoryTab("all")}
                role="tab"
                aria-selected={categoryTab === "all"}
              >
                <SquaresFour size={18} weight="duotone" style={{ marginRight: 6, verticalAlign: "middle" }} />
                Tous les rayons
              </button>
              <button
                type="button"
                className={categoryTab === "informatique" ? "on" : ""}
                onClick={() => setCategoryTab("informatique")}
                role="tab"
                aria-selected={categoryTab === "informatique"}
              >
                <Desktop size={18} weight="duotone" style={{ marginRight: 6, verticalAlign: "middle" }} />
                Informatique
              </button>
              <button
                type="button"
                className={categoryTab === "electromenager" ? "on" : ""}
                onClick={() => setCategoryTab("electromenager")}
                role="tab"
                aria-selected={categoryTab === "electromenager"}
              >
                <Lightning size={18} weight="duotone" style={{ marginRight: 6, verticalAlign: "middle" }} />
                Électroménager
              </button>
              <button
                type="button"
                className={categoryTab === "smartphones" ? "on" : ""}
                onClick={() => setCategoryTab("smartphones")}
                role="tab"
                aria-selected={categoryTab === "smartphones"}
              >
                <DeviceMobile size={18} weight="duotone" style={{ marginRight: 6, verticalAlign: "middle" }} />
                Téléphonie
              </button>
              <button
                type="button"
                className={categoryTab === "reseau" ? "on" : ""}
                onClick={() => setCategoryTab("reseau")}
                role="tab"
                aria-selected={categoryTab === "reseau"}
              >
                <Broadcast size={18} weight="duotone" style={{ marginRight: 6, verticalAlign: "middle" }} />
                Réseau &amp; Sécurité
              </button>
              <button
                type="button"
                className={categoryTab === "gaming" ? "on" : ""}
                onClick={() => setCategoryTab("gaming")}
                role="tab"
                aria-selected={categoryTab === "gaming"}
              >
                <GameController size={18} weight="duotone" style={{ marginRight: 6, verticalAlign: "middle" }} />
                Gaming &amp; Son
              </button>
              </>
              )}
            </div>

            <div className="prods" id="prodsRayons">
              {(catalogueViaErp ? (produitsRayonErp?.data ?? []) : universeDisplayProducts).map((product, index) => (
                <CarteProduit
                  key={`${product.id}-${index}-${categoryTab}`}
                  produit={product}
                  favori={estFavoriAccueil(String(product.id))}
                  enAjout={addingProductId === String(product.id)}
                  ajoutDesactive={addToCart.isPending}
                  onFavori={() => basculerFavoriAccueil(String(product.id))}
                  onAjouter={() => ajouterAuPanierAccueil(String(product.id))}
                />
              ))}
            </div>
          </div>
        </section>

        <section style={{ paddingTop: "0" }}>
          <div className="container">
            <div className="duo-pub">
              <div
                className="promo-bandeau bd-violet pub-mini"
                style={{
                  backgroundImage: 'url("/logos/canon-promo-banner.jpeg")',
                  backgroundSize: 'cover',
                  backgroundPosition: 'center center',
                  backgroundRepeat: 'no-repeat',
                  position: 'relative'
                }}
              >
                <Link to="/shop" className="btn btn-r btn-sm" style={{
                  position: 'absolute',
                  bottom: '8px',
                  right: '8px',
                  left: 'auto',
                  background: 'linear-gradient(135deg, #e63946, #d62839)',
                  color: '#fff',
                  padding: '6px 12px',
                  borderRadius: '18px',
                  fontWeight: '600',
                  fontSize: '11px',
                  boxShadow: '0 4px 15px rgba(230, 57, 70, 0.4)',
                  border: '2px solid rgba(255, 255, 255, 0.3)',
                  backdropFilter: 'blur(10px)',
                  transition: 'all 0.3s ease',
                  cursor: 'pointer',
                  width: 'auto',
                  maxWidth: '140px',
                }} onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 6px 20px rgba(230, 57, 70, 0.6)';
                }} onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 4px 15px rgba(230, 57, 70, 0.4)';
                }}>
                  Voir l'offre &rarr;
                </Link>
              </div>
              <div
                className="promo-bandeau bd-rouge pub-mini"
                style={{
                  padding: 0,
                  overflow: "hidden",
                  position: "relative",
                  background: "#08132b",
                  aspectRatio: "2500 / 460",
                }}
              >
                <span className="etiq-pub" style={{ zIndex: 4 }}>Publicité</span>
                <img
                  src="/logos/wave0.jpeg"
                  alt="Wave Mobile Money — Payez en 1 clic · 0 Frais. L'argent mobile simple & sans frais au Sénégal."
                  width={2500}
                  height={460}
                  style={{
                    position: "absolute",
                    inset: 0,
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    objectPosition: "center",
                    display: "block",
                    zIndex: 2,
                  }}
                />
                <Link to="/shop" search={{ brand: "wave" }} className="btn btn-r btn-sm" style={{
                  position: 'absolute',
                  bottom: '8px',
                  right: '8px',
                  left: 'auto',
                  background: 'linear-gradient(135deg, #e63946, #d62839)',
                  color: '#fff',
                  padding: '6px 12px',
                  borderRadius: '18px',
                  fontWeight: '600',
                  fontSize: '11px',
                  boxShadow: '0 4px 15px rgba(230, 57, 70, 0.4)',
                  border: '2px solid rgba(255, 255, 255, 0.3)',
                  backdropFilter: 'blur(10px)',
                  transition: 'all 0.3s ease',
                  cursor: 'pointer',
                  zIndex: 5,
                  width: 'auto',
                  maxWidth: '140px',
                }} onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 6px 20px rgba(230, 57, 70, 0.6)';
                }} onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 4px 15px rgba(230, 57, 70, 0.4)';
                }}>
                  En savoir plus &rarr;
                </Link>
              </div>
            </div>
            <p className="pub-note">
              Espaces publicitaires — nos annonceurs partenaires. Vous souhaitez
              apparaître ici ?
            </p>
          </div>
        </section>

        <section>
          <div className="container">
            <div className="sec-tete">
              <div>
                <h2>Conseils et guides d'achat</h2>
                <p>
                  Du contenu éditorial pour vous aider à choisir — et pour attirer
                  du trafic organique qualifié.
                </p>
              </div>
              <a href="#" className="lien-plus" data-page="blog">
                Tous les articles →
              </a>
            </div>
            <div className="blog-grille">
              <a href="#" className="art" data-page="boutique">
                <div
                  className="art-img"
                  style={{
                    backgroundImage:
                      "url(https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=1200&q=80)",
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                  }}
                >
                  <span style={{ opacity: 0 }}>PC</span>
                </div>
                <div className="art-corps">
                  <span className="art-tag">Guide d'achat</span>
                  <h3>Quel PC portable choisir en 2026 au Sénégal ?</h3>
                  <p>
                    Processeur, mémoire, autonomie, garantie locale : nos critères
                    concrets pour choisir entre HP, Lenovo et ASUS selon votre usage
                    et votre budget en FCFA.
                  </p>
                  <div className="art-meta">
                    <span>12 min de lecture</span>
                    <b>Voir les modèles →</b>
                  </div>
                </div>
              </a>
              <a href="#" className="art" data-page="offres">
                <div
                  className="art-img"
                  style={{
                    backgroundImage:
                      "url(https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=1200&q=80)",
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                  }}
                >
                  <span style={{ opacity: 0 }}>Réseau</span>
                </div>
                <div className="art-corps">
                  <span className="art-tag">Connectivité</span>
                  <h3>Starlink au Sénégal : coût réel et installation</h3>
                  <p>
                    Prix du kit, abonnement mensuel, débits mesurés à Dakar et en
                    région, contraintes d'installation et comparaison honnête avec la
                    fibre et la 4G.
                  </p>
                  <div className="art-meta">
                    <span>9 min de lecture</span>
                    <b>Découvrir l'offre →</b>
                  </div>
                </div>
              </a>
              <a href="#" className="art" data-page="faq">
                <div
                  className="art-img"
                  style={{
                    backgroundImage:
                      "url(https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1200&q=80)",
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                  }}
                >
                  <span style={{ opacity: 0 }}>Sécurité</span>
                </div>
                <div className="art-corps">
                  <span className="art-tag">Sécurité</span>
                  <h3>Vidéosurveillance : équiper un commerce à Dakar</h3>
                  <p>
                    Combien de caméras, quel enregistreur, quelle durée d'archivage
                    et quel budget prévoir. Avec les obligations légales à respecter
                    au Sénégal.
                  </p>
                  <div className="art-meta">
                    <span>11 min de lecture</span>
                    <b>Consulter les réponses →</b>
                  </div>
                </div>
              </a>
            </div>
          </div>
        </section>

        <section style={{ paddingTop: "0" }}>
          <div className="container">
            <Link to="/shop" search={{ category: "papeterie" }} className="promo-image">
              <img
                src="/logos/rentrée_Plan de travail 1.jpg"
                alt="Rentrée scolaire — papeterie et fournitures au prix de gros"
                width={1920}
                height={200}
                loading="lazy"
              />
            </Link>
          </div>
        </section>

        <section className="fond-gris" id="faqAccueil">
          <div className="container">
            <div className="sec-tete">
              <div>
                <h2>Questions fréquentes</h2>
                <p>
                  Paiement, livraison, garantie, retour : les réponses aux questions
                  que l'on nous pose le plus souvent.
                </p>
              </div>
              <a href="#" className="lien-plus" data-page="faq">
                Toute la FAQ →
              </a>
            </div>
            <div className="demi-lay">
              <div className="faq-liste" id="faqListeAccueil">
                <div className="faq-item">
                  <button className="faq-q">Quels sont les moyens de paiement acceptés ?<span className="chev">▾</span></button>
                  <div className="faq-r">Wave, Orange Money, Free Money, carte bancaire Visa et Mastercard, virement bancaire et espèces lors d'un retrait en showroom. Les entreprises et administrations peuvent régler par bon de commande à 30 jours.</div>
                </div>
                <div className="faq-item">
                  <button className="faq-q">Livrez-vous partout au Sénégal ?<span className="chev">▾</span></button>
                  <div className="faq-r">Oui. Dakar et banlieue sous 24 h ouvrées ; Thiès, Mbour, Saly, Saint-Louis, Kaolack, Touba et Ziguinchor sous 48 à 72 h. Les frais sont calculés avant paiement selon la zone et le poids. Retrait gratuit en showroom.</div>
                </div>
                <div className="faq-item">
                  <button className="faq-q">Les produits sont-ils neufs et sous garantie ?<span className="chev">▾</span></button>
                  <div className="faq-r">Tous nos produits sont neufs, scellés et originaux, importés par les circuits officiels. Garantie constructeur de 12 à 36 mois selon la marque, prise en charge par notre atelier agréé à Dakar.</div>
                </div>
                <div className="faq-item">
                  <button className="faq-q">Combien coûte la livraison ?<span className="chev">▾</span></button>
                  <div className="faq-r">À partir de 2 000 FCFA dans Dakar, 3 500 FCFA en banlieue et de 5 000 à 12 000 FCFA en région. La livraison est offerte à partir de 250 000 FCFA d'achat dans Dakar. Utilisez notre calculateur sur la page Contact.</div>
                </div>
                <div className="faq-item">
                  <button className="faq-q">Puis-je retirer ma commande en magasin ?<span className="chev">▾</span></button>
                  <div className="faq-r">Oui, gratuitement dans nos deux showrooms Médina et Sandaga. Choisissez « Retrait en showroom » au paiement : vous recevez un SMS dès que la commande est prête, généralement sous deux heures.</div>
                </div>
                <div className="faq-item">
                  <button className="faq-q">Quelle est votre politique de retour ?<span className="chev">▾</span></button>
                  <div className="faq-r">Sept jours calendaires après réception pour exercer votre droit de rétractation sur un produit non ouvert et complet. Un produit défectueux est échangé ou réparé sous garantie.</div>
                </div>
                {/* Mobile uniquement : remplace les questions masquées au-delà de la 4e */}
                <Link to="/faq" className="btn btn-ob faq-voir-tout">
                  Voir toutes les questions →
                </Link>
              </div>
              <OrderTrackingCard />
            </div>
          </div>
        </section>

        <section
          className="fond-gris"
          style={{ padding: "40px 0" }}
        >
          <div className="container grille-2">
            <div className="bloc-seo">
              <h3>LO Multimédia, la référence high-tech au Sénégal</h3>
              <p>
                Fondée en 2011 à Dakar, <b>LO Multimédia SARL</b> distribue le
                matériel informatique, les smartphones, les solutions réseau et la
                sécurité électronique auprès des particuliers, des PME, des ONG et
                des administrations sénégalaises. Nos deux showrooms de la Médina et
                de Sandaga vous accueillent du lundi au samedi, avec un atelier SAV
                agréé sur place.
              </p>
              <p>
                Nous ne vendons que des produits neufs et originaux, accompagnés
                de leur garantie constructeur et d'une facture conforme. Nos
                conseillers vous aident à dimensionner votre équipement, du poste de
                travail unique au déploiement réseau complet.
              </p>
            </div>
            <div className="bloc-seo">
              <h3>Livraison, paiement et garantie</h3>
              <p>
                <b>Livraison :</b> 24 h dans Dakar et sa banlieue, 48 à 72 h vers
                Thiès, Saint-Louis, Mbour, Saly, Kaolack, Ziguinchor et le reste du
                pays. Retrait gratuit possible en showroom.
              </p>
              <p>
                <b>Paiement :</b> Wave, Orange Money, Free Money, carte bancaire,
                virement ou espèces. Facilités de paiement pour les entreprises et
                les marchés publics sur devis.
              </p>
              <p>
                <b>Garantie :</b> de 12 à 36 mois selon la marque, prise en charge
                directement par notre atelier. Droit de rétractation de 7 jours
                conformément à la loi sénégalaise.
              </p>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
