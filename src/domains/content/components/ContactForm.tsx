import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { apiErrorFields, apiErrorMessage } from "@/lib/api-client";
import { LoIcon } from "@/components/ui/lo-icon";

import { useContactMessage } from "../hooks";
import { contactSchema, type ContactValues } from "../schemas";
import { CONTACT_SUBJECTS } from "../types";

/**
 * Formulaire de contact.
 * React Hook Form + Zod → mutation React Query → api-client → POST /contact.
 */
export function ContactForm() {
  const envoi = useContactMessage();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      subject: CONTACT_SUBJECTS[0],
      message: "",
    },
  });

  const serveur = apiErrorFields(envoi.error);
  const enCours = envoi.isPending || isSubmitting;
  const erreur = (champ: keyof ContactValues) =>
    errors[champ]?.message ?? serveur?.[champ as string];

  return (
    <div className="carte-lo contact-form">
      <h3>
        <LoIcon name="💬" size={20} weight="duotone" /> Envoyer un message
      </h3>

      {envoi.isSuccess && (
        <p className="msg succes" role="status">
          Message envoyé. Un conseiller vous répond sous 24 h ouvrées.
        </p>
      )}

      {envoi.isError && (
        <p className="msg erreur" role="alert">
          {apiErrorMessage(envoi.error, "L'envoi a échoué. Réessayez dans un instant.")}
        </p>
      )}

      <form
        noValidate
        onSubmit={handleSubmit((values) =>
          envoi
            .mutateAsync(values)
            .then(() => reset())
            .catch(() => undefined),
        )}
      >
        <div className="form-grille-lo">
          <div className="champ">
            <label htmlFor="contact-name">Nom complet</label>
            <input
              id="contact-name"
              autoComplete="name"
              placeholder="Votre nom"
              aria-invalid={Boolean(erreur("name"))}
              {...register("name")}
            />
            {erreur("name") && <span className="champ-erreur">{erreur("name")}</span>}
          </div>

          <div className="champ">
            <label htmlFor="contact-phone">Téléphone (optionnel)</label>
            <input
              id="contact-phone"
              inputMode="tel"
              autoComplete="tel"
              placeholder="+221 77 000 00 00"
              aria-invalid={Boolean(erreur("phone"))}
              {...register("phone")}
            />
            {erreur("phone") && <span className="champ-erreur">{erreur("phone")}</span>}
          </div>

          <div className="champ pleine">
            <label htmlFor="contact-email">E-mail</label>
            <input
              id="contact-email"
              type="email"
              autoComplete="email"
              placeholder="vous@exemple.com"
              aria-invalid={Boolean(erreur("email"))}
              {...register("email")}
            />
            {erreur("email") && <span className="champ-erreur">{erreur("email")}</span>}
          </div>

          <div className="champ pleine">
            <label htmlFor="contact-subject">Objet</label>
            <select id="contact-subject" {...register("subject")}>
              {CONTACT_SUBJECTS.map((objet) => (
                <option key={objet} value={objet}>
                  {objet}
                </option>
              ))}
            </select>
            {erreur("subject") && <span className="champ-erreur">{erreur("subject")}</span>}
          </div>

          <div className="champ pleine">
            <label htmlFor="contact-message">Message</label>
            <textarea
              id="contact-message"
              rows={5}
              placeholder="Votre message…"
              aria-invalid={Boolean(erreur("message"))}
              {...register("message")}
            />
            {erreur("message") && <span className="champ-erreur">{erreur("message")}</span>}
          </div>
        </div>

        <button type="submit" className="btn-lo" disabled={enCours} style={{ marginTop: 14 }}>
          {enCours ? "Envoi en cours…" : "Envoyer le message"}
        </button>
      </form>

      <p className="contact-note">
        Réponse sous 24 h ouvrées. Données traitées selon la loi 2008-45 et le RGPD.
      </p>
    </div>
  );
}
