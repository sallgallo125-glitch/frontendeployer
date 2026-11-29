import { useState } from "react";
import { showToast } from "@/components/ui/Toast";
import type { FactureSav } from "../types";
import { formatFcfa, totalFacture, totalLignes } from "../utils/dossiers";
import { formatDate } from "../utils/garantie";
import { BientotDisponible, Tiroir } from "./Communs";
import { useEtatSav } from "./EtatSav";
import { PuceStatutFacture, PuceTypeFacture } from "./TiroirDossier";

type FiltreType = "" | FactureSav["type"];
type FiltreStatut = "" | FactureSav["statut"];

export function VueFactures() {
  const { factures, ouvrirPanneau } = useEtatSav();
  const [filtreType, setFiltreType] = useState<FiltreType>("");
  const [filtreStatut, setFiltreStatut] = useState<FiltreStatut>("");

  const toutes = [...factures].sort((a, b) => b.date - a.date);
  const liste = toutes.filter((f) => (!filtreType || f.type === filtreType) && (!filtreStatut || f.statut === filtreStatut));
  const annee = new Date().getFullYear();
  const debutAnnee = new Date(annee, 0, 1).getTime();
  const aPayer = toutes.filter((f) => f.statut === "a_payer");
  const somme = (l: FactureSav[], montant: (f: FactureSav) => number) => l.reduce((s, f) => s + montant(f), 0);
  const paye = somme(toutes.filter((f) => f.statut === "payee" && (f.payeeLe ?? 0) >= debutAnnee), totalFacture);

  const segment = <T extends string>(valeur: T, courant: T, choisir: (v: T) => void, libelle: string) => (
    <button key={valeur || "tous"} type="button" className={valeur === courant ? "on" : undefined} onClick={() => choisir(valeur)}>
      {libelle}
    </button>
  );

  return (
    <>
      <div className="head">
        <div>
          <h2>Mes factures</h2>
          <p>Factures de diagnostic et de réparation de tous vos dossiers LO Multimédia. Montants TTC en FCFA.</p>
        </div>
      </div>
      {toutes.length > 0 && (
        <>
          <p className="resume-factures">
            {toutes.length} facture{toutes.length > 1 ? "s" : ""} : <b>{formatFcfa(paye)}</b> payés en {annee},{" "}
            {aPayer.length > 0 ? (
              <b className="c-warn">{formatFcfa(somme(aPayer, totalFacture))} à payer</b>
            ) : (
              "rien à payer"
            )}
            , <b>{formatFcfa(somme(toutes.filter((f) => f.garantie), (f) => totalLignes(f.lignes)))}</b> pris en charge par
            la garantie.
          </p>
          <div className="row" style={{ marginBottom: 12 }}>
            <div className="seg">
              {segment<FiltreType>("", filtreType, setFiltreType, "Toutes")}
              {segment<FiltreType>("diagnostic", filtreType, setFiltreType, "Diagnostic")}
              {segment<FiltreType>("reparation", filtreType, setFiltreType, "Réparation")}
            </div>
            <div className="seg">
              {segment<FiltreStatut>("", filtreStatut, setFiltreStatut, "Tous statuts")}
              {segment<FiltreStatut>("a_payer", filtreStatut, setFiltreStatut, "À payer")}
              {segment<FiltreStatut>("payee", filtreStatut, setFiltreStatut, "Payées")}
              {segment<FiltreStatut>("garantie", filtreStatut, setFiltreStatut, "Garantie")}
            </div>
          </div>
        </>
      )}
      <div className="liste">
        {liste.length === 0 && (
          <div className="empty">{toutes.length === 0 ? "Aucune facture pour le moment." : "Aucune facture pour ce filtre."}</div>
        )}
        {liste.map((f) => (
          <button
            key={f.numero}
            type="button"
            className="ligne ligne-facture"
            onClick={() => ouvrirPanneau({ type: "facture", numero: f.numero })}
          >
            <div>
              <div className="row" style={{ gap: 8 }}>
                <b className="mono">{f.numero}</b>
                <PuceTypeFacture type={f.type} />
              </div>
              <div className="note" style={{ marginTop: 4 }}>
                {f.appareil} · dossier <span className="mono">{f.dossierId}</span> · {formatDate(f.date)}
              </div>
            </div>
            <div className="ligne-montant">
              <div className="total" style={{ fontSize: 17 }}>
                {formatFcfa(totalFacture(f))}
              </div>
              <PuceStatutFacture statut={f.statut} />
            </div>
          </button>
        ))}
      </div>
    </>
  );
}

