import { useState } from "react";

import { useStaff, useToast } from "../components/contexts";
import { Banner, Icon, Kpi, Pill, ViewHead, Modal } from "../components/ui";
import { F } from "../format";
import { useLoPlusPayments, useSimulatePaymentWebhook, useReconcilePayment } from "../hooks";
import type { OnlinePaymentItem } from "../schemas";

const PROVIDER_INFO: Record<string, { label: string; color: string; bg: string }> = {
  WAVE: { label: "Wave", color: "#1e40af", bg: "#dbeafe" },
  ORANGE_MONEY: { label: "Orange Money", color: "#c2410c", bg: "#ffedd5" },
  FREE_MONEY: { label: "Free Money", color: "#b91c1c", bg: "#fee2e2" },
  CB: { label: "Carte Bancaire", color: "#047857", bg: "#d1fae5" },
};

const STATUS_INFO: Record<string, { label: string; tone: string }> = {
  RAPPROCHE: { label: "Rapproché", tone: "good" },
  A_VERIFIER: { label: "À vérifier", tone: "warning" },
  ORPHELIN: { label: "Orphelin (sans commande)", tone: "critical" },
  RECU: { label: "En attente", tone: "info" },
};

export function PaiementsPage() {
  const { profile, can: hasRight } = useStaff();
  const toast = useToast();

  const [statusFilter, setStatusFilter] = useState("");
  const [providerFilter, setProviderFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const [showWebhookModal, setShowWebhookModal] = useState(false);
  const [selectedPaymentForReconcile, setSelectedPaymentForReconcile] = useState<OnlinePaymentItem | null>(null);
  const [reconcileOrderRef, setReconcileOrderRef] = useState("");

  // Webhook simulation form state
  const [simProvider, setSimProvider] = useState("WAVE");
  const [simCustomerName, setSimCustomerName] = useState("Ibrahima Fall");
  const [simCustomerPhone, setSimCustomerPhone] = useState("+221 77 555 44 33");
  const [simAmount, setSimAmount] = useState("75000");
  const [simOrderRef, setSimOrderRef] = useState("CMD-2026-1045");

  const { data, isLoading, isError, refetch } = useLoPlusPayments({
    status: statusFilter,
    provider: providerFilter,
    q: searchQuery,
  });

  const simulateMutation = useSimulatePaymentWebhook();
  const reconcileMutation = useReconcilePayment();

  const handleSimulateWebhook = () => {
    const amount = parseInt(simAmount, 10);
    if (!amount || amount <= 0) {
      toast("Veuillez saisir un montant valide.", "warning");
      return;
    }

    simulateMutation.mutate(
      {
        provider: simProvider,
        customerName: simCustomerName,
        customerPhone: simCustomerPhone,
        ...(simOrderRef.trim() ? { orderRef: simOrderRef.trim() } : {}),
        amountXof: amount,
      },
      {
        onSuccess: (res) => {
          toast(res.message, "good");
          setShowWebhookModal(false);
          void refetch();
        },
        onError: () => toast("Échec de la simulation du webhook.", "bad"),
      },
    );
  };

  const handleReconcileSubmit = () => {
    if (!selectedPaymentForReconcile || !reconcileOrderRef.trim()) {
      toast("Veuillez renseigner un numéro de commande.", "warning");
      return;
    }

    reconcileMutation.mutate(
      {
        paymentId: selectedPaymentForReconcile.id,
        orderRef: reconcileOrderRef.trim(),
      },
      {
        onSuccess: (res) => {
          toast(res.message, "good");
          setSelectedPaymentForReconcile(null);
          setReconcileOrderRef("");
          void refetch();
        },
        onError: () => toast("Échec du rapprochement.", "bad"),
      },
    );
  };

  if (!hasRight("paiements_voir")) {
    return (
      <>
        <ViewHead title="Paiements en ligne" sub="Rapprochement Wave & Orange Money" />
        <Banner tone="warning" icon="lock" title="Accès restreint">
          Votre rôle ({profile.current.role}) ne permet pas de consulter les flux de paiements en ligne.
        </Banner>
      </>
    );
  }

  const kpis = data?.kpis;

  return (
    <>
      <ViewHead
        title="Paiements en ligne et rapprochement"
        sub="Suivi des transactions Wave, Orange Money et rapprochement automatique avec les commandes (CDC §4, Annexe B)"
        actions={
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setShowWebhookModal(true)}
            >
              <Icon name="zap" size={14} /> Simuler paiement webhook
            </button>
          </div>
        }
      />

      {/* KPIs */}
      <div className="dsh-kpis" style={{ marginBottom: 16 }}>
        <Kpi
          label="Volume total encaissé"
          value={kpis ? F(kpis.totalVolumeXof) : "—"}
          icon="wallet"
          tone="good"
          foot={`Frais prélevés : ${kpis ? F(kpis.totalFeesXof) : "—"}`}
        />
        <Kpi
          label="Taux de rapprochement"
          value={kpis ? `${kpis.reconciliationRate} %` : "—"}
          icon="check"
          tone=""
          foot={`${kpis?.reconciledCount ?? 0} transactions liées`}
        />
        <Kpi
          label="Paiements à vérifier"
          value={kpis?.pendingCount ?? "—"}
          icon="clock"
          tone="warn"
          foot="Montants partiels ou écarts"
        />
        <Kpi
          label="Paiements orphelins"
          value={kpis?.orphanCount ?? "—"}
          icon="alert"
          tone="bad"
          foot="Sans panier web associé"
        />
      </div>

      {/* Filtres & Recherche */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-body" style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ flex: 1, minWidth: 200, display: "flex", alignItems: "center", gap: 8 }}>
            <Icon name="search" size={14} />
            <input
              type="text"
              className="input"
              placeholder="Rechercher par client, téléphone, réf commande (CMD-...), réf transaction…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ width: "100%" }}
            />
          </div>

          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <label style={{ fontSize: 13, color: "var(--text-3)" }}>Opérateur :</label>
            <select className="input" value={providerFilter} onChange={(e) => setProviderFilter(e.target.value)}>
              <option value="">Tous les opérateurs</option>
              <option value="WAVE">Wave</option>
              <option value="ORANGE_MONEY">Orange Money</option>
              <option value="FREE_MONEY">Free Money</option>
              <option value="CB">Carte bancaire</option>
            </select>

            <label style={{ fontSize: 13, color: "var(--text-3)", marginLeft: 6 }}>Statut :</label>
            <select className="input" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">Tous les statuts</option>
              <option value="RAPPROCHE">Rapproché</option>
              <option value="A_VERIFIER">À vérifier</option>
              <option value="ORPHELIN">Orphelin</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table des paiements */}
      <div className="card">
        <div className="card-head" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Icon name="coins" size={17} />
            <b>Transactions en ligne ({data?.payments.length ?? 0})</b>
          </div>
          <span style={{ fontSize: 12, color: "var(--text-3)" }}>
            Synchronisé avec les webhooks Wave Business & Orange Money
          </span>
        </div>

        <div className="card-body" style={{ padding: 0 }}>
          {isLoading && (
            <div style={{ padding: 32, textAlign: "center", color: "var(--text-3)" }}>
              <span className="spin" /> Chargement des paiements…
            </div>
          )}

          {isError && (
            <div style={{ padding: 24 }}>
              <Banner tone="critical" icon="alert" title="Erreur de chargement">
                Impossible de charger les paiements.
              </Banner>
            </div>
          )}

          {data && data.payments.length === 0 && (
            <div style={{ padding: 32, textAlign: "center", color: "var(--text-3)" }}>
              Aucun paiement ne correspond à vos filtres.
            </div>
          )}

          {data && data.payments.length > 0 && (
            <div style={{ overflowX: "auto" }}>
              <table className="tbl" style={{ width: "100%", margin: 0 }}>
                <thead>
                  <tr>
                    <th style={{ width: 110 }}>Opérateur</th>
                    <th style={{ width: 140 }}>Réf Transaction</th>
                    <th style={{ width: 130 }}>Date & Heure</th>
                    <th>Client payeur</th>
                    <th style={{ textAlign: "right", width: 120 }}>Montant reçu</th>
                    <th style={{ width: 130 }}>Commande liée</th>
                    <th style={{ width: 110 }}>Statut</th>
                    <th style={{ width: 120, textAlign: "center" }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {data.payments.map((p) => {
                    const prov = PROVIDER_INFO[p.provider] ?? { label: p.provider, color: "#333", bg: "#eee" };
                    const stat = STATUS_INFO[p.status] ?? { label: p.status, tone: "neutral" };
                    return (
                      <tr key={p.id}>
                        <td>
                          <span
                            style={{
                              display: "inline-block",
                              padding: "3px 8px",
                              borderRadius: 4,
                              fontSize: 11,
                              fontWeight: 700,
                              background: prov.bg,
                              color: prov.color,
                            }}
                          >
                            {prov.label}
                          </span>
                        </td>
                        <td>
                          <b>{p.transactionRef}</b>
                          <div style={{ fontSize: 10, color: "var(--text-3)" }}>{p.id}</div>
                        </td>
                        <td style={{ fontSize: 12, whiteSpace: "nowrap" }}>{p.receivedAt}</td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{p.customerName}</div>
                          <div style={{ fontSize: 11, color: "var(--text-3)" }}>{p.customerPhone}</div>
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <b style={{ fontSize: 14 }}>{F(p.amountXof)}</b>
                          <div style={{ fontSize: 10, color: "var(--text-3)" }}>Frais : {F(p.feeXof)}</div>
                        </td>
                        <td>
                          {p.orderRef ? (
                            <span style={{ fontWeight: 700, color: "var(--accent)" }}>{p.orderRef}</span>
                          ) : (
                            <span style={{ color: "var(--critical)", fontSize: 11, fontStyle: "italic" }}>
                              Non rattaché
                            </span>
                          )}
                          {p.notes && (
                            <div style={{ fontSize: 10, color: "var(--text-3)", maxWidth: 220 }} title={p.notes}>
                              {p.notes.slice(0, 45)}…
                            </div>
                          )}
                        </td>
                        <td>
                          <Pill tone={stat.tone}>{stat.label}</Pill>
                        </td>
                        <td style={{ textAlign: "center" }}>
                          {p.status !== "RAPPROCHE" ? (
                            <button
                              type="button"
                              className="btn btn-sm btn-primary"
                              onClick={() => {
                                setSelectedPaymentForReconcile(p);
                                setReconcileOrderRef(p.orderRef ?? "");
                              }}
                            >
                              <Icon name="link" size={12} /> Rapprocher
                            </button>
                          ) : (
                            <span style={{ fontSize: 11, color: "var(--good)" }}>
                              <Icon name="check" size={12} /> Rapproché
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

      {/* Modale Simulation Webhook */}
      {showWebhookModal && (
        <Modal
          title="Simuler un webhook de paiement entrant"
          sub="Génère un appel API instantané comme si Wave Business ou Orange Money notifiait la plateforme"
          onClose={() => setShowWebhookModal(false)}
          width="min(520px, 94vw)"
          footer={
            <>
              <button type="button" className="btn" onClick={() => setShowWebhookModal(false)}>
                Annuler
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleSimulateWebhook}
                disabled={simulateMutation.isPending}
              >
                <Icon name="send" size={14} />
                {simulateMutation.isPending ? "Transmission…" : "Simuler la notification"}
              </button>
            </>
          }
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 700 }}>Opérateur de paiement :</label>
              <select className="input" style={{ width: "100%", marginTop: 4 }} value={simProvider} onChange={(e) => setSimProvider(e.target.value)}>
                <option value="WAVE">Wave (Wave Business API)</option>
                <option value="ORANGE_MONEY">Orange Money (OM Merchant API)</option>
                <option value="FREE_MONEY">Free Money</option>
                <option value="CB">Carte Bancaire (Stripe/UBA)</option>
              </select>
            </div>

            <div>
              <label style={{ fontSize: 12, fontWeight: 700 }}>Nom du client payeur :</label>
              <input
                className="input"
                style={{ width: "100%", marginTop: 4 }}
                value={simCustomerName}
                onChange={(e) => setSimCustomerName(e.target.value)}
              />
            </div>

            <div>
              <label style={{ fontSize: 12, fontWeight: 700 }}>Téléphone mobile :</label>
              <input
                className="input"
                style={{ width: "100%", marginTop: 4 }}
                value={simCustomerPhone}
                onChange={(e) => setSimCustomerPhone(e.target.value)}
              />
            </div>

            <div>
              <label style={{ fontSize: 12, fontWeight: 700 }}>Montant payé (FCFA) :</label>
              <input
                className="input"
                type="number"
                style={{ width: "100%", marginTop: 4 }}
                value={simAmount}
                onChange={(e) => setSimAmount(e.target.value)}
              />
            </div>

            <div>
              <label style={{ fontSize: 12, fontWeight: 700 }}>
                Numéro de commande liée (laisser vide pour tester un paiement orphelin) :
              </label>
              <input
                className="input"
                placeholder="Ex. CMD-2026-1045"
                style={{ width: "100%", marginTop: 4 }}
                value={simOrderRef}
                onChange={(e) => setSimOrderRef(e.target.value)}
              />
            </div>
          </div>
        </Modal>
      )}

      {/* Modale Rapprochement Manuel */}
      {selectedPaymentForReconcile && (
        <Modal
          title="Rapprochement manuel de transaction"
          sub={`Associer le paiement ${selectedPaymentForReconcile.transactionRef} (${F(selectedPaymentForReconcile.amountXof)}) à une commande web`}
          onClose={() => setSelectedPaymentForReconcile(null)}
          width="min(480px, 94vw)"
          footer={
            <>
              <button type="button" className="btn" onClick={() => setSelectedPaymentForReconcile(null)}>
                Annuler
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleReconcileSubmit}
                disabled={reconcileMutation.isPending}
              >
                <Icon name="check" size={14} />
                {reconcileMutation.isPending ? "Rapprochement…" : "Confirmer le rapprochement"}
              </button>
            </>
          }
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div className="card" style={{ background: "var(--bg)", border: "1px solid var(--border)" }}>
              <div className="card-body" style={{ fontSize: 12, lineHeight: 1.6 }}>
                <div><b>Client :</b> {selectedPaymentForReconcile.customerName} ({selectedPaymentForReconcile.customerPhone})</div>
                <div><b>Opérateur :</b> {selectedPaymentForReconcile.provider}</div>
                <div><b>Montant :</b> {F(selectedPaymentForReconcile.amountXof)}</div>
                <div><b>Reçu le :</b> {selectedPaymentForReconcile.receivedAt}</div>
              </div>
            </div>

            <div>
              <label style={{ fontSize: 12, fontWeight: 700 }}>
                Saisir le numéro de commande e-commerce :
              </label>
              <input
                className="input"
                placeholder="Ex. CMD-2026-1039"
                style={{ width: "100%", marginTop: 6 }}
                value={reconcileOrderRef}
                onChange={(e) => setReconcileOrderRef(e.target.value)}
                autoFocus
              />
              <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 4 }}>
                Le paiement passera en statut "Rapproché" et une entrée sera automatiquement consignée dans le journal d'audit chaîné.
              </div>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
