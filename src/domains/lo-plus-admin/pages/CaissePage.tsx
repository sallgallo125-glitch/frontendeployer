import { useState, useMemo, useCallback, useRef, type ReactNode } from "react";

import { useStaff } from "../components/contexts";
import { useToast } from "../components/contexts";
import { Banner, ErrorBox, Icon, Kpi, Loading, Pill, TierPill, ViewHead, Modal } from "../components/ui";
import { F, N, fmtDate, fmtDT, fmtPts, fmtMult, POINTS_OF_SALE } from "../format";
import { useLoPlusClients } from "../hooks";

/* ============================================================ Types */

interface InvoiceLine {
  id: string;
  category: string;
  label: string;
  qty: number;
  unitPriceXof: number;
  /** Exclue du calcul de points ? */
  excluded: boolean;
  excludeReason: string | null;
}

type PaymentMode = "especes" | "cb" | "wave" | "om" | "cheque" | "virement" | "carte_cadeau" | "bon_achat" | "points";

interface PaymentLine {
  mode: PaymentMode;
  amountXof: number;
}

interface SelectedClient {
  id: string;
  name: string;
  cardNumber: string;
  tierCode: string;
  tierName: string;
  points: number;
  multiplier: number;
  pointsValueXof: number;
}

/* ============================================================ Constantes */

const CATEGORIES: Record<string, { label: string; eligible: boolean }> = {
  ELECTROMENAGER: { label: "Électroménager", eligible: true },
  TV_VIDEO: { label: "TV & Vidéo", eligible: true },
  INFORMATIQUE: { label: "Informatique", eligible: true },
  TELEPHONIE: { label: "Téléphonie", eligible: true },
  AUDIO: { label: "Audio", eligible: true },
  GAMING: { label: "Gaming", eligible: true },
  ACCESSOIRE: { label: "Accessoire", eligible: true },
  CARTE_CADEAU: { label: "Carte cadeau LO", eligible: false },
  SAV_CONTRAT: { label: "Service SAV (sous contrat)", eligible: false },
  LIVRAISON: { label: "Frais de livraison", eligible: false },
};

const PAYMENT_LABELS: Record<PaymentMode, string> = {
  especes: "Espèces",
  cb: "Carte bancaire",
  wave: "Wave",
  om: "Orange Money",
  cheque: "Chèque",
  virement: "Virement",
  carte_cadeau: "Carte cadeau LO",
  bon_achat: "Bon d'achat LO+",
  points: "Points de fidélité",
};

const EVENTS = [
  { code: "journee_lo", label: "Journée LO+", multiplier: 2 },
  { code: "anniversaire", label: "Anniversaire client", multiplier: 2 },
  { code: "rangement", label: "Opération Rangement", multiplier: 1.5 },
  { code: "noel", label: "Offre de Noël", multiplier: 1.5 },
];

const CFG = {
  trancheXof: 10_000,
  pointValueXof: 100,
  seuilAccessoireXof: 10_000,
  delaiCreditH: 24,
};

let lineCounter = 0;
const nextLineId = () => `L-${++lineCounter}`;

/* ============================================================ Calcul points */

function computePoints(
  lines: InvoiceLine[],
  tierMultiplier: number,
  selectedEvents: string[],
  cumulMode: "max" | "produit" = "max",
) {
  let eligibleXof = 0;

  for (const line of lines) {
    if (line.excluded) continue;
    const cat = CATEGORIES[line.category];
    if (!cat?.eligible) continue;
    // Accessoire sous le seuil
    if (line.category === "ACCESSOIRE" && line.unitPriceXof * line.qty < CFG.seuilAccessoireXof) continue;
    eligibleXof += line.unitPriceXof * line.qty;
  }

  const basePoints = Math.floor(eligibleXof / CFG.trancheXof);
  const carryXof = eligibleXof % CFG.trancheXof;

  const activeEvents = EVENTS.filter((e) => selectedEvents.includes(e.code));
  let eventMultiplier = 1;
  if (activeEvents.length > 0) {
    if (cumulMode === "max") {
      eventMultiplier = Math.max(...activeEvents.map((e) => e.multiplier));
    } else {
      eventMultiplier = activeEvents.reduce((acc, e) => acc * e.multiplier, 1);
    }
  }

  const totalMultiplier = tierMultiplier * eventMultiplier;
  const points = Math.floor(basePoints * totalMultiplier);
  const valueXof = points * CFG.pointValueXof;

  return { eligibleXof, basePoints, tierMultiplier, eventMultiplier, totalMultiplier, points, valueXof, carryXof };
}

