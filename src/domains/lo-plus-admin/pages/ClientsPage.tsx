import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";

import { useStaff } from "../components/contexts";
import { Banner, EmptyState, ErrorBox, Icon, Loading, Pill, ViewHead } from "../components/ui";
import { F, N, fmtDate } from "../format";
import { useLoPlusClients } from "../hooks";
import type { ClientRow } from "../schemas";

const TIER_COLORS: Record<string, string> = {
  BLEU: "#2f5fd0",
  SILVER: "#9ca3af",
  GOLD: "#c7862a",
  PLATINUM: "#8b8f98",
};

const FLAGS = [
  { key: "expire", label: "Points qui expirent", hint: "Au moins un lot de points expire bientôt" },
  {
    key: "dette",
    label: "En dette de points",
    hint: "Points retirés après un retour alors qu'ils étaient déjà dépensés",
  },
  {
    key: "attente",
    label: "Ajustement en attente",
    hint: "Ajustement de points en attente d'un second valideur",
  },
  { key: "lmcare", label: "Contrat LMCARE", hint: "Contrat de protection actif" },
] as const;

function sinceLabel(iso: string | null) {
  if (!iso) return "";
  const days = Math.round((Date.now() - Date.parse(`${iso}T00:00:00Z`)) / 86_400_000);
  if (days <= 0) return "aujourd'hui";
  if (days < 31) return `il y a ${days} j`;
  return `il y a ${Math.round(days / 30)} mois`;
}

function ClientLine({ row, onOpen }: { row: ClientRow; onOpen: () => void }) {
  const color = TIER_COLORS[row.tierCode] ?? "var(--accent)";
  return (
    <tr
      className="clickable"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === "Enter") onOpen();
      }}
    >
      <td>
        <div className="cli-id">
          <span
            className="cli-av"
            style={{ background: `color-mix(in srgb, ${color} 18%, transparent)`, color }}
          >
            {row.initials}
          </span>
          <div>
            <div className="cell-main">{row.name}</div>
            <div className="cell-sub mono">
              {row.cardNumber}
              {row.phone ? ` · ${row.phone}` : ""}
            </div>
            <div className="cli-flags">
              {row.block && (
                <Pill tone={row.block.tone} title={row.block.help}>
                  {row.block.short}
                </Pill>
              )}
              {row.pendingAdjustment && (
                <span className="pill pill-warning" title="En attente d'un second valideur">
                  <Icon name="scale" size={11} /> Ajustement{" "}
                  {row.pendingAdjustment.points > 0 ? "+" : "−"}
                  {N(Math.abs(row.pendingAdjustment.points))} en attente
                </span>
              )}
              {row.debtPoints > 0 && <Pill tone="critical">Dette {N(row.debtPoints)} pts</Pill>}
              {row.lmcare && <span className="tag">LMCARE</span>}
              {row.migrated && <span className="tag">Carte migrée</span>}
            </div>
          </div>
        </div>
      </td>
      <td>
        <span
          className="pill"
          style={{
            background: `color-mix(in srgb, ${color} 16%, transparent)`,
            color,
            fontWeight: 800,
          }}
        >
          <span className="pill-dot" style={{ background: "currentColor" }} />
          {row.tierName}
        </span>
      </td>
      <td className="num">
        {row.points === null ? (
          <span className="muted" title="Solde nominatif masqué pour votre rôle">
            Masqué
          </span>
        ) : (
          <>
            <b>{N(row.points)}</b> <span className="muted">pts</span>
            <div className="cell-sub">{F(row.pointsValueXof ?? 0)}</div>
            {row.pendingPoints > 0 && (
              <div className="cell-sub">+{N(row.pendingPoints)} en attente</div>
            )}
            {row.expiringPoints > 0 && (
              <div className="cell-sub cli-warn">{N(row.expiringPoints)} expirent bientôt</div>
            )}
          </>
        )}
      </td>
      <td className="num">{F(row.spend12mXof)}</td>
      <td>
        {row.nextTierName ? (
          <div className="cli-nxt">
            <span>
              {row.nextTierName} : encore {F(row.remainingXof)}
            </span>
            <div className="bar cli-bar">
              <span style={{ width: `${row.percent}%` }} />
            </div>
          </div>
        ) : (
          <span className="muted">Palier maximum</span>
        )}
      </td>
      <td>
        {row.lastPurchase ? fmtDate(row.lastPurchase) : "—"}
        <div className="cell-sub">{sinceLabel(row.lastPurchase)}</div>
      </td>
    </tr>
  );
}

