import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";

import { LoIcon } from "@/components/ui/lo-icon";
import { apiErrorFields, apiErrorMessage } from "@/lib/api-client";

import { useCreateOrganization } from "../hooks";
import { useOrganizationSession } from "../organization-session";
import { organizationSchema, type OrganizationValues } from "../schemas";
import { ORGANIZATION_TYPES } from "../types";

/**
 * Inscription d'une organisation — POST /v1/organizations.
 * Le contrat ne renvoie que `status: "PENDING"` : aucune validation, aucun
 * compte, aucun identifiant de connexion n'est créé ici.
 */
export function OrganizationRegistrationForm() {
  const inscription = useCreateOrganization();
  const { openOrganizationSession } = useOrganizationSession();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<OrganizationValues>({
    resolver: zodResolver(organizationSchema),
    defaultValues: {
      name: "",
      organizationType: ORGANIZATION_TYPES[0],
      ninea: "",
      tradeRegister: "",
      contactEmail: "",
      contactPhone: "",
    },
  });

  const serveur = apiErrorFields(inscription.error);
  const enCours = inscription.isPending || isSubmitting;
  const erreur = (champ: keyof OrganizationValues) =>
    errors[champ]?.message ?? serveur?.[champ as string];

  return (
    <div className="carte-lo contact-form b2b-form">
      <h3>
        <LoIcon name="🏢" size={20} weight="duotone" /> Demande d'inscription entreprise
      </h3>

      {inscription.isSuccess && (
        <div className="msg succes" role="status">
          <b>Demande enregistrée — statut {inscription.data.status}.</b>
          <br />
          Organisation « {inscription.data.name} » · identifiant {inscription.data.id}. Notre équipe
          grands comptes examine votre dossier et vous contacte sous 48 h ouvrées.
          <div className="b2b-actions">
            <Link to="/entreprise/devis" className="btn-lo">
              <LoIcon name="📝" size={16} aria-hidden="true" /> Demander un devis
            </Link>
            <button
              type="button"
              className="btn-lo secondaire"
              onClick={() => {
                openOrganizationSession({
                  id: inscription.data.id,
                  name: inscription.data.name,
                  status: inscription.data.status,
                });
                void navigate({ to: "/entreprise/espace/devis" });
              }}
            >
              <LoIcon name="🔐" size={16} aria-hidden="true" /> Ouvrir l'espace (session simulée)
            </button>
          </div>
        </div>
      )}

      {inscription.isError && (
        <p className="msg erreur" role="alert">
          {apiErrorMessage(inscription.error, "L'envoi a échoué. Réessayez dans un instant.")}
        </p>
      )}

      <form
        noValidate
        onSubmit={handleSubmit((values) =>
          inscription
            .mutateAsync(values)
            .then(() => reset())
            .catch(() => undefined),
        )}
      >
        <div className="form-grille-lo">
          <div className="champ">
            <label htmlFor="b2b-name">Raison sociale</label>
            <input
              id="b2b-name"
              autoComplete="organization"
              placeholder="Nom de votre entreprise"
              aria-invalid={Boolean(erreur("name"))}
              {...register("name")}
            />
            {erreur("name") && <span className="champ-erreur">{erreur("name")}</span>}
          </div>

          <div className="champ">
            <label htmlFor="b2b-type">Forme juridique</label>
            <select id="b2b-type" {...register("organizationType")}>
              {ORGANIZATION_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
            {erreur("organizationType") && (
              <span className="champ-erreur">{erreur("organizationType")}</span>
            )}
          </div>

          <div className="champ">
            <label htmlFor="b2b-ninea">NINEA</label>
            <input
              id="b2b-ninea"
              placeholder="Numéro NINEA"
              aria-invalid={Boolean(erreur("ninea"))}
              {...register("ninea")}
            />
            {erreur("ninea") && <span className="champ-erreur">{erreur("ninea")}</span>}
          </div>

          <div className="champ">
            <label htmlFor="b2b-rc">Registre de commerce</label>
            <input
              id="b2b-rc"
              placeholder="N° RC"
              aria-invalid={Boolean(erreur("tradeRegister"))}
              {...register("tradeRegister")}
            />
            {erreur("tradeRegister") && (
              <span className="champ-erreur">{erreur("tradeRegister")}</span>
            )}
          </div>

          <div className="champ">
            <label htmlFor="b2b-email">E-mail professionnel</label>
            <input
              id="b2b-email"
              type="email"
              autoComplete="email"
              placeholder="achats@entreprise.sn"
              aria-invalid={Boolean(erreur("contactEmail"))}
              {...register("contactEmail")}
            />
            {erreur("contactEmail") && (
              <span className="champ-erreur">{erreur("contactEmail")}</span>
            )}
          </div>

          <div className="champ">
            <label htmlFor="b2b-phone">Téléphone</label>
            <input
              id="b2b-phone"
              inputMode="tel"
              autoComplete="tel"
              placeholder="+221 77 000 00 00"
              aria-invalid={Boolean(erreur("contactPhone"))}
              {...register("contactPhone")}
            />
            {erreur("contactPhone") && (
              <span className="champ-erreur">{erreur("contactPhone")}</span>
            )}
          </div>
        </div>

        <button type="submit" className="btn-lo" disabled={enCours} aria-busy={enCours}>
          {enCours ? (
            "Envoi en cours…"
          ) : (
            <>
              <LoIcon name="✔" size={16} aria-hidden="true" /> Envoyer la demande
            </>
          )}
        </button>
      </form>
    </div>
  );
}
