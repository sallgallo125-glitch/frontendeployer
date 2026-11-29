import { useState } from "react";

import { apiErrorMessage } from "@/lib/api-client";

import { AdminChargement, AdminEnTete, AdminErreur, AdminVide } from "../components/AdminStates";
import { formatXof } from "../format";
import { STOCK_STATE_LABELS, STOCK_STATE_TONES } from "../format-ops";
import { useAdminInventory, useUpdateStock } from "../hooks-ops";

/** Catalogue et stock : seuils d'alerte, réassort et localisation des références. */
export function AdminInventoryPage() {
  const [recherche, setRecherche] = useState("");
  const [categorie, setCategorie] = useState("");
  const [etat, setEtat] = useState("");
  const stock = useAdminInventory(recherche, categorie, etat);
  const majStock = useUpdateStock();
  const meta = stock.data?.meta;

  return (
    <div className="admin-pile">
      <AdminEnTete
        titre="Produits et stock"
        intro="Références du catalogue, quantités disponibles et seuils d'alerte par entrepôt ou showroom."
      />

      {meta && (
        <div className="admin-kpis">
          <article className="admin-kpi">
            <small>Références suivies</small>
            <b>{meta.catalogue}</b>
          </article>
          <article className="admin-kpi">
            <small>Stock bas</small>
            <b>{meta.low}</b>
          </article>
          <article className="admin-kpi">
            <small>Ruptures</small>
            <b>{meta.out}</b>
          </article>
          <article className="admin-kpi">
            <small>Lignes affichées</small>
            <b>{meta.total}</b>
          </article>
        </div>
      )}

      <section className="carte-lo">
        <div className="admin-filtres">
          <div className="champ">
            <label htmlFor="stk-q">Rechercher</label>
            <input
              id="stk-q"
              type="search"
              value={recherche}
              placeholder="Référence ou nom de produit"
              onChange={(event) => setRecherche(event.target.value)}
            />
          </div>
          <div className="champ">
            <label htmlFor="stk-cat">Catégorie</label>
            <select
              id="stk-cat"
              value={categorie}
              onChange={(event) => setCategorie(event.target.value)}
            >
              <option value="">Toutes les catégories</option>
              {(meta?.categories ?? []).map((nom) => (
                <option key={nom} value={nom}>
                  {nom}
                </option>
              ))}
            </select>
          </div>
          <div className="champ">
            <label htmlFor="stk-etat">État du stock</label>
            <select id="stk-etat" value={etat} onChange={(event) => setEtat(event.target.value)}>
              <option value="">Tous les états</option>
              <option value="OK">En stock</option>
              <option value="LOW">Stock bas</option>
              <option value="OUT">Rupture</option>
            </select>
          </div>
        </div>

        {stock.isPending && <AdminChargement lignes={5} />}
        {stock.isError && <AdminErreur error={stock.error} onRetry={() => void stock.refetch()} />}
        {stock.isSuccess && stock.data.data.length === 0 && (
          <AdminVide>Aucune référence pour ce filtre.</AdminVide>
        )}

        {majStock.isError && (
          <p className="msg erreur" role="alert">
            {apiErrorMessage(majStock.error, "La mise à jour du stock a échoué.")}
          </p>
        )}

        {stock.isSuccess && stock.data.data.length > 0 && (
          <div className="admin-tbl-wrap">
            <table className="tbl-lo">
              <thead>
                <tr>
                  <th>Référence</th>
                  <th>Produit</th>
                  <th>Catégorie</th>
                  <th>Prix</th>
                  <th>Stock</th>
                  <th>Emplacement</th>
                  <th>État</th>
                  <th>Réassort</th>
                </tr>
              </thead>
              <tbody>
                {stock.data.data.map((ligne) => {
                  const remplissage = Math.min(
                    100,
                    Math.round((ligne.stock / Math.max(1, ligne.threshold * 3)) * 100),
                  );
                  return (
                    <tr key={ligne.id}>
                      <td>
                        <b>{ligne.reference}</b>
                      </td>
                      <td>{ligne.name}</td>
                      <td>{ligne.category}</td>
                      <td>{formatXof(ligne.priceXof)}</td>
                      <td>
                        <span className="stock-jauge">
                          <i
                            className={
                              ligne.state === "OK" ? "ok" : ligne.state === "LOW" ? "bas" : "ko"
                            }
                            style={{ width: `${remplissage}%` }}
                          />
                        </span>
                        {ligne.stock} <small>seuil {ligne.threshold}</small>
                      </td>
                      <td>{ligne.location}</td>
                      <td>
                        <span className={`pill ${STOCK_STATE_TONES[ligne.state]}`}>
                          {STOCK_STATE_LABELS[ligne.state]}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="admin-lien-inline"
                          disabled={majStock.isPending}
                          onClick={() =>
                            majStock.mutate({
                              id: ligne.id,
                              stock: ligne.stock + ligne.threshold * 2,
                            })
                          }
                        >
                          + {ligne.threshold * 2}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