/** Liste « Clients et cartes » (prototype : renderClients). */
export function ClientsPage() {
  const [filters, setFilters] = useState({ q: "", tier: "", status: "", flag: "" });
  const clients = useLoPlusClients(filters);
  const navigate = useNavigate();
  const { profile } = useStaff();
  const set = (key: keyof typeof filters, value: string) =>
    setFilters((f) => ({ ...f, [key]: value }));
  const active = Object.values(filters).some(Boolean);

  const data = clients.data;
  return (
    <>
      <ViewHead
        title="Clients et cartes"
        sub={`${data?.total ?? "…"} clients, une carte unique par client, valable dans les 7 canaux LO Multimédia.`}
      />

      {data?.masked && (
        <Banner tone="warning" icon="lock" title="Données nominatives masquées">
          Votre rôle ({profile.current.role}) ne voit ni les noms complets, ni les coordonnées, ni
          les soldes. La recherche par nom, téléphone ou carte est désactivée.
        </Banner>
      )}
      {data && data.pendingAdjustments > 0 && filters.flag !== "attente" && (
        <Banner
          tone="warning"
          icon="scale"
          title={`${data.pendingAdjustments} ajustement(s) de points en attente d'un second valideur`}
        >
          Au-delà de {N(data.seuilAjustement)} points, un autre utilisateur doit valider.{" "}
          <button type="button" className="lmih-linkbtn" onClick={() => set("flag", "attente")}>
            Voir les clients concernés
          </button>{" "}
          ·{" "}
          <Link to="/admin/lo-plus" className="cli-link">
            Valider depuis le tableau de bord
          </Link>
        </Banner>
      )}

      <div className="card cli-filters">
        <div className="toolbar">
          <div className="search-box" style={data?.masked ? { opacity: 0.55 } : undefined}>
            <Icon name="search" size={15} />
            <input
              aria-label="Rechercher un client"
              placeholder={
                data?.masked
                  ? "Recherche nominative désactivée"
                  : "Nom, n° de carte, téléphone, e-mail, code parrain…"
              }
              disabled={data?.masked}
              value={filters.q}
              onChange={(event) => set("q", event.target.value)}
              autoComplete="off"
            />
          </div>
          <select
            aria-label="Palier"
            value={filters.tier}
            onChange={(event) => set("tier", event.target.value)}
          >
            <option value="">Tous les paliers</option>
            <option value="BLEU">Bleu</option>
            <option value="SILVER">Silver</option>
            <option value="GOLD">Gold</option>
            <option value="PLATINUM">Platinium</option>
          </select>
          <select
            aria-label="Statut de la carte"
            value={filters.status}
            onChange={(event) => set("status", event.target.value)}
          >
            <option value="">Toutes les cartes</option>
            <option value="active">Carte active</option>
            <option value="bloquee">Toutes les cartes bloquées</option>
            <option value="doute">Bloquée temporairement (doute)</option>
            <option value="demande_client">Bloquée à la demande du client</option>
            <option value="definitif">Perdue, volée ou fraude (définitif)</option>
            <option value="migree">Carte remplacée (migrée)</option>
          </select>
        </div>
        <div className="cli-chips">
          {FLAGS.map((flag) => (
            <button
              key={flag.key}
              type="button"
              className={`cli-chip${filters.flag === flag.key ? " on" : ""}`}
              title={flag.hint}
              aria-pressed={filters.flag === flag.key}
              onClick={() => set("flag", filters.flag === flag.key ? "" : flag.key)}
            >
              {flag.label} <span className="c">{data?.counts[flag.key] ?? ""}</span>
            </button>
          ))}
          {active && (
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              onClick={() => setFilters({ q: "", tier: "", status: "", flag: "" })}
            >
              <Icon name="x" size={12} /> Réinitialiser
            </button>
          )}
        </div>
      </div>

      {clients.isPending && <Loading />}
      {clients.isError && <ErrorBox error={clients.error} onRetry={() => void clients.refetch()} />}
      {data && (
        <div className="card cli-list">
          <div className="card-title">
            <h3>
              {data.rows.length} client{data.rows.length > 1 ? "s" : ""}
              {active && (
                <span className="muted" style={{ fontWeight: 600 }}>
                  {" "}
                  sur {data.total}
                </span>
              )}
            </h3>
            <span className="sub">Cliquez sur une ligne pour ouvrir la fiche Client 360°</span>
          </div>
          {data.rows.length ? (
            <div className="table-wrap">
              <table className="cli-table">
                <thead>
                  <tr>
                    <th>Client</th>
                    <th>Palier</th>
                    <th className="num">Solde</th>
                    <th className="num">Achats 12 mois</th>
                    <th>Prochain palier</th>
                    <th>Dernier achat</th>
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map((row) => (
                    <ClientLine
                      key={row.id}
                      row={row}
                      onOpen={() =>
                        void navigate({ to: "/admin/lo-plus/clients/$id", params: { id: row.id } })
                      }
                    />
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              title="Aucun client ne correspond"
              sub="Modifiez la recherche ou les filtres."
            >
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setFilters({ q: "", tier: "", status: "", flag: "" })}
              >
                Réinitialiser les filtres
              </button>
            </EmptyState>
          )}
        </div>
      )}
    </>
  );
}
