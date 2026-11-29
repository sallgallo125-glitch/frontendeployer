import { Link, useParams } from "@tanstack/react-router";
import { useState } from "react";

import { LoyaltyCardFace } from "@/domains/loyalty";
import { apiErrorFields } from "@/lib/api-client";

import { useStaff } from "../components/contexts";
import { FormError, GiftLink } from "../components/shared";
import { useToast } from "../components/contexts";
import {
  Banner,
  EmptyState,
  ErrorBox,
  Field,
  Icon,
  Loading,
  Modal,
  Pill,
  RightButton,
  TierPill,
  ViewHead,
} from "../components/ui";
import { F, N, fmtDT, fmtDate, fmtMult, fmtPts } from "../format";
import {
  useAdjustPoints,
  useBlockCard,
  useDecideAdjustment,
  useLoPlusClient,
  useMigrateCard,
  useUnblockCard,
} from "../hooks";
import type { ClientDetail } from "../schemas";

const TIER_COLORS: Record<string, string> = {
  BLEU: "#2f5fd0",
  SILVER: "#9ca3af",
  GOLD: "#c7862a",
  PLATINUM: "#8b8f98",
};

const MOVEMENT_LABELS: Record<string, [string, string]> = {
  CREDIT: ["Gain", "good"],
  DEBIT: ["Débit", "critical"],
  CONVERSION: ["Conversion", "info"],
  EXPIRATION: ["Expiration", "warning"],
  ADJUSTMENT: ["Ajustement", "neutral"],
  REGULARIZATION: ["Régularisation", "neutral"],
};

const SOURCES: Record<string, string> = {
  achat: "Achat",
  badge: "Badge",
  defi: "Défi",
  parrainage: "Parrainage",
  partage: "Partage",
  ajustement: "Ajustement manuel",
};

const signed = (n: number) => `${n > 0 ? "+" : "−"}${N(Math.abs(n))}`;

type Tab = "apercu" | "points" | "cadeaux" | "parrainage";

/* ============================================================ Modales */

function AdjustModal({ client, onClose }: { client: ClientDetail; onClose: () => void }) {
  const adjust = useAdjustPoints();
  const toast = useToast();
  const [sense, setSense] = useState<1 | -1>(1);
  const [points, setPoints] = useState("");
  const [motif, setMotif] = useState("");
  const n = Math.floor(Number(points) || 0);
  const aboveThreshold = client.quatreYeux && n > client.seuilAjustement;

  return (
    <Modal
      title="Ajuster les points"
      sub="Correction ou geste commercial, toujours avec un motif"
      width="min(640px,96vw)"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Annuler
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={adjust.isPending || n <= 0 || motif.trim().length < 10}
            onClick={() =>
              adjust.mutate(
                { id: client.id, points: sense * n, motif },
                {
                  onSuccess: (result) => {
                    toast(
                      result.applied ? "Ajustement appliqué" : "Demande envoyée au second valideur",
                      result.applied ? "good" : "warning",
                    );
                    onClose();
                  },
                },
              )
            }
          >
            <Icon name="check" /> Valider
          </button>
        </>
      }
    >
      <div className="cli-cv-top">
        <div>
          <b>{client.name}</b>{" "}
          <TierPill
            name={client.tierName}
            color={TIER_COLORS[client.tierCode] ?? "var(--accent)"}
          />
        </div>
        <div className="cli-cv-solde">
          Solde : <b>{N(client.points ?? 0)} pts</b>
        </div>
      </div>
      {client.block && (
        <Banner tone="warning" title="Carte non active">
          Les points peuvent être ajustés, mais le client ne pourra pas les utiliser tant que la
          carte n'est pas réactivée.
        </Banner>
      )}
      <div className="field">
        <label>Sens de l'ajustement</label>
        <div className="chipset" role="radiogroup" aria-label="Sens de l'ajustement">
          <input
            type="radio"
            name="adj-sens"
            id="adj-plus"
            checked={sense === 1}
            onChange={() => setSense(1)}
          />
          <label htmlFor="adj-plus">Ajouter des points</label>
          <input
            type="radio"
            name="adj-sens"
            id="adj-moins"
            checked={sense === -1}
            onChange={() => setSense(-1)}
          />
          <label htmlFor="adj-moins">Retirer des points</label>
        </div>
      </div>
      <Field label="Nombre de points">
        <input
          type="number"
          min={1}
          step={1}
          inputMode="numeric"
          placeholder="ex. 50"
          aria-label="Nombre de points"
          value={points}
          onChange={(event) => setPoints(event.target.value)}
        />
      </Field>
      <Field
        label="Motif (obligatoire, 10 caractères minimum)"
        hint={
          <span style={motif.trim().length >= 10 ? { color: "var(--good)" } : undefined}>
            {motif.trim().length} / 10 caractères · le motif est conservé dans le journal d'audit.
          </span>
        }
      >
        <textarea
          rows={3}
          aria-label="Motif de l'ajustement"
          placeholder="Ex. : geste commercial après un retard de livraison, erreur de saisie sur la facture…"
          value={motif}
          onChange={(event) => setMotif(event.target.value)}
        />
      </Field>
      {n > 0 &&
        (aboveThreshold ? (
          <Banner tone="warning" title="Demande à faire valider">
            {N(n)} points dépassent le seuil de {N(client.seuilAjustement)}. Le solde ne change pas
            maintenant : la demande part chez un second valideur.
          </Banner>
        ) : (
          <Banner tone="info" title="Appliqué tout de suite">
            {sense > 0 ? "Crédit" : "Retrait"} de {fmtPts(n)} sous le seuil de{" "}
            {N(client.seuilAjustement)} points.
            {sense < 0 &&
              " Si le solde est insuffisant, le reste devient une dette apurée par les prochains gains."}
          </Banner>
        ))}
      <div className="cli-note">
        <Icon name="eye" size={14} />
        <span>
          <b>Quatre yeux.</b> Jusqu'à {N(client.seuilAjustement)} points, l'ajustement est appliqué
          tout de suite. Au-delà, il devient une <b>demande</b> qu'un autre utilisateur habilité
          doit valider : la personne qui demande ne peut pas valider.
        </span>
      </div>
      {adjust.isError && <FormError error={adjust.error} />}
    </Modal>
  );
}

