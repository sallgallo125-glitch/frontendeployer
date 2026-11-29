import { zodResolver } from "@hookform/resolvers/zod";
import { useId } from "react";
import { useForm } from "react-hook-form";

import { apiErrorFields, apiErrorMessage } from "@/lib/api-client";

import { useNewsletterSubscription } from "../hooks";
import { newsletterSchema, type NewsletterValues } from "../schemas";

/**
 * Formulaire d'inscription newsletter.
 * React Hook Form + Zod → mutation React Query → api-client → POST /newsletter.
 *
 * - variant "banniere" : grande carte bleue (pages du blog) ;
 * - variant "pied" : version compacte de la 1re colonne du footer, présente sur toutes les pages.
 */
export function NewsletterForm({
  compact = false,
  variant = "banniere",
}: {
  compact?: boolean;
  variant?: "banniere" | "pied";
}) {
  const inscription = useNewsletterSubscription();
  // Le footer et la bannière du blog peuvent coexister sur la même page : identifiants uniques.
  const champId = useId();
  const erreurId = `${champId}-erreur`;
  const pied = variant === "pied";
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<NewsletterValues>({
    resolver: zodResolver(newsletterSchema),
    defaultValues: { email: "" },
  });

  const serveur = apiErrorFields(inscription.error);
  const enCours = inscription.isPending || isSubmitting;
  const erreurEmail = errors.email?.message ?? serveur?.["email"];

  return (
    <div className={pied ? "pied-news" : `news${compact ? " news-compact" : ""}`}>
      {pied ? (
        <>
          <h4>Newsletter</h4>
          <p>Ventes flash, arrivages et guides d'achat : une lettre par semaine.</p>
        </>
      ) : (
        <>
          <h2>Recevez nos offres exclusives et nouveautés</h2>
          <p>
            Une lettre par semaine : ventes flash, arrivages, guides d'achat. Désinscription en un
            clic.
          </p>
        </>
      )}

      {inscription.isSuccess ? (
        <p className="msg succes" role="status">
          Inscription enregistrée. Vous recevrez notre prochaine lettre.
        </p>
      ) : (
        <form
          noValidate
          onSubmit={handleSubmit((values) =>
            inscription
              .mutateAsync(values)
              .then(() => reset())
              .catch(() => undefined),
          )}
        >
          <label className="sr-only-lo" htmlFor={champId}>
            Votre adresse e-mail
          </label>
          <input
            id={champId}
            type="email"
            autoComplete="email"
            placeholder="votre.email@exemple.com"
            aria-invalid={Boolean(erreurEmail)}
            aria-describedby={erreurEmail ? erreurId : undefined}
            {...register("email")}
          />
          <button type="submit" className="btn-lo" disabled={enCours}>
            {enCours ? "Inscription…" : "S'inscrire"}
          </button>
        </form>
      )}

      {erreurEmail && !inscription.isSuccess && (
        <span className="champ-erreur" id={erreurId}>
          {erreurEmail}
        </span>
      )}

      {inscription.isError && !serveur?.["email"] && (
        <p className="msg erreur" role="alert">
          {apiErrorMessage(inscription.error, "Inscription impossible. Réessayez dans un instant.")}
        </p>
      )}

      <small>
        En vous inscrivant, vous acceptez notre politique de confidentialité (loi n° 2008-45 du
        Sénégal et RGPD). Vos données ne sont jamais revendues.
      </small>
    </div>
  );
}
