import { useState, useEffect } from "react";

import { Banner, Icon, Pill, ViewHead } from "../components/ui";
import { F, fmtPts } from "../format";
import { useLoPlusClients, useLoPlusProfile } from "../hooks";

interface MockClientMobile {
  id: string;
  name: string;
  phone: string;
  cardNumber: string;
  tierCode: "BLEU" | "SILVER" | "GOLD" | "PLATINUM";
  tierName: string;
  color: string;
  gradient: string;
  points: number;
  pointsValueXof: number;
  progressToNext: number;
  nextTierName: string;
  ptsNeeded: number;
}

const PRESET_CLIENTS: MockClientMobile[] = [
  {
    id: "cus-001",
    name: "Amadou Diallo",
    phone: "+221 77 450 12 34",
    cardNumber: "LO-SLV-8491-02",
    tierCode: "SILVER",
    tierName: "Silver",
    color: "#475569",
    gradient: "linear-gradient(135deg, #334155, #64748b)",
    points: 1250,
    pointsValueXof: 125000,
    progressToNext: 65,
    nextTierName: "Gold",
    ptsNeeded: 750,
  },
  {
    id: "cus-002",
    name: "Fatou Ndiaye",
    phone: "+221 78 331 45 67",
    cardNumber: "LO-GLD-2910-44",
    tierCode: "GOLD",
    tierName: "Gold",
    color: "#d97706",
    gradient: "linear-gradient(135deg, #b45309, #f59e0b)",
    points: 4800,
    pointsValueXof: 480000,
    progressToNext: 80,
    nextTierName: "Platinum",
    ptsNeeded: 1200,
  },
  {
    id: "cus-003",
    name: "Pape Mbaye",
    phone: "+221 70 890 22 11",
    cardNumber: "LO-BLU-1029-78",
    tierCode: "BLEU",
    tierName: "Bleu",
    color: "#2563eb",
    gradient: "linear-gradient(135deg, #1d4ed8, #3b82f6)",
    points: 340,
    pointsValueXof: 34000,
    progressToNext: 40,
    nextTierName: "Silver",
    ptsNeeded: 660,
  },
];

const REWARDS = [
  { id: "R1", title: "Bon d'achat 10 000 FCFA", cost: 100, icon: "ticket", tag: "Populaire" },
  { id: "R2", title: "Câble HDMI 2.1 Ultra High Speed", cost: 80, icon: "package", tag: "High-tech" },
  { id: "R3", title: "Casque Bluetooth Sans Fil", cost: 350, icon: "sparkles", tag: "Son" },
  { id: "R4", title: "Bon d'achat 50 000 FCFA", cost: 500, icon: "gift", tag: "Privilège" },
];

