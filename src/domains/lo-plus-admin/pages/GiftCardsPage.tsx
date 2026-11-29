import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useState } from "react";

import { Barcode } from "@/components/codes/Barcode";
import { GiftCardFace } from "@/domains/giftcard";
import { apiErrorFields } from "@/lib/api-client";

import { FormError } from "../components/shared";
import { useToast } from "../components/contexts";
import {
  Banner,
  EmptyState,
  ErrorBox,
  Field,
  Icon,
  Kpi,
  Loading,
  Modal,
  Pill,
  ViewHead,
} from "../components/ui";
import type { GiftAction } from "../api";
import { F, N, POINTS_OF_SALE, fmtDT, fmtDate } from "../format";
import { useGiftAction, useLoPlusGiftCard, useLoPlusGiftCards } from "../hooks";
import type { GiftDetail } from "../schemas";

const STATUSES: [string, string][] = [
  ["", "Toutes"],
  ["PENDING", "À activer"],
  ["ACTIVE", "Actives"],
  ["FROZEN", "Gelées"],
  ["SUSPENDED", "Suspendues"],
  ["CANCELLED", "Bloquées"],
  ["USED", "Épuisées"],
  ["EXPIRED", "Expirées"],
];

const METHODS: Record<string, string> = {
  qr: "QR code",
  code: "Code saisi",
  app: "Application ou site",
};
const DEAD = ["USED", "EXPIRED", "CANCELLED"];

/* ============================================================ Actions */

type Dialog = { action: GiftAction; card: GiftDetail };

const ACTION_TEXTS: Record<
  GiftAction,
  { title: string; sub: string; confirm: string; danger?: boolean }
> = {
  activate: {
    title: "Activer la carte cadeau",
    sub: "Elle devient valable un an, dans tous les canaux",
    confirm: "Activer la carte",
  },
  suspend: {
    title: "Suspendre à la demande du client",
    sub: "Réversible : réactivation après vérification d'identité",
    confirm: "Suspendre la carte",
    danger: true,
  },
  reactivate: {
    title: "Réactiver la carte",
    sub: "Vérification d'identité de l'acheteur ou du bénéficiaire",
    confirm: "Vérifier et réactiver",
  },
  freeze: {
    title: "Bloquer temporairement (doute)",
    sub: "La carte ne peut plus servir jusqu'à la décision du responsable",
    confirm: "Bloquer la carte",
    danger: true,
  },
  unfreeze: {
    title: "Dégeler la carte",
    sub: "Réservé au responsable, après vérification",
    confirm: "Dégeler la carte",
  },
  block: {
    title: "Bloquer définitivement",
    sub: "Perte, vol ou fraude : la carte ne revit jamais",
    confirm: "Bloquer définitivement",
    danger: true,
  },
  reissue: {
    title: "Réémettre la carte",
    sub: "Le solde passe sur une nouvelle carte numérique, même échéance",
    confirm: "Vérifier et réémettre",
  },
};

