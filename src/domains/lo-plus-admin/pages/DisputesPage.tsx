import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";

import { useStaff } from "../components/contexts";
import { FormError, GiftLink } from "../components/shared";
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
  RightButton,
  ViewHead,
} from "../components/ui";
import { F, N, fmtDT, fmtDuree } from "../format";
import {
  useDecideDispute,
  useLoPlusDispute,
  useLoPlusDisputes,
  useLoPlusGiftCard,
  useLoPlusGiftCards,
  useNoteDispute,
  useOpenDispute,
} from "../hooks";
import type { DisputeDetail, DisputeList } from "../schemas";

const STATUSES: [string, string][] = [
  ["", "Tous"],
  ["ouvert", "Ouverts"],
  ["instruction", "En instruction"],
  ["fonde", "Fondés"],
  ["rejete", "Rejetés"],
];

const FAMILIES = {
  temp: {
    title: "Blocage temporaire (doute)",
    icon: "clock",
    text: "La carte est gelée le temps de vérifier. Le responsable tranche : il la dégèle, ou la bloque définitivement.",
  },
  cli: {
    title: "Suspendue à la demande du client",
    icon: "user",
    text: "Le client a demandé la suspension. Réactivation uniquement après vérification de son identité (nom et 4 derniers chiffres du téléphone).",
  },
  def: {
    title: "Bloquée pour perte, vol ou fraude",
    icon: "ban",
    text: "La carte ne revit jamais. Le solde d'une carte perdue ou volée passe sur une nouvelle carte, réémise par le responsable.",
  },
} as const;

const METHODS: Record<string, string> = {
  qr: "QR code dynamique",
  code: "Code saisi au clavier",
  app: "Application ou site",
};

const Kv = ({ k, children }: { k: string; children: ReactNode }) => (
  <div className="lit-kv">
    <span>{k}</span>
    <b>{children}</b>
  </div>
);

/* ============================================================ Dossier */

function Dossier({ id, onClose }: { id: string; onClose: () => void }) {
  const dossier = useLoPlusDispute(id);
  return (
    <Modal
      title={dossier.data ? `Litige ${dossier.data.id}` : "Litige"}
      sub={
        dossier.data
          ? `Carte cadeau · ouvert le ${fmtDT(dossier.data.at)} par ${dossier.data.byName} · ${dossier.data.motifLabel}`
          : undefined
      }
      width="min(1040px,97vw)"
      onClose={onClose}
      footer={
        <button type="button" className="btn" onClick={onClose}>
          Fermer
        </button>
      }
    >
      {dossier.isPending && <Loading />}
      {dossier.isError && <ErrorBox error={dossier.error} onRetry={() => void dossier.refetch()} />}
      {dossier.data && <DossierBody d={dossier.data} />}
    </Modal>
  );
}

