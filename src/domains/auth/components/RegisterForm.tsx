import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { apiErrorFields, apiErrorMessage } from "@/lib/api-client";

import { useRegister } from "../hooks";
import { registerSchema, type RegisterOutput, type RegisterValues } from "../schemas";
import type { AuthSession } from "../types";

export function RegisterForm({ onSuccess }: { onSuccess: (session: AuthSession) => void }) {
  const inscription = useRegister();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues, unknown, RegisterOutput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { firstName: "", lastName: "", phone: "", email: "", city: "", password: "" },
  });

  const serveur = apiErrorFields(inscription.error);
  const enCours = inscription.isPending || isSubmitting;

  return (
    <form
      noValidate
      onSubmit={handleSubmit((values) =>
        inscription
          .mutateAsync(values)
          .then(onSuccess)
          .catch(() => undefined),
      )}
    >
      {inscription.isError && (
        <p className="msg erreur" role="alert">
          {apiErrorMessage(inscription.error, "Inscription impossible. Réessayez.")}
        </p>
      )}

      <div className="champ-duo">
        <div className="champ">
          <label htmlFor="reg-firstName">Prénom</label>
          <input
            id="reg-firstName"
            autoComplete="given-name"
            aria-invalid={Boolean(errors.firstName || serveur?.["firstName"])}
            {...register("firstName")}
          />
          {(errors.firstName?.message || serveur?.["firstName"]) && (
            <span className="champ-erreur">
              {errors.firstName?.message ?? serveur?.["firstName"]}
            </span>
          )}
        </div>
        <div className="champ">
          <label htmlFor="reg-lastName">Nom</label>
          <input
            id="reg-lastName"
            autoComplete="family-name"
            aria-invalid={Boolean(errors.lastName || serveur?.["lastName"])}
            {...register("lastName")}
          />
          {(errors.lastName?.message || serveur?.["lastName"]) && (
            <span className="champ-erreur">
              {errors.lastName?.message ?? serveur?.["lastName"]}
            </span>
          )}
        </div>
      </div>

      <div className="champ">
        <label htmlFor="reg-phone">Téléphone</label>
        <input
          id="reg-phone"
          type="tel"
          autoComplete="tel"
          placeholder="77 000 00 00"
          aria-invalid={Boolean(errors.phone || serveur?.["phone"])}
          {...register("phone")}
        />
        {(errors.phone?.message || serveur?.["phone"]) && (
          <span className="champ-erreur">{errors.phone?.message ?? serveur?.["phone"]}</span>
        )}
      </div>

      <div className="champ">
        <label htmlFor="reg-email">Adresse email (facultatif)</label>
        <input
          id="reg-email"
          type="email"
          autoComplete="email"
          placeholder="vous@example.com"
          aria-invalid={Boolean(errors.email || serveur?.["email"])}
          {...register("email")}
        />
        {(errors.email?.message || serveur?.["email"]) && (
          <span className="champ-erreur">{errors.email?.message ?? serveur?.["email"]}</span>
        )}
      </div>

      <div className="champ">
        <label htmlFor="reg-city">Ville</label>
        <input
          id="reg-city"
          autoComplete="address-level2"
          placeholder="Dakar"
          aria-invalid={Boolean(errors.city || serveur?.["city"])}
          {...register("city")}
        />
        {(errors.city?.message || serveur?.["city"]) && (
          <span className="champ-erreur">{errors.city?.message ?? serveur?.["city"]}</span>
        )}
      </div>

      <div className="champ">
        <label htmlFor="reg-password">Mot de passe</label>
        <input
          id="reg-password"
          type="password"
          autoComplete="new-password"
          placeholder="12 caractères minimum"
          aria-invalid={Boolean(errors.password || serveur?.["password"])}
          {...register("password")}
        />
        {(errors.password?.message || serveur?.["password"]) && (
          <span className="champ-erreur">{errors.password?.message ?? serveur?.["password"]}</span>
        )}
      </div>

      <button type="submit" className="btn-lo" disabled={enCours} style={{ marginTop: 6 }}>
        {enCours ? "Création du compte…" : "Créer mon compte"}
      </button>
    </form>
  );
}
