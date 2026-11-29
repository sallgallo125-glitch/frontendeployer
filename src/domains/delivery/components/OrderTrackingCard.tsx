import { useEffect, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";

import { ApiError } from "@/lib/api-client";

import { useOrderTracking } from "../hooks";
import { orderTrackingInputSchema, type TrackingStep } from "../schemas";

const PLACEHOLDER_STEPS = ["Commande confirmée", "Colis préparé en entrepôt", "En cours de livraison", "Livré"];

const STEP_ICONS: Record<TrackingStep["code"], string> = {
  CONFIRMED: "✓",
  PREPARED: "✓",
  SHIPPED: "🚚",
  DELIVERED: "✓",
};

/** « Aujourd'hui · 09 h 12 », « Hier · 18 h 40 » ou « 25 sept. · 10 h 05 ». */
function formatStepDate(iso: string): string {
  const date = new Date(iso);
  const time = `${String(date.getHours()).padStart(2, "0")} h ${String(date.getMinutes()).padStart(2, "0")}`;
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  const day = sameDay(date, today)
    ? "Aujourd'hui"
    : sameDay(date, yesterday)
      ? "Hier"
      : date.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
  return `${day} · ${time}`;
}

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 404) return "Aucune commande ne correspond à ce numéro et ce téléphone.";
    if (error.status === 400) return "Vérifiez le numéro de commande et le téléphone.";
  }
  return "Le suivi est momentanément indisponible. Réessayez dans un instant.";
}

interface OrderTrackingCardProps {
  /** « accueil » affiche le lien vers la page complète ; « page » est la version /suivi. */
  variant?: "accueil" | "page";
  /** Valeurs reçues par l'URL (/suivi?commande=…&tel=…) : lancent la recherche à l'ouverture. */
  initial?: { orderNumber?: string | undefined; phone?: string | undefined };
}

/** Bloc « Suivi de votre livraison », alimenté par POST /v1/delivery/tracking. */
export function OrderTrackingCard({ variant = "accueil", initial }: OrderTrackingCardProps) {
  const tracking = useOrderTracking();
  const [formError, setFormError] = useState<string | null>(null);
  const [values, setValues] = useState({ orderNumber: initial?.orderNumber ?? "", phone: initial?.phone ?? "" });

  useEffect(() => {
    const parsed = orderTrackingInputSchema.safeParse(initial ?? {});
    if (parsed.success) tracking.mutate(parsed.data);
    // Recherche unique à l'ouverture de la page avec des paramètres d'URL.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = orderTrackingInputSchema.safeParse(values);
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Formulaire invalide.");
      return;
    }
    setFormError(null);
    tracking.mutate(parsed.data);
  };

  const message = formError ?? (tracking.isError ? errorMessage(tracking.error) : null);
  const steps = tracking.data?.steps;

  return (
    <div className="suivi-bas">
      <h3>📦 Suivi de votre livraison</h3>
      <p style={{ fontSize: "12.5px", color: "var(--gris)" }}>
        Saisissez votre numéro de commande (reçu par SMS et e-mail) et votre téléphone
        pour voir où en est votre colis en temps réel.
      </p>
      <form className="suivi-form" id="formSuiviAccueil" onSubmit={handleSubmit} noValidate>
        <label className="sr-only" htmlFor="numSuiviAccueil">
          Numéro de commande
        </label>
        <input
          type="text"
          id="numSuiviAccueil"
          name="orderNumber"
          placeholder="Ex. LM-2614"
          autoComplete="off"
          value={values.orderNumber}
          onChange={(e) => setValues((v) => ({ ...v, orderNumber: e.target.value }))}
        />
        <label className="sr-only" htmlFor="telSuiviAccueil">
          Téléphone
        </label>
        <input
          type="tel"
          id="telSuiviAccueil"
          name="phone"
          placeholder="Ex. 77 123 45 67"
          autoComplete="tel"
          value={values.phone}
          onChange={(e) => setValues((v) => ({ ...v, phone: e.target.value }))}
        />
        <button type="submit" className="btn btn-b" disabled={tracking.isPending}>
          {tracking.isPending ? "Recherche…" : "Suivre mon colis"}
        </button>
      </form>

      {message && (
        <p role="alert" style={{ fontSize: "12.5px", color: "var(--rouge)", fontWeight: 600, margin: "-6px 0 10px" }}>
          {message}
        </p>
      )}

      <div className="suivi-etapes" aria-live="polite" aria-busy={tracking.isPending}>
        {steps
          ? steps.map((step, index) => (
              <div
                key={step.code}
                className={`suivi-et${step.status === "DONE" ? " fait" : step.status === "CURRENT" ? " actif" : ""}`}
              >
                <span className="rd">{step.status === "PENDING" ? index + 1 : step.status === "DONE" ? "✓" : STEP_ICONS[step.code]}</span>
                <span>
                  <b>{step.label}</b>
                  <small>{step.at ? `${formatStepDate(step.at)} · ${step.detail}` : step.detail}</small>
                </span>
              </div>
            ))
          : PLACEHOLDER_STEPS.map((label, index) => (
              <div key={label} className="suivi-et">
                <span className="rd">{index + 1}</span>
                <span>
                  <b>{label}</b>
                  <small>{index === 0 ? "Saisissez votre numéro pour afficher le suivi" : "—"}</small>
                </span>
              </div>
            ))}
      </div>
      <div className="calc-pts">
        <span>💬 Notification SMS + WhatsApp à chaque étape</span>
        {variant === "accueil" && (
          <Link
            to="/suivi"
            search={{
              commande: values.orderNumber.trim() || undefined,
              tel: values.phone.trim() || undefined,
            }}
            style={{ color: "inherit", fontWeight: "800" }}
          >
            Page complète →
          </Link>
        )}
      </div>
    </div>
  );
}
