import { formatDate } from "../format";
import { useCustomerReviews } from "../hooks";
import { EtatChargement, EtatErreur, EtatVide } from "./EtatsRequete";

export function AvisSection() {
  const avis = useCustomerReviews();

  return (
    <div className="carte-lo">
      <h1 className="compte-titre">Mes avis</h1>
      <p className="compte-intro">Les avis que vous avez publiés sur les produits achetés.</p>

      {avis.isPending && <EtatChargement />}
      {avis.isError && <EtatErreur error={avis.error} onRetry={() => void avis.refetch()} />}
      {avis.isSuccess && avis.data.length === 0 && (
        <EtatVide>Vous n'avez pas encore laissé d'avis.</EtatVide>
      )}

      {avis.isSuccess && avis.data.length > 0 && (
        <div className="liste-lo">
          {avis.data.map((item) => (
            <article key={item.id} className="ligne-lo">
              <div className="principal">
                <b>{item.productName}</b>
                <small aria-label={`Note ${item.rating} sur 5`}>
                  {"★".repeat(item.rating)}
                  {"☆".repeat(5 - item.rating)} · {formatDate(item.createdAt)}
                </small>
                <small style={{ marginTop: 6 }}>{item.comment}</small>
              </div>
              <span className={`etiquette ${item.status === "PUBLISHED" ? "vert" : "or"}`}>
                {item.status === "PUBLISHED" ? "Publié" : "En modération"}
              </span>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
