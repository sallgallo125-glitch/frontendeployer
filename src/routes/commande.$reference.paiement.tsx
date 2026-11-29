import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { Header } from "@/components/layout/Header";
import { useAuth } from "@/domains/auth";
import { useOrder } from "@/domains/orders";
import { statutCommande } from "@/domains/orders/statuts";
import { PaiementEnAttente } from "@/domains/payment/components/PaiementEnAttente";
import { apiErrorMessage } from "@/lib/api-client";

interface RetourPaiementSearch {
  /** Indication du prestataire, jamais une preuve : seul le statut de l'ERP fait foi. */
  retour?: "succes" | "erreur" | undefined;
}

/** Durée pendant laquelle on attend la confirmation (webhook → ERP) avant de passer la main. */
const ATTENTE_MAX_MS = 2 * 60_000;
const INTERVALLE_MS = 3_000;

export const Route = createFileRoute("/commande/$reference/paiement")({
  validateSearch: (search: Record<string, unknown>): RetourPaiementSearch => ({
    retour:
      search["retour"] === "succes" || search["retour"] === "erreur" ? search["retour"] : undefined,
  }),
  head: () => ({ meta: [{ title: "Paiement de votre commande | LO Multimédia" }] }),
  component: PageRetourPaiement,
});

function PageRetourPaiement() {
  const { reference } = Route.useParams();
  const { retour } = Route.useSearch();
  const navigate = useNavigate();
  const { isAuthenticated, isReady } = useAuth();
  const [debut] = useState(() => Date.now());
  const [attenteDepassee, setAttenteDepassee] = useState(false);

  useEffect(() => {
    if (isReady && !isAuthenticated) {
      void navigate({
        to: "/auth",
        search: { redirect: `/commande/${reference}/paiement` },
        replace: true,
      });
    }
  }, [isReady, isAuthenticated, navigate, reference]);

  useEffect(() => {
    const minuterie = setTimeout(() => setAttenteDepassee(true), ATTENTE_MAX_MS);
    return () => clearTimeout(minuterie);
  }, [debut]);

  const commande = useOrder(isAuthenticated ? reference : null, {
    // On relit l'ERP tant que le paiement n'est pas confirmé (le webhook peut arriver après le client).
    refetchInterval: attenteDepassee ? false : INTERVALLE_MS,
  });
  const c = commande.data;
  const enAttente = c?.status === "EN_ATTENTE_PAIEMENT";

  let contenu: React.ReactNode;
  if (!isReady || !isAuthenticated || commande.isPending) {
    contenu = <p>Vérification du paiement…</p>;
  } else if (commande.isError || !c) {
    contenu = <p className="msg erreur">{apiErrorMessage(commande.error)}</p>;
  } else if (c.paymentStatus === "PAYEE") {
    contenu = (
      <>
        <h3>Paiement confirmé</h3>
        <p>
          Merci ! La commande <b>{c.reference}</b> est payée. Notre équipe vous appelle pour la
          confirmer avant de la préparer.
        </p>
      </>
    );
  } else if (!enAttente) {
    const statut = statutCommande(c.status);
    contenu = (
      <>
        <h3>Paiement non abouti</h3>
        <p>
          La commande <b>{c.reference}</b> est{" "}
          <span className={`etiquette ${statut.ton}`}>{statut.label}</span>.
          {c.paymentStatus === "REMBOURSEE" && " Le montant encaissé vous a été remboursé."}
        </p>
      </>
    );
  } else if (retour === "succes" && !attenteDepassee) {
    contenu = (
      <>
        <h3>Confirmation du paiement en cours…</h3>
        <p>Nous attendons la confirmation du prestataire. Cette page se met à jour toute seule.</p>
      </>
    );
  } else {
    contenu = (
      <>
        <h3>{retour === "erreur" ? "Paiement échoué ou abandonné" : "Paiement en attente"}</h3>
        <p>
          {attenteDepassee && retour === "succes"
            ? "La confirmation tarde à arriver. Si vous avez été débité, elle apparaîtra dans « Mes commandes » ; sinon, réessayez."
            : retour === "erreur"
              ? `La commande ${c.reference} n'est pas payée. Vous pouvez réessayer, avec le même moyen ou un autre.`
              : `La commande ${c.reference} est enregistrée mais pas encore payée. Choisissez votre moyen de paiement.`}
        </p>
        <PaiementEnAttente commande={c} libelle="Réessayer le paiement" />
      </>
    );
  }

  return (
    <>
      <Header />
      <main className="page on">
        <div className="container">
          <div className="order-summary" style={{ maxWidth: 640, margin: "24px auto" }}>
            {contenu}
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 16 }}>
              <Link to="/compte" search={{ section: "commandes" }} className="btn btn-o">
                Mes commandes
              </Link>
              <Link to="/shop" className="btn btn-o">
                Continuer mes achats
              </Link>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
