import { useState } from "react";
import { showToast } from "@/components/ui/Toast";
import type { DossierSav } from "../types";
import {
  estAnnulable,
  etapesDuSuivi,
  formatDateHeure,
  formatFcfa,
  formatJourRelatif,
  libelleEtape,
  progression,
  totalDevis,
  totalFacture,
} from "../utils/dossiers";
import { BientotDisponible, PuceConstructeur, PuceGarantie, Tiroir } from "./Communs";
import { useEtatSav } from "./EtatSav";

const LIBELLES_FACTURE = { diagnostic: ["Diagnostic", "c-adn"], reparation: ["Réparation", "c-lo"] } as const;

export function PuceStatutFacture({ statut }: { statut: "payee" | "a_payer" | "garantie" }) {
  const [libelle, classe] = {
    payee: ["Payée", "c-ok"],
    a_payer: ["À payer", "c-warn"],
    garantie: ["Prise en charge garantie", "c-mute"],
  }[statut];
  return <span className={`chip ${classe}`}>{libelle}</span>;
}

export function PuceTypeFacture({ type }: { type: "diagnostic" | "reparation" }) {
  const [libelle, classe] = LIBELLES_FACTURE[type];
  return <span className={`chip ${classe}`}>{libelle}</span>;
}

export function TiroirDossier({ dossier }: { dossier: DossierSav }) {
  const { livraisons, factures, ouvrirPanneau, modifierDossier, annulerDossier } = useEtatSav();
  const [annulationDemandee, setAnnulationDemandee] = useState(false);
  const fermer = () => ouvrirPanneau(null);
  const livraisonsActives = livraisons.filter(
    (l) => l.dossierId === dossier.id && (l.statut === "a_planifier" || l.statut === "assignee" || l.statut === "en_route"),
  );
  const facturesDossier = factures.filter((f) => f.dossierId === dossier.id);
  const total = totalDevis(dossier.devis);
  const rapport = dossier.rapport;

  return (
    <Tiroir libelle={`Dossier ${dossier.id}`} onFermer={fermer}>
      <div className="dh">
        <div>
          <div className="note mono">{dossier.id}</div>
          <h2 style={{ fontSize: 20 }}>
            {dossier.marque} {dossier.modele}
          </h2>
          <div className="row" style={{ marginTop: 6 }}>
            <PuceGarantie garantie={dossier.garantie} />
            <span className="chip c-lo">{libelleEtape(dossier.etape)}</span>
          </div>
        </div>
        <button type="button" className="btn btn-o btn-s" onClick={fermer}>
          Fermer
        </button>
      </div>

      <div className="stack">
        {dossier.devis?.statut === "envoye" && (
          <div className="card">
            <div className="ch">
              <h3>Devis à valider</h3>
              <span className="total">{formatFcfa(total)}</span>
            </div>
            <div className="cb">
              <table className="lines">
                <tbody>
                  {dossier.devis.lignes.map((l) => (
                    <tr key={l.libelle}>
                      <td>{l.libelle}</td>
                      <td className="num">×{l.quantite}</td>
                      <td className="num" style={{ textAlign: "right" }}>
                        {formatFcfa(l.quantite * l.prixUnitaire)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="row" style={{ marginTop: 12 }}>
                <button type="button" className="btn btn-p" disabled>
                  Accepter et payer {formatFcfa(total)}
                </button>
                <button
                  type="button"
                  className="btn btn-o"
                  onClick={() => {
                    modifierDossier(dossier.id, { devis: { ...dossier.devis!, statut: "refuse" }, etape: "pret" });
                    showToast("Devis refusé : l'appareil vous sera rendu", "info");
                  }}
                >
                  Refuser et récupérer l'appareil
                </button>
              </div>
              <BientotDisponible>L'acceptation et le paiement du devis</BientotDisponible>
            </div>
          </div>
        )}

        {livraisonsActives.map((l) => (
          <div key={`${l.type}-${l.jour}`} className="card">
            <div className="cb">
              <div className="between">
                <h3>
                  {l.type === "enlevement" ? "Enlèvement" : "Livraison"} {formatJourRelatif(l.jour)}
                </h3>
                <span className={`chip ${l.statut === "en_route" ? "c-adn" : "c-lo"}`}>
                  {l.statut === "en_route" ? "En route" : l.statut === "a_planifier" ? "À confirmer" : "Planifiée"}
                </span>
              </div>
              <dl className="kv" style={{ marginTop: 10 }}>
                <dt>Créneau</dt>
                <dd>{l.creneau}</dd>
                <dt>Livreur</dt>
                <dd>{l.livreur ?? "Non assigné"}</dd>
                <dt>Adresse</dt>
                <dd>{dossier.adresse}</dd>
              </dl>
              <div style={{ textAlign: "center", marginTop: 12 }}>
                <div className="note">Code de remise à donner au livreur</div>
                <div className="code">{l.code}</div>
              </div>
            </div>
          </div>
        ))}

        {dossier.etape === "pret" && (
          <div className="card">
            <div className="cb">
              <h3>Votre appareil est prêt</h3>
              <p className="note">Choisissez comment le récupérer.</p>
              <div className="row">
                <button type="button" className="btn btn-p" disabled>
                  Me le livrer ({dossier.garantie === "ok" ? "offert" : "2 000 FCFA"})
                </button>
                <button
                  type="button"
                  className="btn btn-o"
                  onClick={() => {
                    modifierDossier(dossier.id, { retour: "retrait" });
                    showToast("Retrait en boutique noté", "info");
                    fermer();
                  }}
                >
                  Je passe en boutique
                </button>
              </div>
              <BientotDisponible>La demande de livraison</BientotDisponible>
            </div>
          </div>
        )}

        {dossier.constructeur && (
          <div className="card">
            <div className="ch">
              <h3>Dossier {dossier.constructeur.marque}</h3>
              <PuceConstructeur statut={dossier.constructeur.statut} />
            </div>
            <div className="cb">
              <dl className="kv">
                <dt>N° {dossier.constructeur.marque}</dt>
                <dd className="mono">{dossier.constructeur.numero}</dd>
                <dt>Dernière info</dt>
                <dd>
                  {dossier.constructeur.info}
                  <br />
                  <span className="note">{formatDateHeure(dossier.constructeur.maj)}</span>
                </dd>
              </dl>
            </div>
          </div>
        )}

        <div className="card">
          <div className="ch">
            <h3>Suivi</h3>
            <span className="note">{progression(dossier)} %</span>
          </div>
          <div className="cb">
            <ul className="tl">
              {etapesDuSuivi(dossier).map((e) => (
                <li key={e.cle} className={e.etat}>
                  <b>{e.consigne}</b>
                  <small>{e.etat === "done" ? "Terminé" : e.etat === "cur" ? "En cours" : "À venir"}</small>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {facturesDossier.length > 0 && (
          <div className="card">
            <div className="ch">
              <h3>Factures du dossier</h3>
            </div>
            <div className="cb stack">
              {facturesDossier.map((f) => (
                <div key={f.numero} className="between">
                  <div>
                    <span className="mono">{f.numero}</span> <PuceTypeFacture type={f.type} />
                  </div>
                  <div className="row">
                    <b className="num">{formatFcfa(totalFacture(f))}</b>
                    <PuceStatutFacture statut={f.statut} />
                    <button
                      type="button"
                      className="btn btn-o btn-s"
                      onClick={() => ouvrirPanneau({ type: "facture", numero: f.numero })}
                    >
                      Voir
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="card">
          <div className="ch">
            <h3>Détails</h3>
          </div>
          <div className="cb">
            <dl className="kv">
              <dt>{dossier.categorie === "phone" ? "IMEI" : "N° de série"}</dt>
              <dd className="mono">{dossier.serie}</dd>
              <dt>Preuve d'achat</dt>
              <dd>
                {dossier.justificatif === "NONE" ? "Aucune" : <span className="mono">{dossier.numeroJustificatif}</span>}
              </dd>
              <dt>Panne</dt>
              <dd>{dossier.panne}</dd>
              {dossier.diagnostic && (
                <>
                  <dt>Diagnostic</dt>
                  <dd>{dossier.diagnostic}</dd>
                </>
              )}
              <dt>Technicien</dt>
              <dd>
                {dossier.technicien ?? "Bientôt assigné"}
              </dd>
              <dt>Déposé le</dt>
              <dd>{formatDateHeure(dossier.depot)}</dd>
            </dl>
          </div>
        </div>

        {rapport && (
          <div className="card">
            <div className="ch">
              <h3>Rapports</h3>
            </div>
            <div className="cb row">
              <button
                type="button"
                className="btn btn-o btn-s"
                onClick={() => ouvrirPanneau({ type: "rapport", id: dossier.id, complet: false })}
              >
                Rapport de diagnostic
              </button>
              {rapport.actions && (
                <button
                  type="button"
                  className="btn btn-p btn-s"
                  onClick={() => ouvrirPanneau({ type: "rapport", id: dossier.id, complet: true })}
                >
                  Rapport d'intervention
                </button>
              )}
            </div>
          </div>
        )}

        {estAnnulable(dossier) && (
          <div className="row">
            {annulationDemandee ? (
              <>
                <button
                  type="button"
                  className="btn btn-d btn-s"
                  onClick={() => {
                    annulerDossier(dossier.id);
                    showToast("Demande annulée", "info");
                  }}
                >
                  Confirmer l'annulation
                </button>
                <button type="button" className="btn btn-o btn-s" onClick={() => setAnnulationDemandee(false)}>
                  Garder ma demande
                </button>
              </>
            ) : (
              <button type="button" className="btn btn-o btn-s" onClick={() => setAnnulationDemandee(true)}>
                Annuler ma demande
              </button>
            )}
          </div>
        )}

        {dossier.etape === "cloture" && (
          <div className="card">
            <div className="cb">
              <h3>Votre avis</h3>
              <p className="note">Comment s'est passée la réparation ?</p>
              <div className="stars">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-label={`${n} étoile${n > 1 ? "s" : ""}`}
                    className={(dossier.note ?? 0) >= n ? "on" : undefined}
                    onClick={() => {
                      modifierDossier(dossier.id, { note: n });
                      showToast("Merci pour votre avis");
                    }}
                  >
                    ★
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </Tiroir>
  );
}
