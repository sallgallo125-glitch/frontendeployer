import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useForm, type Resolver } from "react-hook-form";

import { LoIcon } from "@/components/ui/lo-icon";
import { apiErrorFields, apiErrorMessage } from "@/lib/api-client";

import { useMyGiftCards, useReactivateGiftCard, useSuspendGiftCard } from "../hooks";
import { giftCardReactivationSchema, type GiftCardReactivationValues } from "../schemas";
import type { GiftCardDeliveryChannel, GiftCardStatus, MyGiftCard } from "../types";
import { GiftCardBalanceCheck } from "./GiftCardBalanceCheck";
import { GiftCardFace } from "./GiftCardFace";

const formatXof = (n: number) => `${n.toLocaleString("fr-FR")} FCFA`;
const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${iso.slice(0, 10)}T00:00:00Z`));

const STATUS: Record<GiftCardStatus, { label: string; tone: string }> = {
  PENDING: { label: "À activer", tone: "or" },
  ACTIVE: { label: "Active", tone: "vert" },
  USED: { label: "Épuisée", tone: "gris" },
  EXPIRED: { label: "Expirée", tone: "rouge" },
  CANCELLED: { label: "Annulée", tone: "gris" },
  SUSPENDED: { label: "Suspendue à votre demande", tone: "or" },
  FROZEN: { label: "Gelée", tone: "rouge" },
};

const CHANNELS: Record<GiftCardDeliveryChannel, string> = {
  EMAIL: "par e-mail",
  WHATSAPP: "par WhatsApp",
  SMS: "par SMS",
  SHOWROOM: "retrait en showroom",
  HOME: "livraison à domicile",
};

function StatusPill({ card }: { card: MyGiftCard }) {
  const status = STATUS[card.status];
  const partial = card.status === "ACTIVE" && card.balanceXof < card.amountXof;
  return (
    <span className={`etiquette ${status.tone}`}>
      {partial ? "Active (utilisée en partie)" : status.label}
    </span>
  );
}

/** Réactivation : nom et 4 derniers chiffres du téléphone (cahier §5.10.3). */
function ReactivationForm({ card, onDone }: { card: MyGiftCard; onDone: () => void }) {
  const reactivation = useReactivateGiftCard();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<GiftCardReactivationValues>({
    resolver: zodResolver(giftCardReactivationSchema) as Resolver<GiftCardReactivationValues>,
    defaultValues: { fullName: "", phoneLast4: "" },
  });
  const serveur = apiErrorFields(reactivation.error);
  const erreur = (champ: keyof GiftCardReactivationValues) =>
    errors[champ]?.message ?? serveur?.[champ];

  return (
    <form
      className="lp-verif"
      noValidate
      onSubmit={handleSubmit((values) =>
        reactivation
          .mutateAsync({ id: card.id, values })
          .then(onDone)
          .catch(() => undefined),
      )}
    >
      <b>Vérification d'identité</b>
      <small>
        Le nom complet et les 4 derniers chiffres du téléphone de l'acheteur ou du bénéficiaire de
        la carte.
      </small>
      {reactivation.isError && (
        <p className="msg erreur" role="alert">
          {apiErrorMessage(reactivation.error, "La réactivation a échoué.")}
        </p>
      )}
      <div className="form-grille-lo">
        <div className="champ">
          <label htmlFor={`rea-nom-${card.id}`}>Nom complet</label>
          <input
            id={`rea-nom-${card.id}`}
            autoComplete="off"
            aria-invalid={Boolean(erreur("fullName"))}
            {...register("fullName")}
          />
          {erreur("fullName") && <span className="champ-erreur">{erreur("fullName")}</span>}
        </div>
        <div className="champ">
          <label htmlFor={`rea-tel-${card.id}`}>4 derniers chiffres du téléphone</label>
          <input
            id={`rea-tel-${card.id}`}
            inputMode="numeric"
            maxLength={4}
            autoComplete="off"
            aria-invalid={Boolean(erreur("phoneLast4"))}
            {...register("phoneLast4")}
          />
          {erreur("phoneLast4") && <span className="champ-erreur">{erreur("phoneLast4")}</span>}
        </div>
      </div>
      <button type="submit" className="lp-btn primaire" disabled={reactivation.isPending}>
        {reactivation.isPending ? "Vérification…" : "Réactiver ma carte"}
      </button>
    </form>
  );
}

/** Fiche d'une carte (prototype : cnxScrCarte). */
function GiftCardDetail({ card, onBack }: { card: MyGiftCard; onBack: () => void }) {
  const suspension = useSuspendGiftCard();
  const [confirmer, setConfirmer] = useState(false);
  const [reactiver, setReactiver] = useState(false);
  const utilisable = card.status === "ACTIVE" || card.status === "PENDING";

  return (
    <div className="lp-flow">
      <button type="button" className="lp-retour" onClick={onBack}>
        <LoIcon name="←" size={15} /> Mes cartes cadeaux
      </button>

      <div className="lp-face">
        <GiftCardFace amountXof={card.amountXof} dimmed={!utilisable} size="fill" />
      </div>

      <div className="lp-gs">
        <div className="lp-between">
          <b>Solde</b>
          <b className="lp-big">{formatXof(card.balanceXof)}</b>
        </div>
        <div className="lp-between">
          <span>
            Carte N° <span className="lp-mono">{card.code}</span>
          </span>
          <StatusPill card={card} />
        </div>
        <small>
          {card.status === "PENDING"
            ? "Pas encore activée : elle sera valable 12 mois à partir de son activation."
            : `Valable jusqu'au ${formatDate(card.validUntil)}`}
        </small>
      </div>

      {card.status === "SUSPENDED" && (
        <div className="lp-alert warn">
          <LoIcon name="🔐" size={16} />
          <div>
            <b>Carte suspendue à votre demande</b>
            <small>
              Aucune utilisation n'est possible tant que vous ne l'avez pas réactivée, après
              vérification d'identité.
            </small>
          </div>
        </div>
      )}
      {card.status === "FROZEN" && (
        <div className="lp-warn" role="alert">
          <LoIcon name="🔐" size={16} /> Carte gelée après plusieurs contrôles d'identité échoués.
          Le service client vous appelle ; vous pouvez aussi vous présenter en boutique.
        </div>
      )}

      <div className="lp-recu">
        <div className="lp-stat">
          <span>{card.role === "BOUGHT" ? "Achetée le" : "Reçue, achetée le"}</span>
          <b>{formatDate(card.purchasedOn)}</b>
        </div>
        {card.counterpartName && (
          <div className="lp-stat">
            <span>{card.role === "BOUGHT" ? "Offerte à" : "Offerte par"}</span>
            <b>{card.counterpartName}</b>
          </div>
        )}
        <div className="lp-stat">
          <span>Carte {card.format === "DIGITAL" ? "numérique" : "physique"}</span>
          <b>{CHANNELS[card.deliveryChannel]}</b>
        </div>
        {card.message && (
          <div className="lp-voeux">
            <small>Message</small>
            <div>{card.message}</div>
          </div>
        )}
      </div>

      {suspension.isError && (
        <p className="msg erreur" role="alert">
          {apiErrorMessage(suspension.error, "La suspension a échoué.")}
        </p>
      )}

      <div className="lp-btns">
        {card.canSuspend && !confirmer && (
          <button type="button" className="lp-btn petit danger" onClick={() => setConfirmer(true)}>
            <LoIcon name="🔐" size={14} /> Suspendre ma carte
          </button>
        )}
        {card.canSuspend && confirmer && (
          <>
            <span className="lp-confirm">
              Plus aucune utilisation ne sera possible. Confirmer ?
            </span>
            <button
              type="button"
              className="lp-btn petit danger"
              disabled={suspension.isPending}
              onClick={() => suspension.mutate(card.id, { onSettled: () => setConfirmer(false) })}
            >
              {suspension.isPending ? "Suspension…" : "Oui, suspendre"}
            </button>
            <button type="button" className="lp-btn petit" onClick={() => setConfirmer(false)}>
              Annuler
            </button>
          </>
        )}
        {card.canReactivate && !reactiver && (
          <button
            type="button"
            className="lp-btn petit primaire"
            onClick={() => setReactiver(true)}
          >
            Réactiver ma carte
          </button>
        )}
      </div>

      {card.canReactivate && reactiver && (
        <ReactivationForm card={card} onDone={() => setReactiver(false)} />
      )}

      <h3 className="lp-h">Historique d'utilisation ({card.usages.length})</h3>
      {card.usages.length === 0 ? (
        <p className="lp-empty">Cette carte n'a pas encore été utilisée.</p>
      ) : (
        card.usages.map((usage) => (
          <div key={usage.id} className="lp-us">
            <div className="lp-between">
              <b>{formatXof(usage.amountXof)}</b>
              <span className="lp-usd">{formatDate(usage.date)}</span>
            </div>
            <small>
              {usage.channel} · solde après {formatXof(usage.balanceAfterXof)}
            </small>
          </div>
        ))
      )}
    </div>
  );
}

