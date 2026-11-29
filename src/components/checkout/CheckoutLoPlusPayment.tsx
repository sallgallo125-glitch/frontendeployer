import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { useAuth } from "@/domains/auth";
import { useGiftCardOtp } from "@/domains/checkout/mutations/useGiftCardOtp";
import { apiErrorMessage } from "@/lib/api-client";
import type {
  CheckoutGiftCardInput,
  CheckoutValidationResult,
  GiftCardOtpResult,
} from "@/types/checkout";

const fcfa = (n: number) => `${new Intl.NumberFormat("fr-FR").format(n)} FCFA`;
const pts = (n: number) => `${new Intl.NumberFormat("fr-FR").format(n)} pt${n > 1 ? "s" : ""}`;

interface Props {
  validation: CheckoutValidationResult;
  pending: boolean;
  /** Revalide le paiement côté serveur ; rejette avec le message d'erreur. */
  onPoints: (points: number) => Promise<unknown>;
  onGiftCard: (input: CheckoutGiftCardInput | null) => Promise<unknown>;
}

/* ---------- Points LO+ (cahier §5.4) ---------- */

function PointsPayment({ validation, pending, onPoints }: Omit<Props, "onGiftCard">) {
  const loyalty = validation.loyalty;
  const { isAuthenticated } = useAuth();
  const [draft, setDraft] = useState(String(loyalty.pointsApplied || ""));
  const [error, setError] = useState("");

  useEffect(() => setDraft(String(loyalty.pointsApplied || "")), [loyalty.pointsApplied]);

  const apply = (points: number) => {
    setError("");
    onPoints(points).catch((e: unknown) => setError(apiErrorMessage(e, "Points refusés.")));
  };

  return (
    <div className="payment-section lp-pay">
      <h3>Payer avec mes points LO+</h3>
      {!loyalty.eligible ? (
        <p className="lp-pay-note">
          {loyalty.reason}{" "}
          {!isAuthenticated && (
            <Link to="/auth" search={{ redirect: "/checkout" }}>
              Se connecter
            </Link>
          )}
        </p>
      ) : (
        <>
          <p className="lp-pay-lead">
            Solde : <b>{pts(loyalty.balance)}</b> · 1 point = {fcfa(loyalty.pointValueXof)} ·
            utilisables sur cette commande : de {pts(loyalty.minPoints)} à{" "}
            <b>{pts(loyalty.maxPoints)}</b>
          </p>
          <form
            className="promo-input"
            onSubmit={(e) => {
              e.preventDefault();
              apply(Number(draft) || 0);
            }}
          >
            <label className="sr-only" htmlFor="checkout-points">
              Points à utiliser
            </label>
            <input
              id="checkout-points"
              type="number"
              inputMode="numeric"
              min={0}
              max={loyalty.maxPoints}
              step={1}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={`${loyalty.minPoints} à ${loyalty.maxPoints} points`}
            />
            <button
              type="button"
              className="btn btn-sm lp-pay-btn2"
              disabled={pending}
              onClick={() => {
                setDraft(String(loyalty.maxPoints));
                apply(loyalty.maxPoints);
              }}
            >
              Tout utiliser
            </button>
            <button type="submit" className="btn btn-sm" disabled={pending}>
              Appliquer
            </button>
          </form>
          {error && (
            <p className="lp-pay-error" role="alert">
              {error}
            </p>
          )}
          {loyalty.pointsApplied > 0 && (
            <p className="lp-pay-ok">
              ✓ {pts(loyalty.pointsApplied)} utilisés : − {fcfa(loyalty.pointsDiscountXof)}
              <button
                type="button"
                className="lp-pay-link"
                onClick={() => apply(0)}
                disabled={pending}
              >
                Retirer
              </button>
            </p>
          )}
          <small className="lp-pay-hint">
            Les points sont débités à la commande, les plus anciens d'abord. La part payée en points
            ne rapporte pas de points ; ils vous sont rendus si la commande est annulée.
          </small>
        </>
      )}
    </div>
  );
}

/* ---------- Carte cadeau : code, contrôle du porteur, code SMS (cahier §5.10.2) ---------- */

