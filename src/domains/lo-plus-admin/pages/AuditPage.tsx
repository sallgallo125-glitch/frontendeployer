import { useState, useMemo } from "react";

import { useStaff, useToast } from "../components/contexts";
import { Banner, Icon, Kpi, Pill, ViewHead, Modal } from "../components/ui";
import { useLoPlusAudit, useVerifyAudit, useTamperAudit } from "../hooks";
import type { ChainedAuditItem } from "../schemas";

export function AuditPage() {
  const { profile, can: hasRight } = useStaff();
  const toast = useToast();

  const [typeFilter, setTypeFilter] = useState("");
  const [severityFilter, setSeverityFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedEntry, setSelectedEntry] = useState<ChainedAuditItem | null>(null);

  const { data, isLoading, isError, refetch } = useLoPlusAudit({
    type: typeFilter,
    severity: severityFilter,
    q: searchQuery,
  });

  const verifyMutation = useVerifyAudit();
  const tamperMutation = useTamperAudit();

  const handleVerify = () => {
    verifyMutation.mutate(undefined, {
      onSuccess: (res) => {
        if (res.valid) {
          toast(res.message, "good");
        } else {
          toast(res.message, "bad");
        }
        void refetch();
      },
      onError: () => toast("Erreur lors de la vérification de la chaîne.", "bad"),
    });
  };

  const handleSimulateTamper = (id?: string) => {
    tamperMutation.mutate(id, {
      onSuccess: (res) => {
        toast(res.message, "warning");
        void refetch();
      },
      onError: () => toast("Impossible de simuler l'altération.", "bad"),
    });
  };

  const handleExportJson = () => {
    if (!data?.entries) return;
    const blob = new Blob([JSON.stringify(data.entries, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `audit-chain-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast("Export JSON téléchargé", "good");
  };

  const handleExportCsv = () => {
    if (!data?.entries) return;
    const headers = ["ID", "Sequence", "Date", "Utilisateur", "Type", "Reference", "Message", "Severite", "Hash", "PrevHash"];
    const rows = data.entries.map((e) => [
      e.id,
      e.seq,
      e.at,
      `"${e.user.replace(/"/g, '""')}"`,
      e.type,
      e.ref,
      `"${e.message.replace(/"/g, '""')}"`,
      e.severity,
      e.hash,
      e.prevHash,
    ]);
    const csvContent = "\uFEFF" + [headers.join(";"), ...rows.map((r) => r.join(";"))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `audit-chain-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast("Export CSV téléchargé", "good");
  };

  if (!hasRight("audit")) {
    return (
      <>
        <ViewHead title="Journal d'audit chaîné" sub="Vérification d'intégrité et conformité" />
        <Banner tone="warning" icon="lock" title="Accès restreint">
          Votre rôle ({profile.current.role}) ne permet pas de consulter le journal d'audit.
        </Banner>
      </>
    );
  }

  const integrity = data?.chainIntegrity;
  const isChainValid = integrity ? integrity.valid : true;

  return (
    <>
      <ViewHead
        title="Journal d'audit chaîné"
        sub="Historique immuable avec signatures cryptographiques et détection automatique des falsifications (CDC §4, §5.16)"
        actions={
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <button
              type="button"
              className={`btn ${isChainValid ? "btn-primary" : "btn-critical"}`}
              onClick={handleVerify}
              disabled={verifyMutation.isPending}
            >
              <Icon name="shield" size={14} />
              {verifyMutation.isPending ? "Vérification en cours…" : "Vérifier l'intégrité"}
            </button>
            <button
              type="button"
              className="btn btn-sm"
              title="Altérer un enregistrement en mémoire pour tester la détection de falsification"
              onClick={() => handleSimulateTamper()}
              disabled={tamperMutation.isPending}
            >
              <Icon name="zap" size={13} />
              Simuler falsification (test)
            </button>
            <button type="button" className="btn btn-sm" onClick={handleExportCsv}>
              <Icon name="download" size={13} /> CSV
            </button>
            <button type="button" className="btn btn-sm" onClick={handleExportJson}>
              <Icon name="file" size={13} /> JSON
            </button>
          </div>
        }
      />

      {/* État de l'intégrité cryptographique */}
      {integrity && !integrity.valid && (
        <div style={{ marginBottom: 16 }}>
          <Banner tone="critical" icon="alert" title="ALERTE DE SÉCURITÉ : RUPTURE D'INTÉGRITÉ DÉTECTÉE">
            <p style={{ margin: "4px 0 0" }}>{integrity.message}</p>
            <small style={{ color: "var(--critical)" }}>
              Entrée compromise : <code>{integrity.invalidEntryId}</code> (bloc #{integrity.invalidIndex! + 1}).
              La signature mathématique ne correspond plus à l'état originel scellé.
            </small>
          </Banner>
        </div>
      )}

      {integrity && integrity.valid && (
        <div style={{ marginBottom: 16 }}>
          <Banner tone="good" icon="check" title="Chaîne de blocs LO+ 100% Intègre">
            {integrity.totalEntries} blocs vérifiés depuis le bloc Genesis (<code>00000000...</code>).
            Toutes les empreintes cryptographiques correspondent parfaitement.
          </Banner>
        </div>
      )}

      {/* KPIs */}
      <div className="dsh-kpis" style={{ marginBottom: 16 }}>
        <Kpi
          label="Total des entrées scellées"
          value={data?.totalCount ?? "—"}
          icon="db"
          tone=""
          foot="Journal immuable append-only"
        />
        <Kpi
          label="Statut cryptographique"
          value={isChainValid ? "Valide" : "Compromis"}
          icon="shield"
          tone={isChainValid ? "good" : "bad"}
          foot={isChainValid ? "Empreintes conformes" : "Attention requise"}
        />
        <Kpi
          label="Événements critiques"
          value={data?.entries.filter((e) => e.severity === "critical").length ?? "—"}
          icon="alert"
          tone="warn"
          foot="Blocages et alertes fraude"
        />
        <Kpi
          label="Algorithme de chaînage"
          value="SHA-256"
          icon="lock"
          tone=""
          foot="Chaînage des blocs successifs"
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
              placeholder="Rechercher par mot-clé, référence (cus-..., gc-...), utilisateur…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ width: "100%" }}
            />
          </div>

          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <label style={{ fontSize: 13, color: "var(--text-3)" }}>Type :</label>
            <select className="input" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
              <option value="">Tous les types</option>
              <option value="caisse">Caisse (POS)</option>
              <option value="carte">Cartes clients</option>
              <option value="cadeau">Cartes cadeaux</option>
              <option value="litige">Litiges</option>
              <option value="paiement">Paiements en ligne</option>
              <option value="livraison">Livraisons</option>
              <option value="ajustement">Ajustements points</option>
              <option value="config">Configuration</option>
            </select>

            <label style={{ fontSize: 13, color: "var(--text-3)", marginLeft: 6 }}>Sévérité :</label>
            <select className="input" value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)}>
              <option value="">Toutes</option>
              <option value="info">Info</option>
              <option value="warn">Avertissement</option>
              <option value="critical">Critique</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table du journal chaîné */}
      <div className="card">
        <div className="card-head" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Icon name="list" size={17} />
            <b>Entrées du journal chaîné ({data?.filteredCount ?? 0})</b>
          </div>
          <Pill tone={isChainValid ? "good" : "critical"}>
            {isChainValid ? "Chaîne scellée" : "Intégrité rompue"}
          </Pill>
        </div>

        <div className="card-body" style={{ padding: 0 }}>
          {isLoading && (
            <div style={{ padding: 32, textAlign: "center", color: "var(--text-3)" }}>
              <span className="spin" /> Chargement du journal d'audit…
            </div>
          )}

          {isError && (
            <div style={{ padding: 24 }}>
              <Banner tone="critical" icon="alert" title="Erreur de chargement">
                Impossible de charger le journal d'audit.
              </Banner>
            </div>
          )}

          {data && data.entries.length === 0 && (
            <div style={{ padding: 32, textAlign: "center", color: "var(--text-3)" }}>
              Aucune entrée d'audit ne correspond à vos filtres.
            </div>
          )}

          {data && data.entries.length > 0 && (
            <div style={{ overflowX: "auto" }}>
              <table className="tbl" style={{ width: "100%", margin: 0 }}>
                <thead>
                  <tr>
                    <th style={{ width: 80 }}>Seq #</th>
                    <th style={{ width: 130 }}>Date & Heure</th>
                    <th style={{ width: 140 }}>Auteur</th>
                    <th style={{ width: 100 }}>Type</th>
                    <th style={{ width: 120 }}>Réf</th>
                    <th>Événement scellé</th>
                    <th style={{ width: 90 }}>Sévérité</th>
                    <th style={{ width: 120 }}>Hash SHA-256</th>
                    <th style={{ width: 60 }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {data.entries.map((entry) => {
                    const isTampered = Boolean(entry.tampered);
                    return (
                      <tr
                        key={entry.id}
                        style={
                          isTampered
                            ? { background: "rgba(239, 68, 68, 0.12)", borderLeft: "4px solid var(--critical)" }
                            : undefined
                        }
                      >
                        <td>
                          <b>#{entry.seq}</b>
                          <div style={{ fontSize: 10, color: "var(--text-3)" }}>{entry.id}</div>
                        </td>
                        <td style={{ fontSize: 12, whiteSpace: "nowrap" }}>{entry.at}</td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{entry.user}</div>
                        </td>
                        <td>
                          <span className="pill pill-neutral" style={{ fontSize: 11 }}>
                            {entry.type}
                          </span>
                        </td>
                        <td>
                          <code style={{ fontSize: 11, background: "var(--bg-card)", padding: "2px 4px", borderRadius: 4 }}>
                            {entry.ref}
                          </code>
                        </td>
                        <td>
                          <div style={{ fontWeight: isTampered ? 700 : 500, color: isTampered ? "var(--critical)" : "inherit" }}>
                            {entry.message}
                          </div>
                          {isTampered && (
                            <div style={{ fontSize: 11, color: "var(--critical)", marginTop: 2 }}>
                              <Icon name="alert" size={11} /> <b>FALSIFICATION DÉTECTÉE</b> : le texte a été modifié après scellement
                            </div>
                          )}
                        </td>
                        <td>
                          <Pill tone={entry.severity === "critical" ? "critical" : entry.severity === "warn" ? "warning" : "good"}>
                            {entry.severity}
                          </Pill>
                        </td>
                        <td>
                          <div
                            style={{
                              fontFamily: "monospace",
                              fontSize: 11,
                              color: isTampered ? "var(--critical)" : "var(--accent)",
                              cursor: "pointer",
                              textDecoration: "underline",
                            }}
                            title="Cliquer pour voir la preuve cryptographique"
                            onClick={() => setSelectedEntry(entry)}
                          >
                            {entry.hash.slice(0, 8)}…{entry.hash.slice(-6)}
                          </div>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-sm"
                            title="Inspecter le bloc cryptographique"
                            onClick={() => setSelectedEntry(entry)}
                          >
                            <Icon name="eye" size={13} />
                          </button>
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

      {/* Modale d'inspection de bloc */}
      {selectedEntry && (
        <Modal
          title={`Bloc cryptographique #${selectedEntry.seq} (${selectedEntry.id})`}
          sub="Preuve d'intégrité chaînée (Merkle-Damgård / SHA-256)"
          onClose={() => setSelectedEntry(null)}
          width="min(600px, 94vw)"
          footer={
            <>
              <button type="button" className="btn" onClick={() => setSelectedEntry(null)}>
                Fermer
              </button>
              <button
                type="button"
                className="btn btn-sm"
                title="Tester la détection de falsification sur ce bloc précis"
                onClick={() => {
                  handleSimulateTamper(selectedEntry.id);
                  setSelectedEntry(null);
                }}
              >
                <Icon name="zap" size={13} /> Altérer ce bloc (test)
              </button>
            </>
          }
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div className="card" style={{ background: "var(--bg)", border: "1px solid var(--border)" }}>
              <div className="card-body" style={{ fontFamily: "monospace", fontSize: 12, lineHeight: 1.6 }}>
                <div><b>Date/Heure :</b> {selectedEntry.at}</div>
                <div><b>Auteur :</b> {selectedEntry.user}</div>
                <div><b>Module :</b> {selectedEntry.type}</div>
                <div><b>Référence :</b> {selectedEntry.ref}</div>
                <div><b>Sévérité :</b> {selectedEntry.severity}</div>
                <div style={{ marginTop: 8 }}><b>Message :</b> {selectedEntry.message}</div>
              </div>
            </div>

            <div>
              <label style={{ fontSize: 12, fontWeight: 700, color: "var(--text-3)" }}>
                Hash du bloc précédent (PrevHash) :
              </label>
              <div
                style={{
                  fontFamily: "monospace",
                  fontSize: 11,
                  background: "var(--bg-card)",
                  padding: 8,
                  borderRadius: 4,
                  wordBreak: "break-all",
                  border: "1px solid var(--border)",
                }}
              >
                {selectedEntry.prevHash}
              </div>
            </div>

            <div>
              <label style={{ fontSize: 12, fontWeight: 700, color: "var(--text-3)" }}>
                Signature cryptographique calculée (Hash) :
              </label>
              <div
                style={{
                  fontFamily: "monospace",
                  fontSize: 11,
                  background: selectedEntry.tampered ? "rgba(239, 68, 68, 0.1)" : "var(--bg-card)",
                  color: selectedEntry.tampered ? "var(--critical)" : "var(--accent)",
                  padding: 8,
                  borderRadius: 4,
                  wordBreak: "break-all",
                  border: `1px solid ${selectedEntry.tampered ? "var(--critical)" : "var(--border)"}`,
                }}
              >
                {selectedEntry.hash}
              </div>
            </div>

            <div style={{ fontSize: 11, color: "var(--text-3)" }}>
              <Icon name="shield" size={12} /> Le hash est dérivé de la concaténation mathématique du hash précédent, du numéro de séquence, de l'horodatage, de l'auteur et du contenu scellé.
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