/** Section « Mes cartes cadeaux » de l'espace client (prototype : cnxScrCadeaux). */
export function MyGiftCardsSection() {
  const cartes = useMyGiftCards();
  const [ouverte, setOuverte] = useState<string | null>(null);
  const carte = cartes.data?.find((c) => c.id === ouverte) ?? null;

  return (
    <>
      <div className="carte-lo lp-site">
        <div className="lp-site-head">
          <h1 className="compte-titre">Mes cartes cadeaux</h1>
        </div>
        <div className="lp-site-body">
          {carte ? (
            <GiftCardDetail card={carte} onBack={() => setOuverte(null)} />
          ) : (
            <div className="lp-flow">
              <div className="lp-btns gauche">
                <Link to="/carte-cadeau" className="lp-btn petit primaire">
                  <LoIcon name="🎁" size={14} /> Offrir une carte
                </Link>
              </div>

              {cartes.isPending && (
                <div className="liste-lo" aria-busy="true">
                  <div className="squelette" />
                  <div className="squelette" />
                </div>
              )}
              {cartes.isError && (
                <div className="msg erreur" role="alert">
                  {apiErrorMessage(cartes.error, "Vos cartes n'ont pas pu être chargées.")}{" "}
                  <button type="button" className="auth-lien" onClick={() => void cartes.refetch()}>
                    Réessayer
                  </button>
                </div>
              )}

              {cartes.data && (
                <>
                  <h3 className="lp-h">Mes cartes cadeaux ({cartes.data.length})</h3>
                  {cartes.data.length === 0 ? (
                    <p className="lp-empty">Aucune carte cadeau reçue ou achetée avec ce compte.</p>
                  ) : (
                    cartes.data.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        className="lp-row"
                        onClick={() => setOuverte(c.id)}
                      >
                        <span className="lp-ic" aria-hidden="true">
                          <LoIcon name="🎁" size={18} />
                        </span>
                        <div>
                          <b>
                            Carte de {formatXof(c.amountXof)} · solde {formatXof(c.balanceXof)}
                          </b>
                          <small>
                            {c.role === "BOUGHT"
                              ? `Achetée le ${formatDate(c.purchasedOn)}${c.counterpartName ? ` pour ${c.counterpartName}` : ""}`
                              : `Reçue de ${c.counterpartName ?? "un proche"}`}{" "}
                            · {c.format === "DIGITAL" ? "numérique" : "physique"}
                          </small>
                          <span className="lp-st">
                            <StatusPill card={c} />
                          </span>
                        </div>
                        <LoIcon name="arrow-right" size={15} />
                      </button>
                    ))
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {!carte && <GiftCardBalanceCheck />}
    </>
  );
}
