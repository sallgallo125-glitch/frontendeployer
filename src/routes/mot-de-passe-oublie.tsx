import { Link, createFileRoute } from "@tanstack/react-router";
import { SiteChrome } from "@/components/layout/SiteChrome";
import { ForgotPasswordForm } from "@/domains/auth/components/ForgotPasswordForm";
import { LoIcon } from "@/components/ui/lo-icon";

const TITRE = "Mot de passe oublié | LO Multimédia Dakar";
const DESCRIPTION =
  "Réinitialisez le mot de passe de votre compte client LO Multimédia en recevant un lien sécurisé par email.";

export const Route = createFileRoute("/mot-de-passe-oublie")({
  head: () => ({
    meta: [
      { title: TITRE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITRE },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
  component: PageMotDePasseOublie,
});

function PageMotDePasseOublie() {
  return (
    <SiteChrome>
      <main className="auth-page">
        <div className="container-lo">
          <section className="auth-carte">
            <div className="auth-logo">
              <img src="/logos/logo.png" alt="Lo multimédia" />
              <div>
                <h1 className="auth-titre">Mot de passe oublié</h1>
                <p className="auth-sous">
                  Indiquez votre adresse email : nous vous enverrons un lien de réinitialisation.
                </p>
              </div>
            </div>
            <ForgotPasswordForm />
            <p style={{ marginTop: 16, textAlign: "center" }}>
              <Link to="/auth" className="auth-lien">
                <LoIcon name="←" size={16} aria-hidden="true" /> Retour à la connexion
              </Link>
            </p>
          </section>
        </div>
      </main>
    </SiteChrome>
  );
}
