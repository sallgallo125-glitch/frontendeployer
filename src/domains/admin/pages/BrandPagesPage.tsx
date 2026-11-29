import { Link } from "@tanstack/react-router";

import { AdminChargement, AdminEnTete, AdminErreur, AdminVide } from "../components/AdminStates";
import { BRAND_PAGE_STATUS_LABELS } from "../format";
import { useAdminBrandPages } from "../hooks";

/**
 * Suivi SEO des pages marques (tableau issu de l'audit, auparavant affiché sur la page publique).
 * Le statut et la liste des éléments manquants sont calculés par l'API.
 */
export function AdminBrandPagesPage() {
  const pages = useAdminBrandPages();
  const lignes = pages.data ?? [];
  const pretes = lignes.filter((ligne) => ligne.status === "READY").length;

  return (
    <div className="admin-pile">
      <AdminEnTete
        titre="Pages marques"
        intro="Une page par marque, avec une URL et un titre optimisés pour le référencement local. Une page est prête quand elle a un logo, un titre SEO, une description et au moins un produit en ligne."
      />

      <section className="carte-lo">
        {pages.isPending && <AdminChargement lignes={5} />}
        {pages.isError && <AdminErreur error={pages.error} onRetry={() => void pages.refetch()} />}
        {pages.isSuccess && lignes.length === 0 && (
          <AdminVide>Aucune marque enregistrée pour le moment.</AdminVide>
        )}

        {pages.isSuccess && lignes.length > 0 && (
          <>
            <p className="admin-resume">
              {pretes} page{pretes > 1 ? "s" : ""} prête{pretes > 1 ? "s" : ""} sur {lignes.length}{" "}
              · {lignes.length - pretes} à enrichir
            </p>

            <div className="admin-tbl-wrap">
              <table className="tbl-lo">
                <thead>
                  <tr>
                    <th>Marque</th>
                    <th>URL</th>
                    <th>Titre SEO</th>
                    <th>Produits</th>
                    <th>Statut</th>
                  </tr>
                </thead>
                <tbody>
                  {lignes.map((ligne) => (
                    <tr key={ligne.id}>
                      <td>
                        <b>{ligne.name}</b>
                      </td>
                      <td>
                        <Link to="/marque/$slug" params={{ slug: ligne.slug }}>
                          {ligne.url}
                        </Link>
                      </td>
                      <td>{ligne.seoTitle ?? <span className="admin-manquant">À rédiger</span>}</td>
                      <td>{ligne.productCount}</td>
                      <td>
                        <span className={`pill ${ligne.status === "READY" ? "ok" : "att"}`}>
                          {BRAND_PAGE_STATUS_LABELS[ligne.status]}
                        </span>
                        {ligne.missing.length > 0 && (
                          <small className="admin-manquant">
                            {" "}
                            Manque : {ligne.missing.join(", ")}
                          </small>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
