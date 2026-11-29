import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm, type Resolver } from "react-hook-form";

import { apiErrorFields, apiErrorMessage } from "@/lib/api-client";

import { GIFT_CARD_DELIVERY_OPTIONS, GIFT_CARD_FORMATS } from "../data";
import { useCreateGiftCard } from "../hooks";
import { giftCardSchema, type GiftCardValues } from "../schemas";
import { LoIcon } from "@/components/ui/lo-icon";

const formatXof = (montant: number) => `${montant.toLocaleString("fr-FR")} FCFA`;

/**
 * Personnalisation d'une carte cadeau.
 * React Hook Form + Zod → mutation React Query → api-client → MSW
 * (POST /v1/gift-cards). Aucun calcul métier n'est fait ici.
 */
export function GiftCardForm({ montantSelectionne }: { montantSelectionne: number }) {
  const commande = useCreateGiftCard();
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<GiftCardValues>({
    resolver: zodResolver(giftCardSchema) as Resolver<GiftCardValues>,
    defaultValues: {
      amountXof: montantSelectionne,
      format: GIFT_CARD_FORMATS[0],
      recipient: "",
      buyerName: "",
      buyerPhone: "",
      sendDate: "",
      message: "",
    },
  });
  const longueurMessage = watch("message")?.length ?? 0;

  useEffect(() => {
    setValue("amountXof", montantSelectionne);
  }, [montantSelectionne, setValue]);

  const serveur = apiErrorFields(commande.error);
  const enCours = commande.isPending || isSubmitting;
  const erreur = (champ: keyof GiftCardValues) =>
    errors[champ]?.message ?? serveur?.[champ as string];

  return (
    <div className="carte-lo contact-form">
      <h3>
        <LoIcon name="🎁" size={20} weight="duotone" /> Personnaliser la carte
      </h3>

      {commande.isSuccess && (
        <p className="msg succes" role="status">
          Carte {commande.data.code} de {formatXof(commande.data.amountXof)} enregistrée pour{" "}
          {commande.data.beneficiaryName}, valable jusqu'au {commande.data.validUntil}.
          {commande.data.deliveryFeeXof > 0 &&
            ` Livraison à domicile : ${formatXof(commande.data.deliveryFeeXof)}, soit ${formatXof(commande.data.totalXof)} au total.`}{" "}
          Elle sera activée après règlement depuis votre panier.
        </p>
      )}

      {commande.isError && (
        <p className="msg erreur" role="alert">
          {apiErrorMessage(commande.error, "La commande a échoué. Réessayez dans un instant.")}
        </p>
      )}

      <form
        noValidate
        onSubmit={handleSubmit((values) => commande.mutateAsync(values).catch(() => undefined))}
      >
        <div className="form-grille-lo">
          <div className="champ">
            <label htmlFor="cg-montant">Montant libre (FCFA)</label>
            <input
              id="cg-montant"
              type="number"
              min={5000}
              max={1000000}
              step={1000}
              inputMode="numeric"
              aria-invalid={Boolean(erreur("amountXof"))}
              {...register("amountXof", { valueAsNumber: true })}
            />
            {erreur("amountXof") && <span className="champ-erreur">{erreur("amountXof")}</span>}
          </div>

          <div className="champ">
            <label htmlFor="cg-format">Format</label>
            <select id="cg-format" {...register("format")}>
              {GIFT_CARD_DELIVERY_OPTIONS.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
            {erreur("format") && <span className="champ-erreur">{erreur("format")}</span>}
          </div>

          <div className="champ">
            <label htmlFor="cg-beneficiaire">Nom du bénéficiaire</label>
            <input
              id="cg-beneficiaire"
              placeholder="Ex. Fatou Ba"
              aria-invalid={Boolean(erreur("recipient"))}
              {...register("recipient")}
            />
            {erreur("recipient") && <span className="champ-erreur">{erreur("recipient")}</span>}
          </div>

          <div className="champ">
            <label htmlFor="cg-acheteur">Votre nom (acheteur)</label>
            <input
              id="cg-acheteur"
              autoComplete="name"
              placeholder="Ex. Awa Diop"
              aria-invalid={Boolean(erreur("buyerName"))}
              {...register("buyerName")}
            />
            {erreur("buyerName") && <span className="champ-erreur">{erreur("buyerName")}</span>}
          </div>

          <div className="champ">
            <label htmlFor="cg-tel">Votre téléphone</label>
            <input
              id="cg-tel"
              type="tel"
              autoComplete="tel"
              inputMode="tel"
              placeholder="77 123 45 67"
              aria-invalid={Boolean(erreur("buyerPhone"))}
              aria-describedby="cg-tel-aide"
              {...register("buyerPhone")}
            />
            <small id="cg-tel-aide" className="champ-aide">
              Il sert à protéger la carte : il sera demandé à chaque utilisation.
            </small>
            {erreur("buyerPhone") && <span className="champ-erreur">{erreur("buyerPhone")}</span>}
          </div>

          <div className="champ">
            <label htmlFor="cg-date">Date d'envoi souhaitée</label>
            <input
              id="cg-date"
              type="date"
              aria-invalid={Boolean(erreur("sendDate"))}
              {...register("sendDate")}
            />
            {erreur("sendDate") && <span className="champ-erreur">{erreur("sendDate")}</span>}
          </div>

          <div className="champ pleine">
            <label htmlFor="cg-message">Message personnel</label>
            <textarea
              id="cg-message"
              rows={3}
              maxLength={200}
              placeholder="Joyeux anniversaire !…"
              aria-invalid={Boolean(erreur("message"))}
              aria-describedby="cg-message-compte"
              {...register("message")}
            />
            <small id="cg-message-compte" className="champ-aide">
              {longueurMessage} / 200 caractères
            </small>
            {erreur("message") && <span className="champ-erreur">{erreur("message")}</span>}
          </div>
        </div>

        <button type="submit" className="btn-lo" disabled={enCours} style={{ marginTop: 14 }}>
          {enCours ? "Enregistrement en cours…" : "Préparer ma carte cadeau"}
        </button>
      </form>

      <p className="contact-note">
        Carte valable 12 mois après activation, en ligne et dans nos showrooms de Dakar. Montant
        libre de 5 000 à 1 000 000 FCFA.
      </p>
    </div>
  );
}
