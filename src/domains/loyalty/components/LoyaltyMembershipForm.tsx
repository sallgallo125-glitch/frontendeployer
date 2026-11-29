import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type Resolver } from "react-hook-form";

import { apiErrorFields, apiErrorMessage } from "@/lib/api-client";

import { useLoyaltyMembership } from "../hooks";
import { LoIcon } from "@/components/ui/lo-icon";
import { loyaltyMembershipSchema, type LoyaltyMembershipValues } from "../schemas";

const VILLES = ["Dakar", "Thiès", "Saint-Louis", "Kaolack", "Ziguinchor", "Autre région"];

/**
 * Adhésion au programme LO+.
 * React Hook Form + Zod → mutation React Query → api-client → MSW.
 */
export function LoyaltyMembershipForm() {
  const adhesion = useLoyaltyMembership();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<LoyaltyMembershipValues>({
    resolver: zodResolver(loyaltyMembershipSchema) as Resolver<LoyaltyMembershipValues>,
    defaultValues: {
      fullName: "",
      phone: "",
      email: "",
      city: VILLES[0]!,
      acceptTerms: false as unknown as true,
    },
  });

  const serveur = apiErrorFields(adhesion.error);
  const enCours = adhesion.isPending || isSubmitting;
  const erreur = (champ: keyof LoyaltyMembershipValues) =>
    errors[champ]?.message ?? serveur?.[champ as string];

  return (
    <div className="carte-lo">
      <h3 className="fid-carte-titre">
        <LoIcon name="📝" size={20} weight="duotone" /> Adhérer au programme LO+
      </h3>

      {adhesion.isSuccess && (
        <p className="msg succes" role="status">
          Bienvenue chez LO+ ! Votre carte n° {adhesion.data.cardNumber} est active au niveau Bleu.
          Vos points sont crédités 24 h après chaque livraison.
        </p>
      )}

      {adhesion.isError && (
        <p className="msg erreur" role="alert">
          {apiErrorMessage(adhesion.error, "L'adhésion a échoué. Réessayez dans un instant.")}
        </p>
      )}

      <form
        noValidate
        onSubmit={handleSubmit((values) =>
          adhesion
            .mutateAsync(values)
            .then(() => reset())
            .catch(() => undefined),
        )}
      >
        <div className="form-grille-lo">
          <div className="champ">
            <label htmlFor="fid-nom">Prénom et nom</label>
            <input
              id="fid-nom"
              autoComplete="name"
              placeholder="Aminata Diop"
              aria-invalid={Boolean(erreur("fullName"))}
              {...register("fullName")}
            />
            {erreur("fullName") && <span className="champ-erreur">{erreur("fullName")}</span>}
          </div>

          <div className="champ">
            <label htmlFor="fid-tel">Téléphone</label>
            <input
              id="fid-tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="+221 77 000 00 00"
              aria-invalid={Boolean(erreur("phone"))}
              {...register("phone")}
            />
            {erreur("phone") && <span className="champ-erreur">{erreur("phone")}</span>}
          </div>

          <div className="champ">
            <label htmlFor="fid-email">E-mail</label>
            <input
              id="fid-email"
              type="email"
              autoComplete="email"
              placeholder="aminata@exemple.com"
              aria-invalid={Boolean(erreur("email"))}
              {...register("email")}
            />
            {erreur("email") && <span className="champ-erreur">{erreur("email")}</span>}
          </div>

          <div className="champ">
            <label htmlFor="fid-ville">Ville</label>
            <select id="fid-ville" aria-invalid={Boolean(erreur("city"))} {...register("city")}>
              {VILLES.map((ville) => (
                <option key={ville} value={ville}>
                  {ville}
                </option>
              ))}
            </select>
            {erreur("city") && <span className="champ-erreur">{erreur("city")}</span>}
          </div>

          <div className="champ pleine fid-cgu">
            <label htmlFor="fid-cgu">
              <input id="fid-cgu" type="checkbox" {...register("acceptTerms")} />
              <span>
                J'accepte le règlement du programme LO+ et de recevoir mes points et mes offres par
                SMS ou WhatsApp.
              </span>
            </label>
            {erreur("acceptTerms") && <span className="champ-erreur">{erreur("acceptTerms")}</span>}
          </div>
        </div>

        <button type="submit" className="btn-lo" disabled={enCours} style={{ marginTop: 14 }}>
          {enCours ? "Création en cours…" : "Créer ma carte LO+ gratuitement"}
        </button>
      </form>

      <p className="fid-note" style={{ marginTop: 10 }}>
        Carte numérique disponible immédiatement, sans frais ni engagement.
      </p>
    </div>
  );
}
