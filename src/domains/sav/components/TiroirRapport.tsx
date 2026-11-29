import type { ReactNode } from "react";
import { CATEGORIES, GARANTIE_REPARATION_JOURS, JOUR, LIBELLES_GARANTIE, TESTS_PAR_CATEGORIE } from "../data/referentiels";
import type { DossierSav } from "../types";
import { formatDateHeure, formatFcfa, libelleEtape, totalDevis } from "../utils/dossiers";
import { formatDate } from "../utils/garantie";
import { Tiroir } from "./Communs";
import { useEtatSav } from "./EtatSav";

function Section({ numero, titre, incomplet, children }: { numero: number; titre: string; incomplet?: boolean; children: ReactNode }) {
  return (
    <section className="rp-s">
      <h3>
        <span className="rp-n">{numero}</span>
        {titre}
        {incomplet && <span className="rp-miss">incomplet</span>}
      </h3>
      {children}
    </section>
  );
}

function Valeurs({ lignes }: { lignes: [string, ReactNode][] }) {
  return (
    <dl className="rp-kv">
      {lignes.map(([cle, valeur]) => (
        <div key={cle} style={{ display: "contents" }}>
          <dt>{cle}</dt>
          <dd>{valeur}</dd>
        </div>
      ))}
    </dl>
  );
}

