import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";

import { ProductCard } from "@/components/catalog/ProductCard";
import { Header } from "@/components/layout/Header";
import { useProducts } from "@/domains/catalog/queries/useProducts";

const FILTRES = [
  "Toutes les offres",
  "Informatique",
  "Smartphones",
  "Jeux vidéo",
  "Papeterie",
  "Déstockage",
] as const;

export const Route = createFileRoute("/offres")({ component: OffersPage });

function OffersPage() {
  const [filtre, setFiltre] = useState<(typeof FILTRES)[number]>("Toutes les offres");
  const category = filtre === "Toutes les offres" || filtre === "Déstockage" ? undefined : filtre.toLowerCase();
  const { data, isLoading, error } = useProducts({ ...(category ? { category } : {}), pageSize: 12, sort: "price_desc" });
  const products = data?.data ?? [];

  return (
    <>
      <Header />
      <main id="offres" className="page on">
        <div className="apropos-hero">
          <div className="container-lo">
            <h1>Offres et ventes flash</h1>
            <p>
              Promotions en cours, déstockage et packs économiques — mis à jour chaque semaine par
              notre équipe commerciale.
            </p>
          </div>
        </div>
        <div className="fil">
          <div className="container-lo">
            <Link to="/">Accueil</Link> / Offres
          </div>
        </div>
        <section>
          <div className="container-lo">
            <div className="flash-bar">
              <b>⚡ Vente flash du jour — jusqu'à –30 %</b>
              <div className="chrono">
                <div><b>07</b><small>HEURES</small></div>
                <div><b>42</b><small>MIN</small></div>
                <div><b>18</b><small>SEC</small></div>
              </div>
              <Link to="/shop" className="btn btn-o">Tout voir</Link>
            </div>
            <div className="filtres">
              {FILTRES.map((option) => (
                <button key={option} className={filtre === option ? "on" : undefined} onClick={() => setFiltre(option)}>
                  {option}
                </button>
              ))}
            </div>
            <div className="prods" id="prodsOffres">
              {isLoading && <div className="loading-state">Chargement des produits...</div>}
              {error && <div className="error-state">Impossible de charger les offres.</div>}
              {!isLoading && !error && products.map((product) => <ProductCard key={product.id} product={product} />)}
              {!isLoading && !error && products.length === 0 && <div className="empty-state">Aucune offre disponible.</div>}
            </div>
          </div>
        </section>
        <section className="fond-gris">
          <div className="container-lo">
            <div className="sec-tete">
              <div>
                <h2>Packs et bons plans</h2>
                <p>Des ensembles pensés pour démarrer immédiatement, moins chers qu'à l'unité.</p>
              </div>
            </div>
            <div className="cadeau-grille">
              <div className="cadeau cd1"><small>PACK BUREAU</small><b>–18 %</b><span>PC portable HP + sacoche + souris + antivirus 1 an + ramette A4</span><Link to="/shop" className="btn">Voir le pack</Link></div>
              <div className="cadeau cd2"><small>PACK CONNEXION</small><b>–12 %</b><span>Kit Starlink + onduleur + câblage + installation à Dakar</span><Link to="/shop" className="btn">Voir le pack</Link></div>
              <div className="cadeau cd3"><small>PACK GAMER</small><b>–15 %</b><span>Console + 2e manette + 1 jeu + casque gaming + siège</span><Link to="/shop" className="btn">Voir le pack</Link></div>
              <div className="cadeau cd4"><small>PACK RENTRÉE</small><b>–20 %</b><span>Fournitures scolaires complètes + cartable + calculatrice</span><Link to="/shop" className="btn">Voir le pack</Link></div>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
