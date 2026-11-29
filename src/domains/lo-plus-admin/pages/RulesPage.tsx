import { useState } from "react";

import { LoyaltyCardFace } from "@/domains/loyalty";

import { FormError } from "../components/shared";
import { ErrorBox, Field, Icon, Loading, TierPill, ViewHead } from "../components/ui";
import { F, N, fmtMult } from "../format";
import { useLoPlusRules, useSimulatePoints } from "../hooks";
import type { Rules } from "../schemas";

type Tab = "paliers" | "gains" | "evenements" | "cahier";

const TABS: [Tab, string, string][] = [
  ["paliers", "Paliers et règles", "medal"],
  ["gains", "Gains et simulateur", "coins"],
  ["evenements", "Événements multiplicateurs", "megaphone"],
  ["cahier", "Points à valider", "flag"],
];

/** Points du cahier des charges à trancher avec le client (§10). */
const TO_VALIDATE = [
  [
    "Seuil d'exclusion des accessoires",
    "Le moteur applique 10 000 FCFA ; le texte source évoque tantôt 5 000, tantôt 10 000 FCFA. À confirmer formellement.",
  ],
  [
    "Montants des bons d'anniversaire",
    "Divergence entre les tableaux 6.1 et 6.3 du cahier LO+. Valeurs du tableau 6.3 retenues : 0 / 5 000 / 15 000 / 30 000 FCFA.",
  ],
  [
    "Cumul des événements multiplicateurs",
    "« Meilleur seul » par défaut ; le mode « produit » peut donner des multiplicateurs très élevés (×5 × ×2 × ×1,5 = ×15). À valider ou retirer.",
  ],
  [
    "Mentions fiscales des documents",
    "Tickets, bons et feuilles de cartes cadeaux : les mentions légales réelles (numéro fiscal, TVA, conditions) doivent être fournies.",
  ],
  [
    "Rétrogradation de palier",
    "Une seule fois par an, le 1er janvier : à confirmer comme règle définitive.",
  ],
  [
    "Anti-fraude du parrainage",
    "Refus si même téléphone ou même e-mail. Autres heuristiques attendues (même appareil, même adresse) ?",
  ],
] as const;

const SAMPLE_POINTS = [0, 1250, 4800, 9600];

