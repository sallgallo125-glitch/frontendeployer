import { Link, useNavigate } from "@tanstack/react-router";

import { useStaff } from "../components/contexts";
import {
  ClientLink,
  ConfirmModal,
  DisputeLink,
  DshRow,
  DshSec,
  GiftLink,
  LockedPill,
} from "../components/shared";
import { useDialog, useToast } from "../components/contexts";
import { Banner, ErrorBox, Icon, Kpi, Loading, Pill, TierPill, ViewHead } from "../components/ui";
import { F, N, POINTS_OF_SALE, fmtDT, fmtDate, fmtDateLong, fmtMult, fmtPts } from "../format";
import { useDecideAdjustment, useGiftAction, useLoPlusDashboard } from "../hooks";
import type { GiftSummary } from "../schemas";

const pct1 = (n: number) => String(n).replace(".", ",");

const ACTIVITY_ICONS: Record<string, string> = {
  carte: "card",
  cadeau: "gift",
  litige: "gavel",
  ajustement: "scale",
  securite: "shield",
  config: "cols",
  catalogue: "swap",
  session: "user",
  refus: "lock",
};

/** Tableau de bord du back-office (prototype : renderDashboard). */
export function DashboardPage() {
  const dashboard = useLoPlusDashboard();
  const decide = useDecideAdjustment();
  const giftAction = useGiftAction();
  const activation = useDialog<GiftSummary>();
  const toast = useToast();
  const navigate = useNavigate();
  const { profile } = useStaff();

  if (dashboard.isPending) return <Loading />;
  if (dashboard.isError)
    return <ErrorBox error={dashboard.error} onRetry={() => void dashboard.refetch()} />;
  const d = dashboard.data;
  const { kpis, tiles, todo } = d;

  const decideAdjustment = (id: string, approve: boolean) =>
    decide.mutate(
      { id, approve },
      {
        onSuccess: () =>
          toast(
            approve ? "Ajustement validé et appliqué" : "Ajustement refusé",
            approve ? "good" : "warning",
          ),
        onError: (error) =>
          toast(error instanceof Error ? error.message : "Décision impossible", "bad"),
      },
    );

  const sections = [
    <DshSec
      key="aj"
      icon="scale"
      tone="crit"
      title="Ajustements à valider"
      sub="Second valideur (quatre yeux)"
      count={todo.adjustments.length}
      foot={
        <>
          <Icon name="eye" size={12} /> Quatre yeux : au-delà de {N(todo.seuilAjustement)} points,
          un ajustement manuel demande un second valideur. Celui qui le demande ne peut pas le
          valider.
        </>
      }
    >
      {todo.adjustments.map((a) => (
        <DshRow
          key={a.id}
          main={
            <>
              <ClientLink id={a.clientId} name={a.clientName} /> ·{" "}
              <b className="cli-pos">
                {a.points > 0 ? "+" : "−"}
                {N(Math.abs(a.points))} pts
              </b>{" "}
              <span className="muted">({F(a.valueXof)})</span>
            </>
          }
          sub={`« ${a.motif} » · demandé par ${a.byName} le ${fmtDT(a.at)}${a.mine ? " · vous ne pouvez pas valider votre propre demande" : ""}`}
          right={
            <div className="dsh-btns">
              {a.canDecide ? (
                <>
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    disabled={decide.isPending}
                    onClick={() => decideAdjustment(a.id, true)}
                  >
                    Valider
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={decide.isPending}
                    onClick={() => decideAdjustment(a.id, false)}
                  >
                    Refuser
                  </button>
                </>
              ) : (
                <LockedPill label={a.mine ? "Votre demande" : "Droit requis"} why={a.why} />
              )}
            </div>
          }
        />
      ))}
    </DshSec>,
    <DshSec
      key="lit"
      icon="gavel"
      tone="crit"
      title="Litiges ouverts"
      sub="Contestations à instruire puis à trancher"
      count={todo.disputes.length}
      foot={
        todo.disputes.length > 5 ? (
          <Link to="/admin/lo-plus/litiges" className="cli-link">
            Voir tous les litiges ({todo.disputes.length}) <Icon name="arrowRight" size={12} />
          </Link>
        ) : undefined
      }
    >
      {todo.disputes.slice(0, 5).map((l) => (
        <DshRow
          key={l.id}
          main={
            <>
              <DisputeLink id={l.id} /> · <b>{F(l.amountXof)}</b>{" "}
              <Pill tone={l.statusTone}>{l.statusLabel}</Pill>
            </>
          }
          sub={`${l.motifLabel} · ouvert le ${fmtDT(l.at)} par ${l.byName} · carte ${l.cardCode}${l.mine ? " · quatre yeux : un autre responsable doit trancher" : ""}`}
          right={
            <div className="dsh-btns">
              <Link to="/admin/lo-plus/litiges" search={{ id: l.id }} className="btn btn-sm">
                Ouvrir
              </Link>
            </div>
          }
        />
      ))}
    </DshSec>,
    <DshSec
      key="cad"
      icon="gift"
      tone="warn"
      title="Cartes cadeaux à activer"
      sub="Vendues au comptoir, pas encore actives"
      count={todo.giftCardsToActivate.length}
    >
      {todo.giftCardsToActivate.slice(0, 5).map((g) => (
        <DshRow
          key={g.id}
          main={
            <>
              <GiftLink id={g.id} code={`N° ${g.code}`} /> · <b>{F(g.amountXof)}</b>{" "}
              <span className="muted">
                · {g.format === "PHYSICAL" ? "support physique" : "numérique"}
              </span>
            </>
          }
          sub={`Vendue le ${fmtDate(g.soldOn)}${g.buyerName ? ` à ${g.buyerName}` : ""} (${POINTS_OF_SALE[g.pv] ?? g.pv}) · non valable tant qu'elle n'est pas activée`}
          right={
            <div className="dsh-btns">
              {todo.canActivate ? (
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={() => activation.open(g)}
                >
                  Activer
                </button>
              ) : (
                <LockedPill label="Droit requis" why={todo.whyActivate} />
              )}
            </div>
          }
        />
      ))}
    </DshSec>,
    <DshSec
      key="gel"
      icon="snow"
      tone="warn"
      title="Cartes cadeaux gelées ou suspendues"
      sub="Litige en cours ou demande du client"
      count={todo.frozenGiftCards.length}
    >
      {todo.frozenGiftCards.slice(0, 5).map((g) => (
        <DshRow
          key={g.id}
          main={
            <>
              <GiftLink id={g.id} code={`N° ${g.code}`} /> · <b>{F(g.amountXof)}</b>{" "}
              <span className="muted">(solde {F(g.balanceXof)})</span>{" "}
              <Pill tone={g.statusTone}>{g.statusLabel}</Pill>
            </>
          }
          sub={g.reason}
          right={
            <div className="dsh-btns">
              {g.disputeId ? (
                <Link
                  to="/admin/lo-plus/litiges"
                  search={{ id: g.disputeId }}
                  className="btn btn-sm"
                >
                  Ouvrir le litige
                </Link>
              ) : (
                <Link
                  to="/admin/lo-plus/cartes-cadeaux"
                  search={{ id: g.id }}
                  className="btn btn-sm"
                >
                  Ouvrir la carte
                </Link>
              )}
            </div>
          }
        />
      ))}
    </DshSec>,
    <DshSec
      key="blk"
      icon="ban"
      tone="crit"
      title="Cartes de fidélité bloquées"
      sub="Temporaire, à la demande du client ou définitif"
      count={todo.blockedCards.length}
    >
      {todo.blockedCards.slice(0, 5).map((c) => (
        <DshRow
          key={c.clientId}
          main={
            <>
              <ClientLink id={c.clientId} name={c.clientName} /> ·{" "}
              <span className="mono">{c.cardNumber}</span>{" "}
              {c.block && <Pill tone={c.block.tone}>{c.block.short}</Pill>}
            </>
          }
          sub={
            c.block ? (
              <>
                {c.block.label} · motif : {c.block.motif}
                {c.block.hoursLeft !== null && (
                  <>
                    {" "}
                    ·{" "}
                    <b className={c.block.overdue ? "cli-neg" : ""}>
                      {c.block.overdue
                        ? "délai de décision dépassé"
                        : `décision sous ${c.block.hoursLeft} h`}
                    </b>
                  </>
                )}
                {c.block.definitive && " · jamais réactivée, nouvelle carte à émettre"}
              </>
            ) : null
          }
          right={
            <div className="dsh-btns">
              {todo.canBlock ? (
                <button
                  type="button"
                  className={`btn btn-sm${c.block?.definitive ? " btn-primary" : ""}`}
                  onClick={() =>
                    void navigate({ to: "/admin/lo-plus/clients/$id", params: { id: c.clientId } })
                  }
                >
                  {c.block?.definitive
                    ? "Remplacer la carte"
                    : c.block?.type === "demande_client"
                      ? "Vérifier l'identité"
                      : "Lever le blocage"}
                </button>
              ) : (
                <LockedPill label="Droit requis" why={null} />
              )}
            </div>
          }
        />
      ))}
    </DshSec>,
    <DshSec
      key="exp"
      icon="clock"
      tone="warn"
      title={`Points qui expirent sous ${todo.alerteExpirationJours} jours`}
      sub={`${N(todo.expiring.reduce((t, x) => t + x.points, 0))} pts (${F(todo.expiring.reduce((t, x) => t + x.points, 0) * kpis.pointValueXof)}) à utiliser`}
      count={todo.expiring.length}
    >
      {todo.expiring.slice(0, 5).map((x) => (
        <DshRow
          key={x.clientId}
          main={
            <>
              <ClientLink id={x.clientId} name={x.clientName} /> · <b>{fmtPts(x.points)}</b>
            </>
          }
          sub={`${fmtPts(x.points)} le ${fmtDate(x.firstDate)} (dans ${x.days} j)`}
          right={
            x.balance !== null ? (
              <span className="muted">Solde {fmtPts(x.balance)}</span>
            ) : undefined
          }
        />
      ))}
    </DshSec>,
    <DshSec
      key="det"
      icon="alert"
      tone="crit"
      title="Clients en dette de points"
      sub="Retour après consommation"
      count={todo.debts.length}
    >
      {todo.debts.map((x) => (
        <DshRow
          key={x.clientId}
          main={
            <>
              <ClientLink id={x.clientId} name={x.clientName} /> ·{" "}
              <b className="cli-neg">dette de {N(x.debt)} pts</b>{" "}
              <span className="muted">({F(x.debt * kpis.pointValueXof)})</span>
            </>
          }
          sub="Points retirés après un retour alors qu'ils étaient déjà dépensés : apurés par les prochains crédits"
        />
      ))}
    </DshSec>,
  ];

  const target = activation.value;

  return (
    <>
      <ViewHead
        title="Tableau de bord"
        sub={`${fmtDateLong(d.today)} à ${d.now.slice(11, 16)} · programme de fidélité LO+ et cartes cadeaux, tous canaux`}
        actions={
          <Link to="/admin/lo-plus/clients" className="btn">
            <Icon name="users" /> Clients et cartes
          </Link>
        }
      />

      {d.masked && (
        <Banner tone="warning" icon="lock" title="Données nominatives masquées">
          Le rôle « {profile.current.role} » gère la plateforme mais ne voit ni les noms complets,
          ni les soldes des clients. Les noms sont abrégés (initiale et étoiles).
        </Banner>
      )}

      <div className="dsh-kpis">
        <Kpi
          label="Clients actifs"
          value={
            <>
              {N(kpis.activeClients)}
              <small>sur {N(kpis.clients)}</small>
            </>
          }
          foot={`${kpis.clients - kpis.activeClients} carte(s) bloquée(s) ou inactive(s)`}
          icon="users"
          tone="good"
          onClick={() => void navigate({ to: "/admin/lo-plus/clients" })}
        />
        <Kpi
          label="Points en circulation"
          value={
            <>
              {N(kpis.pointsInCirculation)}
              <small>pts</small>
            </>
          }
          foot={`Passif : ${F(kpis.liabilityXof)} (1 point = ${F(kpis.pointValueXof)})`}
          icon="coins"
          tone="warn"
        />
        <Kpi
          label="Taux de conversion"
          value={`${pct1(kpis.conversionRate)} %`}
          foot={`${N(kpis.pointsConverted)} pts convertis sur ${N(kpis.pointsIssued)} pts émis`}
          icon="swap"
          tone="good"
          onClick={() => void navigate({ to: "/admin/lo-plus/catalogue" })}
        />
        <Kpi
          label="Taux d'expiration"
          value={`${pct1(kpis.expirationRate)} %`}
          foot={`${N(kpis.pointsExpired)} pts expirés sur ${N(kpis.pointsIssued)} pts émis`}
          icon="clock"
          tone="warn"
        />
        <Kpi
          label="Achats des porteurs de carte"
          value={F(kpis.revenueXof)}
          foot="12 derniers mois, TTC, hors cartes cadeaux"
          icon="trend"
        />
      </div>

      <div className="dsh-kpis4">
        <Kpi
          label="Litiges ouverts"
          value={N(tiles.disputesOpen)}
          foot={
            tiles.disputesOpen
              ? `${tiles.disputesInstruction} en instruction · ${F(tiles.disputedXof)} contestés`
              : "Aucune contestation en cours"
          }
          icon="gavel"
          tone={tiles.disputesOpen ? "warn" : "good"}
          onClick={() => void navigate({ to: "/admin/lo-plus/litiges" })}
        />
        <Kpi
          label="Cartes gelées ou suspendues"
          value={N(tiles.frozenGiftCards + tiles.suspendedGiftCards + tiles.blockedLoyaltyCards)}
          foot={`${tiles.frozenGiftCards} cadeau(x) gelé(s) · ${tiles.suspendedGiftCards} suspendu(s) · ${tiles.blockedLoyaltyCards} carte(s) LO+ bloquée(s)${tiles.definitiveBlocks ? ` · ${tiles.definitiveBlocks} définitive(s)` : ""}`}
          icon="snow"
          tone={
            tiles.frozenGiftCards + tiles.suspendedGiftCards + tiles.blockedLoyaltyCards
              ? "warn"
              : "good"
          }
          onClick={() => void navigate({ to: "/admin/lo-plus/litiges" })}
        />
        <Kpi
          label="Cartes cadeaux à activer"
          value={N(tiles.giftToActivate)}
          foot={
            tiles.giftToActivate
              ? "Vendues, pas encore valables"
              : "Toutes les cartes vendues sont actives"
          }
          icon="gift"
          tone={tiles.giftToActivate ? "warn" : "good"}
          onClick={() => void navigate({ to: "/admin/lo-plus/cartes-cadeaux" })}
        />
        <Kpi
          label="Passif des cartes cadeaux"
          value={F(tiles.giftLiabilityXof)}
          foot="Soldes restant dus sur les cartes actives, à activer, gelées ou suspendues"
          icon="coins"
          onClick={() => void navigate({ to: "/admin/lo-plus/cartes-cadeaux" })}
        />
      </div>

      <div className="card">
        <div className="card-title">
          <h3>À traiter aujourd'hui</h3>
          <span className="sub">
            {sections.length} rubriques · cliquez sur un nom pour ouvrir la fiche client
          </span>
        </div>
        <div className="dsh-todo">{sections}</div>
      </div>

      <div className="grid grid-2">
        <div className="card">
          <div className="card-title">
            <h3>Répartition par palier</h3>
            <span className="sub">{kpis.clients} clients</span>
          </div>
          {d.tiers.map((t) => (
            <Link
              key={t.code}
              to="/admin/lo-plus/clients"
              className="dsh-pal"
              title={`Voir les clients ${t.name}`}
            >
              <div className="dsh-pal-h">
                <TierPill name={t.name} color={t.color} />
                <span className="muted small">
                  dès {t.minSpendXof ? F(t.minSpendXof) : "0 F"} d'achats sur 12 mois
                </span>
                <b>
                  {t.clients} client{t.clients > 1 ? "s" : ""}{" "}
                  <span className="muted">({t.percent} %)</span>
                </b>
              </div>
              <div className="bar cli-bar">
                <span style={{ width: `${t.percent}%`, background: t.color }} />
              </div>
              {t.points !== null && (
                <div className="dsh-pal-f">
                  {N(t.points)} pts détenus · points valables {t.validity} mois ·{" "}
                  {fmtMult(t.multiplier)} sur les gains
                </div>
              )}
            </Link>
          ))}
        </div>

        <div className="card">
          <div className="card-title">
            <h3>Activité récente</h3>
            <span className="sub">
              {d.canAudit ? "Journal des opérations sensibles" : "Lecture du journal réservée"}
            </span>
          </div>
          <div className="timeline">
            {d.activity.map((e) => (
              <div key={e.id} className="tl-item">
                <div
                  className="tl-icon"
                  style={e.severity !== "info" ? { color: "var(--warning)" } : undefined}
                >
                  <Icon name={ACTIVITY_ICONS[e.type] ?? "info"} size={14} />
                </div>
                <div className="tl-text">
                  <b>{e.message.length > 110 ? `${e.message.slice(0, 107)}…` : e.message}</b>
                  <p>
                    {e.user} · {e.type}
                  </p>
                </div>
                <div className="tl-time">{fmtDT(e.at)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div>
        <div className="card-title" style={{ marginBottom: 10 }}>
          <h3>Aller à</h3>
        </div>
        <div className="dsh-short">
          {(
            [
              [
                "/admin/lo-plus/catalogue",
                "swap",
                "Catalogue d'échange",
                `${d.shortcuts.catalogue} avantages contre des points`,
              ],
              [
                "/admin/lo-plus/cartes-cadeaux",
                "gift",
                "Cartes cadeaux",
                `Passif : ${F(d.shortcuts.giftLiabilityXof)}`,
              ],
              [
                "/admin/lo-plus/parrainage",
                "heart",
                "Parrainage",
                `${d.shortcuts.referralsRegistered} filleul(s) inscrit(s)`,
              ],
              ["/admin/lo-plus/badges", "trophy", "Badges et défis", "12 badges, 5 défis"],
              [
                "/admin/lo-plus/regles",
                "crown",
                "Paliers et règles",
                "Paliers, événements, simulateur",
              ],
              [
                "/admin/lo-plus/configuration",
                "cols",
                "Configuration",
                "Paramètres, paliers, droits",
              ],
            ] as const
          ).map(([to, icon, title, sub]) => (
            <Link key={to} to={to} className="dsh-tile">
              <span className="dsh-ic info">
                <Icon name={icon} size={17} />
              </span>
              <span>
                <b>{title}</b>
                <small>{sub}</small>
              </span>
            </Link>
          ))}
        </div>
      </div>

      {target && (
        <ConfirmModal
          title={`Activer la carte cadeau N° ${target.code} ?`}
          confirmLabel="Activer la carte"
          pending={giftAction.isPending}
          error={giftAction.error}
          onClose={() => {
            giftAction.reset();
            activation.close();
          }}
          onConfirm={() =>
            giftAction.mutate(
              { id: target.id, action: "activate", body: {} },
              {
                onSuccess: (card) => {
                  toast(
                    `Carte cadeau N° ${card.code} activée jusqu'au ${fmtDate(card.validUntil)}`,
                  );
                  activation.close();
                },
              },
            )
          }
        >
          Carte de {F(target.amountXof)}, vendue le {fmtDate(target.soldOn)}
          {target.buyerName ? ` à ${target.buyerName}` : ""}. Elle sera valable{" "}
          <b>1 an à partir d'aujourd'hui</b>, dans tous les canaux. L'activation est journalisée.
        </ConfirmModal>
      )}
    </>
  );
}
