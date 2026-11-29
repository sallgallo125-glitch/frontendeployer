import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { SiteChrome } from "@/components/layout/SiteChrome";
import { useAuth } from "@/domains/auth";
import { PortailSav } from "@/domains/sav/components/PortailSav";
import type { VueSav } from "@/domains/sav/types";

const TITRE = "Mon SAV — Lenovo, Asus et Epson | LO Multimédia";
const DESCRIPTION =
  "Espace SAV LO Multimédia : déclarez une panne, suivez vos réparations et accédez aux espaces constructeurs Lenovo, Asus et Epson.";

const VUES: VueSav[] = [
  "accueil",
  "appareils",
  "declarer",
  "dossiers",
  "notifs",
  "factures",
  "lmcare",
  "aide",
  "marque",
];

interface RechercheSav {
  vue?: VueSav | undefined;
  marque?: string | undefined;
}

export const Route = createFileRoute("/sav")({
  validateSearch: (search: Record<string, unknown>): RechercheSav => ({
    vue: VUES.includes(search["vue"] as VueSav) ? (search["vue"] as VueSav) : undefined,
    marque: typeof search["marque"] === "string" && search["marque"] ? search["marque"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: TITRE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITRE },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
  component: SavRoutePage,
});

// Portail client « Mon SAV LMIH », converti en React depuis le prototype HTML
// (ancien public/sav/portail.html). Données saisies par le client, le temps de la visite, jusqu'au module SAV de l'ERP (lot 3).
function SavRoutePage() {
  const { vue = "accueil", marque } = Route.useSearch();
  const navigate = useNavigate({ from: "/sav" });
  const { isAuthenticated, isReady } = useAuth();

  useEffect(() => {
    if (isReady && !isAuthenticated) {
      void navigate({ to: "/auth", search: { redirect: "/sav" }, replace: true });
    }
  }, [isAuthenticated, isReady, navigate]);

  const allerA = (v: VueSav, m?: string) => {
    void navigate({ search: { vue: v === "accueil" ? undefined : v, marque: m } });
    window.scrollTo(0, 0);
  };

  if (!isAuthenticated) {
    return (
      <SiteChrome>
        <main className="compte">
          <div className="container-lo">
            <p className="msg info" role="status">
              {isReady
                ? "Connexion requise — redirection vers la page de connexion…"
                : "Vérification de votre session…"}
            </p>
          </div>
        </main>
      </SiteChrome>
    );
  }

  // Plein écran : ni en-tête ni pied de page du site, un lien ramène à la boutique.
  return (
    <main className="sav-portail">
      <PortailSav vue={vue} marque={marque} allerA={allerA} />
    </main>
  );
}
