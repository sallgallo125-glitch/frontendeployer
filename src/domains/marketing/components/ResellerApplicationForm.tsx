import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { apiErrorFields, apiErrorMessage } from "@/lib/api-client";

import { useResellerApplication } from "../hooks";
import { LoIcon } from "@/components/ui/lo-icon";
import { resellerApplicationSchema, type ResellerApplicationValues } from "../schemas";
import { RESELLER_CATEGORIES } from "../types";

/**
 * Candidature revendeur.
 * React Hook Form + Zod → mutation React Query → api-client → MSW.
 * Aucune règle métier ici : la validation serveur reste dans le handler.
 */
export function ResellerApplicationForm() {
  const candidature = useResellerApplication();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ResellerApplicationValues>({
    resolver: zodResolver(resellerApplicationSchema),
    defaultValues: {
      companyName: "",
      ninea: "",
      tradeRegister: "",
      city: "",
      contactName: "",
      phone: "",
      email: "",
      category: RESELLER_CATEGORIES[0],
      activity: "",
    },
  });

  const serveur = apiErrorFields(candidature.error);
  const enCours = candidature.isPending || isSubmitting;
  const erreur = (champ: keyof ResellerApplicationValues) =>
    errors[champ]?.message ?? serveur?.[champ as string];

  return (
    <div className="carte-lo contact-form">
      <h3>
        <LoIcon name="📝" size={20} weight="duotone" /> Formulaire de candidature
      </h3>

      {candidature.isSuccess && (
        <p className="msg succes" role="status">
          Candidature reçue — référence {candidature.data.reference}. Notre équipe revient vers vous
          sous 48 h ouvrées.
        </p>
      )}

      {candidature.isError && (
        <p className="msg erreur" role="alert">
          {apiErrorMessage(candidature.error, "L'envoi a échoué. Réessayez dans un instant.")}
        </p>
      )}

      <form
        noValidate
        onSubmit={handleSubmit((values) =>
          candidature
            .mutateAsync(values)
            .then(() => reset())
            .catch(() => undefined),
        )}
      >
        <div className="form-grille-lo">
          <div className="champ">
            <label htmlFor="rv-company">Raison sociale</label>
            <input
              id="rv-company"
              autoComplete="organization"
              placeholder="Nom de votre entreprise"
              aria-invalid={Boolean(erreur("companyName"))}
              {...register("companyName")}
            />
            {erreur("companyName") && <span className="champ-erreur">{erreur("companyName")}</span>}
          </div>

          <div className="champ">
            <label htmlFor="rv-ninea">NINEA</label>
            <input
              id="rv-ninea"
              placeholder="Numéro NINEA"
              aria-invalid={Boolean(erreur("ninea"))}
              {...register("ninea")}
            />
            {erreur("ninea") && <span className="champ-erreur">{erreur("ninea")}</span>}
          </div>

          <div className="champ">
            <label htmlFor="rv-rc">Registre de commerce</label>
            <input
              id="rv-rc"
              placeholder="N° RC"
              aria-invalid={Boolean(erreur("tradeRegister"))}
              {...register("tradeRegister")}
            />
            {erreur("tradeRegister") && (
              <span className="champ-erreur">{erreur("tradeRegister")}</span>
            )}
          </div>

          <div className="champ">
            <label htmlFor="rv-city">Ville</label>
            <input
              id="rv-city"
              autoComplete="address-level2"
              placeholder="Dakar, Thiès…"
              aria-invalid={Boolean(erreur("city"))}
              {...register("city")}
            />
            {erreur("city") && <span className="champ-erreur">{erreur("city")}</span>}
          </div>

          <div className="champ">
            <label htmlFor="rv-contact">Contact responsable</label>
            <input
              id="rv-contact"
              autoComplete="name"
              placeholder="Nom et prénom"
              aria-invalid={Boolean(erreur("contactName"))}
              {...register("contactName")}
            />
            {erreur("contactName") && <span className="champ-erreur">{erreur("contactName")}</span>}
          </div>

          <div className="champ">
            <label htmlFor="rv-phone">Téléphone</label>
            <input
              id="rv-phone"
              inputMode="tel"
              autoComplete="tel"
              placeholder="+221 77 000 00 00"
              aria-invalid={Boolean(erreur("phone"))}
              {...register("phone")}
            />
            {erreur("phone") && <span className="champ-erreur">{erreur("phone")}</span>}
          </div>

          <div className="champ">
            <label htmlFor="rv-email">E-mail professionnel</label>
            <input
              id="rv-email"
              type="email"
              autoComplete="email"
              placeholder="contact@entreprise.sn"
              aria-invalid={Boolean(erreur("email"))}
              {...register("email")}
            />
            {erreur("email") && <span className="champ-erreur">{erreur("email")}</span>}
          </div>

          <div className="champ">
            <label htmlFor="rv-category">Catégorie principale visée</label>
            <select id="rv-category" {...register("category")}>
              {RESELLER_CATEGORIES.map((categorie) => (
                <option key={categorie} value={categorie}>
                  {categorie}
                </option>
              ))}
            </select>
            {erreur("category") && <span className="champ-erreur">{erreur("category")}</span>}
          </div>

          <div className="champ pleine">
            <label htmlFor="rv-activity">Volume mensuel estimé et activité</label>
            <textarea
              id="rv-activity"
              rows={4}
              placeholder="Décrivez votre activité et votre volume d'achat prévisionnel…"
              aria-invalid={Boolean(erreur("activity"))}
              {...register("activity")}
            />
            {erreur("activity") && <span className="champ-erreur">{erreur("activity")}</span>}
          </div>
        </div>

        <button type="submit" className="btn-lo" disabled={enCours} style={{ marginTop: 14 }}>
          {enCours ? "Envoi en cours…" : "Envoyer ma candidature"}
        </button>
      </form>

      <p className="contact-note">
        Réponse sous 48 h ouvrées. Vos données sont traitées conformément à notre politique de
        confidentialité.
      </p>
    </div>
  );
}
