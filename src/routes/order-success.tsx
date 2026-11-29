import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Header } from "@/components/layout/Header";

export const Route = createFileRoute("/order-success")({
  component: OrderSuccessPage,
});

export function OrderSuccessPage() {
  const [currentStep, setCurrentStep] = useState<number>(3); // 1: Payé, 2: Préparé, 3: En livraison, 4: Livré
  const [deliveryConfirmed, setDeliveryConfirmed] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);

  const orderNumber = "CMD-2026-1042";
  const smsOtpCode = "4921";
  const pendingPoints = 170;

  const handleSimulateDelivery = () => {
    setCurrentStep(4);
    setDeliveryConfirmed(true);
    setShowCelebration(true);
  };

  return (
    <>
      <Header />

      <main id="order-success" className="page on" style={{ paddingBottom: 60 }}>
        {/* Hero Section */}
        <section className="hero">
          <div className="container hero-in">
            <div>
              <span className="hero-eyebrow">
                {deliveryConfirmed ? "🎉 Colis remis en main propre" : "✅ Commande confirmée & Paiement Wave validé"}
              </span>
              <h1>
                Merci pour votre commande <em>chez LO Multimédia</em>
              </h1>
              <p className="sous">
                Commande <b>#{orderNumber}</b> enregistrée avec succès. Suivez en temps réel l'acheminement de votre colis et retrouvez ci-dessous votre code secret de remise.
              </p>
              <div className="hero-btns">
                <Link to="/fidelite" className="btn btn-r">
                  ✨ Voir mon espace fidélité LO+
                </Link>
                <Link to="/shop" className="btn btn-o">
                  🛒 Continuer mes achats
                </Link>
              </div>
            </div>
            <div className="hero-diapo" id="heroDiapo">
              <div className="hd-piste">
                <figure className="hd-vue on">
                  <div className="success-icon">{deliveryConfirmed ? "🎁" : "🚚"}</div>
                  <figcaption>
                    <b>{deliveryConfirmed ? "Colis livré !" : "En cours de livraison"}</b>
                    <small>
                      {deliveryConfirmed
                        ? `+${pendingPoints} points LO+ programmés sous 24 h`
                        : "Livreur en route vers Dakar Plateau"}
                    </small>
                  </figcaption>
                </figure>
              </div>
            </div>
          </div>
        </section>

        {/* Section Suivi en direct & Code SMS */}
        <section style={{ padding: "40px 0", background: "#f8fafc" }}>
          <div className="container">
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(min(320px, 100%), 1fr))",
                gap: 24,
                alignItems: "start",
              }}
            >
              {/* Colonne gauche : Timeline interactive de livraison */}
              <div
                style={{
                  background: "#fff",
                  borderRadius: 16,
                  padding: 24,
                  boxShadow: "0 4px 20px rgba(0, 0, 0, 0.06)",
                  border: "1px solid #e2e8f0",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
                  <h2 style={{ fontSize: 18, fontWeight: 800, margin: 0, color: "#1e293b" }}>
                    📍 Suivi de livraison en direct
                  </h2>
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      padding: "4px 10px",
                      borderRadius: 20,
                      background: deliveryConfirmed ? "#dcfce7" : "#e0f2fe",
                      color: deliveryConfirmed ? "#15803d" : "#0369a1",
                    }}
                  >
                    {deliveryConfirmed ? "LIVRÉ" : "EN ROUTE"}
                  </span>
                </div>

                {/* Stepper Timeline */}
                <div style={{ display: "flex", flexDirection: "column", gap: 20, position: "relative" }}>
                  {/* Step 1 */}
                  <div style={{ display: "flex", gap: 14 }}>
                    <div
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: "50%",
                        background: "#16a34a",
                        color: "#fff",
                        display: "grid",
                        placeItems: "center",
                        fontWeight: 800,
                        fontSize: 14,
                        flexShrink: 0,
                      }}
                    >
                      ✓
                    </div>
                    <div>
                      <b style={{ fontSize: 14, color: "#1e293b" }}>Paiement Wave validé</b>
                      <div style={{ fontSize: 12, color: "#64748b" }}>25 Septembre 2026 à 11:42 · Réf WAV-SN-9823412</div>
                    </div>
                  </div>

                  {/* Step 2 */}
                  <div style={{ display: "flex", gap: 14 }}>
                    <div
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: "50%",
                        background: "#16a34a",
                        color: "#fff",
                        display: "grid",
                        placeItems: "center",
                        fontWeight: 800,
                        fontSize: 14,
                        flexShrink: 0,
                      }}
                    >
                      ✓
                    </div>
                    <div>
                      <b style={{ fontSize: 14, color: "#1e293b" }}>Colis préparé & inspecté</b>
                      <div style={{ fontSize: 12, color: "#64748b" }}>Entrepôt Showroom Dakar Plateau · Scellé de sécurité LO+</div>
                    </div>
                  </div>

                  {/* Step 3 */}
                  <div style={{ display: "flex", gap: 14 }}>
                    <div
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: "50%",
                        background: currentStep >= 3 ? (deliveryConfirmed ? "#16a34a" : "#0284c7") : "#cbd5e1",
                        color: "#fff",
                        display: "grid",
                        placeItems: "center",
                        fontWeight: 800,
                        fontSize: 14,
                        flexShrink: 0,
                        boxShadow: !deliveryConfirmed ? "0 0 0 4px rgba(2, 132, 199, 0.2)" : undefined,
                      }}
                    >
                      {deliveryConfirmed ? "✓" : "🚚"}
                    </div>
                    <div>
                      <b style={{ fontSize: 14, color: "#1e293b" }}>Pris en charge par le coursier</b>
                      <div style={{ fontSize: 12, color: "#64748b" }}>Express Dakar Courrier (M. Sène) · +221 77 450 12 34</div>
                      {!deliveryConfirmed && (
                        <div style={{ fontSize: 12, color: "#0284c7", fontWeight: 600, marginTop: 2 }}>
                          En approche de votre adresse : Rue Félix Faure, Dakar Plateau
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Step 4 */}
                  <div style={{ display: "flex", gap: 14 }}>
                    <div
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: "50%",
                        background: deliveryConfirmed ? "#16a34a" : "#e2e8f0",
                        color: deliveryConfirmed ? "#fff" : "#94a3b8",
                        display: "grid",
                        placeItems: "center",
                        fontWeight: 800,
                        fontSize: 14,
                        flexShrink: 0,
                      }}
                    >
                      {deliveryConfirmed ? "✓" : "4"}
                    </div>
                    <div>
                      <b style={{ fontSize: 14, color: deliveryConfirmed ? "#16a34a" : "#94a3b8" }}>
                        Remise en main propre contre code SMS
                      </b>
                      <div style={{ fontSize: 12, color: "#64748b" }}>
                        {deliveryConfirmed
                          ? "Remise confirmée ! Les +170 pts LO+ sont programmés pour être crédités dans 24h."
                          : "Fournissez votre code SMS de 4 chiffres au livreur."}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bouton de test pour la soutenance / démo */}
                {!deliveryConfirmed && (
                  <div style={{ marginTop: 24, paddingTop: 16, borderTop: "1px dashed #cbd5e1" }}>
                    <button
                      type="button"
                      onClick={handleSimulateDelivery}
                      style={{
                        width: "100%",
                        padding: "10px 16px",
                        background: "#0284c7",
                        color: "#fff",
                        border: "none",
                        borderRadius: 8,
                        fontWeight: 700,
                        fontSize: 13,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 8,
                      }}
                    >
                      ⚡ Simuler la remise par le livreur (Démo)
                    </button>
                    <div style={{ textAlign: "center", fontSize: 11, color: "#94a3b8", marginTop: 4 }}>
                      Permet d'observer en direct le basculement vers le crédit différé 24h
                    </div>
                  </div>
                )}
              </div>

              {/* Colonne droite : Encart sécurisé Code SMS de remise */}
              <div
                style={{
                  background: "linear-gradient(145deg, #1e293b, #0f172a)",
                  borderRadius: 16,
                  padding: 24,
                  color: "#fff",
                  boxShadow: "0 10px 30px rgba(0, 0, 0, 0.15)",
                  border: "2px solid #38bdf8",
                  position: "relative",
                  overflow: "hidden",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
                  <span style={{ fontSize: 22 }}>🔐</span>
                  <div>
                    <h3 style={{ fontSize: 16, fontWeight: 800, margin: 0, color: "#38bdf8" }}>
                      Code de sécurité de remise (SMS)
                    </h3>
                    <div style={{ fontSize: 11, color: "#94a3b8" }}>Transmis par SMS sur votre mobile</div>
                  </div>
                </div>

                <div
                  style={{
                    background: "rgba(255, 255, 255, 0.08)",
                    borderRadius: 12,
                    padding: "16px 20px",
                    textAlign: "center",
                    margin: "16px 0",
                    border: "1px dashed rgba(56, 189, 248, 0.4)",
                  }}
                >
                  <div style={{ fontSize: 11, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "1px" }}>
                    Votre code secret de confirmation
                  </div>
                  <div
                    style={{
                      fontSize: 38,
                      fontWeight: 900,
                      letterSpacing: "8px",
                      color: "#38bdf8",
                      fontFamily: "monospace",
                      margin: "8px 0",
                    }}
                  >
                    {smsOtpCode}
                  </div>
                  <div style={{ fontSize: 11, color: "#cbd5e1" }}>
                    Communiquez ce code à 4 chiffres au livreur à son arrivée
                  </div>
                </div>

                <div style={{ fontSize: 12, lineHeight: 1.5, color: "#e2e8f0" }}>
                  <b style={{ color: "#facc15" }}>💡 Pourquoi ce code est essentiel ?</b>
                  <p style={{ margin: "4px 0 10px", color: "#cbd5e1" }}>
                    Il garantit la remise en main propre sécurisée et évite toute contestation. Dès validation par le livreur, vos <b>+{pendingPoints} points fidélité LO+</b> sont mis en réserve et crédités sous 24h.
                  </p>
                </div>

                <div
                  style={{
                    background: "rgba(14, 165, 233, 0.15)",
                    borderRadius: 8,
                    padding: 10,
                    fontSize: 11,
                    color: "#7dd3fc",
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                  }}
                >
                  <span>🛡️</span>
                  <span>Protection anti-fraude LO+ conforme aux normes LMIH</span>
                </div>
              </div>
            </div>

            {/* Notification de célébration après simulation */}
            {showCelebration && (
              <div
                style={{
                  marginTop: 24,
                  padding: 20,
                  background: "#f0fdf4",
                  borderRadius: 12,
                  border: "2px solid #86efac",
                  display: "flex",
                  alignItems: "center",
                  gap: 16,
                }}
              >
                <div style={{ fontSize: 32 }}>🎉</div>
                <div style={{ flex: 1 }}>
                  <b style={{ fontSize: 16, color: "#166534" }}>Remise effectuée et code validé avec succès !</b>
                  <p style={{ margin: "2px 0 0", fontSize: 13, color: "#15803d" }}>
                    Le livreur a saisi le code <code>4921</code> sur son terminal. Votre commande <b>#{orderNumber}</b> est clôturée. Vos <b>+{pendingPoints} points de fidélité LO+</b> ont été programmés pour être crédités dans 24 heures (crédit différé).
                  </p>
                </div>
                <Link
                  to="/admin/lo-plus/livraisons"
                  style={{
                    padding: "8px 16px",
                    background: "#16a34a",
                    color: "#fff",
                    borderRadius: 8,
                    fontSize: 12,
                    fontWeight: 700,
                    textDecoration: "none",
                    whiteSpace: "nowrap",
                  }}
                >
                  Voir dans le Back-Office LO+ →
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* Confiance */}
        <div className="confiance">
          <div className="container">
            <div className="conf">
              <span className="ic">📧</span>
              <span>
                <b>Email de confirmation</b>
                <small>Envoyé à votre adresse email</small>
              </span>
            </div>
            <div className="conf">
              <span className="ic">📦</span>
              <span>
                <b>Préparation rapide</b>
                <small>Expédition sous 24-48h</small>
              </span>
            </div>
            <div className="conf">
              <span className="ic">🚚</span>
              <span>
                <b>Livraison Sénégal</b>
                <small>Dakar en 24 h · Régions 48-72 h</small>
              </span>
            </div>
            <div className="conf">
              <span className="ic">📞</span>
              <span>
                <b>Support client</b>
                <small>WhatsApp : +221 77 662 11 11</small>
              </span>
            </div>
            <div className="conf">
              <span className="ic">🔄</span>
              <span>
                <b>Retour 7 jours</b>
                <small>Droit de rétractation garanti</small>
              </span>
            </div>
          </div>
        </div>

        {/* Section aide & contact */}
        <section>
          <div className="container">
            <div className="sec-tete">
              <div>
                <h2>Besoin d'aide ?</h2>
                <p>Notre équipe est disponible pour vous accompagner</p>
              </div>
            </div>

            <div className="duo-promo">
              <div className="dp-carte">
                <div className="dp-txt">
                  <div className="dp-badge">WhatsApp</div>
                  <h3>Contactez-nous</h3>
                  <p>Une question sur votre commande ? Notre équipe vous répond en quelques minutes.</p>
                  <a
                    href="https://wa.me/221766211111"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-r"
                  >
                    💬 Discuter sur WhatsApp
                  </a>
                </div>
              </div>
              <div className="dp-carte dp-cadeau">
                <div className="dp-txt">
                  <div className="dp-badge">Showroom</div>
                  <h3>Retrait en magasin</h3>
                  <p>Venez récupérer votre commande dans l'un de nos showrooms à Dakar.</p>
                  <Link to="/" className="btn btn-r">
                    📍 Voir les adresses
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
