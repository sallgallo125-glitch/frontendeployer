import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";

import { useAuth } from "@/domains/auth";
import { apiErrorCode, apiErrorFields, apiErrorMessage } from "@/lib/api-client";

import { useChangePassword, useProfile, useUpdateProfile } from "../hooks";
import {
  passwordSchema,
  profileSchema,
  type PasswordValues,
  type ProfileOutput,
  type ProfileValues,
} from "../schemas";
import { CarnetAdresses } from "./CarnetAdresses";
import { EtatChargement, EtatErreur } from "./EtatsRequete";

const CONSENTEMENTS = [
  { cle: "sms", libelle: "SMS" },
  { cle: "email", libelle: "Email" },
  { cle: "whatsapp", libelle: "WhatsApp" },
] as const;

export function DonneesPersonnellesSection() {
  const profil = useProfile();
  const miseAJour = useUpdateProfile();
  const { setSession } = useAuth();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProfileValues, unknown, ProfileOutput>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      city: "",
      consents: { sms: false, email: false, whatsapp: false },
    },
  });

  useEffect(() => {
    if (profil.data) {
      const { firstName, lastName, email, city, consents } = profil.data;
      reset({ firstName, lastName, email: email ?? "", city, consents });
    }
  }, [profil.data, reset]);

  const serveur = apiErrorFields(miseAJour.error);
  const enCours = miseAJour.isPending || isSubmitting;

  return (
    <>
      <div className="carte-lo">
        <h1 className="compte-titre">Données personnelles</h1>
        <p className="compte-intro">Vos informations de contact et de facturation.</p>

        {profil.isPending && <EtatChargement lignes={2} />}
        {profil.isError && (
          <EtatErreur error={profil.error} onRetry={() => void profil.refetch()} />
        )}

        {profil.isSuccess && (
          <form
            noValidate
            onSubmit={handleSubmit((values) =>
              miseAJour
                .mutateAsync(values)
                .then((profilAJour) => setSession({ user: profilAJour }))
                .catch(() => undefined),
            )}
          >
            {miseAJour.isError && (
              <p className="msg erreur" role="alert">
                {apiErrorMessage(miseAJour.error, "Enregistrement impossible.")}
              </p>
            )}
            {miseAJour.isSuccess && !miseAJour.isPending && (
              <p className="msg succes" role="status">
                Vos informations ont été enregistrées.
              </p>
            )}

            <div className="champ-duo">
              <div className="champ">
                <label htmlFor="pp-firstName">Prénom</label>
                <input
                  id="pp-firstName"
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
                <label htmlFor="pp-lastName">Nom</label>
                <input
                  id="pp-lastName"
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
              <label htmlFor="pp-phone">Téléphone</label>
              <input id="pp-phone" type="tel" value={profil.data.phone} readOnly disabled />
              <small>
                Le numéro de téléphone identifie votre compte et ne peut pas être modifié.
              </small>
            </div>

            <div className="champ">
              <label htmlFor="pp-email">Adresse email (facultatif)</label>
              <input
                id="pp-email"
                type="email"
                aria-invalid={Boolean(errors.email || serveur?.["email"])}
                {...register("email")}
              />
              {(errors.email?.message || serveur?.["email"]) && (
                <span className="champ-erreur">{errors.email?.message ?? serveur?.["email"]}</span>
              )}
            </div>

            <div className="champ">
              <label htmlFor="pp-city">Ville</label>
              <input
                id="pp-city"
                aria-invalid={Boolean(errors.city || serveur?.["city"])}
                {...register("city")}
              />
              {(errors.city?.message || serveur?.["city"]) && (
                <span className="champ-erreur">{errors.city?.message ?? serveur?.["city"]}</span>
              )}
            </div>

            <fieldset className="champ" style={{ border: 0, padding: 0, margin: 0 }}>
              <legend>J'accepte de recevoir les offres par</legend>
              <div style={{ display: "flex", gap: 18, flexWrap: "wrap", marginTop: 6 }}>
                {CONSENTEMENTS.map(({ cle, libelle }) => (
                  <label key={cle} style={{ display: "flex", gap: 6, alignItems: "center" }}>
                    <input type="checkbox" {...register(`consents.${cle}`)} />
                    {libelle}
                  </label>
                ))}
              </div>
            </fieldset>

            <button
              type="submit"
              className="btn-lo"
              disabled={enCours}
              style={{ marginTop: 6, width: "auto", paddingInline: 24 }}
            >
              {enCours ? "Enregistrement…" : "Enregistrer les modifications"}
            </button>
          </form>
        )}
      </div>

      <MotDePasseCarte />

      <CarnetAdresses />
    </>
  );
}

function MotDePasseCarte() {
  const changement = useChangePassword();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmation: "" },
  });

  // Ce refus de l'ERP ne désigne pas de champ : on le place sous le mot de passe actuel.
  const actuelIncorrect = apiErrorCode(changement.error) === "MOT_DE_PASSE_ACTUEL_INCORRECT";
  const serveur = actuelIncorrect
    ? { currentPassword: apiErrorMessage(changement.error) }
    : apiErrorFields(changement.error);
  const enCours = changement.isPending || isSubmitting;

  return (
    <div className="carte-lo">
      <b style={{ fontSize: 15 }}>Mot de passe</b>
      <form
        noValidate
        style={{ marginTop: 12 }}
        onSubmit={handleSubmit(({ currentPassword, newPassword }) =>
          changement
            .mutateAsync({ currentPassword, newPassword })
            .then(() => reset())
            .catch(() => undefined),
        )}
      >
        {changement.isError && !actuelIncorrect && (
          <p className="msg erreur" role="alert">
            {apiErrorMessage(changement.error, "Changement impossible.")}
          </p>
        )}
        {changement.isSuccess && !changement.isPending && (
          <p className="msg succes" role="status">
            Votre mot de passe a été modifié.
          </p>
        )}

        <div className="champ">
          <label htmlFor="mdp-actuel">Mot de passe actuel</label>
          <input
            id="mdp-actuel"
            type="password"
            autoComplete="current-password"
            aria-invalid={Boolean(errors.currentPassword || serveur?.["currentPassword"])}
            {...register("currentPassword")}
          />
          {(errors.currentPassword?.message || serveur?.["currentPassword"]) && (
            <span className="champ-erreur">
              {errors.currentPassword?.message ?? serveur?.["currentPassword"]}
            </span>
          )}
        </div>

        <div className="champ-duo">
          <div className="champ">
            <label htmlFor="mdp-nouveau">Nouveau mot de passe</label>
            <input
              id="mdp-nouveau"
              type="password"
              autoComplete="new-password"
              placeholder="12 caractères minimum"
              aria-invalid={Boolean(errors.newPassword || serveur?.["newPassword"])}
              {...register("newPassword")}
            />
            {(errors.newPassword?.message || serveur?.["newPassword"]) && (
              <span className="champ-erreur">
                {errors.newPassword?.message ?? serveur?.["newPassword"]}
              </span>
            )}
          </div>
          <div className="champ">
            <label htmlFor="mdp-confirmation">Confirmation</label>
            <input
              id="mdp-confirmation"
              type="password"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.confirmation)}
              {...register("confirmation")}
            />
            {errors.confirmation?.message && (
              <span className="champ-erreur">{errors.confirmation.message}</span>
            )}
          </div>
        </div>

        <button
          type="submit"
          className="btn-lo"
          disabled={enCours}
          style={{ marginTop: 6, width: "auto", paddingInline: 24 }}
        >
          {enCours ? "Modification…" : "Changer le mot de passe"}
        </button>
      </form>
    </div>
  );
}
