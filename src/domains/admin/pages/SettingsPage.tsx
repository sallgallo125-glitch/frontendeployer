import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";

import { apiErrorFields, apiErrorMessage } from "@/lib/api-client";

import { AdminChargement, AdminEnTete, AdminErreur } from "../components/AdminStates";
import { PERMISSION_LABELS, PERMISSION_TONES, USER_ROLE_LABELS } from "../format-ops";
import { useAdminSettings, useUpdateSettings } from "../hooks-ops";
import { adminSettingsFormSchema, type AdminSettingsFormValues } from "../schemas-ops";

const INTEGRATION_LABELS: Record<string, string> = { CONNECTED: "Connectée", TEST: "Mode test" };
const INTEGRATION_TONES: Record<string, string> = { CONNECTED: "ok", TEST: "att" };

/** Paramètres de la boutique : devise, TVA, seuils, intégrations et matrice des droits. */
export function AdminSettingsPage() {
  const parametres = useAdminSettings();
  const enregistrement = useUpdateSettings();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AdminSettingsFormValues>({
    resolver: zodResolver(adminSettingsFormSchema),
    defaultValues: {
      vatRate: 18,
      freeShippingThresholdXof: 150000,
      withdrawalDays: 14,
      displayedCurrencies: "",
      languages: "",
    },
  });

  useEffect(() => {
    if (!parametres.data) return;
    const { vatRate, freeShippingThresholdXof, withdrawalDays, displayedCurrencies, languages } =
      parametres.data.settings;
    reset({ vatRate, freeShippingThresholdXof, withdrawalDays, displayedCurrencies, languages });
  }, [parametres.data, reset]);

  const serveur = apiErrorFields(enregistrement.error);
  const erreur = (champ: keyof AdminSettingsFormValues) =>
    errors[champ]?.message ?? serveur?.[champ as string];

  const roles = parametres.data?.permissions[0]
    ? Object.keys(parametres.data.permissions[0].levels)
    : [];

  return (
    <div className="admin-pile">
      <AdminEnTete
        titre="Paramètres"
        intro="Devise, TVA, seuil de livraison offerte, délai de rétractation, services connectés et droits par rôle."
      />

      {parametres.isPending && <AdminChargement lignes={5} />}
      {parametres.isError && (
        <AdminErreur error={parametres.error} onRetry={() => void parametres.refetch()} />
      )}

      {parametres.isSuccess && (
        <>
          <section className="carte-lo">
            <h2 className="admin-sous-titre">Réglages de la boutique</h2>

            {enregistrement.isSuccess && (
              <p className="msg succes" role="status">
                Paramètres enregistrés.
              </p>
            )}
            {enregistrement.isError && (
              <p className="msg erreur" role="alert">
                {apiErrorMessage(enregistrement.error, "L’enregistrement a échoué.")}
              </p>
            )}

            <form
              noValidate
              onSubmit={handleSubmit((values) =>
                enregistrement.mutateAsync(values).catch(() => undefined),
              )}
            >
              <div className="form-grille-lo">
                <div className="champ">
                  <label htmlFor="set-tva">Taux de TVA (%)</label>
                  <input
                    id="set-tva"
                    type="number"
                    step="0.1"
                    {...register("vatRate")}
                    aria-invalid={Boolean(erreur("vatRate"))}
                  />
                  {erreur("vatRate") && <span className="champ-erreur">{erreur("vatRate")}</span>}
                </div>
                <div className="champ">
                  <label htmlFor="set-seuil">Livraison offerte dès (FCFA)</label>
                  <input
                    id="set-seuil"
                    type="number"
                    {...register("freeShippingThresholdXof")}
                    aria-invalid={Boolean(erreur("freeShippingThresholdXof"))}
                  />
                  {erreur("freeShippingThresholdXof") && (
                    <span className="champ-erreur">{erreur("freeShippingThresholdXof")}</span>
                  )}
                </div>
                <div className="champ">
                  <label htmlFor="set-retract">Délai de rétractation (jours)</label>
                  <input
                    id="set-retract"
                    type="number"
                    {...register("withdrawalDays")}
                    aria-invalid={Boolean(erreur("withdrawalDays"))}
                  />
                  {erreur("withdrawalDays") && (
                    <span className="champ-erreur">{erreur("withdrawalDays")}</span>
                  )}
                </div>
                <div className="champ">
                  <label htmlFor="set-devises">Devises affichées</label>
                  <input id="set-devises" type="text" {...register("displayedCurrencies")} />
                </div>
                <div className="champ">
                  <label htmlFor="set-langues">Langues du site</label>
                  <input id="set-langues" type="text" {...register("languages")} />
                </div>
                <div className="champ">
                  <label htmlFor="set-devise-base">Devise de référence</label>
                  <input
                    id="set-devise-base"
                    type="text"
                    value={parametres.data.settings.currency}
                    readOnly
                  />
                </div>
              </div>
              <button type="submit" className="btn-lo" disabled={enregistrement.isPending}>
                {enregistrement.isPending ? "Enregistrement…" : "Enregistrer les paramètres"}
              </button>
            </form>
          </section>

          <section className="carte-lo">
            <h2 className="admin-sous-titre">Services connectés</h2>
            <div className="admin-tbl-wrap">
              <table className="tbl-lo">
                <thead>
                  <tr>
                    <th>Service</th>
                    <th>État</th>
                    <th>Détail</th>
                  </tr>
                </thead>
                <tbody>
                  {parametres.data.integrations.map((service) => (
                    <tr key={service.name}>
                      <td>
                        <b>{service.name}</b>
                      </td>
                      <td>
                        <span className={`pill ${INTEGRATION_TONES[service.status]}`}>
                          {INTEGRATION_LABELS[service.status]}
                        </span>
                      </td>
                      <td>{service.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="carte-lo">
            <h2 className="admin-sous-titre">Droits par rôle</h2>
            <div className="admin-tbl-wrap">
              <table className="tbl-lo">
                <thead>
                  <tr>
                    <th>Module</th>
                    {roles.map((role) => (
                      <th key={role}>{USER_ROLE_LABELS[role] ?? role}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {parametres.data.permissions.map((ligne) => (
                    <tr key={ligne.module}>
                      <td>
                        <b>{ligne.module}</b>
                      </td>
                      {roles.map((role) => {
                        const niveau = ligne.levels[role] ?? "NONE";
                        return (
                          <td key={role}>
                            <span className={`pill ${PERMISSION_TONES[niveau]}`}>
                              {PERMISSION_LABELS[niveau]}
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
