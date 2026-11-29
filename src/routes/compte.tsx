import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { SiteChrome } from "@/components/layout/SiteChrome";
import { useAuth, useLogout } from "@/domains/auth";
import { MyGiftCardsSection } from "@/domains/giftcard";
import { LoPlusSection } from "@/domains/loyalty";
import { AccountNav } from "@/domains/customer/components/AccountNav";
import { AvisSection } from "@/domains/customer/components/AvisSection";
import { CommandesSection } from "@/domains/customer/components/CommandesSection";
import { DonneesPersonnellesSection } from "@/domains/customer/components/DonneesPersonnellesSection";
import { FavorisSection } from "@/domains/customer/components/FavorisSection";
import { MonEspaceSection } from "@/domains/customer/components/MonEspaceSection";
import { SavSection } from "@/domains/customer/components/SavSection";
import {
  DEFAULT_SECTION,
  isAccountSection,
  type AccountSectionId,
} from "@/domains/customer/sections";

const TITRE = "Mon espace client | LO Multimédia Dakar";
const DESCRIPTION =
  "Espace client LO Multimédia : carte de fidélité LO+, cartes cadeaux, suivi de commandes, avis, favoris, dossiers SAV et données personnelles.";

export const Route = createFileRoute("/compte")({
  validateSearch: (search: Record<string, unknown>): { section: AccountSectionId } => ({
    section: isAccountSection(search["section"]) ? search["section"] : DEFAULT_SECTION,
  }),
  head: () => ({
    meta: [
      { title: TITRE },
      { name: "description", content: DESCRIPTION },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: TITRE },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
  component: PageCompte,
});

function PageCompte() {
  const { section } = Route.useSearch();
  const navigate = useNavigate();
  const { isAuthenticated, isReady } = useAuth();
  const logout = useLogout();

  useEffect(() => {
    if (isReady && !isAuthenticated) {
      void navigate({ to: "/auth", search: { redirect: "/compte" }, replace: true });
    }
  }, [isAuthenticated, isReady, navigate]);

  if (!isAuthenticated) {
    return (
      <SiteChrome>
        <main className="compte">
          <div className="container-lo">
            <p className="msg info">
              {isReady
                ? "Connexion requise — redirection vers la page de connexion…"
                : "Vérification de votre session…"}
            </p>
          </div>
        </main>
      </SiteChrome>
    );
  }

  const selectionner = (prochaine: AccountSectionId) => {
    void navigate({ to: "/compte", search: { section: prochaine } });
  };

  return (
    <SiteChrome>
      <main className="compte">
        <div className="container-lo compte-grille">
          <AccountNav
            active={section}
            onSelect={selectionner}
            onLogout={() => {
              logout.mutate(undefined, {
                onSettled: () => void navigate({ to: "/auth" }),
              });
            }}
            logoutPending={logout.isPending}
          />
          <div className="compte-contenu">
            {section === "mon-espace" && <MonEspaceSection onSelect={selectionner} />}
            {section === "lo-plus" && <LoPlusSection />}
            {section === "cartes-cadeaux" && <MyGiftCardsSection />}
            {section === "commandes" && <CommandesSection />}
            {section === "avis" && <AvisSection />}
            {section === "favoris" && <FavorisSection />}
            {section === "sav" && <SavSection />}
            {section === "donnees" && <DonneesPersonnellesSection />}
          </div>
        </div>
      </main>
    </SiteChrome>
  );
}