function TableTests({ tests, resultats }: { tests: string[]; resultats: Record<string, "ok" | "ko"> | undefined }) {
  return (
    <table className="rp-t">
      <tbody>
        {tests.map((t) => {
          const r = resultats?.[t];
          return (
            <tr key={t}>
              <td>{t}</td>
              <td className={r ?? "na"}>{r === "ko" ? "Défaillant" : r === "ok" ? "Conforme" : "Non testé"}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** Rapport de diagnostic, ou rapport d'intervention complet (réparation, contrôle, restitution). */
export function TiroirRapport({ dossier, complet }: { dossier: DossierSav; complet: boolean }) {
  const { client, ouvrirPanneau } = useEtatSav();
  const r = dossier.rapport;
  if (!r) return null;
  const tests = TESTS_PAR_CATEGORIE[dossier.categorie];
  const controleOk = tests.every((t) => r.testsControle?.[t] === "ok");
  let n = 0;

  return (
    <Tiroir libelle={`Rapport ${dossier.id}`} large onFermer={() => ouvrirPanneau(null)}>
      <div className="dh">
        <div>
          <div className="note">{dossier.id}</div>
          <h2 style={{ fontSize: 19 }}>{complet ? "Rapport d'intervention complet" : "Rapport de diagnostic"}</h2>
        </div>
        <div className="row">
          <button type="button" className="btn btn-o btn-s" onClick={() => ouvrirPanneau({ type: "dossier", id: dossier.id })}>
            Retour
          </button>
          <button type="button" className="btn btn-o btn-s" onClick={() => ouvrirPanneau(null)}>
            Fermer
          </button>
        </div>
      </div>

      <div className="rp">
        <header className="rp-h">
          <div>
            <div className="rp-brand">LO Multimédia · Service après-vente</div>
            <h2>{complet ? "Rapport d'intervention" : "Rapport de diagnostic"}</h2>
            <div className="rp-sub">
              N° {complet ? "RI" : "RD"}-{dossier.id.replace("LMIH-", "")}
            </div>
          </div>
          <div className="rp-st">{libelleEtape(dossier.etape)}</div>
        </header>

        <Section numero={++n} titre="Client et appareil">
          <Valeurs
            lignes={[
              ["Client", [client.nom, client.telephone].filter(Boolean).join(" · ")],
              ["Adresse", dossier.adresse],
              ["Appareil", `${CATEGORIES[dossier.categorie]} · ${dossier.marque} ${dossier.modele}`],
              [dossier.categorie === "phone" ? "IMEI" : "N° de série", <span className="mono">{dossier.serie}</span>],
              [
                "Preuve d'achat",
                dossier.justificatif === "NONE" ? (
                  "Aucune"
                ) : (
                  <>
                    {dossier.justificatif === "FAC" ? "Facture" : "Bon de livraison"}{" "}
                    <span className="mono">{dossier.numeroJustificatif}</span>
                  </>
                ),
              ],
              ["Garantie", LIBELLES_GARANTIE[dossier.garantie].libelle],
            ]}
          />
        </Section>

        <Section numero={++n} titre="Réception de l'appareil">
          <Valeurs
            lignes={[
              ["Date", formatDateHeure(r.reception.le)],
              ["Mode", dossier.collecte === "enlevement" ? "Enlèvement à domicile" : "Dépôt en boutique"],
              ["Reçu par", r.reception.par],
              ["État à la réception", r.reception.etat],
              ["Accessoires remis", dossier.accessoires.join(", ") || "Aucun"],
              ["Photos", `${r.reception.photos} photo(s) au dossier`],
            ]}
          />
        </Section>

        <Section numero={++n} titre="Panne déclarée par le client">
          <Valeurs
            lignes={[
              ["Symptômes", dossier.symptomes.join(", ") || "—"],
              ["Description", dossier.panne || "—"],
              ["Déposé le", formatDateHeure(dossier.depot)],
            ]}
          />
        </Section>

        <Section numero={++n} titre="Diagnostic">
          <Valeurs
            lignes={[
              ["Technicien", r.diagnosticPar],
              ["Date", r.diagnosticLe ? formatDateHeure(r.diagnosticLe) : "—"],
              ["Durée", `${r.diagnosticMinutes} min`],
            ]}
          />
          <TableTests tests={tests} resultats={r.testsDiagnostic} />
          <div className="rp-concl">
            <b>Conclusion :</b> {dossier.diagnostic || "À rédiger"}
          </div>
        </Section>

        <Section numero={++n} titre="Décision et prise en charge">
          {dossier.garantie === "ok" ? (
            <p>
              Réparation <b>prise en charge sous garantie</b>
              {dossier.constructeur && (
                <>
                  {" "}
                  · dossier {dossier.constructeur.marque} <span className="mono">{dossier.constructeur.numero}</span>
                </>
              )}
              .
            </p>
          ) : dossier.devis ? (
            <table className="rp-t">
              <tbody>
                {dossier.devis.lignes.map((l) => (
                  <tr key={l.libelle}>
                    <td>
                      {l.libelle} × {l.quantite}
                    </td>
                    <td className="num">{formatFcfa(l.quantite * l.prixUnitaire)}</td>
                  </tr>
                ))}
                <tr>
                  <td>
                    <b>Total devis</b>
                  </td>
                  <td className="num">
                    <b>{formatFcfa(totalDevis(dossier.devis))}</b>
                  </td>
                </tr>
              </tbody>
            </table>
          ) : (
            <p>Décision en attente.</p>
          )}
        </Section>

        {complet && (
          <>
            <Section numero={++n} titre="Réparation" incomplet={!r.actions}>
              <Valeurs
                lignes={[
                  ["Technicien", r.reparationPar ?? "—"],
                  ["Début", r.reparationDebut ? formatDateHeure(r.reparationDebut) : "—"],
                  ["Temps passé", r.reparationMinutes ? `${r.reparationMinutes} min` : "—"],
                ]}
              />
              {r.actions ? (
                <ol className="rp-ol">
                  {r.actions.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ol>
              ) : (
                <p className="rp-miss-p">Actions réalisées à renseigner.</p>
              )}
            </Section>
            <Section numero={++n} titre="Contrôle qualité" incomplet={!controleOk}>
              <Valeurs
                lignes={[
                  ["Date", r.controleLe ? formatDateHeure(r.controleLe) : "—"],
                  ["Résultat", controleOk ? "Tous les tests sont conformes" : "Contrôle non terminé"],
                ]}
              />
              <TableTests tests={tests} resultats={r.testsControle} />
            </Section>
            <Section numero={++n} titre="Restitution">
              {r.restitution ? (
                <Valeurs
                  lignes={[
                    ["Date", formatDateHeure(r.restitution.le)],
                    ["Mode", r.restitution.mode],
                    ["Remis par", r.restitution.par],
                    ["Preuve de remise", r.restitution.preuve],
                  ]}
                />
              ) : (
                <p>Pas encore restitué.</p>
              )}
            </Section>
            <Section numero={++n} titre="Garantie de la réparation">
              <p>
                Pièces remplacées et main-d'œuvre garanties <b>{GARANTIE_REPARATION_JOURS} jours</b> à compter de la
                restitution
                {r.restitution &&
                  ` (jusqu'au ${formatDate(r.restitution.le + GARANTIE_REPARATION_JOURS * JOUR)})`}
                , hors casse, oxydation et intervention d'un tiers.
              </p>
            </Section>
          </>
        )}

        <footer className="rp-f">
          <div>
            <div className="rp-sig">Signature du technicien</div>
            <div>{r.diagnosticPar}</div>
          </div>
          <div>
            <div className="rp-sig">Signature du client</div>
            <div>{r.restitution ? "Signée à la remise" : ""}</div>
          </div>
        </footer>
        <p className="rp-note">Document généré par le SAV LO Multimédia (projet LMIH). Conservez-le avec votre facture.</p>
      </div>
    </Tiroir>
  );
}
