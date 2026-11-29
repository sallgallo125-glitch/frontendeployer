import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { apiErrorFields, apiErrorMessage } from "@/lib/api-client";

import { useForgotPassword } from "../hooks";
import { forgotPasswordSchema, type ForgotPasswordValues } from "../schemas";

export function ForgotPasswordForm() {
  const demande = useForgotPassword();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const serveur = apiErrorFields(demande.error);
  const enCours = demande.isPending || isSubmitting;

  if (demande.isSuccess) {
    return (
      <p className="msg succes" role="status">
        Si un compte existe avec cette adresse, un lien de réinitialisation vient d'être envoyé.
        Pensez à vérifier vos courriers indésirables.
      </p>
    );
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit((values) => demande.mutateAsync(values).catch(() => undefined))}
    >
      {demande.isError && (
        <p className="msg erreur" role="alert">
          {apiErrorMessage(demande.error, "Envoi impossible. Réessayez.")}
        </p>
      )}

      <div className="champ">
        <label htmlFor="forgot-email">Adresse email</label>
        <input
          id="forgot-email"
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

      <button type="submit" className="btn-lo" disabled={enCours} style={{ marginTop: 6 }}>
        {enCours ? "Envoi en cours…" : "Recevoir le lien de réinitialisation"}
      </button>
    </form>
  );
}
