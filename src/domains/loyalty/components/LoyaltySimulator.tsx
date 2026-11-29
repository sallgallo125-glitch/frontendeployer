import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type Resolver } from "react-hook-form";

import { apiErrorFields, apiErrorMessage } from "@/lib/api-client";

import { formatMultiplier, formatNumber, formatXof } from "../format";
import { useLoyaltySimulation } from "../hooks";
import { loyaltySimulationInputSchema, type LoyaltySimulationValues } from "../schemas";

/**
 * Simulateur de points et d'économies.
 * Le calcul est réalisé par POST /v1/loyalty/simulations (handler MSW) :
 * ce composant n'applique aucune règle métier.
 */
export function LoyaltySimulator() {
  const simulation = useLoyaltySimulation();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoyaltySimulationValues>({
    resolver: zodResolver(loyaltySimulationInputSchema) as Resolver<LoyaltySimulationValues>,
    defaultValues: { annualBudget: 2500000, referrals: 0 },
  });

  const serveur = apiErrorFields(simulation.error);
  const enCours = simulation.isPending || isSubmitting;
  const erreur = (champ: keyof LoyaltySimulationValues) =>
    errors[champ]?.message ?? serveur?.[champ as string];

  const resultat = simulation.data;
  const valeur = (v: string | undefined) => (enCours ? "…" : (v ?? "—"));

  return (
    <div className="fid-simu">
      <div className="carte-lo">
        <form
          noValidate
          onSubmit={handleSubmit((values) => simulation.mutateAsync(values).catch(() => undefined))}
        >
          <div className="champ">
            <label htmlFor="simu-budget">Budget d'achats sur 12 mois (FCFA)</label>
            <input
              id="simu-budget"
              type="number"
              min={0}
              step={10000}
              inputMode="numeric"
              aria-invalid={Boolean(erreur("annualBudget"))}
              {...register("annualBudget")}
            />
            {erreur("annualBudget") && (
              <span className="champ-erreur">{erreur("annualBudget")}</span>
            )}
          </div>

          <div className="champ">
            <label htmlFor="simu-parrain">Personnes parrainées</label>
            <input
              id="simu-parrain"
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              aria-invalid={Boolean(erreur("referrals"))}
              {...register("referrals")}
            />
            {erreur("referrals") && <span className="champ-erreur">{erreur("referrals")}</span>}
          </div>

          <button type="submit" className="btn-lo" disabled={enCours} style={{ marginTop: 6 }}>
            {enCours ? "Calcul en cours…" : "Calculer mes avantages"}
          </button>
        </form>
      </div>

      <div className="carte-lo fid-res">
        <h3>Votre estimation</h3>

        {simulation.isError && (
          <p className="msg erreur" role="alert">
            {apiErrorMessage(simulation.error, "La simulation n'a pas pu être calculée.")}
          </p>
        )}

        <div aria-live="polite">
          <div className="recap-ligne">
            <span>Points cumulés sur l'année</span>
            <b>{valeur(resultat ? formatNumber(resultat.points) : undefined)}</b>
          </div>
          <div className="recap-ligne">
            <span>Niveau atteint</span>
            <b>{valeur(resultat?.tierName)}</b>
          </div>
          <div className="recap-ligne">
            <span>Multiplicateur de points</span>
            <b>{valeur(resultat ? formatMultiplier(resultat.multiplier) : undefined)}</b>
          </div>
          <div className="recap-ligne">
            <span>Bon d'anniversaire</span>
            <b>
              {valeur(
                resultat
                  ? resultat.birthdayVoucherXof > 0
                    ? formatXof(resultat.birthdayVoucherXof)
                    : "Aucun"
                  : undefined,
              )}
            </b>
          </div>
          <div className="recap-ligne">
            <span>Livraison</span>
            <b>{valeur(resultat?.shipping)}</b>
          </div>
          <div className="recap-total">
            <b>Valeur de vos points</b>
            <span className="prix-fid">
              {valeur(resultat ? formatXof(resultat.pointsValueXof) : undefined)}
            </span>
          </div>
        </div>

        <p className="fid-note">
          {resultat?.note ??
            "Estimation indicative, hors événements multiplicateurs (anniversaire, Journée LO+)."}
        </p>
      </div>
    </div>
  );
}
