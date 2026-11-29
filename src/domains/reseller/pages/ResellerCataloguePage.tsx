import { Link } from "@tanstack/react-router";
import { getEmojiForBrand, isImageSource } from "@/lib/categoryImages";
import { useState } from "react";

import { apiErrorMessage } from "@/lib/api-client";

import {
  ResellerChargement,
  ResellerEnTete,
  ResellerErreur,
  ResellerVide,
} from "../components/ResellerStates";
import { formatXof } from "../format";
import { useAddToResellerCart, useResellerCatalogue, useResellerProfile } from "../hooks";
import { STOCK_STATUS_LABELS } from "../types";

/** Catalogue revendeur : le prix remisé est calculé par le serveur à l'ajout au panier. */
export function ResellerCataloguePage() {
  const [recherche, setRecherche] = useState("");
  const [requete, setRequete] = useState("");
  const catalogue = useResellerCatalogue({ q: requete });
  const profil = useResellerProfile();
  const ajouter = useAddToResellerCart();
  const [quantites, setQuantites] = useState<Record<string, number>>({});
  const [ligneAjoutee, setLigneAjoutee] = useState<string | null>(null);

  return (
    <div className="admin-pile">
      <ResellerEnTete
        titre="Catalogue remisé"
        intro={
          profil.isSuccess
            ? `Votre remise revendeur de ${profil.data.discountTier.discountPercent} % est appliquée par nos serveurs au moment de l'ajout au panier.`
            : "Les prix revendeur sont appliqués au moment de l'ajout au panier."
        }
      />

      <form
        className="admin-filtres"
        onSubmit={(event) => {
          event.preventDefault();
          setRequete(recherche.trim());
        }}
      >
        <label className="sr-only-lo" htmlFor="reseller-q">
          Rechercher un produit
        </label>
        <input
          id="reseller-q"
          type="search"
          placeholder="Rechercher un produit ou une marque…"
          value={recherche}
          onChange={(event) => setRecherche(event.target.value)}
        />
        <button type="submit" className="btn-lo-mini">
          Rechercher
        </button>
        {requete && (
          <button
            type="button"
            className="admin-lien-inline"
            onClick={() => {
              setRecherche("");
              setRequete("");
            }}
          >
            Réinitialiser
          </button>
        )}
      </form>

      {ajouter.isError && (
        <p className="msg erreur" role="alert">
          {apiErrorMessage(ajouter.error, "Ajout au panier revendeur impossible.")}
        </p>
      )}
      {ligneAjoutee && !ajouter.isError && (
        <p className="msg succes" role="status">
          « {ligneAjoutee} » a été ajouté à votre panier revendeur.{" "}
          <Link to="/revendeur/espace/panier" className="admin-lien-inline">
            Voir le panier
          </Link>
        </p>
      )}

      {catalogue.isPending && <ResellerChargement lignes={4} />}
      {catalogue.isError && (
        <ResellerErreur error={catalogue.error} onRetry={() => void catalogue.refetch()} />
      )}
      {catalogue.isSuccess &&
        (catalogue.data.length === 0 ? (
          <ResellerVide>Aucun produit ne correspond à votre recherche.</ResellerVide>
        ) : (
          <div className="rev-catalogue">
            {catalogue.data.map((produit) => {
              const quantite = quantites[produit.id] ?? 1;
              const rupture = produit.stockStatus === "OUT_OF_STOCK";
              return (
                <article key={produit.id} className="carte-lo rev-produit">
                  {isImageSource(produit.primaryImageUrl) ? (
                    <img src={produit.primaryImageUrl} alt={produit.name} loading="lazy" />
                  ) : (
                    // Fixture de démonstration : le champ image contient un emoji.
                    <span className="rev-produit-emoji" aria-hidden="true" style={{ fontSize: "48px" }}>
                      {getEmojiForBrand(produit.brand.name)}
                    </span>
                  )}
                  <div className="rev-produit-corps">
                    <span className="etiquette bleu">{produit.brand.name}</span>
                    <h3>{produit.name}</h3>
                    <p className="rev-prix">
                      {formatXof(produit.salePriceXof)} <small>prix public</small>
                    </p>
                    <p className="admin-note">
                      {STOCK_STATUS_LABELS[produit.stockStatus] ?? produit.stockStatus}
                    </p>
                    <div className="rev-ajout">
                      <label className="sr-only-lo" htmlFor={`qte-${produit.id}`}>
                        Quantité pour {produit.name}
                      </label>
                      <input
                        id={`qte-${produit.id}`}
                        type="number"
                        min={1}
                        max={999}
                        value={quantite}
                        onChange={(event) =>
                          setQuantites((etat) => ({
                            ...etat,
                            [produit.id]: Number(event.target.value),
                          }))
                        }
                      />
                      <button
                        type="button"
                        className="btn-lo-mini"
                        disabled={rupture || ajouter.isPending}
                        onClick={() => {
                          setLigneAjoutee(null);
                          ajouter
                            .mutateAsync({ productId: produit.id, quantity: quantite })
                            .then(() => setLigneAjoutee(produit.name))
                            .catch(() => undefined);
                        }}
                      >
                        {rupture ? "Rupture" : "Ajouter au panier"}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ))}
    </div>
  );
}