const BLOCK_OPTIONS = [
  {
    key: "doute",
    icon: "clock",
    title: "Bloquer temporairement (doute)",
    tone: "var(--warning)",
    text: "Un usage paraît suspect et il faut vérifier. Le blocage est temporaire : le responsable le lève ou le transforme en blocage définitif. Aucun point n'est perdu.",
  },
  {
    key: "demande_client",
    icon: "user",
    title: "Bloquer à la demande du client",
    tone: "var(--info)",
    text: "Le client demande lui-même la suspension de sa carte. Elle ne sera réactivée qu'après vérification d'identité : nom, 4 derniers chiffres du téléphone et date de naissance.",
  },
  {
    key: "definitif",
    icon: "ban",
    title: "Déclarer perdue, volée ou frauduleuse",
    tone: "var(--critical)",
    text: "Blocage définitif : la carte ne se réactive jamais. Une nouvelle carte est émise ; le solde et l'historique sont conservés.",
  },
] as const;

function BlockModal({ client, onClose }: { client: ClientDetail; onClose: () => void }) {
  const block = useBlockCard();
  const toast = useToast();
  const onlyDoubt = !client.rights.block;
  const [choice, setChoice] = useState<(typeof BLOCK_OPTIONS)[number]["key"]>("doute");
  const [definitive, setDefinitive] = useState<"perte" | "vol" | "fraude">("perte");
  const [motif, setMotif] = useState("");
  const type = choice === "definitif" ? definitive : choice;
  const fieldError = apiErrorFields(block.error)?.["motif"];

  return (
    <Modal
      title="Bloquer la carte de fidélité"
      sub="Trois situations distinctes : choisissez celle qui correspond"
      width="min(720px,96vw)"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Annuler
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={block.isPending}
            onClick={() =>
              block.mutate(
                { id: client.id, type, motif },
                {
                  onSuccess: () => {
                    toast(
                      choice === "definitif" ? "Carte bloquée définitivement" : "Carte bloquée",
                      "warning",
                    );
                    onClose();
                  },
                },
              )
            }
          >
            <Icon name="ban" />{" "}
            {choice === "definitif" ? "Bloquer définitivement" : "Bloquer la carte"}
          </button>
        </>
      }
    >
      <div className="cli-cv-top">
        <div>
          <b>{client.name}</b>
        </div>
        <div className="cli-cv-solde">
          Carte <span className="mono">{client.cardNumber}</span> · {N(client.points ?? 0)} pts
          conservés
        </div>
      </div>
      {onlyDoubt && (
        <div className="cli-note">
          <Icon name="info" size={14} />
          <span>
            Votre rôle permet seulement de bloquer temporairement (doute). Le blocage à la demande
            du client ou définitif est réservé à la fidélité et à la direction.
          </span>
        </div>
      )}
      <div className="cli-bts" role="radiogroup" aria-label="Type de blocage">
        {BLOCK_OPTIONS.filter((o) => !onlyDoubt || o.key === "doute").map((o) => (
          <label
            key={o.key}
            className={`cli-bt${choice === o.key ? " sel" : ""}`}
            style={{ ["--bt" as string]: o.tone }}
          >
            <input
              type="radio"
              name="blk-type"
              value={o.key}
              checked={choice === o.key}
              onChange={() => setChoice(o.key)}
            />
            <span className="cli-bt-i">
              <Icon name={o.icon} size={18} />
            </span>
            <span>
              <b>{o.title}</b>
              <small>{o.text}</small>
            </span>
          </label>
        ))}
      </div>
      {choice === "definitif" && (
        <div className="field">
          <label>Nature du blocage définitif</label>
          <div className="chipset">
            {(["perte", "vol", "fraude"] as const).map((k) => (
              <span key={k}>
                <input
                  type="radio"
                  name="blk-def"
                  id={`bd-${k}`}
                  checked={definitive === k}
                  onChange={() => setDefinitive(k)}
                />
                <label htmlFor={`bd-${k}`}>
                  {k === "perte" ? "Perdue" : k === "vol" ? "Volée" : "Fraude avérée"}
                </label>
              </span>
            ))}
          </div>
        </div>
      )}
      <Field
        label="Motif (obligatoire)"
        hint="5 caractères minimum · conservé dans le journal d'audit."
        error={fieldError}
      >
        <textarea
          rows={3}
          aria-label="Motif du blocage"
          aria-invalid={Boolean(fieldError)}
          placeholder="Ex. : deux passages simultanés à Dakar et à Thiès"
          value={motif}
          onChange={(event) => setMotif(event.target.value)}
        />
      </Field>
      {block.isError && !fieldError && <FormError error={block.error} />}
    </Modal>
  );
}

