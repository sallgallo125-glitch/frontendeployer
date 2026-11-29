import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Fragment, useEffect, useState, type ReactNode } from "react";

import { useAuth, useLogout } from "@/domains/auth";
import { apiErrorMessage } from "@/lib/api-client";
import { LoIcon } from "@/components/ui/lo-icon";

import { useAdminSession } from "../hooks";
import { ADMIN_NAV } from "../nav";
import { AdminTopBar } from "./AdminTopBar";

/**
 * Coquille de l'espace d'administration : barre supérieure dédiée, garde de
 * session, menu latéral et bascule mobile. Aucune règle métier ici — la garde
 * réelle reste côté serveur (401 / 403 renvoyés par `/v1/admin/session`).
 */
export function AdminShell({ children }: { children: ReactNode }) {
  const { isAuthenticated, isReady } = useAuth();
  const navigate = useNavigate();
  const session = useAdminSession();
  const deconnexion = useLogout();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  // Une déconnexion volontaire vide la session : sans ce drapeau, la garde
  // ci-dessous renverrait vers /auth avant que l'on ait rejoint l'accueil.
  const [deconnexionEnCours, setDeconnexionEnCours] = useState(false);

  useEffect(() => {
    if (isReady && !isAuthenticated && !deconnexionEnCours) {
      void navigate({ to: "/auth", search: { redirect: "/admin" }, replace: true });
    }
  }, [isAuthenticated, isReady, deconnexionEnCours, navigate]);

  if (!isAuthenticated) {
    return (
      <>
        <AdminTopBar />
        <main className="admin">
          <div className="container-lo">
            <p className="msg info">
              {deconnexionEnCours
                ? "Déconnexion en cours — retour à la boutique…"
                : "Connexion requise — redirection vers la page de connexion administrateur…"}
            </p>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <AdminTopBar />
      <main className="admin">
        <div className="container-lo admin-grille">
          <nav className="admin-menu" aria-label="Navigation de l'administration">
            <h2>Administration</h2>
            {ADMIN_NAV.map((item, index) => (
              <Fragment key={item.to}>
                {ADMIN_NAV[index - 1]?.groupe !== item.groupe && (
                  <p className="admin-menu-groupe">{item.groupe}</p>
                )}
                <Link
                  to={item.to}
                  className="admin-menu-lien"
                  activeProps={{ className: "admin-menu-lien actif" }}
                  activeOptions={{ exact: item.to === "/admin" }}
                >
                  <LoIcon name={item.icon} size={18} aria-hidden="true" />
                  {item.label}
                </Link>
              </Fragment>
            ))}
            <span className="separateur" />
            <Link to="/" className="admin-menu-lien retour">
              <LoIcon name="🏠" size={18} aria-hidden="true" /> Retour à la boutique
            </Link>
          </nav>

          <div className="admin-menu-mobile">
            <label className="sr-only-lo" htmlFor="admin-section">
              Section de l'administration
            </label>
            <select
              id="admin-section"
              value={ADMIN_NAV.find((item) => item.to === pathname)?.to ?? "/admin"}
              onChange={(event) => {
                const cible = ADMIN_NAV.find((item) => item.to === event.target.value);
                if (cible) void navigate({ to: cible.to });
              }}
            >
              {[...new Set(ADMIN_NAV.map((item) => item.groupe))].map((groupe) => (
                <optgroup key={groupe} label={groupe}>
                  {ADMIN_NAV.filter((item) => item.groupe === groupe).map((item) => (
                    <option key={item.to} value={item.to}>
                      {item.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          <div className="admin-contenu">
            {session.isPending && <p className="msg info">Vérification de votre accès…</p>}

            {session.isError && (
              <div className="carte-lo">
                <p className="msg erreur" role="alert">
                  {apiErrorMessage(session.error, "Accès à l'administration refusé.")}
                </p>
                <p className="admin-note">
                  Utilisez le compte de démonstration administrateur pour explorer cet espace.
                </p>
                <Link to="/auth" search={{ redirect: "/admin" }} className="btn-lo">
                  Se connecter avec un autre compte
                </Link>
              </div>
            )}

            {session.isSuccess && (
              <>
                <p className="admin-session">
                  <span>
                    Connecté en tant que{" "}
                    <b>
                      {session.data.firstName} {session.data.lastName}
                    </b>{" "}
                    · <span className="etiquette bleu">Administrateur</span>
                  </span>
                  <button
                    type="button"
                    className="admin-deconnexion"
                    disabled={deconnexion.isPending}
                    onClick={() => {
                      // On quitte l'admin d'abord : sinon la purge du cache relance
                      // les requêtes admin sans jeton, et le 401 détourne vers /auth.
                      setDeconnexionEnCours(true);
                      void navigate({ to: "/", replace: true });
                      deconnexion.mutate();
                    }}
                  >
                    <LoIcon name="⎋" size={15} aria-hidden="true" />
                    {deconnexion.isPending ? "Déconnexion…" : "Se déconnecter"}
                  </button>
                </p>
                {children}
              </>
            )}
          </div>
        </div>
      </main>
    </>
  );
}
