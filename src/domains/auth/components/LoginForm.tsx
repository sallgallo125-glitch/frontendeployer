import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { apiErrorCode, apiErrorDetails, apiErrorFields, apiErrorMessage } from "@/lib/api-client";

import { useLogin } from "../hooks";
import { loginSchema, type LoginValues } from "../schemas";
import type { AuthSession } from "../types";

/** COMPTE_VERROUILLE porte `details.deverrouillageLe` : on l'affiche à l'heure de Dakar. */
function messageErreur(erreur: unknown): string {
  const deverrouillage = apiErrorDetails(erreur)?.["deverrouillageLe"];
  if (apiErrorCode(erreur) === "COMPTE_VERROUILLE" && typeof deverrouillage === "string") {
    const date = new Date(deverrouillage).toLocaleString("fr-SN", {
      dateStyle: "short",
      timeStyle: "short",
      timeZone: "Africa/Dakar",
    });
    return `Compte temporairement verrouillé après plusieurs essais. Réessayez après le ${date}.`;
  }
  return apiErrorMessage(erreur, "Connexion impossible. Réessayez.");
}

export function LoginForm({ onSuccess }: { onSuccess: (session: AuthSession) => void }) {
  const login = useLogin();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: "", password: "" },
  });

  const serveur = apiErrorFields(login.error);
  const enCours = login.isPending || isSubmitting;

  return (
    <form
      noValidate
      onSubmit={handleSubmit((values) =>
        login
          .mutateAsync(values)
          .then(onSuccess)
          .catch(() => undefined),
      )}
    >
      {login.isError && (
        <p className="msg erreur" role="alert">
          {messageErreur(login.error)}
        </p>
      )}

      <div className="champ">
        <label htmlFor="login-identifier">Téléphone ou adresse email</label>
        <input
          id="login-identifier"
          type="text"
          autoComplete="username"
          placeholder="77 000 00 00 ou vous@example.com"
          aria-invalid={Boolean(errors.identifier || serveur?.["identifier"])}
          {...register("identifier")}
        />
        {(errors.identifier?.message || serveur?.["identifier"]) && (
          <span className="champ-erreur">
            {errors.identifier?.message ?? serveur?.["identifier"]}
          </span>
        )}
      </div>

      <div className="champ">
        <label htmlFor="login-password">Mot de passe</label>
        <input
          id="login-password"
          type="password"
          autoComplete="current-password"
          placeholder="••••••••"
          aria-invalid={Boolean(errors.password || serveur?.["password"])}
          {...register("password")}
        />
        {(errors.password?.message || serveur?.["password"]) && (
          <span className="champ-erreur">{errors.password?.message ?? serveur?.["password"]}</span>
        )}
      </div>

      <button type="submit" className="btn-lo" disabled={enCours} style={{ marginTop: 6 }}>
        {enCours ? "Connexion en cours…" : "Se connecter"}
      </button>
    </form>
  );
}