function UnblockModal({
  client,
  onClose,
  onReplace,
}: {
  client: ClientDetail;
  onClose: () => void;
  onReplace: () => void;
}) {
  const unblock = useUnblockCard();
  const toast = useToast();
  const [identity, setIdentity] = useState({
    fullName: "",
    phoneLast4: "",
    birthDate: "",
    motif: "",
  });
  const block = client.block;
  if (!block) return null;
  const isDoubt = block.type === "doute";
  const isClient = block.type === "demande_client";
  const set = (key: keyof typeof identity, value: string) =>
    setIdentity((i) => ({ ...i, [key]: value }));

  return (
    <Modal
      title={
        block.definitive
          ? "Carte bloquée définitivement"
          : isClient
            ? "Débloquer après vérification d'identité"
            : "Lever le blocage (responsable)"
      }
      sub={block.label}
      width="min(600px,96vw)"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Annuler
          </button>
          {block.definitive ? (
            <button type="button" className="btn btn-primary" onClick={onReplace}>
              <Icon name="refresh" /> Émettre une nouvelle carte
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              disabled={unblock.isPending || (isDoubt && !client.rights.decide)}
              onClick={() =>
                unblock.mutate(
                  { id: client.id, identity },
                  {
                    onSuccess: () => {
                      toast("Carte réactivée");
                      onClose();
                    },
                  },
                )
              }
            >
              <Icon name="unlock" /> {isClient ? "Vérifier et réactiver" : "Lever le blocage"}
            </button>
          )}
        </>
      }
    >
      <div
        className="cli-bt-info"
        style={{
          ["--bt" as string]: block.tone === "critical" ? "var(--critical)" : "var(--warning)",
        }}
      >
        <b>{block.label}</b>
        <span>
          Motif : {block.motif} · par {block.byName} le {fmtDT(block.at)}
        </span>
        <span>{block.help}</span>
      </div>
      {block.definitive && (
        <Banner tone="critical" title="Réactivation impossible">
          Une carte perdue, volée ou frauduleuse ne se réactive jamais : c'est ce qui protège le
          client. Émettez une nouvelle carte, le solde et l'historique suivent.
        </Banner>
      )}
      {isClient && (
        <>
          <div className="cli-note">
            <Icon name="info" size={14} />
            <span>
              Vérifiez l'identité du client au comptoir avant de réactiver : les trois informations
              doivent correspondre à la fiche.
            </span>
          </div>
          <Field label="Nom complet du client">
            <input
              aria-label="Nom complet du client"
              autoComplete="off"
              placeholder="Prénom NOM"
              value={identity.fullName}
              onChange={(e) => set("fullName", e.target.value)}
            />
          </Field>
          <div className="form-row">
            <Field label="4 derniers chiffres du téléphone">
              <input
                aria-label="4 derniers chiffres du téléphone"
                inputMode="numeric"
                maxLength={4}
                placeholder="ex. 4567"
                value={identity.phoneLast4}
                onChange={(e) => set("phoneLast4", e.target.value)}
              />
            </Field>
            <Field label="Date de naissance">
              <input
                aria-label="Date de naissance"
                type="date"
                value={identity.birthDate}
                onChange={(e) => set("birthDate", e.target.value)}
              />
            </Field>
          </div>
        </>
      )}
      {isDoubt &&
        (client.rights.decide ? (
          <>
            <div className="cli-note">
              <Icon name="info" size={14} />
              <span>
                Blocage temporaire : le responsable a vérifié l'usage suspect et lève le blocage.
                Indiquez ce qui a été vérifié.
              </span>
            </div>
            <Field
              label="Vérification effectuée (obligatoire)"
              hint="5 caractères minimum · conservé dans le journal d'audit."
            >
              <textarea
                rows={3}
                aria-label="Vérification effectuée"
                placeholder="Ex. : le client a confirmé les deux passages, ticket vérifié en boutique"
                value={identity.motif}
                onChange={(e) => set("motif", e.target.value)}
              />
            </Field>
          </>
        ) : (
          <Banner tone="warning" title="Réservé au responsable">
            Seul un responsable lève un blocage pour doute.
          </Banner>
        ))}
      {unblock.isError && <FormError error={unblock.error} />}
    </Modal>
  );
}

