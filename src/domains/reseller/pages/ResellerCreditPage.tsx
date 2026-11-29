import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { apiErrorFields, apiErrorMessage } from "@/lib/api-client";

import { ResellerChargement, ResellerEnTete, ResellerErreur } from "../components/ResellerStates";
import { formatDate, formatXof } from "../format";
import { useRequestCreditLine, useResellerCreditLine } from "../hooks";
import { creditLineRequestSchema, type CreditLineRequestValues } from "../schemas";
import {
  CREDIT_LINE_STATUS_LABELS,
  CREDIT_TERM_DAYS,
  RESELLER_INSTALLMENT_STATUS_LABELS,
} from "../types";

/** Ligne de crédit revendeur + demande verrouillée sur « En attente ». */
export function ResellerCreditPage() {
  const credit = useResellerCreditLine();
  const demande = useRequestCreditLine();
  const [statutDemande, setStatutDemande] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreditLineRequestValues>({
    resolver: zodResolver(creditLineRequestSchema),
    defaultValues: { requestedLimitXof: 1000000, requestedTermDays: 30, reason: "" },
  });

  const serveur = apiErrorFields(demande.error);
  const enCours = demande.isPending || isSubmitting;

  return (
    <div className="admin-pile">
      <ResellerEnTete
        titre="Ligne de crédit"
        intro="Consultez votre encours et soumettez une demande d'augmentation. Toute demande reste en attente de décision humaine."
      />

      {credit.isPending && <ResellerChargement lignes={2} />}
      {credit.isError && (
        <ResellerErreur error={credit.error} onRetry={() => void credit.refetch()} />
      )}

      {credit.isSuccess && (
        <section className="carte-lo admin-pile">
          <h2 className="admin-sous-titre">Votre ligne actuelle</h2>
          <div className="admin-kpis">
            <div className="admin-kpi">
              <span>Plafond approuvé</span>
              <b>{formatXof(credit.data.approvedLimitXof)}</b>
            </div>
            <div className="admin-kpi">
              <span>Délai de paiement</span>
              <b>{credit.data.paymentTermDays} jours</b>
            </div>
            <div className="admin-kpi">
              <span>Statut</span>
              <b>{CREDIT_LINE_STATUS_LABELS[credit.data.status] ?? credit.data.status}</b>
            </div>
          </div>

          <div className="admin-tbl-wrap">
            <table className="tbl-lo">
              <thead>
                <tr>
                  <th>Échéance n°</th>
                  <th>Montant</th>
                  <th>Date</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                {credit.data.installments.map((echeance) => (
                  <tr key={echeance.installmentNumber}>
                    <td>{echeance.installmentNumber}</td>
                    <td>{formatXof(echeance.amountXof)}</td>
                    <td>{formatDate(echeance.dueAt)}</td>
                    <td>
                      {RESELLER_INSTALLMENT_STATUS_LABELS[echeance.status] ?? echeance.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="carte-lo admin-pile">
        <h2 className="admin-sous-titre">Demander une ligne de crédit</h2>

        {statutDemande && (
          <p className="msg succes" role="status">
            Demande enregistrée — statut <b>{statutDemande}</b>. Notre équipe commerciale revient
            vers vous après étude du dossier.
          </p>
        )}
        {demande.isError && (
          <p className="msg erreur" role="alert">
            {apiErrorMessage(demande.error, "La demande n'a pas pu être envoyée.")}
          </p>
        )}

        <form
          noValidate
          onSubmit={handleSubmit((values) =>
            demande
              .mutateAsync(values)
              .then((recu) =>
                setStatutDemande(recu.status === "PENDING" ? "En attente" : recu.status),
              )
              .catch(() => undefined),
          )}
        >
          <div className="champ">
            <label htmlFor="limite">Plafond souhaité (FCFA)</label>
            <input
              id="limite"
              type="number"
              min={100000}
              step={50000}
              aria-invalid={Boolean(errors.requestedLimitXof ?? serveur?.["requestedLimitXof"])}
              {...register("requestedLimitXof")}
            />
            {(errors.requestedLimitXof?.message ?? serveur?.["requestedLimitXof"]) && (
              <span className="champ-erreur">
                {errors.requestedLimitXof?.message ?? serveur?.["requestedLimitXof"]}
              </span>
            )}
          </div>

          <div className="champ">
            <label htmlFor="delai">Délai de paiement souhaité</label>
            <select id="delai" {...register("requestedTermDays")}>
              {CREDIT_TERM_DAYS.map((jours) => (
                <option key={jours} value={jours}>
                  {jours} jours
                </option>
              ))}
            </select>
            {(errors.requestedTermDays?.message ?? serveur?.["requestedTermDays"]) && (
              <span className="champ-erreur">
                {errors.requestedTermDays?.message ?? serveur?.["requestedTermDays"]}
              </span>
            )}
          </div>

          <div className="champ">
            <label htmlFor="motif">Motif de la demande</label>
            <textarea
              id="motif"
              rows={4}
              placeholder="Décrivez votre besoin : volumes, saisonnalité, projets en cours…"
              aria-invalid={Boolean(errors.reason ?? serveur?.["reason"])}
              {...register("reason")}
            />
            {(errors.reason?.message ?? serveur?.["reason"]) && (
              <span className="champ-erreur">{errors.reason?.message ?? serveur?.["reason"]}</span>
            )}
          </div>

          <button type="submit" className="btn-lo" disabled={enCours}>
            {enCours ? "Envoi en cours…" : "Envoyer la demande"}
          </button>
        </form>

        <p className="admin-note">
          Aucune décision automatique : la demande reste au statut « En attente ».
        </p>
      </section>
    </div>
  );
}
