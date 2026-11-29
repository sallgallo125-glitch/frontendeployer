import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import { useAuth } from "@/domains/auth";
import { apiErrorMessage } from "@/lib/api-client";
import { LoIcon } from "@/components/ui/lo-icon";

import { useResellerProfile } from "../hooks";
import { RESELLER_NAV } from "../nav";

/**
 * Coquille de l'espace revendeur : garde d'accès centralisée, menu latéral et
 * bascule mobile. La garde réelle reste côté serveur (401 / 403 renvoyés par
 * `/v1/reseller/profile`).
 */
export function ResellerShell({ children }: { children: ReactNode }) {
  const { isAuthenticated, isReady } = useAuth();
  const navigate = useNavigate();
  const profil = useResellerProfile();
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  useEffect(() => {
    if (isReady && !isAuthenticated) {
      void navigate({ to: "/auth", search: { redirect: "/revendeur/espace" }, replace: true });
    }
  }, [isAuthenticated, isReady, navigate]);

  if (!isAuthenticated) {
    return (
      <main className="admin">
        <div className="container-lo">
          <p className="msg info">
            Connexion requise — redirection vers la page de connexion revendeur…
          </p>
        </div>
      </main>
    );
  }

  const sectionActive =
    RESELLER_NAV.filter((item) => pathname.startsWith(item.to)).sort(
      (a, b) => b.to.length - a.to.length,
    )[0]?.to ?? "/revendeur/espace";

  return (
    <main className="admin">
      <div className="container-lo admin-grille">
        <nav className="admin-menu" aria-label="Navigation de l'espace revendeur">
          <h2>Espace revendeur</h2>
          {RESELLER_NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="admin-menu-lien"
              activeProps={{ className: "admin-menu-lien actif" }}
              activeOptions={{ exact: item.to === "/revendeur/espace" }}
            >
              <LoIcon name={item.icon} size={18} aria-hidden="true" />
              {item.label}
            </Link>
          ))}
          <span className="separateur" />
          <Link to="/revendeur" className="admin-menu-lien retour">
            <LoIcon name="🤝" size={18} aria-hidden="true" /> Programme revendeur
          </Link>
          <Link to="/" className="admin-menu-lien retour">
            <LoIcon name="🏠" size={18} aria-hidden="true" /> Retour à la boutique
          </Link>
        </nav>

        <div className="admin-menu-mobile">
          <label className="sr-only-lo" htmlFor="reseller-section">
            Section de l'espace revendeur
          </label>
          <select
            id="reseller-section"
            value={sectionActive}
            onChange={(event) => {
              const cible = RESELLER_NAV.find((item) => item.to === event.target.value);
              if (cible) void navigate({ to: cible.to });
            }}
          >
            {RESELLER_NAV.map((item) => (
              <option key={item.to} value={item.to}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div className="admin-contenu">
          {profil.isPending && <p className="msg info">Vérification de votre accès revendeur…</p>}

          {profil.isError && (
            <div className="carte-lo">
              <p className="msg erreur" role="alert">
                {apiErrorMessage(profil.error, "Accès à l'espace revendeur refusé.")}
              </p>
              <p className="admin-note">
                Utilisez le compte revendeur de démonstration pour explorer cet espace.
              </p>
              <Link to="/auth" search={{ redirect: "/revendeur/espace" }} className="btn-lo">
                Se connecter avec un autre compte
              </Link>
            </div>
          )}

          {profil.isSuccess && (
            <>
              <p className="admin-session">
                <b>{profil.data.companyName}</b> ·{" "}
                <span className="etiquette bleu">{profil.data.discountTier.name}</span> · remise
                revendeur <b>{profil.data.discountTier.discountPercent} %</b>
              </p>
              {children}
            </>
          )}
        </div>
      </div>
    </main>
  );
}
