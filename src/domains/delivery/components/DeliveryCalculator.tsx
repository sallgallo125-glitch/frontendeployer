import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type Resolver } from "react-hook-form";
import { Link } from "@tanstack/react-router";

import { apiErrorFields, apiErrorMessage } from "@/lib/api-client";
import { LoIcon } from "@/components/ui/lo-icon";

import { useDeliveryQuote } from "../hooks";
import { deliveryQuoteInputSchema, type DeliveryQuoteValues } from "../schemas";
import type { DeliveryMethod, DeliveryZone } from "../types";

const nombre = new Intl.NumberFormat("fr-FR");
const fcfa = (n: number) => `${nombre.format(Math.round(n))} FCFA`;

interface Props {
  zones: DeliveryZone[];
  methods: DeliveryMethod[];
}

/**
 * Calculateur de frais de livraison.
 * Aucun calcul ici : chaque changement envoie POST /v1/delivery/quote.
 */
export function DeliveryCalculator({ zones, methods }: Props) {
  const devis = useDeliveryQuote();
  const { mutate } = devis;

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<DeliveryQuoteValues>({
    resolver: zodResolver(deliveryQuoteInputSchema) as Resolver<DeliveryQuoteValues>,
    defaultValues: {
      zoneId: zones[0]?.id ?? "",
      methodId: methods[0]?.id ?? "",
      orderAmountXof: 150000,
      weightKg: 3,
    },
  });

  const valeurs = watch();
  const methodeActive = valeurs.methodId;

  // Premier devis au montage : l'écran n'est jamais vide.
  useEffect(() => {
    const parsed = deliveryQuoteInputSchema.safeParse(valeurs);
    if (parsed.success) mutate(parsed.data);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mutate]);

  const serveur = apiErrorFields(devis.error);
  const erreur = (champ: keyof DeliveryQuoteValues) =>
    errors[champ]?.message ?? serveur?.[champ as string];

  const envoyer = handleSubmit((values) => devis.mutateAsync(values).catch(() => undefined));
  const resultat = devis.data;
  const enCours = devis.isPending;
  const valeur = (v: string | undefined) => (enCours && !resultat ? "…" : (v ?? "—"));

  return (
    <div className="calcbox-lo">
      <h3>
        <LoIcon name="🚚" size={21} weight="duotone" aria-hidden="true" /> Calculateur de frais de
        livraison
      </h3>
      <p className="calc-st">
        Indiquez votre zone, le montant de vos achats et le mode de réception : le coût et le délai
        s'affichent instantanément.
      </p>

      <form noValidate onChange={() => void envoyer()} onSubmit={envoyer}>
        <div className="form-grille-lo">
          <div className="champ champ-pleine">
            <label htmlFor="livZone">Zone de livraison</label>
            <select id="livZone" {...register("zoneId")}>
              {zones.map((zone) => (
                <option key={zone.id} value={zone.id}>
                  {zone.zoneLabel}
                </option>
              ))}
            </select>
            {erreur("zoneId") && <span className="champ-erreur">{erreur("zoneId")}</span>}
          </div>

          <div className="champ">
            <label htmlFor="livMontant">Montant de vos achats (FCFA)</label>
            <input
              id="livMontant"
              type="number"
              min={0}
              step={5000}
              inputMode="numeric"
              aria-invalid={Boolean(erreur("orderAmountXof"))}
              {...register("orderAmountXof")}
            />
            {erreur("orderAmountXof") && (
              <span className="champ-erreur">{erreur("orderAmountXof")}</span>
            )}
          </div>

          <div className="champ">
            <label htmlFor="livPoids">Poids estimé du colis (kg)</label>
            <input
              id="livPoids"
              type="number"
              min={0}
              step={0.5}
              inputMode="decimal"
              aria-invalid={Boolean(erreur("weightKg"))}
              {...register("weightKg")}
            />
            {erreur("weightKg") && <span className="champ-erreur">{erreur("weightKg")}</span>}
          </div>
        </div>

        <div className="modes-lo" role="group" aria-label="Mode de réception">
          {methods.map((method) => (
            <button
              key={method.id}
              type="button"
              className={method.id === methodeActive ? "mode-lo on" : "mode-lo"}
              aria-pressed={method.id === methodeActive}
              onClick={() => {
                setValue("methodId", method.id);
                void envoyer();
              }}
            >
              <span className="mem" aria-hidden="true">
                <LoIcon name={method.icon} size={24} weight="duotone" />
              </span>
              <b>{method.label}</b>
              <small>{method.hint}</small>
            </button>
          ))}
        </div>
        <input type="hidden" {...register("methodId")} />
      </form>

      {devis.isError && (
        <p className="msg erreur" role="alert">
          {apiErrorMessage(devis.error, "L'estimation n'a pas pu être calculée.")}
          <button
            type="button"
            className="auth-lien"
            style={{ marginLeft: 8, color: "inherit", textDecoration: "underline" }}
            onClick={() => void envoyer()}
          >
            Réessayer
          </button>
        </p>
      )}

      <div className="calc-recap-lo" aria-live="polite" aria-busy={enCours}>
        <div className="cl">
          <span>Montant des achats</span>
          <b>{fcfa(Number(valeurs.orderAmountXof) || 0)}</b>
        </div>
        <div className="cl">
          <span>Zone · délai estimé</span>
          <b>{valeur(resultat?.etaText)}</b>
        </div>
        <div className="cl">
          <span>Supplément poids (au-delà de 5 kg)</span>
          <b>{valeur(resultat ? fcfa(resultat.weightSurchargeXof) : undefined)}</b>
        </div>
        <div className="cl">
          <span>Frais de livraison</span>
          <b>
            {valeur(
              resultat ? (resultat.feeXof === 0 ? "Offerte" : fcfa(resultat.feeXof)) : undefined,
            )}
          </b>
        </div>
        <div className="ctotal">
          <b>Total à payer</b>
          <span className="prix-lo">{valeur(resultat ? fcfa(resultat.totalXof) : undefined)}</span>
        </div>
      </div>

      <div className="calc-note-lo">{resultat?.noticeText ?? "Estimation en cours…"}</div>

      <div className="calc-actions">
        <Link to="/fidelite" className="btn-lo btn-r">
          <LoIcon name="🎁" size={17} aria-hidden="true" /> Livraison offerte avec Lo+
        </Link>
        <Link to="/contact" className="btn-lo secondaire">
          Parler à un conseiller
        </Link>
      </div>

      <p className="calc-mention">
        Estimation indicative. Le montant définitif est confirmé au moment du paiement. Pour les
        colis volumineux (électroménager, baies réseau), un conseiller vous contacte pour ajuster le
        transport.
      </p>
    </div>
  );
}
