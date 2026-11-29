import { useState, useMemo } from "react";

import { Banner, Icon, Kpi, Pill, ViewHead } from "../components/ui";
import { F, N } from "../format";
import { useLoPlusReports } from "../hooks";

export function RapportsPage() {
  const [simPointVal, setSimPointVal] = useState(100);
  const [simValidityMonths, setSimValidityMonths] = useState(12);

  const { data, isLoading, isError } = useLoPlusReports({
    valeurPoint: simPointVal,
    dureeValidite: simValidityMonths,
  });

  const kpis = data?.kpis;

  // Calcul du delta de simulation par rapport au standard (100 FCFA)
  const defaultPassif = (kpis?.pointsActifs ?? 345800) * 100;
  const currentPassif = kpis?.passifTotalXof ?? defaultPassif;
  const deltaPassif = currentPassif - defaultPassif;

  return (
    <>
      <ViewHead
        title="Rapports et passif financier"
        sub="Pilotage comptable, valorisation du passif de fidélité et simulation d'impact (CDC §4 - reporting)"
        actions={
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setSimPointVal(100);
                setSimValidityMonths(12);
              }}
            >
              <Icon name="refresh" size={13} /> Réinitialiser simulation
            </button>
            <button type="button" className="btn btn-sm btn-primary" onClick={() => window.print()}>
              <Icon name="print" size={13} /> Imprimer le rapport
            </button>
          </div>
        }
      />

      {/* KPIs principaux */}
      <div className="dsh-kpis" style={{ marginBottom: 16 }}>
        <Kpi
          label="Passif comptable LO+"
          value={kpis ? F(kpis.passifTotalXof) : "—"}
          icon="wallet"
          tone="bad"
          foot={`Provision pour engagements (${kpis?.valeurPointXof ?? 100} F/pt)`}
        />
        <Kpi
          label="Points actifs en circulation"
          value={kpis ? N(kpis.pointsActifs) : "—"}
          icon="sparkles"
          tone=""
          foot="Sur l'ensemble des adhérents"
        />
        <Kpi
          label="Taux de rédemption"
          value={kpis ? `${kpis.tauxRedemption} %` : "—"}
          icon="swap"
          tone="good"
          foot="Ratio conversion / émission"
        />
        <Kpi
          label="Points expirés (30j)"
          value={kpis ? N(kpis.pointsExpires30j) : "—"}
          icon="clock"
          tone=""
          foot={`Gain de prescription : ${kpis ? F(kpis.pointsExpires30j * (kpis.valeurPointXof ?? 100)) : "—"}`}
        />
      </div>

      {/* Simulateur d'impact sur le passif */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-head" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Icon name="scale" size={17} />
            <b>Simulateur de sensibilité financière (Paramètres du passif)</b>
          </div>
          <span style={{ fontSize: 12, color: "var(--text-3)" }}>
            Ajustez les curseurs pour modéliser l'impact bilanciel immédiat
          </span>
        </div>
        <div className="card-body">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 20 }}>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <label style={{ fontSize: 13, fontWeight: 600 }}>Valeur comptable d'un point :</label>
                <b style={{ color: "var(--accent)" }}>{simPointVal} FCFA</b>
              </div>
              <input
                type="range"
                min="50"
                max="200"
                step="10"
                value={simPointVal}
                onChange={(e) => setSimPointVal(parseInt(e.target.value, 10))}
                style={{ width: "100%" }}
              />
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "var(--text-3)" }}>
                <span>50 F (économique)</span>
                <span>100 F (actuel)</span>
                <span>200 F (généreux)</span>
              </div>
            </div>

            <div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <label style={{ fontSize: 13, fontWeight: 600 }}>Durée de validité des points :</label>
                <b style={{ color: "var(--accent)" }}>{simValidityMonths} mois</b>
              </div>
              <input
                type="range"
                min="6"
                max="24"
                step="3"
                value={simValidityMonths}
                onChange={(e) => setSimValidityMonths(parseInt(e.target.value, 10))}
                style={{ width: "100%" }}
              />
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "var(--text-3)" }}>
                <span>6 mois</span>
                <span>12 mois (actuel)</span>
                <span>24 mois</span>
              </div>
            </div>

            <div
              style={{
                background: "var(--bg-card)",
                padding: 12,
                borderRadius: 8,
                border: "1px solid var(--border)",
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
              }}
            >
              <div style={{ fontSize: 12, color: "var(--text-3)" }}>Impact net sur le passif :</div>
              <div style={{ fontSize: 18, fontWeight: 800, color: deltaPassif > 0 ? "var(--critical)" : deltaPassif < 0 ? "var(--good)" : "inherit" }}>
                {deltaPassif > 0 ? `+${F(deltaPassif)}` : deltaPassif < 0 ? `-${F(Math.abs(deltaPassif))}` : "0 FCFA"}
              </div>
              <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 2 }}>
                Nouveau passif projeté : <b>{F(currentPassif)}</b>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Grille 2 colonnes : Paliers et Boutiques */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 20 }}>
        {/* Ventilation par Palier */}
        <div className="card">
          <div className="card-head" style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Icon name="crown" size={17} />
            <b>Engagements par palier de fidélité</b>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            <table className="tbl" style={{ width: "100%", margin: 0 }}>
              <thead>
                <tr>
                  <th>Palier</th>
                  <th style={{ textAlign: "right" }}>Membres</th>
                  <th style={{ textAlign: "right" }}>Points</th>
                  <th style={{ textAlign: "right" }}>Passif FCFA</th>
                  <th style={{ textAlign: "right" }}>Panier moyen</th>
                </tr>
              </thead>
              <tbody>
                {data?.byTier.map((t) => (
                  <tr key={t.tierCode}>
                    <td>
                      <span
                        style={{
                          display: "inline-block",
                          padding: "2px 8px",
                          borderRadius: 4,
                          fontSize: 11,
                          fontWeight: 700,
                          background: `color-mix(in srgb, ${t.color} 15%, transparent)`,
                          color: t.color,
                        }}
                      >
                        {t.tierName}
                      </span>
                    </td>
                    <td style={{ textAlign: "right" }}>{N(t.memberCount)}</td>
                    <td style={{ textAlign: "right" }}>{N(t.pointsSum)}</td>
                    <td style={{ textAlign: "right" }}>
                      <b>{F(t.passifXof)}</b>
                    </td>
                    <td style={{ textAlign: "right" }}>{F(t.avgSpendXof)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Ventilation par Point de vente */}
        <div className="card">
          <div className="card-head" style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Icon name="store" size={17} />
            <b>Flux par canal & boutique</b>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            <table className="tbl" style={{ width: "100%", margin: 0 }}>
              <thead>
                <tr>
                  <th>Point de vente</th>
                  <th style={{ textAlign: "right" }}>Émis (pts)</th>
                  <th style={{ textAlign: "right" }}>Consommés</th>
                  <th style={{ textAlign: "right" }}>Ventes générées</th>
                </tr>
              </thead>
              <tbody>
                {data?.byPointOfSale.map((pv) => (
                  <tr key={pv.pvCode}>
                    <td>
                      <b>{pv.pvName}</b>
                      <div style={{ fontSize: 10, color: "var(--text-3)" }}>{pv.pvCode}</div>
                    </td>
                    <td style={{ textAlign: "right", color: "var(--info)" }}>+{N(pv.pointsEmis)}</td>
                    <td style={{ textAlign: "right", color: "var(--good)" }}>-{N(pv.pointsConsommes)}</td>
                    <td style={{ textAlign: "right" }}>
                      <b>{F(pv.volumeVentesXof)}</b>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Historique mensuel */}
      <div className="card">
        <div className="card-head" style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Icon name="trend" size={17} />
          <b>Historique comptable sur 6 mois</b>
        </div>
        <div className="card-body" style={{ padding: 0 }}>
          <table className="tbl" style={{ width: "100%", margin: 0 }}>
            <thead>
              <tr>
                <th>Mois</th>
                <th style={{ textAlign: "right" }}>Points émis</th>
                <th style={{ textAlign: "right" }}>Points consommés</th>
                <th style={{ textAlign: "right" }}>Points expirés</th>
                <th style={{ textAlign: "right" }}>Passif de clôture</th>
                <th style={{ width: 140 }}>Équilibre du flux</th>
              </tr>
            </thead>
            <tbody>
              {data?.monthlyHistory.map((m) => {
                const ratio = Math.round((m.consommes / m.emis) * 100);
                return (
                  <tr key={m.month}>
                    <td><b>{m.month}</b></td>
                    <td style={{ textAlign: "right", color: "var(--info)" }}>+{N(m.emis)}</td>
                    <td style={{ textAlign: "right", color: "var(--good)" }}>-{N(m.consommes)}</td>
                    <td style={{ textAlign: "right", color: "var(--text-3)" }}>-{N(m.expires)}</td>
                    <td style={{ textAlign: "right" }}><b>{F(m.passifFinDeMoisXof)}</b></td>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <div
                          style={{
                            flex: 1,
                            height: 6,
                            borderRadius: 3,
                            background: "var(--border)",
                            overflow: "hidden",
                          }}
                        >
                          <div
                            style={{
                              width: `${Math.min(100, ratio)}%`,
                              height: "100%",
                              background: "var(--accent)",
                            }}
                          />
                        </div>
                        <span style={{ fontSize: 11, minWidth: 32, textAlign: "right" }}>{ratio}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