function MigrateModal({ client, onClose }: { client: ClientDetail; onClose: () => void }) {
  const migrate = useMigrateCard();
  const toast = useToast();
  const [motif, setMotif] = useState(client.block?.definitive ? client.block.motif : "");
  const [done, setDone] = useState<{ old: string; current: string } | null>(null);

  if (done) {
    return (
      <Modal
        title="Carte remplacée"
        onClose={onClose}
        footer={
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Terminer
          </button>
        }
      >
        <Banner tone="good" title="Carte remplacée">
          L'ancien numéro est désactivé. Le solde et tout l'historique de {client.name} ont été
          conservés.
        </Banner>
        <div className="stat-line">
          <span>Ancien numéro</span>
          <b className="mono" style={{ textDecoration: "line-through" }}>
            {done.old}
          </b>
        </div>
        <div className="stat-line">
          <span>Nouveau numéro</span>
          <b className="mono">{done.current}</b>
        </div>
        <div className="stat-line">
          <span>Motif</span>
          <b>{motif}</b>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      title="Remplacer la carte"
      sub="Carte perdue, volée ou abîmée : le solde et l'historique sont conservés"
      width="min(600px,96vw)"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Annuler
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={migrate.isPending}
            onClick={() =>
              migrate.mutate(
                { id: client.id, motif },
                {
                  onSuccess: (updated) => {
                    toast("Carte remplacée : le solde a suivi");
                    setDone({ old: client.cardNumber, current: updated.cardNumber });
                  },
                },
              )
            }
          >
            <Icon name="refresh" /> Remplacer la carte
          </button>
        </>
      }
    >
      {client.block?.definitive && (
        <Banner tone="critical" title={client.block.label}>
          Cette carte est bloquée définitivement : la nouvelle carte est la seule issue. Le solde et
          l'historique suivent.
        </Banner>
      )}
      <div className="cli-mig">
        <div>
          <small>Carte actuelle</small>
          <b className="mono">{client.cardNumber}</b>
        </div>
        <span>
          <Icon name="arrowRight" size={18} />
        </span>
        <div>
          <small>Nouvelle carte</small>
          <b className="mono">générée à la validation</b>
        </div>
      </div>
      <ul className="cli-list-b">
        <li>
          Un nouveau numéro à 12 chiffres (avec clé de contrôle) est attribué ; l'ancien est{" "}
          <b>désactivé définitivement</b>.
        </li>
        <li>
          Le <b>solde ({N(client.points ?? 0)} pts) et l'historique suivent le client</b> :{" "}
          {client.lots.length} lot(s) de points, badges et palier {client.tierName} sont conservés.
        </li>
        <li>La nouvelle carte est active tout de suite, même si l'ancienne était bloquée.</li>
      </ul>
      <Field
        label="Motif du remplacement (obligatoire)"
        hint="5 caractères minimum · conservé dans le journal d'audit et dans l'historique des cartes."
      >
        <textarea
          rows={3}
          aria-label="Motif du remplacement"
          placeholder="Ex. : carte perdue, déclarée hier au magasin Prestige"
          value={motif}
          onChange={(e) => setMotif(e.target.value)}
        />
      </Field>
      {migrate.isError && <FormError error={migrate.error} />}
    </Modal>
  );
}

/* ============================================================ Onglets */

