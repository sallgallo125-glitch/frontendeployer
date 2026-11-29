import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type Resolver } from "react-hook-form";

import { apiErrorFields, apiErrorMessage } from "@/lib/api-client";
import { LoIcon } from "@/components/ui/lo-icon";

import { useGiftCardBalance } from "../hooks";
import { giftCardBalanceLookupSchema, type GiftCardBalanceLookupValues } from "../schemas";
import type { GiftCardStatus } from "../types";

const formatXof = (montant: number) => `${montant.toLocaleString("fr-FR")} FCFA`;

const STATUT_LABELS: Record<GiftCardStatus, string> = {
  PENDING: "en attente d'activation",
  ACTIVE: "active",
  USED: "entièrement utilisée",
  EXPIRED: "expirée",
  CANCELLED: "annulée",
  SUSPENDED: "suspendue par son titulaire",
  FROZEN: "gelée, contactez le service client",
};

/**
 * Consultation du solde d'une carte cadeau.
 * React Hook Form + Zod → mutation React Query → api-client → MSW.
 */
export function GiftCardBalanceCheck() {
  const solde = useGiftCardBalance();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<GiftCardBalanceLookupValues>({
    resolver: zodResolver(giftCardBalanceLookupSchema) as Resolver<GiftCardBalanceLookupValues>,
    defaultValues: { code: "" },
  });

  const serveur = apiErrorFields(solde.error);
  const enCours = solde.isPending || isSubmitting;
  const erreur = errors.code?.message ?? serveur?.["code"];

  return (
    <div className="carte-lo contact-form">
      <h3>
        <LoIcon name="🔎" size={20} weight="duotone" /> Vérifier le solde d'une carte
      </h3>

      {solde.isSuccess && (
        <p className="msg succes" role="status">
          Carte {solde.data.giftCardCode} — {STATUT_LABELS[solde.data.giftCardStatus]}. Solde
          restant : {formatXof(solde.data.balanceXof)} sur {formatXof(solde.data.amountXof)},
          valable jusqu'au {solde.data.validUntil}. Montant utilisable au paiement :{" "}
          {formatXof(solde.data.giftCardAppliedXof)}.
        </p>
      )}

      {solde.isError && (
        <p className="msg erreur" role="alert">
          {apiErrorMessage(solde.error, "Vérification impossible. Réessayez dans un instant.")}
        </p>
      )}

      <form
        noValidate
        onSubmit={handleSubmit((values) => solde.mutateAsync(values.code).catch(() => undefined))}
      >
        <div className="champ">
          <label htmlFor="cg-code">Code de la carte</label>
          <input
            id="cg-code"
            placeholder="LO-GC-7734"
            autoComplete="off"
            aria-invalid={Boolean(erreur)}
            {...register("code")}
          />
          {erreur && <span className="champ-erreur">{erreur}</span>}
        </div>

        <button type="submit" className="btn-lo" disabled={enCours} style={{ marginTop: 14 }}>
          {enCours ? "Vérification en cours…" : "Consulter le solde"}
        </button>
      </form>

      <p className="contact-note">
        Le solde reste utilisable en ligne comme en showroom jusqu'à épuisement.
      </p>
    </div>
  );
}