function DossierBody({ d }: { d: DisputeDetail }) {
  const note = useNoteDispute();
  const decide = useDecideDispute();
  const toast = useToast();
  const [noteText, setNoteText] = useState("");
  const [choice, setChoice] = useState<"" | "fonde" | "rejete">("");
  const [motif, setMotif] = useState("");
  const [block, setBlock] = useState(false);
  const closed = d.status === "fonde" || d.status === "rejete";

  const events = [
    {
      at: d.at,
      icon: "flag",
      title: `Litige ouvert par ${d.byName}`,
      text: `Carte N° ${d.cardCode} gelée le temps de l'enquête.`,
    },
    ...d.notes.map((n) => ({
      at: n.at,
      icon: "edit",
      title: `Élément d'enquête de ${n.byName}`,
      text: n.text,
    })),
    ...(d.decision
      ? [
          {
            at: d.decision.at,
            icon: d.status === "fonde" ? "check" : "ban",
            title: `${d.status === "fonde" ? "Litige fondé" : "Litige rejeté"} par ${d.decision.byName}`,
            text: d.decision.text,
          },
        ]
      : []),
  ].sort((a, b) => a.at.localeCompare(b.at));

  const consequence =
    choice === "fonde"
      ? `${F(d.amountXof)} seront recrédités sur la carte N° ${d.cardCode}${d.card ? ` (solde ${F(d.card.balanceXof)} puis ${F(Math.min(d.card.amountXof, d.card.balanceXof + d.amountXof))})` : ""}. ${block ? "La carte sera ensuite bloquée définitivement." : "La carte sera dégelée."}`
      : choice === "rejete"
        ? `L'utilisation est confirmée, rien n'est recrédité. La carte N° ${d.cardCode} est dégelée.`
        : "Choisissez une décision pour voir ses conséquences.";

  const column = (side: "lo" | "client" | "neutre", title: string, icon: string) => {
    const list = d.clues.filter((c) => c.side === side);
    return (
      <div className={`lit-ind lit-ind-${side}`}>
        <h5>
          <Icon name={icon} size={14} /> {title}
        </h5>
        {list.length ? (
          <ul>
            {list.map((c) => (
              <li key={c.text}>{c.text}</li>
            ))}
          </ul>
        ) : (
          <p className="muted">Aucun élément.</p>
        )}
      </div>
    );
  };

  return (
    <div className="lit-dos" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div className="grid grid-2">
        <div className="tile">
          <h4>
            <Icon name="user" size={15} /> Déclarant et motif
          </h4>
          <Kv k="Déclarant">{d.declarantName}</Kv>
          <Kv k="Téléphone">{d.declarantPhone ?? "—"}</Kv>
          <Kv k="Déclaré">{d.channelLabel}</Kv>
          <Kv k="Motif">{d.motifLabel}</Kv>
          <p className="lit-detail">
            <span className="muted">Description</span>
            <br />
            {d.detail ?? (
              <span className="muted">(texte masqué pour votre rôle : données personnelles)</span>
            )}
          </p>
        </div>
        <div className="tile">
          <h4>
            <Icon name="wallet" size={15} /> Utilisation contestée
          </h4>
          <Kv k="Montant">{F(d.amountXof)}</Kv>
          {d.card && (
            <>
              <Kv k="Carte cadeau">
                <GiftLink id={d.card.id} code={`N° ${d.card.code}`} />{" "}
                <Pill tone={d.card.statusTone}>{d.card.statusLabel}</Pill>
              </Kv>
              <Kv k="Solde de la carte">
                {F(d.card.balanceXof)} sur {F(d.card.amountXof)}
              </Kv>
            </>
          )}
        </div>
      </div>

      <div className="card lit-card">
        <div className="card-title">
          <div>
            <h3>Dossier de preuves</h3>
            <span className="sub">
              Tout ce que le système sait de cette utilisation, sans rien modifier
            </span>
          </div>
        </div>
        <div className="tile">
          <h4>
            <Icon name="key" size={15} /> Utilisation de la carte
          </h4>
          {d.usage ? (
            <>
              <Kv k="Date et heure">{fmtDT(d.usage.at)}</Kv>
              <Kv k="Point de vente">{d.usage.channel}</Kv>
              <Kv k="Terminal">{d.usage.terminal ?? "inconnu"}</Kv>
              <Kv k="Présentation">{METHODS[d.usage.method] ?? d.usage.method}</Kv>
              <Kv k="Solde après">{F(d.usage.balanceAfterXof)}</Kv>
            </>
          ) : (
            <p className="muted">Aucune utilisation retrouvée.</p>
          )}
        </div>
        <div className="grid grid-3 mt-12">
          {column("lo", "Plaide pour une utilisation légitime", "shield")}
          {column("neutre", "Éléments neutres", "info")}
          {column("client", "Plaide pour le client", "user")}
        </div>
      </div>

      <div className="card lit-card">
        <div className="card-title">
          <div>
            <h3>Chronologie et enquête</h3>
            <span className="sub">{d.notes.length} élément(s) d'enquête</span>
          </div>
        </div>
        <div className="timeline">
          {events.map((e) => (
            <div key={`${e.at}-${e.title}`} className="tl-item">
              <div className="tl-icon">
                <Icon name={e.icon} size={14} />
              </div>
              <div className="tl-text">
                <b>{e.title}</b>
                <p>{e.text}</p>
              </div>
              <div className="tl-time">{fmtDT(e.at)}</div>
            </div>
          ))}
        </div>
        {!closed && (
          <div className="lit-note">
            <Field
              label="Ajouter un élément d'enquête"
              hint={
                d.canNote
                  ? "Chaque note est horodatée, signée et écrite dans le journal. Une première note passe le dossier « en instruction »."
                  : "Votre rôle ne permet pas de noter une enquête."
              }
            >
              <textarea
                rows={3}
                aria-label="Élément d'enquête"
                disabled={!d.canNote}
                placeholder={
                  d.canNote
                    ? "Ex. facture récupérée, caissier interrogé, appel au client, résultat de la vérification…"
                    : ""
                }
                value={noteText}
                onChange={(event) => setNoteText(event.target.value)}
              />
            </Field>
            <div>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!d.canNote || note.isPending || !noteText.trim()}
                onClick={() =>
                  note.mutate(
                    { id: d.id, text: noteText },
                    {
                      onSuccess: () => {
                        setNoteText("");
                        toast("Élément d'enquête ajouté au dossier");
                      },
                    },
                  )
                }
              >
                <Icon name="edit" size={14} /> Ajouter à l'enquête
              </button>
            </div>
            {note.isError && <FormError error={note.error} />}
          </div>
        )}
      </div>

      {closed && d.decision ? (
        <div className="card lit-card">
          <div className="card-title">
            <div>
              <h3>Résultat</h3>
              <span className="sub">
                Décision du {fmtDT(d.decision.at)} par {d.decision.byName}
              </span>
            </div>
            <Pill tone={d.statusTone}>{d.statusLabel}</Pill>
          </div>
          {d.status === "fonde" ? (
            <Banner tone="good" title="Le client a raison : il est remboursé">
              {F(d.amountXof)} recrédités sur la carte N° {d.cardCode}
              {d.decision.blocked ? ". La carte a ensuite été bloquée définitivement." : "."}
            </Banner>
          ) : (
            <Banner tone="info" title="Utilisation confirmée">
              Le dossier est rejeté : aucun recrédit. La carte a été dégelée.
            </Banner>
          )}
          <p className="lit-detail">
            <span className="muted">Motif de la décision</span>
            <br />
            {d.decision.text}
          </p>
          <p className="hint">
            Quatre yeux respecté : ouvert par {d.byName}, tranché par {d.decision.byName}.
          </p>
        </div>
      ) : (
        <div className="card lit-card lit-decision">
          <div className="card-title">
            <div>
              <h3>Décision du responsable</h3>
              <span className="sub">
                Quatre yeux : la personne qui ouvre un dossier ne le tranche pas
              </span>
            </div>
          </div>
          {d.whyNotDecide ? (
            <Banner tone="warning" title="Décision impossible avec ce profil">
              {d.whyNotDecide}
            </Banner>
          ) : (
            <Banner tone="info" title="Vous pouvez trancher">
              Vous n'avez pas ouvert ce dossier. La décision est définitive et écrite dans le
              journal.
            </Banner>
          )}
          <div className="lit-choix" role="radiogroup" aria-label="Décision">
            {(
              [
                ["fonde", "Fondé", "La carte est recréditée du montant contesté."],
                ["rejete", "Rejeté", "L'utilisation est confirmée."],
              ] as const
            ).map(([key, title, text]) => (
              <label key={key} className={`lit-opt${choice === key ? " on" : ""}`}>
                <input
                  type="radio"
                  name="lit-dc"
                  checked={choice === key}
                  disabled={!d.canDecide}
                  onChange={() => setChoice(key)}
                />
                <span>
                  <b>{title}</b>
                  <small>{text}</small>
                </span>
              </label>
            ))}
          </div>
          {choice === "fonde" && (
            <label className="lit-chk">
              <input
                type="checkbox"
                checked={block}
                disabled={!d.canDecide}
                onChange={(e) => setBlock(e.target.checked)}
              />{" "}
              <span>
                <b>Bloquer définitivement la carte (fraude avérée)</b>
                <small>
                  À cocher si quelqu'un a utilisé la carte sans droit : elle ne servira plus jamais.
                </small>
              </span>
            </label>
          )}
          <Field
            label="Motif de la décision (obligatoire)"
            hint="10 caractères minimum. Le motif est conservé dans le dossier et dans le journal."
          >
            <textarea
              rows={3}
              aria-label="Motif de la décision"
              disabled={!d.canDecide}
              placeholder="Ex. double validation confirmée par le caissier et le journal"
              value={motif}
              onChange={(event) => setMotif(event.target.value)}
            />
          </Field>
          <p className="lit-cons">
            <Icon name="info" size={14} /> <span>{consequence}</span>
          </p>
          {decide.isError && <FormError error={decide.error} />}
          <div className="flex" style={{ justifyContent: "flex-end" }}>
            <RightButton
              allowed={d.canDecide}
              why={d.whyNotDecide}
              className="btn btn-primary"
              icon="gavel"
              disabled={!choice || decide.isPending}
              onClick={() =>
                choice &&
                decide.mutate(
                  { id: d.id, decision: choice, text: motif, block },
                  {
                    onSuccess: () =>
                      toast(
                        choice === "fonde"
                          ? "Litige fondé : la carte est recréditée"
                          : "Litige rejeté : la carte est dégelée",
                        choice === "fonde" ? "good" : "warning",
                      ),
                  },
                )
              }
            >
              Enregistrer la décision
            </RightButton>
          </div>
        </div>
      )}

      {d.trail.length > 0 && (
        <div className="card lit-card">
          <div className="card-title">
            <div>
              <h3>Journal</h3>
              <span className="sub">Écritures liées au dossier et à la carte</span>
            </div>
          </div>
          <div className="table-wrap">
            <table className="tbl-sm">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Auteur</th>
                  <th>Type</th>
                  <th>Événement</th>
                </tr>
              </thead>
              <tbody>
                {d.trail.map((e) => (
                  <tr key={`${e.at}-${e.message}`}>
                    <td className="nw">{fmtDT(e.at)}</td>
                    <td>{e.user}</td>
                    <td>{e.type}</td>
                    <td>{e.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================ Nouveau litige */

function NewDispute({
  list,
  onClose,
  onOpened,
}: {
  list: DisputeList;
  onClose: () => void;
  onOpened: (id: string) => void;
}) {
  const cards = useLoPlusGiftCards({ status: "", q: "" });
  const [cardId, setCardId] = useState("");
  const card = useLoPlusGiftCard(cardId || null);
  const open = useOpenDispute();
  const toast = useToast();
  const [form, setForm] = useState({
    usageId: "",
    motif: "non_utilisee",
    declarantName: "",
    declarantPhone: "",
    channel: "boutique",
    detail: "",
  });
  const set = (key: keyof typeof form, value: string) => setForm((f) => ({ ...f, [key]: value }));
  const withUsages = (cards.data?.rows ?? []).filter(
    (c) => c.amountXof !== c.balanceXof || c.status === "USED",
  );

  return (
    <Modal
      title="Nouveau litige"
      sub="Contestation d'une utilisation de carte cadeau : la carte est gelée le temps de l'enquête"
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
            disabled={open.isPending || !cardId || !form.usageId}
            onClick={() =>
              open.mutate(
                { giftCardId: cardId, ...form },
                {
                  onSuccess: (dispute) => {
                    toast(`Litige ${dispute.id} ouvert : la carte est gelée`, "warning");
                    onOpened(dispute.id);
                  },
                },
              )
            }
          >
            <Icon name="flag" /> Ouvrir le litige
          </button>
        </>
      }
    >
      <div className="form-row">
        <Field label="Carte cadeau">
          <select
            aria-label="Carte cadeau"
            value={cardId}
            onChange={(e) => {
              setCardId(e.target.value);
              set("usageId", "");
            }}
          >
            <option value="">Choisir une carte déjà utilisée…</option>
            {withUsages.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} · {F(c.amountXof)} · solde {F(c.balanceXof)}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Utilisation contestée">
          <select
            aria-label="Utilisation contestée"
            value={form.usageId}
            disabled={!card.data}
            onChange={(e) => set("usageId", e.target.value)}
          >
            <option value="">{card.isFetching ? "Chargement…" : "Choisir l'utilisation…"}</option>
            {(card.data?.usages ?? [])
              .filter((u) => u.contestable)
              .map((u) => (
                <option key={u.id} value={u.id}>
                  {fmtDT(u.at)} · {F(u.amountXof)} · {u.channel}
                </option>
              ))}
          </select>
        </Field>
      </div>
      <div className="form-row">
        <Field label="Motif">
          <select
            aria-label="Motif"
            value={form.motif}
            onChange={(e) => set("motif", e.target.value)}
          >
            {Object.entries(list.motifs)
              .filter(([key]) => key !== "points")
              .map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
          </select>
        </Field>
        <Field label="Déclaré">
          <select
            aria-label="Canal de déclaration"
            value={form.channel}
            onChange={(e) => set("channel", e.target.value)}
          >
            {Object.entries(list.channels).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <div className="form-row">
        <Field label="Qui conteste (nom du client)">
          <input
            aria-label="Nom du déclarant"
            autoComplete="off"
            value={form.declarantName}
            onChange={(e) => set("declarantName", e.target.value)}
          />
        </Field>
        <Field label="Téléphone du déclarant">
          <input
            aria-label="Téléphone du déclarant"
            inputMode="tel"
            autoComplete="off"
            value={form.declarantPhone}
            onChange={(e) => set("declarantPhone", e.target.value)}
          />
        </Field>
      </div>
      <Field label="Description de la contestation" hint="10 caractères minimum.">
        <textarea
          rows={3}
          aria-label="Description de la contestation"
          value={form.detail}
          onChange={(e) => set("detail", e.target.value)}
        />
      </Field>
      {open.isError && <FormError error={open.error} />}
    </Modal>
  );
}

/* ============================================================ Page */

/** Litiges et blocages (prototype : renderLitiges). */
export function DisputesPage() {
  const search = useSearch({ from: "/admin/lo-plus/litiges" });
  const navigate = useNavigate({ from: "/admin/lo-plus/litiges" });
  const [status, setStatus] = useState("");
  const [tab, setTab] = useState<"litiges" | "blocages">("litiges");
  const [family, setFamily] = useState<"" | "temp" | "cli" | "def">("");
  const [creating, setCreating] = useState(false);
  const disputes = useLoPlusDisputes(status);
  const { can, why } = useStaff();

  const openDossier = (id: string) => void navigate({ search: { id } });
  const closeDossier = () => void navigate({ search: {} });

  if (disputes.isPending) return <Loading />;
  if (disputes.isError)
    return <ErrorBox error={disputes.error} onRetry={() => void disputes.refetch()} />;
  const d = disputes.data;
  const blocks = family ? d.blocks.filter((b) => b.family === family) : d.blocks;

  return (
    <>
      <ViewHead
        title="Litiges et blocages"
        sub="Une utilisation contestée se règle avec un dossier de preuves ; une carte douteuse, suspendue ou volée se traite selon sa situation. Décision à quatre yeux : celui qui ouvre un litige ne le tranche pas."
        actions={
          <RightButton
            allowed={can("litige")}
            why={why("litige")}
            className="btn btn-primary"
            icon="plus"
            onClick={() => setCreating(true)}
          >
            Nouveau litige
          </RightButton>
        }
      />
      <div className="lit-kpis">
        <Kpi
          label="Ouverts"
          value={N(d.counts.ouvert)}
          foot="Pas encore instruits"
          icon="gavel"
          tone={d.counts.ouvert ? "warn" : "good"}
          onClick={() => {
            setTab("litiges");
            setStatus("ouvert");
          }}
        />
        <Kpi
          label="En instruction"
          value={N(d.counts.instruction)}
          foot="Enquête en cours, carte gelée"
          icon="search"
          tone={d.counts.instruction ? "warn" : "good"}
          onClick={() => {
            setTab("litiges");
            setStatus("instruction");
          }}
        />
        <Kpi
          label="Fondés"
          value={N(d.counts.fonde)}
          foot="Client remboursé"
          icon="check"
          tone="good"
          onClick={() => {
            setTab("litiges");
            setStatus("fonde");
          }}
        />
        <Kpi
          label="Rejetés"
          value={N(d.counts.rejete)}
          foot="Utilisation confirmée"
          icon="ban"
          onClick={() => {
            setTab("litiges");
            setStatus("rejete");
          }}
        />
        <Kpi
          label="Contesté en cours"
          value={F(d.kpis.disputedXof)}
          foot="Soldes gelés le temps des enquêtes"
          icon="wallet"
          tone={d.kpis.disputedXof ? "warn" : "good"}
        />
      </div>

      <div className="tabbar" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "litiges"}
          className={`tabbtn${tab === "litiges" ? " active" : ""}`}
          onClick={() => setTab("litiges")}
        >
          <Icon name="gavel" size={14} /> Litiges{" "}
          <span className="nav-badge">
            {N(d.counts.ouvert + d.counts.instruction + d.counts.fonde + d.counts.rejete)}
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "blocages"}
          className={`tabbtn${tab === "blocages" ? " active" : ""}`}
          onClick={() => setTab("blocages")}
        >
          <Icon name="lock" size={14} /> Blocages en cours{" "}
          <span className="nav-badge">{N(d.blocks.length)}</span>
        </button>
      </div>

      {tab === "litiges" ? (
        <>
          <div className="toolbar lit-bar-t">
            <div className="seg">
              {STATUSES.map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className={status === key ? "active" : ""}
                  onClick={() => setStatus(key)}
                >
                  {label}
                  {key && <span className="c">{d.counts[key as keyof typeof d.counts]}</span>}
                </button>
              ))}
            </div>
          </div>
          <div className="card lit-card">
            {d.rows.length ? (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Dossier</th>
                      <th>Déclarant</th>
                      <th>Objet</th>
                      <th className="num">Montant</th>
                      <th>Statut</th>
                      <th>Ouverture</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.rows.map((l) => (
                      <tr
                        key={l.id}
                        className="clickable"
                        tabIndex={0}
                        onClick={() => openDossier(l.id)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") openDossier(l.id);
                        }}
                      >
                        <td>
                          <div className="cell-main mono">{l.id}</div>
                          <div className="cell-sub">Carte cadeau</div>
                        </td>
                        <td>
                          <div className="cell-main">{l.declarantName}</div>
                          <div className="cell-sub">{l.motifLabel}</div>
                        </td>
                        <td>Carte cadeau N° {l.cardCode}</td>
                        <td className="num">{F(l.amountXof)}</td>
                        <td>
                          <Pill tone={l.statusTone}>{l.statusLabel}</Pill>
                          {l.mine && (l.status === "ouvert" || l.status === "instruction") && (
                            <div className="cell-sub lit-quatre">
                              Vous l'avez ouvert : un autre responsable doit trancher
                            </div>
                          )}
                        </td>
                        <td className="nw">
                          <div>{fmtDT(l.at)}</div>
                          <div className="cell-sub">
                            par {l.byName}
                            {(l.status === "ouvert" || l.status === "instruction") &&
                              ` · en attente depuis ${fmtDuree(l.ageHours)}`}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState
                title="Aucun litige ne correspond"
                sub="Élargissez les filtres, ou ouvrez un litige depuis une utilisation de carte cadeau."
              />
            )}
          </div>
        </>
      ) : (
        <>
          <div className="lit-fams">
            {(Object.keys(FAMILIES) as (keyof typeof FAMILIES)[]).map((key) => (
              <button
                key={key}
                type="button"
                className={`lit-famcard lit-fam-${key}${family === key ? " sel" : ""}`}
                aria-pressed={family === key}
                onClick={() => setFamily(family === key ? "" : key)}
              >
                <div className="lit-famh">
                  <Icon name={FAMILIES[key].icon} size={16} />
                  <b>{FAMILIES[key].title}</b>
                  <span className="lit-famn">
                    {d.blocks.filter((b) => b.family === key).length}
                  </span>
                </div>
                <p>{FAMILIES[key].text}</p>
              </button>
            ))}
          </div>
          <div className="card lit-card">
            {blocks.length ? (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Objet</th>
                      <th>Situation</th>
                      <th>Motif et depuis</th>
                      <th className="num">Solde</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {blocks.map((b) => (
                      <tr key={`${b.kind}-${b.id}`}>
                        <td>
                          <div className="cell-main">{b.label}</div>
                          <div className="cell-sub">
                            {b.kind === "cadeau" ? "Carte cadeau" : "Carte de fidélité LO+"}
                          </div>
                        </td>
                        <td>
                          <Pill tone={b.statusTone}>{b.statusLabel}</Pill>
                        </td>
                        <td>
                          <div className="lit-motif">
                            {b.motif || <span className="muted">Motif non renseigné</span>}
                          </div>
                          <div className="cell-sub">{b.at ? `Depuis le ${fmtDT(b.at)}` : ""}</div>
                        </td>
                        <td className="num">{b.amountXof === null ? "—" : F(b.amountXof)}</td>
                        <td>
                          {b.kind === "cadeau" ? (
                            <Link
                              to="/admin/lo-plus/cartes-cadeaux"
                              search={{ id: b.id }}
                              className="btn btn-sm"
                            >
                              Ouvrir la carte
                            </Link>
                          ) : (
                            <Link
                              to="/admin/lo-plus/clients/$id"
                              params={{ id: b.id }}
                              className="btn btn-sm"
                            >
                              Ouvrir la fiche
                            </Link>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState
                title="Aucun blocage ne correspond"
                sub="Un blocage levé ou une carte réactivée disparaît de cette liste."
              />
            )}
          </div>
        </>
      )}

      {search.id && <Dossier id={search.id} onClose={closeDossier} />}
      {creating && (
        <NewDispute
          list={d}
          onClose={() => setCreating(false)}
          onOpened={(id) => {
            setCreating(false);
            openDossier(id);
          }}
        />
      )}
    </>
  );
}