function TabOverview({ client }: { client: ClientDetail }) {
  const tier = client.tier;
  return (
    <>
      <div className="grid grid-2">
        <div className="card">
          <div className="card-title">
            <h3>Avantages du palier {tier.name}</h3>
            <TierPill name={tier.name} color={TIER_COLORS[tier.code] ?? "var(--accent)"} />
          </div>
          <div className="stat-line">
            <span>Points sur chaque achat</span>
            <b>{fmtMult(tier.multiplier)}</b>
          </div>
          <div className="stat-line">
            <span>Validité des points</span>
            <b>{tier.validity} mois</b>
          </div>
          <div className="stat-line">
            <span>Bon d'anniversaire</span>
            <b>{tier.birthdayVoucherXof ? F(tier.birthdayVoucherXof) : "—"}</b>
          </div>
          <div className="cli-next">
            {client.nextTierName ? (
              <>
                <b>
                  Au palier {client.nextTierName} (encore {F(client.remainingXof)}) :
                </b>{" "}
                voir les avantages dans « Paliers et règles ».
              </>
            ) : (
              "Palier maximum : tous les avantages sont acquis."
            )}
          </div>
        </div>
        <div className="card">
          <div className="card-title">
            <h3>Prochaines échéances</h3>
            <span className="sub">{client.lots.length + client.pending.length} élément(s)</span>
          </div>
          <div className="timeline">
            {client.pending.map((p) => (
              <div key={p.id} className="tl-item">
                <div className="tl-icon" style={{ color: "var(--info)" }}>
                  <Icon name="sparkles" size={14} />
                </div>
                <div className="tl-text">
                  <p style={{ color: "var(--text)" }}>
                    Crédit de {fmtPts(p.points)} : {p.label}
                  </p>
                </div>
                <div className="tl-time">{fmtDate(p.creditOn)}</div>
              </div>
            ))}
            {client.lots.slice(0, 4).map((l) => (
              <div key={l.id} className="tl-item">
                <div
                  className="tl-icon"
                  style={l.daysLeft <= 30 ? { color: "var(--warning)" } : undefined}
                >
                  <Icon name="clock" size={14} />
                </div>
                <div className="tl-text">
                  <p style={{ color: "var(--text)" }}>Expiration de {fmtPts(l.remaining)}</p>
                </div>
                <div className="tl-time">{fmtDate(l.expiresOn)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-title">
          <h3>Dernières activités</h3>
        </div>
        {client.movements.length ? (
          <div className="table-wrap">
            <table className="tbl-sm">
              <tbody>
                {client.movements.slice(0, 8).map((m) => {
                  const [label, tone] = MOVEMENT_LABELS[m.type] ?? [m.type, "neutral"];
                  return (
                    <tr key={m.id}>
                      <td style={{ width: 96 }}>{fmtDate(m.date)}</td>
                      <td style={{ width: 120 }}>
                        <Pill tone={tone}>{label}</Pill>
                      </td>
                      <td>{m.label}</td>
                      <td className={`num ${m.points > 0 ? "cli-pos" : "cli-neg"}`}>
                        <b>{signed(m.points)} pts</b>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="Aucune activité"
            sub="Le client n'a encore ni gagné ni dépensé de points."
          />
        )}
      </div>
    </>
  );
}

function TabPoints({ client }: { client: ClientDetail }) {
  const decide = useDecideAdjustment();
  const toast = useToast();
  const pending = client.adjustments.filter((a) => a.status === "attente");
  const total = client.lots.reduce((t, l) => t + l.remaining, 0);
  return (
    <>
      {pending.map((a) => (
        <div key={a.id} className="banner banner-warning">
          <Icon name="scale" size={17} />
          <div>
            <b>Ajustement de {signed(a.points)} pts en attente d'un second valideur</b>
            <p>
              « {a.motif} » · demandé par {a.byName} le {fmtDT(a.at)}. Les points ne sont pas encore{" "}
              {a.points > 0 ? "crédités" : "retirés"}.
            </p>
            <div className="dsh-btns" style={{ marginTop: 6 }}>
              {a.canDecide ? (
                <>
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    disabled={decide.isPending}
                    onClick={() =>
                      decide.mutate(
                        { id: a.id, approve: true },
                        { onSuccess: () => toast("Ajustement validé et appliqué") },
                      )
                    }
                  >
                    Valider
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={decide.isPending}
                    onClick={() =>
                      decide.mutate(
                        { id: a.id, approve: false },
                        { onSuccess: () => toast("Ajustement refusé", "warning") },
                      )
                    }
                  >
                    Refuser
                  </button>
                </>
              ) : (
                <span className="pill pill-neutral">
                  <Icon name="lock" size={11} />{" "}
                  {a.mine ? "Vous ne pouvez pas valider votre propre demande" : a.why}
                </span>
              )}
            </div>
          </div>
        </div>
      ))}
      {client.debtPoints > 0 && (
        <Banner tone="critical" title={`Dette de points : ${N(client.debtPoints)} pts`}>
          Après un retour, ces points avaient déjà été dépensés. Les prochains points gagnés servent
          d'abord à apurer cette dette.
        </Banner>
      )}
      <div className="card">
        <div className="card-title">
          <h3>Lots de points actifs</h3>
          <span className="sub">
            {client.lots.length} lot(s) · {N(total)} pts · classés par date d'expiration (FIFO)
          </span>
        </div>
        <div className="cli-note">
          <Icon name="info" size={14} />
          <span>
            Chaque gain crée un lot qui expire 12 mois (Bleu, Silver) ou 24 mois (Gold, Platinium)
            après, selon le palier au moment du gain. Débit FIFO : les points qui expirent d'abord
            sont consommés d'abord.
          </span>
        </div>
        {client.lots.length ? (
          <div className="table-wrap mt-8">
            <table className="tbl-sm">
              <thead>
                <tr>
                  <th className="num">Ordre</th>
                  <th>Acquis le</th>
                  <th>Origine</th>
                  <th className="num">Restant / gagné</th>
                  <th>Expire le</th>
                  <th>Échéance</th>
                </tr>
              </thead>
              <tbody>
                {client.lots.map((l, index) => (
                  <tr key={l.id}>
                    <td className="num">{index + 1}</td>
                    <td>{fmtDate(l.acquiredOn)}</td>
                    <td>{SOURCES[l.source] ?? l.source}</td>
                    <td className="num">
                      <b>{N(l.remaining)}</b> <span className="muted">/ {N(l.points)}</span>
                    </td>
                    <td>{fmtDate(l.expiresOn)}</td>
                    <td>
                      <Pill tone={l.daysLeft <= 30 ? "warning" : "neutral"}>
                        expire dans {l.daysLeft} j
                      </Pill>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="Aucun lot actif" sub="Le client n'a pas de points disponibles." />
        )}
      </div>
      <div className="card">
        <div className="card-title">
          <h3>Mouvements de points</h3>
          <span className="sub">{client.movements.length} derniers mouvements</span>
        </div>
        {client.movements.length ? (
          <div className="table-wrap">
            <table className="tbl-sm">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Détail</th>
                  <th className="num">Points</th>
                  <th className="num">Solde après</th>
                </tr>
              </thead>
              <tbody>
                {client.movements.map((m) => {
                  const [label, tone] = MOVEMENT_LABELS[m.type] ?? [m.type, "neutral"];
                  return (
                    <tr key={m.id}>
                      <td style={{ whiteSpace: "nowrap" }}>{fmtDate(m.date)}</td>
                      <td>
                        <Pill tone={tone}>{label}</Pill>
                      </td>
                      <td>{m.label}</td>
                      <td className={`num ${m.points > 0 ? "cli-pos" : "cli-neg"}`}>
                        <b>{signed(m.points)}</b>
                      </td>
                      <td className="num">{N(m.balanceAfter)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="Aucun mouvement" />
        )}
      </div>
    </>
  );
}

function TabGiftCards({ client }: { client: ClientDetail }) {
  return (
    <div className="card">
      <div className="card-title">
        <h3>Cartes cadeaux</h3>
        <span className="sub">Achetées ou reçues par le client</span>
      </div>
      {client.giftCards.length ? (
        <div className="table-wrap">
          <table className="tbl-sm">
            <thead>
              <tr>
                <th>Carte</th>
                <th>Rôle</th>
                <th className="num">Valeur</th>
                <th className="num">Solde</th>
                <th>Statut</th>
                <th>Valable jusqu'au</th>
              </tr>
            </thead>
            <tbody>
              {client.giftCards.map((g) => (
                <tr key={g.id}>
                  <td>
                    <GiftLink id={g.id} code={g.code} />
                  </td>
                  <td>{g.role}</td>
                  <td className="num">{F(g.amountXof)}</td>
                  <td className="num">{F(g.balanceXof)}</td>
                  <td>
                    <Pill tone={g.statusTone}>{g.statusLabel}</Pill>
                  </td>
                  <td>{fmtDate(g.validUntil)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          title="Aucune carte cadeau"
          sub="Ce client n'a ni acheté ni reçu de carte cadeau."
        />
      )}
    </div>
  );
}

function TabReferral({ client }: { client: ClientDetail }) {
  const earned = client.badges.filter((b) => b.earnedOn).length;
  return (
    <div className="grid grid-2">
      <div className="card">
        <div className="card-title">
          <h3>Parrainage</h3>
          <span className="sub">
            Code <b className="mono">{client.referralCode}</b>
          </span>
        </div>
        {client.referredBy && (
          <div className="stat-line">
            <span>Parrainé(e) par</span>
            <b>{client.referredBy}</b>
          </div>
        )}
        {client.referrals.length ? (
          client.referrals.map((r) => (
            <div key={r.id} className="stat-line">
              <span>
                {r.name} ·{" "}
                {r.status === "ACTIVE"
                  ? `actif depuis le ${fmtDate(r.date)}`
                  : `inscrit le ${fmtDate(r.date)}, en attente du premier achat`}
              </span>
              <b className={r.status === "ACTIVE" ? "cli-pos" : ""}>
                {r.status === "ACTIVE" ? `+${r.points} pts` : "en attente"}
              </b>
            </div>
          ))
        ) : (
          <EmptyState title="Aucun filleul" />
        )}
      </div>
      <div className="card">
        <div className="card-title">
          <h3>Badges</h3>
          <span className="sub">
            {earned} sur {client.badges.length}
          </span>
        </div>
        <div className="cli-badges">
          {client.badges.map((b) => (
            <div
              key={b.code}
              className={`cli-badge${b.earnedOn ? "" : " off"}`}
              title={b.condition}
              style={b.earnedOn ? undefined : { opacity: 0.5, filter: "grayscale(1)" }}
            >
              <span className="cli-badge-i">
                <Icon name={b.earnedOn ? "medal" : "lock"} size={16} />
              </span>
              <span>
                <b>{b.label}</b>
                <small>{b.earnedOn ? `Obtenu le ${fmtDate(b.earnedOn)}` : b.condition}</small>
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================================================ Page */

/** Fiche Client 360° (prototype : renderClientFiche). */
export function ClientPage() {
  const { id } = useParams({ from: "/admin/lo-plus/clients/$id" });
  const client = useLoPlusClient(id);
  const { profile } = useStaff();
  const [tab, setTab] = useState<Tab>("apercu");
  const [dialog, setDialog] = useState<"adjust" | "block" | "unblock" | "migrate" | null>(null);

  if (client.isPending) return <Loading />;
  if (client.isError)
    return <ErrorBox error={client.error} onRetry={() => void client.refetch()} />;
  const c = client.data;

  if (profile.current.noPerso) {
    return (
      <>
        <ViewHead
          title="Fiche client masquée"
          sub="Données techniques uniquement"
          actions={
            <Link to="/admin/lo-plus/clients" className="btn">
              <Icon name="users" /> Retour à la liste
            </Link>
          }
        />
        <Banner tone="warning" icon="lock" title="Accès aux données personnelles refusé">
          Le rôle « {profile.current.role} » gère la plateforme mais ne voit ni le nom, ni les
          coordonnées, ni les soldes, ni les achats des clients.
        </Banner>
        <div className="card">
          <div className="cli-hero-main">
            <div className="cli-h-top">
              <h2>{c.name}</h2>
              <TierPill name={c.tierName} color={TIER_COLORS[c.tierCode] ?? "var(--accent)"} />
            </div>
            <div className="stat-line">
              <span>Carte</span>
              <b className="mono">{c.cardNumber}</b>
            </div>
            <div className="stat-line">
              <span>Créée le</span>
              <b>{fmtDate(c.createdAt)}</b>
            </div>
            <div className="stat-line">
              <span>Canal de création</span>
              <b>{c.channel}</b>
            </div>
          </div>
        </div>
      </>
    );
  }

  const blocked = Boolean(c.block);
  const blockLabel = !blocked
    ? "Bloquer la carte"
    : c.block?.type === "doute"
      ? "Lever le blocage (responsable)"
      : c.block?.type === "demande_client"
        ? "Débloquer après vérification d'identité"
        : "Blocage définitif : voir";
  const limited = [c.rights.adjust, c.rights.block].filter((x) => !x).length;

  const TABS: [Tab, string, string, number][] = [
    ["apercu", "Aperçu", "grid", 0],
    ["points", "Points", "coins", c.adjustments.filter((a) => a.status === "attente").length],
    ["cadeaux", "Cartes cadeaux", "gift", c.giftCards.length],
    ["parrainage", "Parrainage et badges", "heart", c.referrals.length],
  ];

  return (
    <>
      <div className="cli-crumb">
        <Link to="/admin/lo-plus/clients">
          <Icon name="users" size={13} /> Clients et cartes
        </Link>{" "}
        <span>/</span> <b>{c.name}</b>
        <span className="muted small">{c.id}</span>
      </div>

      <div className="card cli-hero">
        <div className="cli-hero-card">
          <LoyaltyCardFace
            cardNumber={c.cardNumber}
            memberName={c.name}
            points={c.points}
            tierCode={c.tierCode}
            status={blocked ? "BLOCKED" : "ACTIVE"}
            size="fill"
          />
          <div className="cli-card-cap">
            Client depuis le {fmtDate(c.createdAt)}
            {c.oldCards.length ? ` · ${c.oldCards.length} carte(s) remplacée(s)` : ""}
          </div>
        </div>
        <div className="cli-hero-main">
          <div className="cli-h-top">
            <h2>{c.name}</h2>
            <TierPill name={c.tierName} color={TIER_COLORS[c.tierCode] ?? "var(--accent)"} />
            {c.block ? (
              <Pill tone={c.block.tone}>{c.block.short}</Pill>
            ) : (
              <Pill tone="good">Carte active</Pill>
            )}
            {c.lmcareName ? (
              <span className="pill pill-info" title={c.lmcareName}>
                <Icon name="shield" size={11} /> LMCARE
              </span>
            ) : (
              <span className="tag" title="Aucun contrat de protection">
                Sans LMCARE
              </span>
            )}
          </div>
          <div className="cli-meta">
            <span>
              <Icon name="phone" size={13} /> {c.phone}
            </span>
            <span>
              <Icon name="mail" size={13} /> {c.email ?? "e-mail non renseigné"}
            </span>
            <span>
              <Icon name="pin" size={13} /> {c.commune}
            </span>
            <span>
              <Icon name="cake" size={13} />{" "}
              {c.birthDate ? `né(e) le ${fmtDate(c.birthDate)}` : "naissance non renseignée"}
            </span>
            <span>
              <Icon name="cal" size={13} /> Client depuis le {fmtDate(c.createdAt)} · créé via{" "}
              {c.channel}
            </span>
            <span>
              <Icon name="heart" size={13} /> Code parrain <b className="mono">{c.referralCode}</b>
              {c.referrals.length ? ` · ${c.referrals.length} filleul(s)` : ""}
            </span>
          </div>
          {c.block && (
            <Banner
              tone={c.block.tone === "critical" ? "critical" : "warning"}
              title={c.block.label}
            >
              {c.block.help} Motif : {c.block.motif} · par {c.block.byName} le {fmtDT(c.block.at)}.
              Les points sont conservés mais aucun point n'est crédité, aucune conversion n'est
              possible et le QR de l'application est refusé.
            </Banner>
          )}
          <div className="cli-prog">
            <div className="cli-prog-h">
              <span>
                Palier <b>{c.tierName}</b>
              </span>
              <span>
                {c.nextTierName
                  ? `${c.nextTierName} : encore ${F(c.remainingXof)}`
                  : "Palier maximum"}
              </span>
            </div>
            <div className="bar cli-bar">
              <span style={{ width: `${c.percent}%` }} />
            </div>
            <div className="cli-prog-l">
              {F(c.spend12mXof)} d'achats éligibles sur les 12 derniers mois
            </div>
          </div>
          <div className="cli-stats">
            <div className="cli-stat">
              <small>Solde</small>
              <b>{N(c.points ?? 0)} pts</b>
              <span>{F(c.pointsValueXof ?? 0)}</span>
            </div>
            <div className="cli-stat">
              <small>En attente</small>
              <b>{N(c.pendingPoints)} pts</b>
              <span>crédit 24 h après livraison</span>
            </div>
            <div className="cli-stat">
              <small>Expirent bientôt</small>
              <b className={c.expiringPoints ? "cli-warn" : ""}>{N(c.expiringPoints)} pts</b>
              <span>sous 30 jours</span>
            </div>
            <div className="cli-stat">
              <small>Dette</small>
              <b className={c.debtPoints ? "cli-neg" : ""}>{N(c.debtPoints)} pts</b>
              <span>apurée par les gains</span>
            </div>
          </div>
        </div>
      </div>

      <div className="cli-actions">
        <RightButton
          allowed={c.rights.adjust}
          why={c.rights.whyAdjust}
          icon="scale"
          onClick={() => setDialog("adjust")}
        >
          Ajuster
        </RightButton>
        <RightButton
          allowed={blocked ? c.rights.block : c.rights.block || c.rights.gel}
          why={c.rights.whyBlock}
          icon={blocked ? "unlock" : "ban"}
          onClick={() => setDialog(blocked ? "unblock" : "block")}
        >
          {blockLabel}
        </RightButton>
        <RightButton
          allowed={c.rights.block}
          why={c.rights.whyBlock}
          icon="refresh"
          className={`btn${c.block?.definitive ? " btn-primary" : ""}`}
          onClick={() => setDialog("migrate")}
        >
          Remplacer la carte
        </RightButton>
      </div>
      {limited > 0 && (
        <div className="cli-note">
          <Icon name="info" size={14} />
          <span>
            {profile.current.role} : certaines actions sont désactivées. Survolez un bouton grisé
            pour lire la raison.
          </span>
        </div>
      )}

      <div className="tabbar" role="tablist">
        {TABS.map(([key, label, icon, count]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            className={`tabbtn${tab === key ? " active" : ""}`}
            onClick={() => setTab(key)}
          >
            <Icon name={icon} /> {label}
            {count > 0 && <span className="nav-badge">{count}</span>}
          </button>
        ))}
      </div>
      <div className="cli-tab">
        {tab === "apercu" && <TabOverview client={c} />}
        {tab === "points" && <TabPoints client={c} />}
        {tab === "cadeaux" && <TabGiftCards client={c} />}
        {tab === "parrainage" && <TabReferral client={c} />}
      </div>

      {dialog === "adjust" && <AdjustModal client={c} onClose={() => setDialog(null)} />}
      {dialog === "block" && <BlockModal client={c} onClose={() => setDialog(null)} />}
      {dialog === "unblock" && (
        <UnblockModal
          client={c}
          onClose={() => setDialog(null)}
          onReplace={() => setDialog("migrate")}
        />
      )}
      {dialog === "migrate" && <MigrateModal client={c} onClose={() => setDialog(null)} />}
    </>
  );
}
