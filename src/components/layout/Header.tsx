import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { CaretLeft, CaretRight } from "@phosphor-icons/react";
import { useAuth } from "@/domains/auth";
import { LoIcon } from "@/components/ui/lo-icon";
import { useCart } from "@/domains/cart/queries/useCart";
import { getOrCreateCartId } from "@/domains/cart/utils/cartSession";
import { useFavorites } from "@/domains/customer/queries/useFavorites";
import { choisirDevise, useDeviseChoisie } from "@/domains/catalog/queries/useDevisesAffichage";
import { MegaMenu } from "@/components/layout/MegaMenu";
import { SuggestionsRecherche } from "@/components/layout/SuggestionsRecherche";

const ANNONCES = [
  { icon: "🍎", text: "Revendeur agréé Apple — découvrez toute la gamme" },
  { icon: "🚀", text: "Ventes flash : jusqu'à ‑30 % sur les PC portables HP et Lenovo" },
  { icon: "starlink", text: "Kit Starlink disponible — installation incluse à Dakar" },
  { icon: "💳", text: "Payez avec Wave, Orange Money ou en espèces en showroom" },
];

const LANGUES = [
  { code: "fr", label: "FR" },
  { code: "en", label: "EN" },
  { code: "ar", label: "عربي" },
] as const;

