import { useEffect, useState } from "react";

import { apiErrorFields } from "@/lib/api-client";

import { useStaff } from "../components/contexts";
import { FormError } from "../components/shared";
import { useToast } from "../components/contexts";
import { ErrorBox, Icon, Loading, Modal, TierPill, ViewHead } from "../components/ui";
import { F, N, fmtPts } from "../format";
import { useLoPlusConfig, usePreviewConfig, useSaveConfig, useSaveTiers } from "../hooks";
import type { Config, ConfigPreview } from "../schemas";

type Tab = "params" | "paliers" | "roles";

const IMPACT =
  "Les nouvelles valeurs s'appliquent aux prochaines opérations. Les points déjà crédités et les lots en cours ne sont pas recalculés.";

const valuesOf = (config: Config) =>
  Object.fromEntries(
    config.groups.flatMap((g) =>
      g.items.map((i) => [i.key, i.type === "bool" ? (i.value ? "1" : "0") : String(i.value)]),
    ),
  );

/* ---------- Paramètres ---------- */

function Params({ config }: { config: Config }) {
  const preview = usePreviewConfig();
  const save = useSaveConfig();
  const toast = useToast();
  const [values, setValues] = useState<Record<string, string>>(() => valuesOf(config));
  const [pending, setPending] = useState<ConfigPreview | null>(null);
  const [securityAck, setSecurityAck] = useState(false);
  const errors =
    preview.data && Object.keys(preview.data.errors).length
      ? preview.data.errors
      : (apiErrorFields(save.error) ?? {});

  useEffect(() => setValues(valuesOf(config)), [config]);

  const payload = () =>
    Object.fromEntries(
      config.groups.flatMap((g) =>
        g.items.map((i) => [
          i.key,
          i.type === "bool" ? values[i.key] === "1" : (values[i.key] ?? ""),
        ]),
      ),
    );

  const ask = () =>
    preview.mutate(payload(), {
      onSuccess: (result) => {
        if (Object.keys(result.errors).length)
          toast("Corrigez les champs signalés avant d'enregistrer", "bad");
        else if (!result.changes.length) toast("Aucun changement à enregistrer", "warning");
        else {
          setSecurityAck(false);
          setPending(result);
        }
      },
    });

  return (
    <>
      <div className="cnf-impact">
        <Icon name="info" size={15} />
        <div>
          <b>Effet d'un changement</b>
          <span>
            {IMPACT} La nouvelle valeur du point s'applique en revanche à la valeur en francs de
            tous les soldes existants.
          </span>
        </div>
      </div>
      {!config.canEdit && (
        <div className="cnf-lock">
          <Icon name="lock" size={15} /> Lecture seule : {config.why}
        </div>
      )}
      <div className="grid grid-a3">
        <div className="cnf-groups">
          {config.groups.map((group) => (
            <div key={group.title} className="card">
              <div className="card-title">
                <h3>{group.title}</h3>
              </div>
              {group.items.map((item) => {
                const id = `cnf-${item.key}`;
                const error = errors[item.key];
                return (
                  <div key={item.key} className="cnf-row">
                    <div className="cnf-lab">
                      <label htmlFor={id}>
                        <b>{item.label}</b>
                      </label>
                      <small>{item.help}</small>
                      {error && (
                        <small style={{ color: "var(--critical)" }} role="alert">
                          {error}
                        </small>
                      )}
                    </div>
                    <div className="cnf-ctl">
                      {item.type === "select" || item.type === "bool" ? (
                        <select
                          id={id}
                          className={`cnf-in${error ? " bad" : ""}`}
                          disabled={!config.canEdit}
                          value={values[item.key] ?? ""}
                          onChange={(e) => setValues((v) => ({ ...v, [item.key]: e.target.value }))}
                        >
                          {item.type === "bool" ? (
                            <>
                              <option value="1">Oui, obligatoire</option>
                              <option value="0">Non, désactivé</option>
                            </>
                          ) : (
                            item.options?.map(([value, label]) => (
                              <option key={value} value={value}>
                                {label}
                              </option>
                            ))
                          )}
                        </select>
                      ) : (
                        <>
                          <input
                            id={id}
                            className={`cnf-in${item.type === "int" ? " num" : ""}${error ? " bad" : ""}`}
                            type="text"
                            inputMode={item.type === "int" ? "decimal" : "text"}
                            autoComplete="off"
                            disabled={!config.canEdit}
                            aria-invalid={Boolean(error)}
                            value={values[item.key] ?? ""}
                            onChange={(e) =>
                              setValues((v) => ({ ...v, [item.key]: e.target.value }))
                            }
                          />
                          {item.unit && <span className="cnf-u">{item.unit}</span>}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <div className="cnf-sticky">
          <div className="card">
            <div className="card-title">
              <h3>Exemple avec ces paramètres</h3>
            </div>
            <p className="hint" style={{ marginBottom: 8 }}>
              Une facture de 100 000 F TTC éligibles, sans événement particulier :
            </p>
            {config.examples.map((ex) => (
              <div key={ex.code} className="cnf-ex">
                <span>
                  <TierPill name={ex.name} color={ex.color} />
                </span>
                <b>{fmtPts(ex.points)}</b>
                <small>{F(ex.valueXof)}</small>
              </div>
            ))}
            {preview.isError && <FormError error={preview.error} />}
            <div className="flex gap-8 mt-12" style={{ flexWrap: "wrap" }}>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!config.canEdit || preview.isPending}
                onClick={ask}
              >
                <Icon name="save" /> Enregistrer
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  preview.reset();
                  setValues(valuesOf(config));
                }}
              >
                Annuler les modifications
              </button>
            </div>
            <p className="hint mt-8">
              Chaque changement est inscrit au journal avec l'ancienne et la nouvelle valeur.
            </p>
          </div>
        </div>
      </div>

      {pending && (
        <Modal
          title="Confirmer les modifications"
          sub={`${pending.changes.length} changement${pending.changes.length > 1 ? "s" : ""} à appliquer`}
          width="min(600px,95vw)"
          onClose={() => setPending(null)}
          footer={
            <>
              <button type="button" className="btn" onClick={() => setPending(null)}>
                Annuler
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={save.isPending || (pending.securityOff && !securityAck)}
                onClick={() =>
                  save.mutate(
                    { values: payload(), confirmSecurityOff: securityAck },
                    {
                      onSuccess: (result) => {
                        toast(`${result.applied} modification(s) enregistrée(s) et journalisée(s)`);
                        setPending(null);
                        preview.reset();
                      },
                    },
                  )
                }
              >
                <Icon name="check" /> Appliquer
              </button>
            </>
          }
        >
          <div className="cnf-diff">
            {pending.changes.map((c) => (
              <div key={c.key}>
                <Icon name="edit" size={13} />
                <span>
                  {c.label} : {c.before} → {c.after}
                </span>
              </div>
            ))}
          </div>
          {pending.liability && (
            <div className="cnf-impact">
              <Icon name="coins" size={15} />
              <div>
                <b>Passif du programme</b>
                <span>
                  {N(pending.liability.points)} points en circulation :{" "}
                  {F(pending.liability.beforeXof)} deviennent {F(pending.liability.afterXof)}.
                </span>
              </div>
            </div>
          )}
          {pending.securityOff && (
            <div className="cnf-danger">
              <Icon name="alert" size={18} />
              <div>
                <b>Vous allez désactiver la sécurité des cartes cadeaux</b>
                <span>
                  Plus aucun contrôle du porteur : n'importe qui connaissant le code d'une carte
                  pourra dépenser tout son solde, sans nom, sans téléphone, sans code SMS. Cette
                  décision engage la Direction.
                </span>
                <label className="cnf-ack">
                  <input
                    type="checkbox"
                    checked={securityAck}
                    onChange={(e) => setSecurityAck(e.target.checked)}
                  />{" "}
                  Je comprends les risques et je désactive le contrôle
                </label>
              </div>
            </div>
          )}
          {pending.warnings.map((w) => (
            <div key={w} className="cnf-lock warn">
              <Icon name="alert" size={15} /> {w}
            </div>
          ))}
          <div className="cnf-impact">
            <Icon name="info" size={15} />
            <div>
              <b>Effet</b>
              <span>{IMPACT}</span>
            </div>
          </div>
          {save.isError && <FormError error={save.error} />}
        </Modal>
      )}
    </>
  );
}

/* ---------- Paliers ---------- */

function Tiers({ config }: { config: Config }) {
  const save = useSaveTiers();
  const toast = useToast();
  const initial = () =>
    config.tiers.map((t) => ({
      code: t.code,
      minSpendXof: String(t.minSpendXof),
      multiplier: String(t.multiplier).replace(".", ","),
    }));
  const [rows, setRows] = useState(initial);
  useEffect(() => setRows(initial()), [config]); // eslint-disable-line react-hooks/exhaustive-deps
  const errors = apiErrorFields(save.error) ?? {};
  const set = (i: number, key: "minSpendXof" | "multiplier", value: string) =>
    setRows((list) => list.map((r, k) => (k === i ? { ...r, [key]: value } : r)));

  return (
    <>
      <div className="cnf-impact">
        <Icon name="info" size={15} />
        <div>
          <b>Effet d'un changement</b>
          <span>
            {IMPACT} Le palier d'un client est recalculé à sa prochaine promotion ; la descente ne
            se fait que le 1er janvier.
          </span>
        </div>
      </div>
      {!config.canEdit && (
        <div className="cnf-lock">
          <Icon name="lock" size={15} /> Lecture seule : {config.why}
        </div>
      )}
      <div className="card">
        <div className="card-title">
          <h3>Seuils et multiplicateurs</h3>
          <span className="sub">
            Achats annuels TTC des 12 derniers mois, hors cartes cadeaux et retours
          </span>
        </div>
        <div className="table-wrap">
          <table className="cnf-pal">
            <thead>
              <tr>
                <th>Palier</th>
                <th className="num">Seuil annuel (F)</th>
                <th className="num">Multiplicateur</th>
                <th>Validité des points</th>
                <th className="num">Bon d'anniversaire</th>
                <th>Livraison</th>
              </tr>
            </thead>
            <tbody>
              {config.tiers.map((t, i) => (
                <tr key={t.code}>
                  <td>
                    <TierPill name={t.name} color={t.color} />
                  </td>
                  <td className="num">
                    <input
                      className={`cnf-in num${errors[`${t.code}.minSpendXof`] ? " bad" : ""}`}
                      aria-label={`Seuil du palier ${t.name}`}
                      inputMode="numeric"
                      disabled={i === 0 || !config.canEdit}
                      title={i === 0 ? "Le premier palier commence toujours à 0" : undefined}
                      value={rows[i]?.minSpendXof ?? ""}
                      onChange={(e) => set(i, "minSpendXof", e.target.value)}
                    />
                  </td>
                  <td className="num">
                    <input
                      className={`cnf-in num sm${errors[`${t.code}.multiplier`] ? " bad" : ""}`}
                      aria-label={`Multiplicateur du palier ${t.name}`}
                      inputMode="decimal"
                      disabled={!config.canEdit}
                      value={rows[i]?.multiplier ?? ""}
                      onChange={(e) => set(i, "multiplier", e.target.value)}
                    />{" "}
                    ×
                  </td>
                  <td>{t.validity} mois</td>
                  <td className="num">{t.birthdayVoucherXof ? F(t.birthdayVoucherXof) : "—"}</td>
                  <td>{t.shipping}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {Object.keys(errors).length > 0 && (
          <div className="cnf-errs">
            <ul>
              {Object.values(errors).map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </div>
        )}
        <p className="hint mt-8">
          Contrôle de cohérence : les seuils doivent croître d'un palier au suivant, et les
          multiplicateurs ne peuvent pas diminuer.
        </p>
        <div className="flex gap-8 mt-12">
          <button
            type="button"
            className="btn btn-primary"
            disabled={!config.canEdit || save.isPending}
            onClick={() =>
              save.mutate(rows, {
                onSuccess: (result) =>
                  toast(
                    result.applied
                      ? `${result.applied} palier(s) modifié(s) et journalisé(s)`
                      : "Aucun changement à enregistrer",
                    result.applied ? "good" : "warning",
                  ),
              })
            }
          >
            <Icon name="save" /> Enregistrer les paliers
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              save.reset();
              setRows(initial());
            }}
          >
            Annuler les modifications
          </button>
        </div>
      </div>
    </>
  );
}

/* ---------- Rôles et droits ---------- */

function Roles() {
  const { profile } = useStaff();
  const me = profile.current.id;
  return (
    <div className="card">
      <div className="card-title">
        <h3>Qui peut faire quoi</h3>
        <span className="sub">Lecture seule : les droits sont fixés par profil</span>
      </div>
      <div className="table-wrap">
        <table className="cnf-mx">
          <thead>
            <tr>
              <th>Action</th>
              {profile.profiles.map((u) => (
                <th key={u.id} className={`c${u.id === me ? " me" : ""}`}>
                  <b>{u.name}</b>
                  <small>{u.role}</small>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Object.entries(profile.actionLabels).map(([action, label]) => (
              <tr key={action}>
                <td>{label.charAt(0).toUpperCase() + label.slice(1)}</td>
                {profile.matrix.map((u) => (
                  <td key={u.id} className={`c${u.id === me ? " me" : ""}`}>
                    {u.acts.includes(action) ? (
                      <span className="cnf-yes" aria-label="autorisé">
                        <Icon name="check" size={14} />
                      </span>
                    ) : (
                      <span className="cnf-no" aria-label="non autorisé">
                        —
                      </span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
            <tr>
              <td>Voir les soldes et les identités des clients</td>
              {profile.matrix.map((u) => (
                <td key={u.id} className={`c${u.id === me ? " me" : ""}`}>
                  {u.noPerso ? (
                    <span className="cnf-no" aria-label="non autorisé">
                      —
                    </span>
                  ) : (
                    <span className="cnf-yes" aria-label="autorisé">
                      <Icon name="check" size={14} />
                    </span>
                  )}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <div className="cnf-impact mt-12">
        <Icon name="shield" size={15} />
        <div>
          <b>Principes appliqués</b>
          <span>
            Chaque profil n'a que les droits utiles à son métier. L'administrateur système gère la
            plateforme sans accéder aux soldes nominatifs. Un ajustement de points au-dessus du
            seuil exige deux personnes différentes. Chaque refus est inscrit au journal.
          </span>
        </div>
      </div>
    </div>
  );
}

/** Configuration (prototype : renderConfig). */
export function ConfigPage() {
  const config = useLoPlusConfig();
  const [tab, setTab] = useState<Tab>("params");
  if (config.isPending) return <Loading />;
  if (config.isError)
    return <ErrorBox error={config.error} onRetry={() => void config.refetch()} />;

  const TABS: [Tab, string, string][] = [
    ["params", "Paramètres", "gauge"],
    ["paliers", "Paliers", "medal"],
    ["roles", "Rôles et droits", "users"],
  ];
  return (
    <>
      <ViewHead
        title="Configuration"
        sub="Paramètres du programme LO+, paliers et droits des profils."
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
            <Icon name={icon} /> {label}
          </button>
        ))}
      </div>
      {tab === "params" && <Params config={config.data} />}
      {tab === "paliers" && <Tiers config={config.data} />}
      {tab === "roles" && <Roles />}
    </>
  );
}
