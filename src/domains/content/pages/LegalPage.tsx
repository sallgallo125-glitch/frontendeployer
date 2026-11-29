import { EtatChargement, EtatErreur, EtatVide } from "@/domains/customer/components/EtatsRequete";

import { LegalDocumentView } from "../components/LegalDocumentView";
import { LegalNav } from "../components/LegalNav";
import { useLegalDocument } from "../hooks";

export function LegalPage({ slug }: { slug: string }) {
  const { data, isPending, isError, error, refetch } = useLegalDocument(slug);

  // Débogage temporaire
  console.log("LegalPage - slug:", slug);
  console.log("LegalPage - data:", data);
  console.log("LegalPage - isPending:", isPending);
  console.log("LegalPage - isError:", isError);
  console.log("LegalPage - error:", error);

  return (
    <main className="page-lo">
      <div className="container-lo">
        <nav className="fil-lo" aria-label="Fil d'Ariane">
          <a href="/">Accueil</a> / Informations légales
        </nav>

        <header className="tete-lo">
          <h1>Informations légales et conformité</h1>
          <p>
            Confidentialité, cookies, retours, livraison, garantie et conditions de vente de LO
            Multimédia SARL.
          </p>
        </header>

        <LegalNav actif={slug} />

        {isPending && <EtatChargement lignes={6} />}
        {isError && <EtatErreur error={error} onRetry={() => void refetch()} />}
        {!isPending && !isError && data && !data.bodyHtml.trim() && (
          <EtatVide>Ce document n'a pas encore de contenu publié.</EtatVide>
        )}
        {!isPending && !isError && data && data.bodyHtml.trim() !== "" && (
          <LegalDocumentView doc={data} />
        )}
      </div>
    </main>
  );
}
