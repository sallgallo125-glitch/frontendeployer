import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteChrome } from "@/components/layout/SiteChrome";
import { useAuth } from "@/domains/auth";
import { LoginForm } from "@/domains/auth/components/LoginForm";
import { RegisterForm } from "@/domains/auth/components/RegisterForm";
import { comptesViaErp } from "@/lib/sources";

const TITRE = "Connexion et création de compte | LO Multimédia Dakar";
const DESCRIPTION =
  "Connectez-vous à votre compte client LO Multimédia ou créez-en un pour suivre vos commandes, vos favoris et vos dossiers SAV.";

interface AuthSearch {
  redirect?: string | undefined;
  mode?: "connexion" | "inscription" | undefined;
}

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): AuthSearch => ({
    redirect: typeof search["redirect"] === "string" ? search["redirect"] : undefined,
    mode: search["mode"] === "inscription" ? "inscription" : undefined,
  }),
  head: () => ({
    meta: [
      { title: TITRE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITRE },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
  component: PageAuth,
});

function PageAuth() {
  const { redirect, mode } = Route.useSearch();
  const [onglet, setOnglet] = useState<"connexion" | "inscription">(mode ?? "connexion");
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthenticated) return;
    if (redirect && redirect.startsWith("/") && redirect !== "/compte") {
      void navigate({ to: redirect });
      return;
    }
    if (user?.role === "RESELLER") {
      void navigate({ to: "/revendeur/espace" });
      return;
    }
    void navigate({ to: "/compte", search: { section: "mon-espace" } });
  }, [isAuthenticated, navigate, redirect, user]);

  const apresConnexion = () => undefined;

  return (
    <SiteChrome>
      <main className="auth-page">
        <div className="container-lo">
          <section className="auth-carte">
            <div className="auth-logo">
              <img src="/logos/logo.png" alt="Lo multimédia" />
              <div>
                <h1 className="auth-titre">
                  {onglet === "connexion" ? "Connexion à votre compte" : "Créer votre compte"}
                </h1>
                <p className="auth-sous">
                  {onglet === "connexion"
                    ? "Accédez à vos commandes, favoris et dossiers SAV."
                    : "Quelques informations suffisent pour commencer."}
                </p>
              </div>
            </div>

            {comptesViaErp ? (
              <p className="msg info">Démo client (ERP) : 77 000 00 01 / Demo-LOmultimedia-2026</p>
            ) : (
              <p className="msg info">
                Démo client/admin : awa.diop@example.com / demo1234
                <br />
                Démo revendeur : revendeur@lomultimedia.com / revendeur1234
              </p>
            )}

            <div className="auth-switch" role="tablist" aria-label="Connexion ou inscription">
              <button
                type="button"
                role="tab"
                aria-selected={onglet === "connexion"}
                onClick={() => setOnglet("connexion")}
              >
                Connexion
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={onglet === "inscription"}
                onClick={() => setOnglet("inscription")}
              >
                Inscription
              </button>
            </div>

            {onglet === "connexion" ? (
              <>
                <LoginForm onSuccess={apresConnexion} />
                {/* Réinitialisation du mot de passe : hors v1 côté ERP. */}
                {!comptesViaErp && (
                  <p style={{ marginTop: 14, textAlign: "center" }}>
                    <Link to="/mot-de-passe-oublie" className="auth-lien">
                      Mot de passe oublié ?
                    </Link>
                  </p>
                )}
              </>
            ) : (
              <RegisterForm onSuccess={apresConnexion} />
            )}
          </section>
        </div>
      </main>
    </SiteChrome>
  );
}
