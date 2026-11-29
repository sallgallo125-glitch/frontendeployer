import { EtatChargement, EtatErreur, EtatVide } from "@/domains/customer/components/EtatsRequete";

import { FaqAccordion } from "../components/FaqAccordion";
import { useFaqs } from "../hooks";

export function FaqPage() {
  const { data, isPending, isError, error, refetch } = useFaqs();

  return (
    <main className="page-lo">
      <div className="container-lo">
        <nav className="fil-lo" aria-label="Fil d'Ariane">
          <a href="/">Accueil</a> / FAQ
        </nav>

        <header className="tete-lo">
          <h1>Questions fréquentes</h1>
          <p>
            Livraison, paiement, garantie, SAV : les réponses aux questions que nos clients nous
            posent le plus souvent.
          </p>
        </header>

        {isPending && <EtatChargement lignes={5} />}
        {isError && <EtatErreur error={error} onRetry={() => void refetch()} />}
        {!isPending && !isError && (data?.length ?? 0) === 0 && (
          <EtatVide>Aucune question n'est publiée pour le moment.</EtatVide>
        )}
        {!isPending && !isError && (data?.length ?? 0) > 0 && <FaqAccordion faqs={data ?? []} />}
      </div>
    </main>
  );
}