export function MobileSimPage() {
  const [selectedClientIndex, setSelectedClientIndex] = useState(0);
  const [mobileTab, setMobileTab] = useState<"card" | "shop" | "history" | "ussd">("card");
  const [qrCountdown, setQrCountdown] = useState(58);
  const [ussdInput, setUssdInput] = useState("#144*25#");
  const [ussdOutput, setUssdOutput] = useState<string | null>(null);

  const client = PRESET_CLIENTS[selectedClientIndex] ?? PRESET_CLIENTS[0]!;

  // Dynamic QR Code countdown timer
  useEffect(() => {
    const timer = setInterval(() => {
      setQrCountdown((prev) => (prev <= 1 ? 60 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleDialUssd = () => {
    if (ussdInput.trim() === "#144*25#") {
      setUssdOutput(`LO+ Fidélité\nClient : ${client.name}\nPalier : ${client.tierName}\nSolde : ${client.points} pts (${F(client.pointsValueXof)})\n1. Voir avantages\n2. Quitter`);
    } else {
      setUssdOutput(`Code USSD non reconnu.\nTapez #144*25# pour consulter votre solde LO+.`);
    }
  };

  return (
    <>
      <ViewHead
        title="Simulation de l'application mobile client"
        sub="Démonstration interactive de l'expérience client smartphone et USSD (CDC §4 - app mobile)"
      />

      <div style={{ display: "grid", gridTemplateColumns: "380px 1fr", gap: 24, alignItems: "start" }}>
        {/* Smartphone Shell */}
        <div style={{ display: "flex", justifyContent: "center" }}>
          <div
            style={{
              width: 340,
              height: 680,
              background: "#090d16",
              borderRadius: 44,
              border: "10px solid #1e293b",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.4), inset 0 0 2px 2px rgba(255, 255, 255, 0.1)",
              position: "relative",
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
              color: "#fff",
              fontFamily: "system-ui, -apple-system, sans-serif",
            }}
          >
            {/* Notch / Dynamic Island */}
            <div
              style={{
                position: "absolute",
                top: 8,
                left: "50%",
                transform: "translateX(-50%)",
                width: 100,
                height: 22,
                background: "#000",
                borderRadius: 20,
                zIndex: 30,
              }}
            />

            {/* Status Bar */}
            <div
              style={{
                height: 40,
                padding: "8px 20px 0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                fontSize: 12,
                fontWeight: 600,
                zIndex: 20,
              }}
            >
              <span>12:25</span>
              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                <span style={{ fontSize: 10 }}>5G</span>
                <span>100%</span>
              </div>
            </div>

            {/* Phone App Content */}
            <div
              style={{
                flex: 1,
                overflowY: "auto",
                padding: "12px 16px 70px",
                display: "flex",
                flexDirection: "column",
                gap: 14,
              }}
            >
              {/* Header Client Info */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div style={{ fontSize: 11, color: "#94a3b8" }}>Bonjour,</div>
                  <div style={{ fontSize: 16, fontWeight: 700 }}>{client.name}</div>
                </div>
                <div
                  style={{
                    padding: "3px 8px",
                    borderRadius: 12,
                    fontSize: 11,
                    fontWeight: 800,
                    background: client.color,
                    color: "#fff",
                  }}
                >
                  {client.tierName.toUpperCase()}
                </div>
              </div>

              {/* Tab 1: Card View */}
              {mobileTab === "card" && (
                <>
                  {/* Virtual Loyalty Card */}
                  <div
                    style={{
                      background: client.gradient,
                      borderRadius: 18,
                      padding: 18,
                      boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.3)",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      minHeight: 180,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                      <div>
                        <div style={{ fontSize: 18, fontWeight: 900, letterSpacing: "1px" }}>LO+ FIDÉLITÉ</div>
                        <div style={{ fontSize: 10, opacity: 0.8 }}>LO Multimédia Sénégal</div>
                      </div>
                      <Icon name="crown" size={24} />
                    </div>

                    <div style={{ margin: "16px 0 8px" }}>
                      <div style={{ fontSize: 11, opacity: 0.85 }}>Solde disponible :</div>
                      <div style={{ fontSize: 26, fontWeight: 900 }}>{fmtPts(client.points)}</div>
                      <div style={{ fontSize: 12, opacity: 0.9 }}>Valeur : {F(client.pointsValueXof)}</div>
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
                      <div style={{ fontFamily: "monospace", fontSize: 11, letterSpacing: "1px" }}>
                        {client.cardNumber}
                      </div>
                      <div style={{ fontSize: 10, opacity: 0.8 }}>Membre VIP</div>
                    </div>
                  </div>

                  {/* Dynamic QR Code Block */}
                  <div
                    style={{
                      background: "#1e293b",
                      borderRadius: 16,
                      padding: 16,
                      textAlign: "center",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    <div style={{ fontSize: 12, fontWeight: 600 }}>Présentez ce QR Code en caisse</div>

                    {/* QR graphic mockup */}
                    <div
                      style={{
                        width: 140,
                        height: 140,
                        background: "#fff",
                        borderRadius: 12,
                        padding: 10,
                        display: "grid",
                        gridTemplateColumns: "repeat(6, 1fr)",
                        gap: 3,
                      }}
                    >
                      {Array.from({ length: 36 }).map((_, i) => (
                        <div
                          key={i}
                          style={{
                            background:
                              i % 2 === 0 || i % 5 === 0 || i < 8 || i > 28
                                ? "#000"
                                : "#fff",
                            borderRadius: 2,
                          }}
                        />
                      ))}
                    </div>

                    <div style={{ fontSize: 11, color: "#94a3b8", display: "flex", alignItems: "center", gap: 4 }}>
                      <Icon name="refresh" size={11} /> Renouvellement automatique dans <b>{qrCountdown}s</b>
                    </div>
                    <div style={{ fontSize: 10, color: "#64748b" }}>
                      Code sécurisé anti-capture d'écran
                    </div>
                  </div>

                  {/* Tier progression */}
                  <div style={{ background: "#1e293b", borderRadius: 14, padding: 12 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginBottom: 6 }}>
                      <span>Progression vers <b>{client.nextTierName}</b></span>
                      <span>{client.progressToNext}%</span>
                    </div>
                    <div style={{ height: 6, background: "#334155", borderRadius: 3, overflow: "hidden" }}>
                      <div style={{ width: `${client.progressToNext}%`, height: "100%", background: "#f59e0b" }} />
                    </div>
                    <div style={{ fontSize: 10, color: "#94a3b8", marginTop: 4 }}>
                      Plus que {client.ptsNeeded} points pour débloquer le palier {client.nextTierName} !
                    </div>
                  </div>
                </>
              )}

              {/* Tab 2: Shop View */}
              {mobileTab === "shop" && (
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 10 }}>Boutique de récompenses</div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {REWARDS.map((r) => {
                      const canAfford = client.points >= r.cost;
                      return (
                        <div
                          key={r.id}
                          style={{
                            background: "#1e293b",
                            borderRadius: 12,
                            padding: 12,
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                          }}
                        >
                          <div>
                            <div style={{ fontSize: 12, fontWeight: 700 }}>{r.title}</div>
                            <div style={{ fontSize: 11, color: "#f59e0b", fontWeight: 800 }}>
                              {r.cost} points
                            </div>
                          </div>
                          <button
                            type="button"
                            style={{
                              border: "none",
                              padding: "6px 12px",
                              borderRadius: 8,
                              fontSize: 11,
                              fontWeight: 700,
                              background: canAfford ? "#2563eb" : "#475569",
                              color: "#fff",
                              cursor: canAfford ? "pointer" : "not-allowed",
                            }}
                            onClick={() => {
                              if (canAfford) alert(`Échange réussi : vous avez débloqué ${r.title} !`);
                            }}
                          >
                            Échanger
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Tab 3: History View */}
              {mobileTab === "history" && (
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 10 }}>Historique des points</div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    <div style={{ background: "#1e293b", borderRadius: 10, padding: 10, display: "flex", justifyContent: "space-between" }}>
                      <div>
                        <div style={{ fontSize: 12, fontWeight: 600 }}>Achat Showroom Plateau</div>
                        <div style={{ fontSize: 10, color: "#94a3b8" }}>Hier à 14:30</div>
                      </div>
                      <div style={{ color: "#22c55e", fontWeight: 800, fontSize: 13 }}>+170 pts</div>
                    </div>
                    <div style={{ background: "#1e293b", borderRadius: 10, padding: 10, display: "flex", justifyContent: "space-between" }}>
                      <div>
                        <div style={{ fontSize: 12, fontWeight: 600 }}>Échange bon d'achat</div>
                        <div style={{ fontSize: 10, color: "#94a3b8" }}>18 Sept 2026</div>
                      </div>
                      <div style={{ color: "#ef4444", fontWeight: 800, fontSize: 13 }}>-100 pts</div>
                    </div>
                    <div style={{ background: "#1e293b", borderRadius: 10, padding: 10, display: "flex", justifyContent: "space-between" }}>
                      <div>
                        <div style={{ fontSize: 12, fontWeight: 600 }}>Bonus Anniversaire</div>
                        <div style={{ fontSize: 10, color: "#94a3b8" }}>04 Sept 2026</div>
                      </div>
                      <div style={{ color: "#f59e0b", fontWeight: 800, fontSize: 13 }}>+200 pts</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 4: USSD View */}
              {mobileTab === "ussd" && (
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 6 }}>Canal USSD (#144*25#)</div>
                  <div style={{ fontSize: 11, color: "#94a3b8", marginBottom: 12 }}>
                    Pour les clients sans smartphone ou sans connexion Internet
                  </div>

                  <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
                    <input
                      style={{
                        flex: 1,
                        background: "#1e293b",
                        border: "1px solid #334155",
                        borderRadius: 8,
                        color: "#fff",
                        padding: "8px 12px",
                        fontSize: 14,
                        fontFamily: "monospace",
                      }}
                      value={ussdInput}
                      onChange={(e) => setUssdInput(e.target.value)}
                    />
                    <button
                      type="button"
                      style={{
                        background: "#22c55e",
                        border: "none",
                        color: "#fff",
                        borderRadius: 8,
                        padding: "0 14px",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                      onClick={handleDialUssd}
                    >
                      Composer
                    </button>
                  </div>

                  {ussdOutput && (
                    <div
                      style={{
                        background: "#020617",
                        border: "1px solid #22c55e",
                        borderRadius: 10,
                        padding: 12,
                        fontFamily: "monospace",
                        fontSize: 11,
                        lineHeight: 1.5,
                        whiteSpace: "pre-wrap",
                        color: "#4ade80",
                      }}
                    >
                      {ussdOutput}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Bottom Nav Bar */}
            <div
              style={{
                position: "absolute",
                bottom: 0,
                left: 0,
                right: 0,
                height: 60,
                background: "#0f172a",
                borderTop: "1px solid #1e293b",
                display: "flex",
                justifyContent: "space-around",
                alignItems: "center",
                paddingBottom: 6,
              }}
            >
              <button
                type="button"
                style={{
                  background: "none",
                  border: "none",
                  color: mobileTab === "card" ? "#38bdf8" : "#64748b",
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  fontSize: 10,
                  gap: 3,
                }}
                onClick={() => setMobileTab("card")}
              >
                <Icon name="card" size={18} />
                <span>Carte</span>
              </button>

              <button
                type="button"
                style={{
                  background: "none",
                  border: "none",
                  color: mobileTab === "shop" ? "#38bdf8" : "#64748b",
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  fontSize: 10,
                  gap: 3,
                }}
                onClick={() => setMobileTab("shop")}
              >
                <Icon name="gift" size={18} />
                <span>Boutique</span>
              </button>

              <button
                type="button"
                style={{
                  background: "none",
                  border: "none",
                  color: mobileTab === "history" ? "#38bdf8" : "#64748b",
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  fontSize: 10,
                  gap: 3,
                }}
                onClick={() => setMobileTab("history")}
              >
                <Icon name="history" size={18} />
                <span>Activité</span>
              </button>

              <button
                type="button"
                style={{
                  background: "none",
                  border: "none",
                  color: mobileTab === "ussd" ? "#38bdf8" : "#64748b",
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  fontSize: 10,
                  gap: 3,
                }}
                onClick={() => setMobileTab("ussd")}
              >
                <Icon name="phone" size={18} />
                <span>USSD</span>
              </button>
            </div>
          </div>
        </div>

        {/* Panneau de contrôle et explications */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="card">
            <div className="card-head" style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Icon name="user" size={17} />
              <b>Changer de client pour tester la simulation</b>
            </div>
            <div className="card-body">
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {PRESET_CLIENTS.map((c, idx) => {
                  const active = idx === selectedClientIndex;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      className={`chk lmih-chk-btn${active ? " ok" : ""}`}
                      onClick={() => setSelectedClientIndex(idx)}
                      style={{ cursor: "pointer", width: "100%", textAlign: "left" }}
                    >
                      <span className="ic">
                        <Icon name={active ? "check" : "user"} size={13} />
                      </span>
                      <div>
                        <b>{c.name}</b> <span className="muted">· {c.tierName}</span>
                        <div style={{ fontSize: 11, color: "var(--text-3)" }}>
                          {c.cardNumber} · {fmtPts(c.points)} ({F(c.pointsValueXof)})
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-head" style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Icon name="shield" size={17} />
              <b>Mécanismes d'anti-fraude présentés (CDC §4 & §5)</b>
            </div>
            <div className="card-body" style={{ fontSize: 13, lineHeight: 1.6, display: "flex", flexDirection: "column", gap: 10 }}>
              <div>
                <b>1. QR Code dynamique (60 secondes) :</b>
                <p style={{ margin: "2px 0 0", color: "var(--text-2)" }}>
                  Le QR code généré sur l'application change toutes les minutes grâce à un jeton TOTP chiffré. Si un client tente de faire une capture d'écran pour la partager avec un tiers, celle-ci expirera avant utilisation en caisse.
                </p>
              </div>

              <div>
                <b>2. Double canal Smartphone + USSD :</b>
                <p style={{ margin: "2px 0 0", color: "var(--text-2)" }}>
                  Pour garantir l'inclusion numérique au Sénégal, les clients disposant d'un téléphone 2G / basique peuvent composer le <code>#144*25#</code> via Orange / Wave pour vérifier instantanément leur solde et leurs bons d'achat.
                </p>
              </div>

              <div>
                <b>3. Confirmation de livraison différée :</b>
                <p style={{ margin: "2px 0 0", color: "var(--text-2)" }}>
                  Les points acquis lors d'une commande avec livraison restent au statut "en réserve" jusqu'à ce que le livreur valide le code SMS remis par le client, puis sont confirmés 24h après.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