export function TiroirFacture({ facture: f }: { facture: FactureSav }) {
  const { client, dossiers, ouvrirPanneau } = useEtatSav();
  const brut = totalLignes(f.lignes);
  const total = totalFacture(f);
  const dossierConnu = dossiers.some((d) => d.id === f.dossierId);

  return (
    <Tiroir libelle={`Facture ${f.numero}`} onFermer={() => ouvrirPanneau(null)}>
      <div className="dh">
        <div>
          <div className="note">{f.type === "diagnostic" ? "Facture de diagnostic" : "Facture de réparation"}</div>
          <h2 className="mono" style={{ fontSize: 19 }}>
            {f.numero}
          </h2>
          <div className="row" style={{ marginTop: 6, gap: 6 }}>
            <PuceStatutFacture statut={f.statut} />
          </div>
        </div>
        <button type="button" className="btn btn-o btn-s" onClick={() => ouvrirPanneau(null)}>
          Fermer
        </button>
      </div>
      <div className="card">
        <div className="cb stack">
          <div className="between" style={{ alignItems: "flex-start" }}>
            <div>
              <div style={{ font: "800 17px var(--f-display)" }}>LO Multimédia</div>
              <div className="note">Groupe LMIH · Service après-vente</div>
            </div>
            <div style={{ textAlign: "right" }} className="note">
              Émise le {formatDate(f.date)}
              <br />
              Dossier <span className="mono">{f.dossierId}</span>
            </div>
          </div>
          <div className="grid g2" style={{ gap: 12 }}>
            <div className="verify" style={{ padding: "10px 12px" }}>
              <div className="note">Facturé à</div>
              <b>{client.nom}</b>
              <div className="note">{client.telephone}</div>
            </div>
            <div className="verify" style={{ padding: "10px 12px" }}>
              <div className="note">Appareil</div>
              <b>{f.appareil}</b>
              <div className="note mono">{f.serie}</div>
            </div>
          </div>
          <div className="tw">
            <table className="lines">
              <thead>
                <tr>
                  <th>Désignation</th>
                  <th>Qté</th>
                  <th>P.U.</th>
                  <th style={{ textAlign: "right" }}>Montant</th>
                </tr>
              </thead>
              <tbody>
                {f.lignes.map((l) => (
                  <tr key={l.libelle}>
                    <td>{l.libelle}</td>
                    <td className="num">{l.quantite}</td>
                    <td className="num">{formatFcfa(l.prixUnitaire)}</td>
                    <td className="num" style={{ textAlign: "right" }}>
                      {formatFcfa(l.quantite * l.prixUnitaire)}
                    </td>
                  </tr>
                ))}
                {f.garantie && (
                  <tr>
                    <td colSpan={3}>Prise en charge garantie</td>
                    <td className="num" style={{ textAlign: "right", color: "var(--ok)" }}>
                      − {formatFcfa(brut)}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="between">
            <span className="note">Total TTC</span>
            <span className="total">{formatFcfa(total)}</span>
          </div>
          {f.statut === "payee" && (
            <div className="verdict ok" style={{ margin: 0 }}>
              Payée le {formatDate(f.payeeLe ?? f.date)}
              <small>Moyen de paiement : {f.mode}</small>
            </div>
          )}
          {f.statut === "garantie" && (
            <div className="verdict mute" style={{ margin: 0 }}>
              Rien à payer
              <small>Réparation couverte par la garantie. Conservez cette facture pour vos archives.</small>
            </div>
          )}
          {f.statut === "a_payer" && (
            <>
              <div className="verdict warn" style={{ margin: 0 }}>
                À payer : {formatFcfa(total)}
                <small>Réglez maintenant ou à la livraison de votre appareil.</small>
              </div>
              <button type="button" className="btn btn-p bigbtn" disabled>
                Payer {formatFcfa(total)}
              </button>
              <BientotDisponible>Le paiement en ligne</BientotDisponible>
            </>
          )}
          <button
            type="button"
            className="btn btn-o btn-s"
            style={{ alignSelf: "flex-start" }}
            onClick={() =>
              navigator.clipboard
                .writeText(f.numero)
                .then(() => showToast("N° copié", "info"))
                .catch(() => showToast(f.numero, "info"))
            }
          >
            Copier le n° de facture
          </button>
        </div>
      </div>
      {dossierConnu && (
        <div style={{ marginTop: 12 }}>
          <button
            type="button"
            className="btn btn-o btn-s"
            onClick={() => ouvrirPanneau({ type: "dossier", id: f.dossierId })}
          >
            Voir le dossier {f.dossierId}
          </button>
        </div>
      )}
    </Tiroir>
  );
}