function Simulator({ rules }: { rules: Rules }) {
  const simulate = useSimulatePoints();
  const [amount, setAmount] = useState("47500");
  const [tier, setTier] = useState("BLEU");
  const [carry, setCarry] = useState("0");
  const [events, setEvents] = useState<string[]>([]);
  const toggle = (code: string) =>
    setEvents((list) => (list.includes(code) ? list.filter((c) => c !== code) : [...list, code]));
  const r = simulate.data;

  return (
    <div className="card">
      <div className="card-title">
        <h3>Simulateur de points</h3>
        <span className="sub">même moteur que la caisse</span>
      </div>
      <div className="form-row">
        <Field label="Montant éligible (F TTC)">
          <input
            aria-label="Montant éligible"
            inputMode="numeric"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </Field>
        <Field label="Palier du client">
          <select
            aria-label="Palier du client"
            value={tier}
            onChange={(e) => setTier(e.target.value)}
          >
            {rules.tiers.map((t) => (
              <option key={t.code} value={t.code}>
                {t.name} ({fmtMult(t.multiplier)})
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field
        label="Reliquat reporté de la facture précédente (F)"
        hint={`Moins d'une tranche de ${F(rules.trancheXof)}.`}
      >
        <input
          aria-label="Reliquat reporté"
          inputMode="numeric"
          value={carry}
          onChange={(e) => setCarry(e.target.value)}
        />
      </Field>
      <div className="field">
        <label>Événements sur la facture</label>
        <div className="chipset">
          {rules.events.map((e) => (
            <span key={e.code}>
              <input
                type="checkbox"
                id={`ev-${e.code}`}
                checked={events.includes(e.code)}
                onChange={() => toggle(e.code)}
              />
              <label htmlFor={`ev-${e.code}`}>
                {e.label} {fmtMult(e.multiplier)}
              </label>
            </span>
          ))}
        </div>
      </div>
      <div className="flex gap-8 mt-8">
        <button
          type="button"
          className="btn btn-primary"
          disabled={simulate.isPending}
          onClick={() =>
            simulate.mutate({
              amountXof: Number(amount.replace(/\s/g, "")),
              tierCode: tier,
              events,
              carryXof: Number(carry.replace(/\s/g, "")) || 0,
            })
          }
        >
          <Icon name="sparkles" /> Calculer
        </button>
      </div>
      {simulate.isError && <FormError error={simulate.error} />}
      {r && (
        <div className="mt-12">
          <div className="stat-line">
            <span>Points de base</span>
            <b>{N(r.basePoints)} pts</b>
          </div>
          <div className="stat-line">
            <span>Multiplicateur de palier ({r.tierName})</span>
            <b>{fmtMult(r.tierMultiplier)}</b>
          </div>
          <div className="stat-line">
            <span>Multiplicateur d'événement</span>
            <b>{r.events.length ? fmtMult(r.eventMultiplier) : "Aucun"}</b>
          </div>
          <div className="stat-line">
            <span>Points gagnés</span>
            <b className="cli-pos">
              {N(r.points)} pts · {F(r.valueXof)}
            </b>
          </div>
          <div className="stat-line">
            <span>Reliquat reporté</span>
            <b>{F(r.carryXof)}</b>
          </div>
          <p className="hint mt-8">{r.formula}</p>
        </div>
      )}
    </div>
  );
}

/** Paliers et règles (prototype : renderRegles). */
export function RulesPage() {
  const rules = useLoPlusRules();
  const [tab, setTab] = useState<Tab>("paliers");
  if (rules.isPending) return <Loading />;
  if (rules.isError) return <ErrorBox error={rules.error} onRetry={() => void rules.refetch()} />;
  const r = rules.data;
  const returnPct = String(Math.round((r.pointValueXof / r.trancheXof) * 1000) / 10).replace(
    ".",
    ",",
  );

  return (
    <>
      <ViewHead
        title="Paliers et règles"
        sub="Comment on gagne, comment on garde et comment on perd des points. Toutes les valeurs affichées sont celles que le moteur applique."
      />
      <div className="tabbar" role="tablist">
        {TABS.map(([key, label, icon]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            className={`tabbtn${tab === key ? " active" : ""}`}
            onClick={() => setTab(key)}
          >
            <Icon name={icon} size={14} /> {label}
            {key === "cahier" && <span className="nav-badge">{TO_VALIDATE.length}</span>}
          </button>
        ))}
      </div>

      {tab === "paliers" && (
        <div className="rgl-pals">
          {r.tiers.map((t, i) => (
            <div key={t.code} className="card rgl-pal" style={{ ["--pc" as string]: t.color }}>
              <div className="rgl-pal-h">
                <div>
                  <TierPill name={t.name} color={t.color} />
                  <div className="rgl-pal-seuil">
                    {t.minSpendXof
                      ? `dès ${F(t.minSpendXof)} d'achats par an`
                      : "Dès l'inscription"}
                  </div>
                </div>
                <div className="rgl-mult">
                  {fmtMult(t.multiplier)}
                  <small>points</small>
                </div>
              </div>
              <div className="rgl-pal-card">
                <LoyaltyCardFace
                  cardNumber="4052 0000 0000"
                  memberName="Exemple"
                  points={SAMPLE_POINTS[i] ?? 0}
                  tierCode={t.code}
                  size="sm"
                />
              </div>
              <div className="rgl-facts">
                <div className="stat-line">
                  <span>Validité des points</span>
                  <b>{t.pointsValidityMonths} mois</b>
                </div>
                <div className="stat-line">
                  <span>Bon d'anniversaire</span>
                  <b>{t.birthdayVoucherXof ? F(t.birthdayVoucherXof) : "Aucun"}</b>
                </div>
                <div className="stat-line">
                  <span>Livraison</span>
                  <b>{t.shipping}</b>
                </div>
                <div className="stat-line">
                  <span>SAV</span>
                  <b>{t.sav}</b>
                </div>
                {t.benefits.map((b) => (
                  <div key={b} className="stat-line">
                    <span>{b}</span>
                    <b>
                      <Icon name="check" size={13} />
                    </b>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "gains" && (
        <div className="grid grid-2">
          <div className="card">
            <div className="card-title">
              <h3>Comment on gagne des points</h3>
              <span className="sub">1 point = {F(r.pointValueXof)}</span>
            </div>
            <div className="rgl-big">
              <div>
                <b>{F(r.trancheXof)}</b>
                <span>d'achats TTC éligibles</span>
              </div>
              <div className="rgl-eq">=</div>
              <div>
                <b>1 point</b>
                <span>de base, soit {F(r.pointValueXof)}</span>
              </div>
              <div className="rgl-eq">→</div>
              <div>
                <b>{returnPct} %</b>
                <span>de retour au palier Bleu</span>
              </div>
            </div>
            <div className="card-title mt-12">
              <h3>Cascade de calcul</h3>
            </div>
            <ol className="cai-casc">
              {[
                [
                  "Montant éligible",
                  `Total TTC moins les lignes exclues : cartes cadeaux, livraison, services SAV sous contrat, accessoires de moins de ${F(r.seuilAccessoireXof)}`,
                ],
                [
                  "Points de base",
                  `(reliquat + montant) ÷ ${F(r.trancheXof)}, arrondi à l'inférieur`,
                ],
                [
                  "Multiplicateur de palier",
                  r.tiers.map((t) => `${t.name} ${fmtMult(t.multiplier)}`).join(", "),
                ],
                [
                  "Multiplicateur d'événement",
                  r.cumul === "produit"
                    ? "Les événements se multiplient"
                    : "Le meilleur événement seul est retenu",
                ],
                ["Arrondi à l'inférieur", "Aucun point partiel"],
                [
                  `Crédit ${r.delaiCreditH} h après livraison ET paiement`,
                  "Un retour retire les points ; s'ils sont déjà dépensés, il reste une dette de points",
                ],
              ].map(([title, text], index) => (
                <li key={title}>
                  <span className="cai-n">{index + 1}</span>
                  <div className="cai-casc-t">
                    <b>{title}</b>
                    <span>{text}</span>
                  </div>
                  <div className="cai-casc-v" />
                </li>
              ))}
            </ol>
            <div className="card-title mt-12">
              <h3>Reliquat</h3>
            </div>
            <p className="small text-2">
              Le montant qui n'atteint pas une tranche n'est pas perdu : il est reporté sur le
              compte du client et s'ajoute à la facture suivante. Essayez avec {F(47500)} dans le
              simulateur.
            </p>
          </div>
          <Simulator rules={r} />
        </div>
      )}

      {tab === "evenements" && (
        <div className="card">
          <div className="card-title">
            <h3>Événements multiplicateurs</h3>
            <span className="sub">appliqués à la facture, en plus du palier</span>
          </div>
          <div className="table-wrap">
            <table className="tbl-sm">
              <thead>
                <tr>
                  <th>Événement</th>
                  <th className="num">Multiplicateur</th>
                  <th>Quand</th>
                </tr>
              </thead>
              <tbody>
                {r.events.map((e) => (
                  <tr key={e.code}>
                    <td>
                      <b>{e.label}</b>
                    </td>
                    <td className="num">
                      <b>{fmtMult(e.multiplier)}</b>
                    </td>
                    <td>{e.condition}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="rgl-cumul mt-12">
            <div>
              <b>Que se passe-t-il si plusieurs événements se produisent sur la même facture ?</b>
              <p className="small text-2">
                Anniversaire ×5 et rangement ×1,5 sur la même facture :{" "}
                {r.cumul === "max"
                  ? "le meilleur seul est retenu (×5)."
                  : "les deux se multiplient (×7,5)."}{" "}
                Le mode se change dans Configuration.
              </p>
            </div>
          </div>
        </div>
      )}

      {tab === "cahier" && (
        <div className="card">
          <div className="card-title">
            <h3>Points à valider avec le client</h3>
            <span className="sub">Cahier des charges LO+, section 10</span>
          </div>
          <div className="table-wrap">
            <table className="tbl-sm">
              <thead>
                <tr>
                  <th>Sujet</th>
                  <th>Incertitude</th>
                </tr>
              </thead>
              <tbody>
                {TO_VALIDATE.map(([subject, text]) => (
                  <tr key={subject}>
                    <td>
                      <b>{subject}</b>
                    </td>
                    <td>{text}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
