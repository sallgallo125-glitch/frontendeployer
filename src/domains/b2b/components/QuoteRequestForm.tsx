import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { LoIcon } from "@/components/ui/lo-icon";
import { apiErrorFields, apiErrorMessage } from "@/lib/api-client";

import { useCreateQuoteRequest } from "../hooks";
import { useOrganizationSession } from "../organization-session";
import { quoteRequestSchema, type QuoteRequestValues } from "../schemas";
import { QUOTE_REQUEST_TYPES } from "../types";

/** Demande de devis — POST /v1/quote-requests. */
export function QuoteRequestForm() {
  const demande = useCreateQuoteRequest();
  const { organization } = useOrganizationSession();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<QuoteRequestValues>({
    resolver: zodResolver(quoteRequestSchema),
    defaultValues: {
      organizationId: organization?.id ?? "",
      contactName: "",
      phone: "",
      email: "",
      requestType: QUOTE_REQUEST_TYPES[0],
      subject: "",
      message: "",
      targetDate: "",
    },
  });

  const serveur = apiErrorFields(demande.error);
  const enCours = demande.isPending || isSubmitting;
  const erreur = (champ: keyof QuoteRequestValues) =>
    errors[champ]?.message ?? serveur?.[champ as string];

  return (
    <div className="carte-lo contact-form b2b-form">
      <h3>
        <LoIcon name="📝" size={20} weight="duotone" /> Demande de devis
      </h3>

      {demande.isSuccess && (
        <p className="msg succes" role="status">
          Demande reçue — référence {demande.data.id}, statut {demande.data.status}. Un chargé
          d'affaires vous transmet le devis chiffré sous 48 h ouvrées.
        </p>
      )}

      {demande.isError && (
        <p className="msg erreur" role="alert">
          {apiErrorMessage(demande.error, "L'envoi a échoué. Réessayez dans un instant.")}
        </p>
      )}

      <form
        noValidate
        onSubmit={handleSubmit((values) =>
          demande
            .mutateAsync(values)
            .then(() =>
              reset({
                organizationId: organization?.id ?? values.organizationId,
                contactName: "",
                phone: "",
                email: "",
                requestType: QUOTE_REQUEST_TYPES[0],
                subject: "",
                message: "",
                targetDate: "",
              }),
            )
            .catch(() => undefined),
        )}
      >
        <div className="form-grille-lo">
          <div className="champ">
            <label htmlFor="qr-org">Identifiant organisation</label>
            <input
              id="qr-org"
              placeholder="ORG-…"
              aria-invalid={Boolean(erreur("organizationId"))}
              {...register("organizationId")}
            />
            <span className="champ-aide">
              Reçu à l'inscription. Pour la démonstration : <code>ORG-DEMO</code>.
            </span>
            {erreur("organizationId") && (
              <span className="champ-erreur">{erreur("organizationId")}</span>
            )}
          </div>

          <div className="champ">
            <label htmlFor="qr-contact">Nom du contact</label>
            <input
              id="qr-contact"
              autoComplete="name"
              placeholder="Nom et prénom"
              aria-invalid={Boolean(erreur("contactName"))}
              {...register("contactName")}
            />
            {erreur("contactName") && <span className="champ-erreur">{erreur("contactName")}</span>}
          </div>

          <div className="champ">
            <label htmlFor="qr-phone">Téléphone</label>
            <input
              id="qr-phone"
              inputMode="tel"
              autoComplete="tel"
              placeholder="+221 77 000 00 00"
              aria-invalid={Boolean(erreur("phone"))}
              {...register("phone")}
            />
            {erreur("phone") && <span className="champ-erreur">{erreur("phone")}</span>}
          </div>

          <div className="champ">
            <label htmlFor="qr-email">E-mail</label>
            <input
              id="qr-email"
              type="email"
              autoComplete="email"
              placeholder="achats@entreprise.sn"
              aria-invalid={Boolean(erreur("email"))}
              {...register("email")}
            />
            {erreur("email") && <span className="champ-erreur">{erreur("email")}</span>}
          </div>

          <div className="champ">
            <label htmlFor="qr-type">Nature de la demande</label>
            <select id="qr-type" {...register("requestType")}>
              {QUOTE_REQUEST_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
            {erreur("requestType") && <span className="champ-erreur">{erreur("requestType")}</span>}
          </div>

          <div className="champ">
            <label htmlFor="qr-date">Date souhaitée de livraison</label>
            <input
              id="qr-date"
              type="date"
              aria-invalid={Boolean(erreur("targetDate"))}
              {...register("targetDate")}
            />
            {erreur("targetDate") && <span className="champ-erreur">{erreur("targetDate")}</span>}
          </div>

          <div className="champ pleine">
            <label htmlFor="qr-subject">Objet</label>
            <input
              id="qr-subject"
              placeholder="Équipement de 10 postes de travail"
              aria-invalid={Boolean(erreur("subject"))}
              {...register("subject")}
            />
            {erreur("subject") && <span className="champ-erreur">{erreur("subject")}</span>}
          </div>

          <div className="champ pleine">
            <label htmlFor="qr-message">Détail du besoin</label>
            <textarea
              id="qr-message"
              rows={5}
              placeholder="Quantités, modèles, contraintes de délai, lieu de livraison…"
              aria-invalid={Boolean(erreur("message"))}
              {...register("message")}
            />
            {erreur("message") && <span className="champ-erreur">{erreur("message")}</span>}
          </div>
        </div>

        <button type="submit" className="btn-lo" disabled={enCours} aria-busy={enCours}>
          {enCours ? (
            "Envoi en cours…"
          ) : (
            <>
              <LoIcon name="✔" size={16} aria-hidden="true" /> Envoyer la demande de devis
            </>
          )}
        </button>
      </form>
    </div>
  );
}
