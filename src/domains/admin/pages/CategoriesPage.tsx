import { AdminChargement, AdminEnTete, AdminErreur, AdminVide } from "../components/AdminStates";
import { useAdminCategories } from "../hooks-ops";

/** Arborescence du catalogue : univers, sous-catégories et nombre de produits publiés. */
export function AdminCategoriesPage() {
  const categories = useAdminCategories();
  const meta = categories.data?.meta;

  return (
    <div className="admin-pile">
      <AdminEnTete
        titre="Catégories"
        intro="Les univers du catalogue, leurs sous-catégories et le nombre de produits actuellement publiés."
      />

      {meta && (
        <div className="admin-kpis">
          <article className="admin-kpi">
            <small>Univers</small>
            <b>{meta.total}</b>
          </article>
          <article className="admin-kpi">
            <small>Sous-catégories</small>
            <b>{meta.subCategories}</b>
          </article>
        </div>
      )}

      <section className="carte-lo">
        {categories.isPending && <AdminChargement lignes={4} />}
        {categories.isError && (
          <AdminErreur error={categories.error} onRetry={() => void categories.refetch()} />
        )}
        {categories.isSuccess && categories.data.data.length === 0 && (
          <AdminVide>Aucune catégorie enregistrée.</AdminVide>
        )}

        {categories.isSuccess && categories.data.data.length > 0 && (
          <div className="admin-tbl-wrap">
            <table className="tbl-lo">
              <thead>
                <tr>
                  <th>Ordre</th>
                  <th>Univers</th>
                  <th>Sous-catégories</th>
                  <th>Produits publiés</th>
                </tr>
              </thead>
              <tbody>
                {categories.data.data.map((categorie) => (
                  <tr key={categorie.id}>
                    <td>{categorie.sortOrder}</td>
                    <td>
                      <b>{categorie.name}</b>
                      <br />
                      <small>/{categorie.slug}</small>
                    </td>
                    <td>
                      {categorie.children.length > 0 ? (
                        <>
                          {categorie.children.length} · {categorie.children.join(", ")}
                        </>
                      ) : (
                        <span className="admin-manquant">Aucune sous-catégorie</span>
                      )}
                    </td>
                    <td>
                      {categorie.productCount === 0 ? (
                        <span className="pill att">Aucun produit</span>
                      ) : (
                        categorie.productCount
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
