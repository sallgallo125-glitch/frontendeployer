import { useState } from "react";

import { useStaff, useToast } from "../components/contexts";
import { Banner, Icon, Kpi, Pill, ViewHead, Modal } from "../components/ui";
import { F, N } from "../format";
import { useLoPlusDeliveries, useConfirmDelivery } from "../hooks";
import type { LoDeliveryItem } from "../schemas";

export function LivraisonsPage() {
  const { profile, can: hasRight } = useStaff();
  const toast = useToast();

  const [selectedDelivery, setSelectedDelivery] = useState<LoDeliveryItem | null>(null);
  const [enteredOtp, setEnteredOtp] = useState("");

  const { data, isLoading, isError, refetch } = useLoPlusDeliveries();
  const confirmMutation = useConfirmDelivery();

  const handleConfirmSubmit = () => {
    if (!selectedDelivery || !enteredOtp.trim()) {
      toast("Veuillez saisir le code SMS OTP à 4 chiffres.", "warning");
      return;
    }

    confirmMutation.mutate(
      {
        deliveryId: selectedDelivery.id,
        otp: enteredOtp.trim(),
      },
      {
        onSuccess: (res) => {
          toast(res.message, "good");
          setSelectedDelivery(null);
          setEnteredOtp("");
          void refetch();
        },
        onError: (err: any) => {
          toast(err?.message ?? "Code SMS OTP incorrect.", "bad");
        },
      },
    );
  };

  if (!hasRight("livraison")) {
    return (
      <>
        <ViewHead title="Livraisons et crédit différé" sub="Validation de remise par code SMS" />
        <Banner tone="warning" icon="lock" title="Accès restreint">
          Votre rôle ({profile.current.role}) ne permet pas de valider les remises de livraisons.
        </Banner>
      </>
    );
  }

  const deliveries = data?.deliveries ?? [];
  const pendingCount = data?.pendingCount ?? 0;
  const deliveredCount = data?.deliveredCount ?? 0;
  const pendingPointsTotal = deliveries
    .filter((d) => d.status === "EN_ATTENTE_LIVRAISON")
    .reduce((s, d) => s + d.pendingPoints, 0);

  return (
    <>
      <ViewHead
        title="Livraisons et crédit différé LO+"
        sub="Contrôle de remise en main propre par code SMS client et déclenchement du crédit différé (CDC §4, Annexe B)"
      />

      {/* Règle de gestion LO+ */}
      <div style={{ marginBottom: 16 }}>
        <Banner tone="info" icon="clock" title="Règle de sécurité LO+ — Crédit différé 24 h">
          Pour éviter les fraudes et abus en cas de retour ou refus de colis à la porte, les points de fidélité ne sont crédités que 24 heures après la confirmation de remise par code SMS OTP fourni par le client au livreur.
        </Banner>
      </div>

      {/* KPIs */}
      <div className="dsh-kpis" style={{ marginBottom: 16 }}>
        <Kpi
          label="Livraisons en attente de code"
          value={pendingCount}
          icon="truck"
          tone={pendingCount > 0 ? "warn" : "good"}
          foot="Remise contre code SMS requise"
        />
        <Kpi
          label="Points en réserve (différés)"
          value={`+${N(pendingPointsTotal)} pts`}
          icon="sparkles"
          tone=""
          foot="Crédités après confirmation"
        />
        <Kpi
          label="Colis remis avec succès"
          value={deliveredCount}
          icon="check"
          tone="good"
          foot="Codes SMS vérifiés"
        />
        <Kpi
          label="Délai d'anti-fraude"
          value="24 heures"
          icon="shield"
          tone=""
          foot="Période de rétractation livraison"
        />
      </div>

      {/* File d'attente des livraisons */}
      <div className="card">
        <div className="card-head" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Icon name="package" size={17} />
            <b>File de contrôle des remises ({deliveries.length})</b>
          </div>
          <Pill tone="info">{pendingCount} en attente</Pill>
        </div>

        <div className="card-body" style={{ padding: 0 }}>
          {isLoading && (
            <div style={{ padding: 32, textAlign: "center", color: "var(--text-3)" }}>
              <span className="spin" /> Chargement des livraisons…
            </div>
          )}

          {isError && (
            <div style={{ padding: 24 }}>
              <Banner tone="critical" icon="alert" title="Erreur de chargement">
                Impossible de charger les livraisons.
              </Banner>
            </div>
          )}

          {deliveries.length === 0 && !isLoading && (
            <div style={{ padding: 32, textAlign: "center", color: "var(--text-3)" }}>
              Aucune livraison en attente.
            </div>
          )}

          {deliveries.length > 0 && (
            <div style={{ overflowX: "auto" }}>
              <table className="tbl" style={{ width: "100%", margin: 0 }}>
                <thead>
                  <tr>
                    <th style={{ width: 130 }}>Commande</th>
                    <th>Destinataire</th>
                    <th>Adresse & Ville</th>
                    <th>Articles livrés</th>
                    <th style={{ textAlign: "right", width: 110 }}>Montant</th>
                    <th style={{ textAlign: "center", width: 100 }}>Points LO+</th>
                    <th style={{ width: 140 }}>Statut</th>
                    <th style={{ width: 140, textAlign: "center" }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {deliveries.map((d) => {
                    const isDelivered = d.status === "LIVRE";
                    return (
                      <tr key={d.id} style={isDelivered ? { opacity: 0.85 } : undefined}>
                        <td>
                          <b>{d.orderRef}</b>
                          <div style={{ fontSize: 10, color: "var(--text-3)" }}>{d.id}</div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{d.customerName}</div>
                          <div style={{ fontSize: 11, color: "var(--text-3)" }}>{d.customerPhone}</div>
                        </td>
                        <td>
                          <div style={{ fontSize: 12 }}>{d.address}</div>
                          <div style={{ fontSize: 11, color: "var(--text-3)" }}>{d.city} · {d.carrier}</div>
                        </td>
                        <td style={{ fontSize: 12 }}>{d.itemsSummary}</td>
                        <td style={{ textAlign: "right" }}>
                          <b>{F(d.totalXof)}</b>
                        </td>
                        <td style={{ textAlign: "center" }}>
                          <span className="pill pill-good" style={{ fontWeight: 700 }}>
                            +{d.pendingPoints} pts
                          </span>
                        </td>
                        <td>
                          {isDelivered ? (
                            <div>
                              <Pill tone="good">Livré</Pill>
                              <div style={{ fontSize: 10, color: "var(--text-3)", marginTop: 2 }}>
                                {d.pointsCreditedAt}
                              </div>
                            </div>
                          ) : (
                            <Pill tone="warning">Code SMS requis</Pill>
                          )}
                        </td>
                        <td style={{ textAlign: "center" }}>
                          {!isDelivered ? (
                            <button
                              type="button"
                              className="btn btn-sm btn-primary"
                              onClick={() => {
                                setSelectedDelivery(d);
                                setEnteredOtp("");
                              }}
                            >
                              <Icon name="key" size={12} /> Saisir code SMS
                            </button>
                          ) : (
                            <span style={{ fontSize: 12, color: "var(--good)" }}>
                              <Icon name="check" size={13} /> Confirmé
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Modale de validation OTP */}
      {selectedDelivery && (
        <Modal
          title={`Remise de commande ${selectedDelivery.orderRef}`}
          sub="Saisie du code de confirmation SMS fourni par le client"
          onClose={() => setSelectedDelivery(null)}
          width="min(480px, 94vw)"
          footer={
            <>
              <button type="button" className="btn" onClick={() => setSelectedDelivery(null)}>
                Annuler
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleConfirmSubmit}
                disabled={confirmMutation.isPending}
              >
                <Icon name="check" size={14} />
                {confirmMutation.isPending ? "Validation…" : "Valider la remise"}
              </button>
            </>
          }
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div className="card" style={{ background: "var(--bg)", border: "1px solid var(--border)" }}>
              <div className="card-body" style={{ fontSize: 12, lineHeight: 1.6 }}>
                <div><b>Client :</b> {selectedDelivery.customerName} ({selectedDelivery.customerPhone})</div>
                <div><b>Colis :</b> {selectedDelivery.itemsSummary}</div>
                <div><b>Adresse :</b> {selectedDelivery.address}, {selectedDelivery.city}</div>
                <div><b>Points différés à activer :</b> +{selectedDelivery.pendingPoints} points LO+</div>
              </div>
            </div>

            <div>
              <label style={{ fontSize: 13, fontWeight: 700 }}>
                Code de sécurité SMS (4 chiffres) :
              </label>
              <input
                type="text"
                maxLength={6}
                placeholder="Ex. 4921"
                className="input"
                style={{
                  width: "100%",
                  marginTop: 6,
                  fontSize: 20,
                  letterSpacing: "6px",
                  textAlign: "center",
                  fontWeight: 800,
                }}
                value={enteredOtp}
                onChange={(e) => setEnteredOtp(e.target.value)}
                autoFocus
              />
              <div style={{ marginTop: 8, padding: "8px 12px", background: "var(--bg-card)", borderRadius: 6, fontSize: 11, color: "var(--text-3)" }}>
                <Icon name="info" size={12} /> <b>Indication pour la démonstration :</b> Le code SMS généré pour ce client est <code style={{ fontWeight: 800, color: "var(--accent)" }}>{selectedDelivery.otpCode}</code>.
              </div>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