export function Header() {
  const navigate = useNavigate();
  const navRef = useRef<HTMLElement>(null);
  const navScrollRef = useRef<HTMLDivElement>(null);
  const megaButtonRef = useRef<HTMLButtonElement>(null);
  const skipNextClickRef = useRef(false);
  const openedByHoverRef = useRef(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [flecheProche, setFlecheProche] = useState<"g" | "d" | null>(null);
  // Mis à jour à chaque mouvement de souris : une ref évite un rendu par pixel.
  const autoScrollRef = useRef<{ dir: -1 | 0 | 1; intensite: number }>({ dir: 0, intensite: 0 });
  const [langue, setLangue] = useState<string>("fr");
  // Devises d'affichage : celles de l'ERP (configuration du canal), aucune écrite ici.
  // Aucune proposée : pas de sélecteur, prix en FCFA seulement.
  const { code: devise, devises: devisesErp } = useDeviseChoisie();
  const DEVISES =
    devisesErp.length > 0
      ? [
          { code: "XOF", label: "FCFA" },
          ...devisesErp.map((d) => ({ code: d.code, label: `${d.symbol} ${d.code}` })),
        ]
      : [];
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestionsOuvertes, setSuggestionsOuvertes] = useState(false);
  // Sous 500 px, le texte long du champ serait coupé (mesuré) : on passe au texte court.
  const [rechercheCompacte, setRechercheCompacte] = useState(false);
  useEffect(() => {
    const ecran = window.matchMedia("(max-width: 499px)");
    const suivre = () => setRechercheCompacte(ecran.matches);
    suivre();
    ecran.addEventListener("change", suivre);
    return () => ecran.removeEventListener("change", suivre);
  }, []);
  // Dans la boutique (seule page de résultats), le champ reprend la recherche de l'adresse :
  // il se vide quand on retire la pastille « recherche ».
  const surBoutique = useRouterState({ select: (etat) => etat.location.pathname === "/shop" });
  const texteAdresse = useRouterState({
    select: (etat) => (etat.location.search as { q?: string }).q ?? "",
  });
  useEffect(() => {
    if (surBoutique) setSearchQuery(texteAdresse);
  }, [surBoutique, texteAdresse]);
  const [isMegaOpen, setIsMegaOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  // En-tête collé : au-delà de 140 px de défilement, il redescend en glissant (voir apparitions.css).
  const [enteteColle, setEnteteColle] = useState(false);
  useEffect(() => {
    const suivre = () => setEnteteColle(window.scrollY > 140);
    suivre();
    window.addEventListener("scroll", suivre, { passive: true });
    return () => window.removeEventListener("scroll", suivre);
  }, []);
  const { isAuthenticated, user } = useAuth();
  const cartId = getOrCreateCartId();
  const { data: cartData } = useCart(cartId);
  const { data: favoritesData } = useFavorites();

  const itemCount = cartData?.data?.itemCount || 0;
  const favoritesCount = favoritesData?.data?.length || 0;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setIsMegaOpen(false);
      }
    };
    if (isMegaOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isMegaOpen]);

  useEffect(() => {
    if (!isMegaOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMegaOpen(false);
        megaButtonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isMegaOpen]);

  useEffect(() => {
    const el = navScrollRef.current;
    if (!el) return;
    const update = () => {
      setCanScrollLeft(el.scrollLeft > 1);
      setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    // Observer aussi le contenu : sa largeur change au chargement des polices et des icônes.
    const observer = new ResizeObserver(update);
    observer.observe(el);
    for (const child of el.children) observer.observe(child);
    void document.fonts?.ready.then(update);
    return () => {
      el.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const el = navScrollRef.current;
    if (!flecheProche || !el) return;
    const DELAI_MS = 250;
    const VITESSE_MIN = 90;
    const VITESSE_MAX = 600;
    const debut = performance.now();
    let precedent = debut;
    let reste = 0;
    let frame = 0;
    const tick = (now: number) => {
      const { dir, intensite } = autoScrollRef.current;
      if (dir !== 0 && now - debut > DELAI_MS) {
        const vitesse = VITESSE_MIN + (VITESSE_MAX - VITESSE_MIN) * intensite * intensite;
        // scrollLeft arrondit au pixel : on cumule les fractions pour ne pas bloquer à basse vitesse.
        reste += (dir * vitesse * (now - precedent)) / 1000;
        const pas = Math.trunc(reste);
        if (pas !== 0) {
          el.scrollLeft += pas;
          reste -= pas;
        }
      }
      precedent = now;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [flecheProche]);

  const scrollNav = (direction: 1 | -1) => {
    const el = navScrollRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * el.clientWidth * 0.6, behavior: "smooth" });
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSuggestionsOuvertes(false);
    // Résultats dans la boutique : on affine ensuite par catégorie avec ses filtres
    // (plus de liste de catégories dans la barre, qui faisait doublon avec le méga-menu).
    navigate({
      to: "/shop",
      search: { q: searchQuery.trim() || undefined },
    });
  };

  return (
    <>
      {/* Lien d'évitement : premier arrêt au clavier, mène au contenu de la page (son <main>). */}
      <a
        href="#contenu"
        className="lien-evitement"
        onClick={(e) => {
          const contenu = document.querySelector<HTMLElement>("main");
          if (!contenu) return;
          e.preventDefault();
          contenu.setAttribute("tabindex", "-1");
          contenu.focus();
        }}
      >
        Aller au contenu
      </a>
      <div className="utilbar">
        <div className="container-lo">
          <div className="utilbar-left">
            <a href="tel:+221779980404">
              <LoIcon name="📞" size={22} aria-hidden="true" /> +221 77 998 04 04
            </a>
            <a href="mailto:modou@lomultimedia.com">
              <LoIcon name="✉️" size={22} aria-hidden="true" /> modou@lomultimedia.com
            </a>
          </div>
          <div className="utilbar-centre">
            <div className="lang-switch" role="group" aria-label="Choix de la langue">
              {LANGUES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  className={langue === l.code ? "on" : undefined}
                  aria-pressed={langue === l.code}
                  onClick={() => setLangue(l.code)}
                >
                  {l.label}
                </button>
              ))}
            </div>
            {DEVISES.length > 0 && (
              <div className="devise-switch" role="group" aria-label="Choix de la devise">
                {DEVISES.map((d) => (
                  <button
                    key={d.code}
                    type="button"
                    className={devise === d.code ? "on" : undefined}
                    aria-pressed={devise === d.code}
                    onClick={() => choisirDevise(d.code)}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="utilbar-right">
            {user?.role === "RESELLER" ? (
              <Link to="/revendeur/espace" className="util-cta revendeur">
                <LoIcon name="🤝" size={22} aria-hidden="true" /> Espace revendeur
              </Link>
            ) : (
              <Link to="/revendeur" className="util-cta revendeur">
                <LoIcon name="🤝" size={22} aria-hidden="true" /> Devenir revendeur
              </Link>
            )}

            <Link to="/admin" className="util-cta admin-cta">
              <LoIcon name="🔐" size={22} aria-hidden="true" /> Admin · CRM LMIH
            </Link>
          </div>
        </div>
      </div>

      <div className="annonce">
        <div className="annonce-piste">
          {[...ANNONCES, ...ANNONCES].map((a, i) => (
            <span key={i}>
              {a.icon === "starlink" ? (
                <img
                  className="starlink-logo"
                  src="https://upload.wikimedia.org/wikipedia/commons/a/a8/Starlink_Logo.svg"
                  alt="Starlink"
                />
              ) : (
                <LoIcon name={a.icon} size={24} weight="duotone" aria-hidden="true" />
              )}{" "}
              {a.text}
            </span>
          ))}
        </div>
      </div>

      <header className={`entete${enteteColle ? " colle" : ""}`}>
        <div className="container-lo">
          <Link to="/" className="logo">
            <span className="logo-mark">
              <img src="/logos/logo.png" alt="Lo multimédia" />
            </span>
            <span className="logo-txt">
              <b>Lo multimédia</b>
              <span>L'INNOVATION, NOTRE PASSION!</span>
            </span>
          </Link>

          <div
            className="recherche"
            onBlur={(e) => {
              // On ferme quand le focus quitte toute la zone (champ + suggestions), pas au clic sur une suggestion.
              if (!e.currentTarget.contains(e.relatedTarget as Node | null))
                setSuggestionsOuvertes(false);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") setSuggestionsOuvertes(false);
            }}
          >
            <form role="search" onSubmit={handleSearch}>
              <label className="sr-only-lo" htmlFor="champRecherche">
                Rechercher un produit
              </label>
              <input
                type="search"
                id="champRecherche"
                placeholder={
                  rechercheCompacte
                    ? "Produit, marque, référence…"
                    : "Rechercher un produit, une marque, une référence…"
                }
                autoComplete="off"
                value={searchQuery}
                // Champ à suggestions : `aria-expanded` n'est permis que sur un combobox.
                role="combobox"
                aria-autocomplete="list"
                aria-controls="suggestionsRecherche"
                aria-expanded={suggestionsOuvertes}
                onFocus={() => setSuggestionsOuvertes(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSuggestionsOuvertes(true);
                }}
              />
              <button type="submit" translate="no">
                <LoIcon name="🔍" size={26} aria-hidden="true" />{" "}
                {/* Masqué à l'écran sous 480 px (loupe seule), toujours lu par les lecteurs d'écran. */}
                <span className="recherche-libelle">Rechercher</span>
              </button>
            </form>
            {suggestionsOuvertes && (
              <SuggestionsRecherche
                texte={searchQuery}
                onChoisir={() => setSuggestionsOuvertes(false)}
              />
            )}
          </div>

          <nav className="actions" aria-label="Actions du compte">
            {isAuthenticated ? (
              <Link to="/compte" search={{ section: "mon-espace" }} className="act" aria-label="Compte">
                <LoIcon name="👤" size={32} aria-hidden="true" />
                <small>Compte</small>
              </Link>
            ) : (
              <Link to="/auth" className="act" aria-label="Compte">
                <LoIcon name="👤" size={32} aria-hidden="true" />
                <small>Compte</small>
              </Link>
            )}
            {/* aria-label : sur mobile le libellé <small> est masqué, le lien n'aurait plus de nom. */}
            <Link to="/favoris" className="act" aria-label={favoritesCount > 0 ? `Favoris (${favoritesCount})` : "Favoris"}>
              <LoIcon name="❤️" size={32} aria-hidden="true" />
              <small>Favoris</small>
              {favoritesCount > 0 && <span className="badge">{favoritesCount}</span>}
            </Link>
            <Link to="/cart" className="act" aria-label={itemCount > 0 ? `Panier (${itemCount} articles)` : "Panier"}>
              <LoIcon name="🛒" size={32} aria-hidden="true" />
              <small>Panier</small>
              {itemCount > 0 && <span className="badge">{itemCount}</span>}
            </Link>
          </nav>
        </div>
      </header>

      <nav
        ref={navRef}
        className="nav-lo"
        aria-label="Navigation principale"
        onPointerLeave={(event) => {
          if (event.pointerType === "mouse") {
            openedByHoverRef.current = false;
            setIsMegaOpen(false);
          }
        }}
      >
        <div
          className={`nav-defil${canScrollLeft ? " can-scroll-left" : ""}${canScrollRight ? " can-scroll-right" : ""}`}
          onPointerMove={(event) => {
            if (event.pointerType !== "mouse") return;
            // Mesurer depuis la zone qui défile : l'enveloppe inclut les marges de page.
            const rect = (navScrollRef.current ?? event.currentTarget).getBoundingClientRect();
            const x = event.clientX - rect.left;
            const SEUIL_PX = 140;
            if (x < SEUIL_PX) {
              autoScrollRef.current = { dir: -1, intensite: Math.min(1, 1 - x / SEUIL_PX) };
              setFlecheProche("g");
            } else if (x > rect.width - SEUIL_PX) {
              autoScrollRef.current = {
                dir: 1,
                intensite: Math.min(1, 1 - (rect.width - x) / SEUIL_PX),
              };
              setFlecheProche("d");
            } else {
              autoScrollRef.current = { dir: 0, intensite: 0 };
              setFlecheProche(null);
            }
          }}
          onPointerLeave={() => {
            autoScrollRef.current = { dir: 0, intensite: 0 };
            setFlecheProche(null);
          }}
        >
          <div className="container-lo" ref={navScrollRef}>
            <button
              ref={megaButtonRef}
              type="button"
              className="btn-cat"
              id="btnMega"
              aria-expanded={isMegaOpen}
              aria-controls="mega"
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse" && !isMegaOpen) {
                  openedByHoverRef.current = true;
                  setIsMegaOpen(true);
                }
              }}
              onPointerUp={(event) => {
                if (event.pointerType === "touch") {
                  event.preventDefault();
                  skipNextClickRef.current = true;
                  setIsMegaOpen(true);
                }
              }}
              onClick={() => {
                if (skipNextClickRef.current) {
                  skipNextClickRef.current = false;
                  return;
                }
                // Le survol vient d'ouvrir le menu : le clic qui suit doit le laisser ouvert.
                if (openedByHoverRef.current) {
                  openedByHoverRef.current = false;
                  setIsMegaOpen(true);
                  return;
                }
                setIsMegaOpen((isOpen) => !isOpen);
              }}
            >
              <LoIcon name="menu" size={26} aria-hidden="true" /> Toutes les catégories
            </button>
            <button
              type="button"
              className="nav-mobile-toggle"
              aria-label="Menu"
              aria-expanded={isMobileMenuOpen}
              onClick={() => setIsMobileMenuOpen((isOpen) => !isOpen)}
            >
              <LoIcon name="menu" size={26} aria-hidden="true" />
            </button>
            <div className={`nav-links${isMobileMenuOpen ? " open" : ""}`}>
              <Link to="/" activeOptions={{ exact: true }} activeProps={{ className: "actif" }}>
                Accueil
              </Link>
              <Link to="/shop" activeProps={{ className: "actif" }}>
                Boutique
              </Link>
              <Link to="/fidelite" activeProps={{ className: "actif" }}>
                Fidélité Lo+
              </Link>
              <Link to="/carte-cadeau" activeProps={{ className: "actif" }}>
                Carte cadeau
              </Link>
              <Link to="/livraison" activeProps={{ className: "actif" }}>
                Livraison
              </Link>
              <Link to="/marques" activeProps={{ className: "actif" }}>
                Marques
              </Link>
              <Link to="/contact" activeProps={{ className: "actif" }}>
                Contact
              </Link>
              <Link to="/offres" className="promo">
                <LoIcon
                  name="🔥"
                  size={25}
                  weight="fill"
                  color="rgb(249, 185, 66)"
                  aria-hidden="true"
                />{" "}
                Promotions
              </Link>
              <span className="nav-espace" aria-hidden="true" />
              {/* Adlink et MPOWER sont des marques de la boutique : ouvrent /shop filtré sur la marque. */}
              <Link to="/shop" search={{ brand: "adlink" }} className="nav-sec notranslate" translate="no">
                <LoIcon name="🏪" size={24} aria-hidden="true" />{" "}
                <span translate="no" className="notranslate">
                  Adlink
                </span>
              </Link>
              <Link to="/shop" search={{ brand: "mpower" }} className="nav-sec">
                <LoIcon name="⚡" size={24} weight="duotone" aria-hidden="true" /> MPOWER
              </Link>
              <Link to="/a-propos" className="nav-sec">
                Qui sommes-nous ?
              </Link>
              <Link to="/sav" className="nav-sec">
                <LoIcon name="🛠️" size={24} aria-hidden="true" /> SAV
              </Link>
              {/* Menu mobile : navigation seulement. Contact, langue, devise, revendeur et admin restent dans la barre du haut. */}
            </div>
          </div>
          {/* Redondantes pour le clavier (Tab fait défiler jusqu'au lien) : hors tabulation. */}
          {canScrollLeft && (
            <button
              type="button"
              className="nav-fleche nav-fleche-g"
              tabIndex={-1}
              aria-hidden="true"
              title="Voir les boutons précédents"
              onClick={() => scrollNav(-1)}
            >
              <CaretLeft size={18} weight="bold" aria-hidden="true" />
            </button>
          )}
          {canScrollRight && (
            <button
              type="button"
              className="nav-fleche nav-fleche-d"
              tabIndex={-1}
              aria-hidden="true"
              title="Voir les boutons suivants"
              onClick={() => scrollNav(1)}
            >
              <CaretRight size={18} weight="bold" aria-hidden="true" />
            </button>
          )}
        </div>
        <MegaMenu open={isMegaOpen} onClose={() => setIsMegaOpen(false)} />
      </nav>
    </>
  );
}