/* ============================================================ Composants */

function SectionCard({ title, icon, children, actions }: { title: string; icon: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <div className="card">
      <div className="card-head" style={{ display: "flex", alignItems: "center", gap: 8, justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Icon name={icon} size={17} />
          <b>{title}</b>
        </div>
        {actions}
      </div>
      <div className="card-body">{children}</div>
    </div>
  );
}

function ClientSearch({ onSelect }: { onSelect: (c: SelectedClient) => void }) {
  const [q, setQ] = useState("");
  const clients = useLoPlusClients({ q, tier: "", status: "", flag: "" });

  return (
    <div style={{ position: "relative" }}>
      <div className="input-group" style={{ marginBottom: 8 }}>
        <Icon name="search" size={14} />
        <input
          type="text"
          placeholder="Rechercher un client (nom, tél, n° carte)…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="input"
          style={{ flex: 1 }}
        />
      </div>
      {q.length >= 2 && clients.data && (
        <div className="card" style={{ position: "absolute", zIndex: 20, top: "100%", left: 0, right: 0, maxHeight: 300, overflow: "auto" }}>
          {clients.data.rows.length === 0 && (
            <div style={{ padding: 12, color: "var(--text-3)" }}>Aucun client trouvé</div>
          )}
          {clients.data.rows.map((c) => (
            <button
              key={c.id}
              type="button"
              className="dsh-row"
              style={{ width: "100%", textAlign: "left", cursor: "pointer", border: "none", background: "transparent", padding: "8px 12px" }}
              onClick={() => {
                onSelect({
                  id: c.id,
                  name: c.name,
                  cardNumber: c.cardNumber,
                  tierCode: c.tierCode,
                  tierName: c.tierName,
                  points: c.points ?? 0,
                  multiplier: c.tierCode === "BLEU" ? 1 : c.tierCode === "SILVER" ? 1.5 : c.tierCode === "GOLD" ? 2 : 3,
                  pointsValueXof: c.pointsValueXof ?? 0,
                });
                setQ("");
              }}
            >
              <div className="dsh-row-m">
                <b>{c.name}</b>
                <div className="dsh-row-s">
                  {c.cardNumber} · {c.tierName} · {fmtPts(c.points ?? 0)}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ============================================================ Ticket */

function TicketPreview({
  lines,
  payments,
  calc,
  client,
  pv,
  events,
  onClose,
}: {
  lines: InvoiceLine[];
  payments: PaymentLine[];
  calc: ReturnType<typeof computePoints>;
  client: SelectedClient | null;
  pv: string;
  events: string[];
  onClose: () => void;
}) {
  const now = new Date();
  const dateStr = fmtDT(now.toISOString());
  const total = lines.reduce((s, l) => s + l.unitPriceXof * l.qty, 0);
  const ticketRef = `FAC-${now.getFullYear()}-${String(Math.floor(Math.random() * 9999)).padStart(4, "0")}`;

  return (
    <Modal title="Ticket de caisse" onClose={onClose} width="min(520px, 94vw)"
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>Fermer</button>
          <button type="button" className="btn btn-primary" onClick={() => window.print()}>
            <Icon name="print" size={14} /> Imprimer
          </button>
        </>
      }>
      <div className="ticket" id="pos-ticket" style={{ fontFamily: "'Lato', monospace", fontSize: 12, lineHeight: 1.6, maxWidth: 400, margin: "0 auto" }}>
        <div style={{ textAlign: "center", borderBottom: "1px dashed var(--border)", paddingBottom: 8, marginBottom: 8 }}>
          <b style={{ fontSize: 16 }}>LO MULTIMÉDIA</b><br />
          {POINTS_OF_SALE[pv] ?? pv}<br />
          <span style={{ color: "var(--text-3)" }}>{dateStr}</span><br />
          <span style={{ color: "var(--text-3)" }}>Réf. {ticketRef}</span>
        </div>

        {client && (
          <div style={{ borderBottom: "1px dashed var(--border)", paddingBottom: 8, marginBottom: 8 }}>
            Client : <b>{client.name}</b><br />
            Carte n° {client.cardNumber} · {client.tierName}
          </div>
        )}

        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ borderBottom: "1px solid var(--border)" }}>
              <th style={{ textAlign: "left", padding: "2px 0" }}>Article</th>
              <th style={{ textAlign: "right" }}>Qté</th>
              <th style={{ textAlign: "right" }}>P.U.</th>
              <th style={{ textAlign: "right" }}>Total</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l) => (
              <tr key={l.id}>
                <td style={{ padding: "2px 0" }}>{l.label}{l.excluded ? " ⊘" : ""}</td>
                <td style={{ textAlign: "right" }}>{l.qty}</td>
                <td style={{ textAlign: "right" }}>{F(l.unitPriceXof)}</td>
                <td style={{ textAlign: "right" }}>{F(l.unitPriceXof * l.qty)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{ borderTop: "1px dashed var(--border)", marginTop: 8, paddingTop: 8, display: "flex", justifyContent: "space-between" }}>
          <b>TOTAL TTC</b>
          <b style={{ fontSize: 14 }}>{F(total)}</b>
        </div>

        <div style={{ borderTop: "1px dashed var(--border)", marginTop: 8, paddingTop: 8 }}>
          <b>Paiement</b>
          {payments.map((p, i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between" }}>
              <span>{PAYMENT_LABELS[p.mode]}</span>
              <span>{F(p.amountXof)}</span>
            </div>
          ))}
        </div>

        {client && (
          <div style={{ borderTop: "1px dashed var(--border)", marginTop: 8, paddingTop: 8 }}>
            <b>Programme LO+</b>
            <div>Montant éligible : {F(calc.eligibleXof)}</div>
            <div>Points de base : {N(calc.basePoints)}</div>
            <div>Multiplicateur palier : {fmtMult(calc.tierMultiplier)}</div>
            {calc.eventMultiplier > 1 && <div>Multiplicateur événement : {fmtMult(calc.eventMultiplier)}</div>}
            <div style={{ fontWeight: 700 }}>Points crédités : {fmtPts(calc.points)} ({F(calc.valueXof)})</div>
            <div style={{ color: "var(--text-3)", fontSize: 11 }}>
              Crédit différé : {CFG.delaiCreditH} h après confirmation de livraison
            </div>
          </div>
        )}

        <div style={{ borderTop: "1px dashed var(--border)", marginTop: 8, paddingTop: 8, textAlign: "center", color: "var(--text-3)", fontSize: 10 }}>
          Document de démonstration, sans valeur fiscale.<br />
          LO Multimédia — Dakar, Sénégal
        </div>
      </div>
    </Modal>
  );
}

/* ============================================================ Page */

export function CaissePage() {
  const { profile, can: hasRight } = useStaff();
  const toast = useToast();

  const [pv, setPv] = useState("LO");
  const [lines, setLines] = useState<InvoiceLine[]>([]);
  const [payments, setPayments] = useState<PaymentLine[]>([]);
  const [client, setClient] = useState<SelectedClient | null>(null);
  const [selectedEvents, setSelectedEvents] = useState<string[]>([]);
  const [showTicket, setShowTicket] = useState(false);
  const [validated, setValidated] = useState(false);

  // New line form
  const [newLabel, setNewLabel] = useState("");
  const [newCategory, setNewCategory] = useState("ELECTROMENAGER");
  const [newQty, setNewQty] = useState(1);
  const [newPrice, setNewPrice] = useState("");

  // Payment form
  const [payMode, setPayMode] = useState<PaymentMode>("especes");
  const [payAmount, setPayAmount] = useState("");

  const totalTTC = lines.reduce((s, l) => s + l.unitPriceXof * l.qty, 0);
  const totalPaid = payments.reduce((s, p) => s + p.amountXof, 0);
  const remaining = totalTTC - totalPaid;

  const calc = useMemo(
    () => computePoints(lines, client?.multiplier ?? 1, selectedEvents),
    [lines, client?.multiplier, selectedEvents],
  );

  const addLine = () => {
    const price = parseInt(newPrice, 10);
    if (!newLabel.trim() || !price || price <= 0) {
      toast("Renseignez le libellé et le prix", "warning");
      return;
    }
    const cat = CATEGORIES[newCategory];
    let excluded = false;
    let excludeReason: string | null = null;

    if (cat && !cat.eligible) {
      excluded = true;
      excludeReason = `Catégorie ${cat.label} exclue du calcul de points`;
    } else if (newCategory === "ACCESSOIRE" && price * newQty < CFG.seuilAccessoireXof) {
      excluded = true;
      excludeReason = `Accessoire sous le seuil de ${F(CFG.seuilAccessoireXof)}`;
    }

    setLines((prev) => [
      ...prev,
      {
        id: nextLineId(),
        category: newCategory,
        label: newLabel.trim(),
        qty: newQty,
        unitPriceXof: price,
        excluded,
        excludeReason,
      },
    ]);
    setNewLabel("");
    setNewPrice("");
    setNewQty(1);
  };

  const removeLine = (id: string) => setLines((prev) => prev.filter((l) => l.id !== id));

  const addPayment = () => {
    const amount = parseInt(payAmount, 10);
    if (!amount || amount <= 0) {
      toast("Montant invalide", "warning");
      return;
    }
    setPayments((prev) => [...prev, { mode: payMode, amountXof: amount }]);
    setPayAmount("");
  };

  const removePayment = (i: number) => setPayments((prev) => prev.filter((_, idx) => idx !== i));

  const validateInvoice = () => {
    if (!hasRight("pos")) {
      toast("Vous n'avez pas le droit d'encaisser", "bad");
      return;
    }
    if (lines.length === 0) {
      toast("Ajoutez au moins une ligne", "warning");
      return;
    }
    if (remaining > 0) {
      toast(`Il reste ${F(remaining)} à régler`, "warning");
      return;
    }
    setValidated(true);
    setShowTicket(true);
    toast("Facture validée !", "good");
  };

  const reset = () => {
    setLines([]);
    setPayments([]);
    setClient(null);
    setSelectedEvents([]);
    setShowTicket(false);
    setValidated(false);
    setNewLabel("");
    setNewPrice("");
    setNewQty(1);
  };

  const toggleEvent = (code: string) =>
    setSelectedEvents((prev) => (prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]));

  if (!hasRight("pos")) {
    return (
      <>
        <ViewHead title="Caisse et points" sub="Encaissement et calcul de points de fidélité" />
        <Banner tone="warning" icon="lock" title="Accès restreint">
          Votre rôle ({profile.current.role}) ne permet pas d'accéder à la caisse.
        </Banner>
      </>
    );
  }

  return (
    <>
      <ViewHead
        title="Caisse et points"
        sub="Encaissement, calcul de points en temps réel et ticket imprimable"
        actions={
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <select className="input" value={pv} onChange={(e) => setPv(e.target.value)} style={{ width: 160 }}>
              {Object.entries(POINTS_OF_SALE).map(([code, label]) => (
                <option key={code} value={code}>{label}</option>
              ))}
            </select>
            {validated && (
              <button type="button" className="btn btn-primary" onClick={reset}>
                <Icon name="plus" size={14} /> Nouvelle facture
              </button>
            )}
          </div>
        }
      />

      <div className="grid-2" style={{ display: "grid", gridTemplateColumns: "1fr 360px", gap: 16, alignItems: "start" }}>
        {/* Colonne gauche : lignes + paiement */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Client */}
          <SectionCard title="Client" icon="user">
            {client ? (
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div className="avatar" style={{ width: 40, height: 40, fontSize: 14 }}>
                  {client.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase()}
                </div>
                <div style={{ flex: 1 }}>
                  <b>{client.name}</b>
                  <div className="muted">
                    {client.cardNumber} · {client.tierName} · {fmtPts(client.points)} · {fmtMult(client.multiplier)}
                  </div>
                </div>
                <button type="button" className="btn btn-sm" onClick={() => setClient(null)}>
                  <Icon name="x" size={14} />
                </button>
              </div>
            ) : (
              <ClientSearch onSelect={setClient} />
            )}
          </SectionCard>

          {/* Lignes de facture */}
          <SectionCard
            title="Lignes de facture"
            icon="invoice"
            actions={
              <Pill tone="info">{lines.length} article{lines.length > 1 ? "s" : ""}</Pill>
            }
          >
            {/* Formulaire d'ajout */}
            {!validated && (
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12, paddingBottom: 12, borderBottom: "1px solid var(--border-soft)" }}>
                <select className="input" value={newCategory} onChange={(e) => setNewCategory(e.target.value)} style={{ width: 170 }}>
                  {Object.entries(CATEGORIES).map(([code, { label }]) => (
                    <option key={code} value={code}>{label}</option>
                  ))}
                </select>
                <input className="input" placeholder="Libellé" value={newLabel} onChange={(e) => setNewLabel(e.target.value)} style={{ flex: 1, minWidth: 140 }} />
                <input className="input" type="number" min={1} placeholder="Qté" value={newQty} onChange={(e) => setNewQty(Math.max(1, parseInt(e.target.value, 10) || 1))} style={{ width: 60 }} />
                <input className="input" type="number" placeholder="Prix FCFA" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} style={{ width: 120 }} />
                <button type="button" className="btn btn-primary btn-sm" onClick={addLine}>
                  <Icon name="plus" size={14} /> Ajouter
                </button>
              </div>
            )}

            {/* Tableau des lignes */}
            {lines.length === 0 ? (
              <div style={{ textAlign: "center", padding: 24, color: "var(--text-3)" }}>
                <Icon name="cart" size={24} /><br />Aucune ligne — ajoutez des articles
              </div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table className="tbl" style={{ width: "100%" }}>
                  <thead>
                    <tr>
                      <th>Catégorie</th>
                      <th>Article</th>
                      <th style={{ textAlign: "right" }}>Qté</th>
                      <th style={{ textAlign: "right" }}>P.U.</th>
                      <th style={{ textAlign: "right" }}>Sous-total</th>
                      <th style={{ textAlign: "center" }}>Points</th>
                      {!validated && <th></th>}
                    </tr>
                  </thead>
                  <tbody>
                    {lines.map((l) => {
                      const sub = l.unitPriceXof * l.qty;
                      return (
                        <tr key={l.id} style={l.excluded ? { opacity: 0.55 } : undefined}>
                          <td>{CATEGORIES[l.category]?.label ?? l.category}</td>
                          <td>{l.label}</td>
                          <td style={{ textAlign: "right" }}>{l.qty}</td>
                          <td style={{ textAlign: "right" }}>{F(l.unitPriceXof)}</td>
                          <td style={{ textAlign: "right" }}>{F(sub)}</td>
                          <td style={{ textAlign: "center" }}>
                            {l.excluded ? (
                              <span className="pill pill-neutral" title={l.excludeReason ?? ""} style={{ fontSize: 11 }}>
                                <Icon name="x" size={10} /> exclu
                              </span>
                            ) : (
                              <span className="pill pill-good" style={{ fontSize: 11 }}>
                                <Icon name="check" size={10} /> éligible
                              </span>
                            )}
                          </td>
                          {!validated && (
                            <td>
                              <button type="button" className="btn btn-sm" onClick={() => removeLine(l.id)}>
                                <Icon name="trash" size={13} />
                              </button>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr style={{ fontWeight: 700 }}>
                      <td colSpan={4}>TOTAL TTC</td>
                      <td style={{ textAlign: "right", fontSize: 16 }}>{F(totalTTC)}</td>
                      <td colSpan={validated ? 1 : 2}></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </SectionCard>

          {/* Paiement */}
          <SectionCard title="Paiement" icon="wallet">
            {!validated && (
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12, paddingBottom: 12, borderBottom: "1px solid var(--border-soft)" }}>
                <select className="input" value={payMode} onChange={(e) => setPayMode(e.target.value as PaymentMode)} style={{ width: 170 }}>
                  {Object.entries(PAYMENT_LABELS).map(([code, label]) => (
                    <option key={code} value={code}>{label}</option>
                  ))}
                </select>
                <input className="input" type="number" placeholder="Montant FCFA" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} style={{ width: 140 }} />
                <button type="button" className="btn btn-sm" onClick={() => { setPayAmount(String(Math.max(0, remaining))); }}>
                  Solde restant
                </button>
                <button type="button" className="btn btn-primary btn-sm" onClick={addPayment}>
                  <Icon name="plus" size={14} /> Ajouter
                </button>
              </div>
            )}
            {payments.length === 0 ? (
              <div style={{ textAlign: "center", padding: 16, color: "var(--text-3)" }}>Aucun paiement ajouté</div>
            ) : (
              <div>
                {payments.map((p, i) => (
                  <div key={i} className="dsh-row" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span>{PAYMENT_LABELS[p.mode]}</span>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <b>{F(p.amountXof)}</b>
                      {!validated && (
                        <button type="button" className="btn btn-sm" onClick={() => removePayment(i)}>
                          <Icon name="x" size={13} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                <div style={{ borderTop: "1px solid var(--border)", marginTop: 8, paddingTop: 8, display: "flex", justifyContent: "space-between" }}>
                  <span>Total payé</span>
                  <b>{F(totalPaid)}</b>
                </div>
                {remaining > 0 && (
                  <div style={{ display: "flex", justifyContent: "space-between", color: "var(--critical)" }}>
                    <span>Reste à régler</span>
                    <b>{F(remaining)}</b>
                  </div>
                )}
                {remaining < 0 && (
                  <div style={{ display: "flex", justifyContent: "space-between", color: "var(--warning)" }}>
                    <span>À rendre</span>
                    <b>{F(Math.abs(remaining))}</b>
                  </div>
                )}
              </div>
            )}
          </SectionCard>
        </div>

        {/* Colonne droite : résumé fidélité */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16, position: "sticky", top: 80 }}>
          {/* Points en temps réel */}
          <SectionCard title="Calcul de points" icon="sparkles">
            {client ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span className="muted">Montant éligible</span>
                  <b>{F(calc.eligibleXof)}</b>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span className="muted">Points de base ({F(CFG.trancheXof)} = 1 pt)</span>
                  <span>{N(calc.basePoints)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span className="muted">Multiplicateur palier ({client.tierName})</span>
                  <span>{fmtMult(calc.tierMultiplier)}</span>
                </div>
                {calc.eventMultiplier > 1 && (
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span className="muted">Multiplicateur événement</span>
                    <span>{fmtMult(calc.eventMultiplier)}</span>
                  </div>
                )}
                <div style={{ borderTop: "2px solid var(--accent)", marginTop: 4, paddingTop: 8, display: "flex", justifyContent: "space-between", fontSize: 18, fontWeight: 800, color: "var(--accent)" }}>
                  <span>Points gagnés</span>
                  <span>{fmtPts(calc.points)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", color: "var(--text-3)" }}>
                  <span>Valeur</span>
                  <span>{F(calc.valueXof)}</span>
                </div>
                {calc.carryXof > 0 && (
                  <div style={{ display: "flex", justifyContent: "space-between", color: "var(--text-3)", fontSize: 12 }}>
                    <span>Reste non converti</span>
                    <span>{F(calc.carryXof)}</span>
                  </div>
                )}
                <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 4 }}>
                  <Icon name="clock" size={11} /> Crédit différé {CFG.delaiCreditH} h après confirmation de livraison
                </div>
              </div>
            ) : (
              <div style={{ textAlign: "center", padding: 16, color: "var(--text-3)" }}>
                <Icon name="user" size={20} /><br />
                Sélectionnez un client pour calculer les points
              </div>
            )}
          </SectionCard>

          {/* Événements multiplicateurs */}
          <SectionCard title="Événements en cours" icon="flag">
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              {EVENTS.map((e) => {
                const active = selectedEvents.includes(e.code);
                return (
                  <label key={e.code} className={`chk lmih-chk-btn${active ? " ok" : ""}`} style={{ cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={() => toggleEvent(e.code)}
                      disabled={validated}
                      style={{ display: "none" }}
                    />
                    <span className="ic"><Icon name={active ? "check" : "flag"} size={13} /></span>
                    <div>
                      {e.label}
                      <small>{fmtMult(e.multiplier)}</small>
                    </div>
                  </label>
                );
              })}
            </div>
          </SectionCard>

          {/* Actions */}
          {!validated && (
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" className="btn" style={{ flex: 1 }} onClick={reset}>
                <Icon name="trash" size={14} /> Annuler
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 2 }}
                onClick={validateInvoice}
                disabled={lines.length === 0}
              >
                <Icon name="check" size={14} /> Valider la facture
              </button>
            </div>
          )}

          {validated && (
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" className="btn" style={{ flex: 1 }} onClick={() => setShowTicket(true)}>
                <Icon name="file" size={14} /> Ticket
              </button>
              <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={reset}>
                <Icon name="plus" size={14} /> Nouveau
              </button>
            </div>
          )}
        </div>
      </div>

      {showTicket && (
        <TicketPreview
          lines={lines}
          payments={payments}
          calc={calc}
          client={client}
          pv={pv}
          events={selectedEvents}
          onClose={() => setShowTicket(false)}
        />
      )}
    </>
  );
}
