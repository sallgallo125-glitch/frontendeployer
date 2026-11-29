import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { MOYENS_PAIEMENT_EN_LIGNE } from "@/domains/orders/statuts";
import { useCompleteDemoPayment, useDemoPaymentSession } from "@/domains/payment";
import { apiErrorMessage } from "@/lib/api-client";
import "@/domains/payment/components/paiement-demo.css";

/**
 * Page du prestataire de DÉMONSTRATION (PAIEMENT_MOYENS=…:demo) : elle joue
 * le rôle de la page Wave ou Orange Money (celle du QR code). « Payer » envoie un webhook signé au site,
 * comme le ferait le vrai prestataire, puis renvoie le client sur le site.
 */
export const Route = createFileRoute("/paiement/demo/$sessionId")({
  head: () => ({ meta: [{ title: "Prestataire de démonstration" }] }),
  component: PageDemo,
});

const formatXof = (montant: number) => `${new Intl.NumberFormat("fr-FR").format(montant)} FCFA`;
const formatEcheance = (iso: string) =>
  new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Africa/Dakar",
  }).format(new Date(iso));

const CLASSE_MOYEN = { WAVE: "wave", ORANGE_MONEY: "orange-money" } as const;
const INITIALE_MOYEN = { WAVE: "W", ORANGE_MONEY: "OM" } as const;

function PageDemo() {
  const { sessionId } = Route.useParams();
  const session = useDemoPaymentSession(sessionId);
  const conclusion = useCompleteDemoPayment(sessionId);
  const [montantFaux, setMontantFaux] = useState(false);

  const s = session.data;
  // Webhook refusé par le site : rien n'est déclaré à l'ERP, on le montre au lieu de rediriger.
  const webhookRefuse = conclusion.data && conclusion.data.webhookStatus >= 300;
  const occupe = conclusion.isPending || (conclusion.isSuccess && !webhookRefuse);
  const conclue = s !== undefined && s.status !== "OUVERTE";

  return (
    <main className={`paiement-demo${s ? ` paiement-demo--${CLASSE_MOYEN[s.method]}` : ""}`}>
      <div className="paiement-demo-carte">
        <header className="paiement-demo-entete">
          <span className="paiement-demo-moyen">
            {s && (
              <span className="paiement-demo-pastille" aria-hidden="true">
                {INITIALE_MOYEN[s.method]}
              </span>
            )}
            {s ? MOYENS_PAIEMENT_EN_LIGNE[s.method].label : "Paiement"}
          </span>
          <span className="paiement-demo-badge">Démonstration</span>
        </header>

        <div className="paiement-demo-corps">
          {session.isPending && (
            <p className="paiement-demo-message paiement-demo-message--info">Chargement…</p>
          )}
          {session.isError && (
            <p className="paiement-demo-message paiement-demo-message--erreur" role="alert">
              {apiErrorMessage(session.error)}
            </p>
          )}

          {s && (
            <>
              <div className="paiement-demo-montant">
                <small>Montant à payer</small>
                <strong>{formatXof(s.amountXof)}</strong>
              </div>

              <dl className="paiement-demo-details">
                <div>
                  <dt>Commande</dt>
                  <dd>{s.orderReference}</dd>
                </div>
                <div>
                  <dt>À régler avant</dt>
                  <dd>{formatEcheance(s.expiresAt)}</dd>
                </div>
              </dl>

              {conclue ? (
                <p className="paiement-demo-message paiement-demo-message--info" role="status">
                  Cette session est déjà conclue ({s.status === "PAYEE" ? "payée" : "échouée"}).
                  Pour payer de nouveau, repartez de la commande sur le site.
                </p>
              ) : (
                <>
                  <div className="paiement-demo-actions">
                    <button
                      type="button"
                      className="paiement-demo-bouton paiement-demo-bouton--payer"
                      disabled={occupe}
                      onClick={() =>
                        conclusion.mutate({
                          outcome: "PAID",
                          ...(montantFaux ? { amountXof: s.amountXof + 1 } : {}),
                        })
                      }
                    >
                      {occupe && conclusion.variables?.outcome === "PAID"
                        ? "Paiement en cours…"
                        : `Payer ${formatXof(s.amountXof)}`}
                    </button>
                    <button
                      type="button"
                      className="paiement-demo-bouton paiement-demo-bouton--echec"
                      disabled={occupe}
                      onClick={() => conclusion.mutate({ outcome: "FAILED" })}
                    >
                      Simuler un échec
                    </button>
                  </div>

                  <details className="paiement-demo-options">
                    <summary>Options de test</summary>
                    <label>
                      <input
                        type="checkbox"
                        checked={montantFaux}
                        onChange={(event) => setMontantFaux(event.target.checked)}
                      />
                      Encaisser 1 FCFA de trop (l'ERP refuse, le paiement est remboursé)
                    </label>
                  </details>
                </>
              )}

              {conclusion.isError && (
                <p className="paiement-demo-message paiement-demo-message--erreur" role="alert">
                  {apiErrorMessage(conclusion.error)}
                </p>
              )}
              {conclusion.data && webhookRefuse && (
                <p className="paiement-demo-message paiement-demo-message--erreur" role="alert">
                  Le site a refusé la notification de paiement (HTTP {conclusion.data.webhookStatus}
                  {codeErreurWebhook(conclusion.data.webhookResponse)}) : la commande n'a pas changé
                  de statut. <a href={conclusion.data.returnUrl}>Revenir sur le site</a>
                </p>
              )}
            </>
          )}

          <p className="paiement-demo-message paiement-demo-message--attention">
            Prestataire de <b>démonstration</b> : aucun argent réel n'est débité.
          </p>
        </div>

        <footer className="paiement-demo-pied">
          Simulation du paiement {s ? MOYENS_PAIEMENT_EN_LIGNE[s.method].label : "en ligne"} — LO
          Multimédia
        </footer>
      </div>
    </main>
  );
}

/** Code d'erreur de l'enveloppe du BFF, s'il y en a un (« , SIGNATURE_WEBHOOK_INVALIDE »). */
function codeErreurWebhook(reponse: unknown): string {
  const code = (reponse as { error?: { code?: unknown } } | null)?.error?.code;
  return typeof code === "string" ? `, ${code}` : "";
}