function ActionModal({ dialog, onClose }: { dialog: Dialog; onClose: () => void }) {
  const run = useGiftAction();
  const toast = useToast();
  const [motif, setMotif] = useState("");
  const [type, setType] = useState<"perte" | "vol" | "fraude">("vol");
  const [fullName, setFullName] = useState("");
  const [phoneLast4, setPhoneLast4] = useState("");
  const { action, card } = dialog;
  const text = ACTION_TEXTS[action];
  const needsMotif = ["suspend", "freeze", "unfreeze", "block"].includes(action);
  const needsIdentity = action === "reactivate" || action === "reissue";
  const fields = apiErrorFields(run.error);

  const submit = () =>
    run.mutate(
      {
        id: card.id,
        action,
        body: {
          ...(needsMotif ? { motif } : {}),
          ...(action === "block" ? { type } : {}),
          ...(needsIdentity ? { fullName, phoneLast4 } : {}),
        },
      },
      {
        onSuccess: (updated) => {
          toast(
            action === "reissue" && updated.transfer
              ? `Solde transféré sur la carte ${updated.transfer.toCode}`
              : `Carte ${updated.code} : ${updated.statusLabel.toLowerCase()}`,
            action === "block" || action === "freeze" || action === "suspend" ? "warning" : "good",
          );
          onClose();
        },
      },
    );

  return (
    <Modal
      title={`${text.title} · N° ${card.code}`}
      sub={text.sub}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Annuler
          </button>
          <button
            type="button"
            className={`btn ${text.danger ? "btn-danger" : "btn-primary"}`}
            disabled={run.isPending}
            onClick={submit}
          >
            {run.isPending ? "En cours…" : text.confirm}
          </button>
        </>
      }
    >
      {action === "activate" && (
        <p>
          Carte de {F(card.amountXof)}, vendue le {fmtDate(card.soldOn)}
          {card.buyerName ? ` à ${card.buyerName}` : ""}. Elle sera valable{" "}
          <b>1 an à partir d'aujourd'hui</b>. L'activation est journalisée.
        </p>
      )}
      {action === "reissue" && (
        <Banner tone="info" title={`${F(card.balanceXof)} à transférer`}>
          Une nouvelle carte numérique reçoit tout le solde jamais dépensé, avec la même date
          d'expiration. Seule l'identité de l'<b>acheteur</b> est acceptée.
        </Banner>
      )}
      {action === "block" && (
        <div className="field">
          <label>Nature du blocage définitif</label>
          <div className="chipset">
            {(["perte", "vol", "fraude"] as const).map((k) => (
              <span key={k}>
                <input
                  type="radio"
                  name="gb-type"
                  id={`gb-${k}`}
                  checked={type === k}
                  onChange={() => setType(k)}
                />
                <label htmlFor={`gb-${k}`}>
                  {k === "perte" ? "Perdue" : k === "vol" ? "Volée" : "Fraude avérée"}
                </label>
              </span>
            ))}
          </div>
        </div>
      )}
      {needsIdentity && (
        <div className="form-row">
          <Field
            label={action === "reissue" ? "Nom complet de l'acheteur" : "Nom complet du porteur"}
            error={fields?.["fullName"]}
          >
            <input
              aria-label="Nom complet"
              autoComplete="off"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </Field>
          <Field label="4 derniers chiffres du téléphone" error={fields?.["phoneLast4"]}>
            <input
              aria-label="4 derniers chiffres du téléphone"
              inputMode="numeric"
              maxLength={4}
              value={phoneLast4}
              onChange={(e) => setPhoneLast4(e.target.value)}
            />
          </Field>
        </div>
      )}
      {needsMotif && (
        <Field
          label={
            action === "unfreeze"
              ? "Vérification effectuée (obligatoire)"
              : action === "suspend"
                ? "Motif (facultatif)"
                : "Motif (obligatoire)"
          }
          hint={
            action === "suspend"
              ? "Par défaut : « Demande du client »."
              : "10 caractères minimum · conservé dans le journal."
          }
          error={fields?.["motif"]}
        >
          <textarea
            rows={3}
            aria-label="Motif"
            value={motif}
            onChange={(e) => setMotif(e.target.value)}
          />
        </Field>
      )}
      {run.isError && !fields && <FormError error={run.error} />}
      {run.isError && fields && !fields["motif"] && !fields["fullName"] && (
        <FormError error={run.error} />
      )}
    </Modal>
  );
}

/* ============================================================ Détail */