function GiftCardPayment({ validation, pending, onGiftCard }: Omit<Props, "onPoints">) {
  const quote = validation.giftCard;
  const [code, setCode] = useState(quote?.code ?? "");
  const [fullName, setFullName] = useState("");
  const [phoneLast4, setPhoneLast4] = useState("");
  const [otp, setOtp] = useState("");
  const [sms, setSms] = useState<GiftCardOtpResult | null>(null);
  const [error, setError] = useState("");
  const sendOtp = useGiftCardOtp();

  const submit = (input: CheckoutGiftCardInput | null) => {
    setError("");
    onGiftCard(input).catch((e: unknown) => setError(apiErrorMessage(e, "Carte refusée.")));
  };

  const reset = () => {
    setFullName("");
    setPhoneLast4("");
    setOtp("");
    setSms(null);
    submit(null);
  };

  const controlling =
    quote && (quote.status === "IDENTITY_REQUIRED" || quote.status === "OTP_REQUIRED");

  return (
    <div className="payment-section lp-pay">
      <h3>Carte cadeau</h3>

      {quote?.status === "AUTHORIZED" ? (
        <div className="lp-pay-card">
          <span className="lp-pay-card-ic" aria-hidden="true">
            🎁
          </span>
          <div>
            <b>Carte {quote.code}</b>
            <small>{quote.message}</small>
            <small>
              Solde après la commande : {fcfa(quote.balanceAfterXof ?? 0)}
              {quote.validUntil &&
                ` · valable jusqu'au ${quote.validUntil.split("-").reverse().join("/")}`}
            </small>
          </div>
          <b className="lp-pay-amount">− {fcfa(quote.appliedXof)}</b>
          <button type="button" className="lp-pay-link" onClick={reset} disabled={pending}>
            Retirer
          </button>
        </div>
      ) : (
        <>
          <form
            className="promo-input"
            onSubmit={(e) => {
              e.preventDefault();
              setSms(null);
              setOtp("");
              submit({ code });
            }}
          >
            <label className="sr-only" htmlFor="checkout-giftcard">
              Code de la carte cadeau
            </label>
            <input
              id="checkout-giftcard"
              type="text"
              value={code}
              autoComplete="off"
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="LO-GC-0000"
            />
            <button type="submit" className="btn btn-sm" disabled={pending || !code.trim()}>
              Vérifier
            </button>
          </form>
          {quote?.status === "REJECTED" && quote.message && (
            <p className="lp-pay-error" role="alert">
              {quote.message}
            </p>
          )}
        </>
      )}

      {controlling && (
        <div className="lp-pay-control">
          <div className="lp-pay-card">
            <span className="lp-pay-card-ic" aria-hidden="true">
              🎁
            </span>
            <div>
              <b>Carte {quote.code}</b>
              <small>Solde : {fcfa(quote.balanceXof ?? 0)}</small>
            </div>
            <b className="lp-pay-amount">À régler : {fcfa(quote.payableXof)}</b>
          </div>
          <h4>Contrôle du porteur</h4>
          <ul className="lp-pay-rules">
            {quote.reasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit({
                code: quote.code,
                fullName,
                phoneLast4,
                ...(quote.otpRequired ? { otp } : {}),
              });
            }}
          >
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="gc-nom">Nom de l'acheteur ou du bénéficiaire *</label>
                <input
                  id="gc-nom"
                  type="text"
                  value={fullName}
                  autoComplete="name"
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="gc-t4">4 derniers chiffres de son téléphone *</label>
                <input
                  id="gc-t4"
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  pattern="\d{4}"
                  value={phoneLast4}
                  onChange={(e) => setPhoneLast4(e.target.value.replace(/\D/g, ""))}
                  required
                />
              </div>
            </div>

            {quote.otpRequired && (
              <div className="lp-pay-otp">
                <p>
                  Un code à 6 chiffres est envoyé au {quote.otpDestination}, valable quelques
                  minutes.
                </p>
                <button
                  type="button"
                  className="btn btn-sm lp-pay-btn2"
                  disabled={sendOtp.isPending}
                  onClick={() =>
                    sendOtp.mutate(quote.code, {
                      onSuccess: (result) => {
                        setSms(result);
                        setError("");
                      },
                      onError: (e) => setError(apiErrorMessage(e, "Envoi impossible.")),
                    })
                  }
                >
                  {sendOtp.isPending
                    ? "Envoi…"
                    : sms
                      ? "Renvoyer le code"
                      : "Envoyer le code par SMS"}
                </button>
                {sms && (
                  <>
                    <div className="lp-pay-sms" aria-live="polite">
                      <small>Téléphone {sms.destination} · SMS simulé (démonstration)</small>
                      <p>{sms.demoMessage}</p>
                    </div>
                    <div className="form-group">
                      <label htmlFor="gc-otp">Code reçu (6 chiffres) *</label>
                      <input
                        id="gc-otp"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        pattern="\d{6}"
                        value={otp}
                        autoComplete="one-time-code"
                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                        required
                      />
                    </div>
                  </>
                )}
              </div>
            )}

            {(quote.message || error) && (
              <p className="lp-pay-error" role="alert">
                {error || quote.message}
              </p>
            )}
            <div className="lp-pay-actions">
              <button type="button" className="btn btn-sm lp-pay-btn2" onClick={reset} disabled={pending}>
                Annuler
              </button>
              <button
                type="submit"
                className="btn btn-sm btn-r"
                disabled={pending || (quote.otpRequired && !sms)}
              >
                {pending ? "Contrôle…" : "Contrôler et utiliser la carte"}
              </button>
            </div>
          </form>
        </div>
      )}
      {!controlling && error && (
        <p className="lp-pay-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/** Paiement en points LO+ et par carte cadeau : tous les montants viennent du serveur. */
export function CheckoutLoPlusPayment(props: Props) {
  return (
    <>
      <PointsPayment
        validation={props.validation}
        pending={props.pending}
        onPoints={props.onPoints}
      />
      <GiftCardPayment
        validation={props.validation}
        pending={props.pending}
        onGiftCard={props.onGiftCard}
      />
    </>
  );
}