function Detail({ id, onClose }: { id: string; onClose: () => void }) {
  const card = useLoPlusGiftCard(id);
  const [dialog, setDialog] = useState<Dialog | null>(null);

  if (card.isPending) return <Loading />;
  if (card.isError) return <ErrorBox error={card.error} onRetry={() => void card.refetch()} />;
  const g = card.data;
  const used = g.amountXof - g.balanceXof - (g.transfer?.amountXof ?? 0);
  const pct = Math.max(0, Math.min(100, Math.round((100 * g.balanceXof) / g.amountXof)));
  const act = (action: GiftAction) => setDialog({ action, card: g });

  const buttons: [GiftAction, string, string, string][] = [
    ["activate", "Activer", "check", "btn-primary"],
    ["reactivate", "Réactiver (identité)", "unlock", "btn-primary"],
    ["unfreeze", "Dégeler", "unlock", ""],
    ["reissue", "Réémettre le solde", "refresh", "btn-primary"],
    ["suspend", "Suspendre (client)", "pause", ""],
    ["freeze", "Bloquer (doute)", "snow", ""],
    ["block", "Bloquer définitivement", "ban", "btn-danger"],
  ];

  return (
    <div className="card cdx-detail">
      <div className="card-title">
        <div>
          <h3>Carte N° {g.code}</h3>
          <span className="sub">
            {F(g.amountXof)} · {g.format === "PHYSICAL" ? "physique" : "numérique"} ·{" "}
            {POINTS_OF_SALE[g.pv] ?? g.pv}
          </span>
        </div>
        <button type="button" className="x-btn" onClick={onClose} aria-label="Fermer le détail">
          <Icon name="x" size={15} />
        </button>
      </div>
      <div className="cdx-recto-verso">
        <Pill tone={g.statusTone}>{g.statusLabel}</Pill>
      </div>
      <div className={`cdx-big${DEAD.includes(g.status) ? " gc-dim" : ""}`}>
        <GiftCardFace amountXof={g.amountXof} size="fill" />
      </div>
      <div className="cdx-soldebox">
        <div>
          <span className="cdx-lbl">Solde disponible</span>
          <div className="cdx-solde-v">{F(g.balanceXof)}</div>
        </div>
        <div className="cdx-soldebox-r">
          <span className="muted">sur {F(g.amountXof)}</span>
          <div className="bar">
            <span style={{ width: `${pct}%` }} />
          </div>
          <span className="muted">{used > 0 ? `${F(used)} déjà utilisés` : "aucun usage"}</span>
        </div>
      </div>

      {g.freeze && (
        <Banner
          tone="warning"
          icon="snow"
          title={
            g.freeze.kind === "LITIGE"
              ? `Gelée : litige ${g.freeze.disputeId ?? ""}`
              : g.freeze.kind === "SECURITE"
                ? "Gelée pour sécurité"
                : "Blocage temporaire (doute)"
          }
        >
          {g.freeze.motif} · {g.freeze.byName} le {fmtDT(g.freeze.at)}.{" "}
          {g.freeze.kind === "LITIGE" && g.freeze.disputeId ? (
            <Link
              to="/admin/lo-plus/litiges"
              search={{ id: g.freeze.disputeId }}
              className="cli-link"
            >
              Ouvrir le litige
            </Link>
          ) : (
            "Le responsable la dégèle après vérification."
          )}
        </Banner>
      )}
      {g.suspension && (
        <Banner tone="warning" icon="pause" title="Suspendue à la demande du client">
          {g.suspension.motif} · {g.suspension.byName} le {fmtDT(g.suspension.at)}. Réactivation
          après vérification d'identité.
        </Banner>
      )}
      {g.block && (
        <Banner tone="critical" icon="ban" title={g.statusLabel}>
          {g.block.motif} · {g.block.byName} le {fmtDT(g.block.at)}.
          {g.transfer
            ? ` ${F(g.transfer.amountXof)} transférés sur la carte ${g.transfer.toCode}.`
            : " La carte ne sera jamais réactivée."}
        </Banner>
      )}
      {g.failedChecks > 0 && g.status !== "FROZEN" && (
        <Banner
          tone="warning"
          icon="shield"
          title={`${g.failedChecks} contrôle(s) d'identité échoué(s) de suite`}
        >
          Gel automatique au bout de {g.maxChecks} échecs.
        </Banner>
      )}
      {g.replaces && (
        <Banner tone="info" icon="refresh" title="Carte de remplacement">
          Elle remplace la carte {g.replaces}, perdue ou volée.
        </Banner>
      )}

      <div className="cdx-actions flex gap-8 wrap">
        {buttons
          .filter(([action]) => g.actions[action as keyof typeof g.actions])
          .map(([action, label, icon, cls]) => (
            <button
              key={action}
              type="button"
              className={`btn btn-sm ${cls}`}
              onClick={() => act(action)}
            >
              <Icon name={icon} size={13} /> {label}
            </button>
          ))}
        {!Object.values(g.actions).some(Boolean) && (
          <span className="hint">Aucune action possible avec votre rôle sur cette carte.</span>
        )}
      </div>

      <div className="cdx-sect">
        Historique d'utilisation <span className="pill pill-neutral">{g.usages.length}</span>
      </div>
      {g.usages.length ? (
        <div className="table-wrap">
          <table className="tbl-sm">
            <thead>
              <tr>
                <th>Date</th>
                <th>Point de vente</th>
                <th>Présentation</th>
                <th className="num">Montant</th>
                <th className="num">Solde après</th>
              </tr>
            </thead>
            <tbody>
              {[...g.usages].reverse().map((u) => (
                <tr key={u.id}>
                  <td className="nw">{fmtDT(u.at)}</td>
                  <td>
                    {u.channel}
                    {u.terminal && <div className="cell-sub mono">{u.terminal}</div>}
                  </td>
                  <td>
                    {METHODS[u.method]}
                    {u.disputeId && (
                      <div className="cell-sub">
                        <Link
                          to="/admin/lo-plus/litiges"
                          search={{ id: u.disputeId }}
                          className="cli-link"
                        >
                          Contestée : {u.disputeId}
                        </Link>
                      </div>
                    )}
                  </td>
                  <td className="num">{F(u.amountXof)}</td>
                  <td className="num">{F(u.balanceAfterXof)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="hint">Carte jamais utilisée.</p>
      )}

      <div className="cdx-sect">Code-barres et code de la carte</div>
      <div className="cdx-bc">
        <Barcode value={g.code} width={320} height={64} />
        <div className="cdx-code">{g.code}</div>
      </div>

      <div className="cdx-sect">Acheteur et bénéficiaire</div>
      <div className="cdx-kv">
        {g.people.map((p) => (
          <div key={p.role}>
            <span className="cdx-lbl">{p.role}</span>
            <b>{p.name ?? "Non renseigné"}</b>
            <small>{p.phone ?? "pas de téléphone"}</small>
          </div>
        ))}
      </div>
      <div className="cdx-kv">
        <div>
          <span className="cdx-lbl">Vendue le</span>
          <b>{fmtDate(g.soldOn)}</b>
          <small>{g.deliveryChannel}</small>
        </div>
        <div>
          <span className="cdx-lbl">Validité</span>
          <b>{g.activatedOn ? `jusqu'au ${fmtDate(g.validUntil)}` : "Pas encore activée"}</b>
          <small>
            {g.activatedOn
              ? `Activée le ${fmtDate(g.activatedOn)}`
              : "Valable 1 an à partir de l'activation"}
          </small>
        </div>
      </div>
      {g.message && (
        <div>
          <span className="cdx-lbl">Message personnalisé</span>
          <p className="cdx-msg">{g.message}</p>
        </div>
      )}

      {dialog && <ActionModal dialog={dialog} onClose={() => setDialog(null)} />}
    </div>
  );
}

/* ============================================================ Page */

/** Cartes cadeaux (prototype : renderCadeaux). */
export function GiftCardsPage() {
  const search = useSearch({ from: "/admin/lo-plus/cartes-cadeaux" });
  const navigate = useNavigate({ from: "/admin/lo-plus/cartes-cadeaux" });
  const [filters, setFilters] = useState({ status: "", q: "" });
  const list = useLoPlusGiftCards(filters);
  const selected = search.id ?? null;

  if (list.isPending) return <Loading />;
  if (list.isError) return <ErrorBox error={list.error} onRetry={() => void list.refetch()} />;
  const d = list.data;
  const k = d.kpis;
  const usedPct = k.soldXof ? Math.round((100 * k.usedXof) / k.soldXof) : 0;

  return (
    <>
      <ViewHead
        title="Cartes cadeaux LO"
        sub="Une carte, sept canaux : la même carte se vend et se dépense dans tous les points de contact de LO Multimédia. Chaque utilisation est contrôlée et rattachée à sa facture."
      />
      <div className="cdx-kpis">
        <Kpi
          label="Cartes vendues"
          value={N(k.soldCount)}
          foot={`${N(k.physical)} physique(s) · ${N(k.digital)} numérique(s)`}
          icon="gift"
        />
        <Kpi
          label="Somme vendue"
          value={F(k.soldXof)}
          foot={d.byValue.map((v) => `${N(v.count)} × ${N(v.value / 1000)} k`).join(" · ")}
          icon="wallet"
          tone="good"
        />
        <Kpi
          label="Somme utilisée"
          value={F(k.usedXof)}
          foot={`${usedPct} % des cartes vendues`}
          icon="check"
        />
        <Kpi
          label="Solde restant (passif)"
          value={F(k.liabilityXof)}
          foot="Dette envers les porteurs, pas du chiffre d'affaires"
          icon="coins"
        />
        <Kpi
          label="À traiter"
          value={N(k.toActivate + k.frozen)}
          foot={`${k.toActivate} à activer · ${k.frozen} gelée(s) · ${k.suspended} suspendue(s) · ${k.blocked} bloquée(s)`}
          icon="alert"
          tone={k.toActivate + k.frozen ? "warn" : "good"}
        />
      </div>

      <div className="toolbar cdx-bar">
        <div className="search-box">
          <Icon name="search" size={15} />
          <input
            aria-label="Rechercher une carte"
            placeholder="Code ou nom"
            value={filters.q}
            onChange={(event) => setFilters((f) => ({ ...f, q: event.target.value }))}
            autoComplete="off"
          />
        </div>
        <div className="seg cdx-seg">
          {STATUSES.map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={filters.status === key ? "active" : ""}
              onClick={() => setFilters((f) => ({ ...f, status: key }))}
            >
              {label}
              {key && <span className="c">{d.counts[key] ?? 0}</span>}
            </button>
          ))}
        </div>
      </div>

      <div className={`cdx-layout${selected ? " has-detail" : ""}`}>
        <div className="cdx-main">
          {d.rows.length ? (
            <div className="card cdx-tcard">
              <div className="table-wrap">
                <table className="cdx-tbl">
                  <thead>
                    <tr>
                      <th>Carte</th>
                      <th className="cdx-c-date">Vendue le</th>
                      <th>Acheteur</th>
                      <th className="cdx-c-ben">Bénéficiaire</th>
                      <th className="cdx-c-sup">Support</th>
                      <th>Statut</th>
                      <th className="num">Solde</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.rows.map((g) => (
                      <tr
                        key={g.id}
                        className={`cdx-row${selected === g.id ? " sel" : ""}${DEAD.includes(g.status) ? " cdx-off" : ""}`}
                        tabIndex={0}
                        onClick={() => void navigate({ search: { id: g.id } })}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") void navigate({ search: { id: g.id } });
                        }}
                      >
                        <td className="cell-main">
                          <b>N° {g.code}</b>
                          <small>{F(g.amountXof)}</small>
                          <small>{POINTS_OF_SALE[g.pv] ?? g.pv}</small>
                        </td>
                        <td className="cdx-c-date">{fmtDate(g.soldOn)}</td>
                        <td>{g.buyerName ?? "—"}</td>
                        <td className="cdx-c-ben">{g.beneficiaryName}</td>
                        <td className="cdx-c-sup">
                          <span className="tag">
                            {g.format === "PHYSICAL" ? "Physique" : "Numérique"}
                          </span>
                        </td>
                        <td>
                          <Pill tone={g.statusTone}>{g.statusLabel}</Pill>
                        </td>
                        <td className="num">{F(g.balanceXof)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td>
                        <b>
                          {N(d.rows.length)} carte{d.rows.length > 1 ? "s" : ""}
                        </b>
                      </td>
                      <td className="cdx-c-date" />
                      <td />
                      <td className="cdx-c-ben" />
                      <td className="cdx-c-sup" />
                      <td />
                      <td className="num">
                        <b>{F(d.rows.reduce((t, g) => t + g.balanceXof, 0))}</b>
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          ) : (
            <div className="card">
              <EmptyState title="Aucune carte ne correspond" sub="Élargissez les filtres.">
                <button
                  type="button"
                  className="btn"
                  onClick={() => setFilters({ status: "", q: "" })}
                >
                  Effacer les filtres
                </button>
              </EmptyState>
            </div>
          )}
        </div>
        {selected && (
          <aside className="cdx-side">
            <Detail id={selected} onClose={() => void navigate({ search: {} })} />
          </aside>
        )}
      </div>
    </>
  );
}
