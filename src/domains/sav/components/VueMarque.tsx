import { useState } from "react";
import { CATEGORIES, ESPACES_CONSTRUCTEURS, FORMATS_SERIE } from "../data/referentiels";
import { dossierEnCours, formatDateHeure, libelleEtape } from "../utils/dossiers";
import { PuceConstructeur } from "./Communs";
import { useEtatSav } from "./EtatSav";
import { AjoutAppareil, LigneAppareil } from "./VueAppareils";

/** Espace SAV d'un constructeur (Lenovo, Asus, Epson). */
export function VueMarque({ marque }: { marque: string | undefined }) {
  const { appareils, dossiers, ajouterAppareil, ouvrirPanneau, declarerPanne, allerA } = useEtatSav();
  const [ajoutOuvert, setAjoutOuvert] = useState(false);
  const espace = marque ? ESPACES_CONSTRUCTEURS[marque] : undefined;

  if (!marque || !espace)
    return (
      <div className="card">
        <div className="empty">
          Espace constructeur inconnu.{" "}
          <button type="button" className="btn btn-o btn-s" onClick={() => allerA("accueil")}>
            Retour à l'accueil
          </button>
        </div>
      </div>
    );

  const appareilsMarque = appareils.filter((a) => a.marque === marque);
  const dossiersMarque = dossiers.filter((d) => d.marque === marque);

  return (
    <>
      <div className="head">
        <div>
          <h2>SAV {marque}</h2>
          <p>
            Prise en charge {marque} par le groupe LMIH : diagnostic à l'atelier, démarches auprès de {marque},
            réparation et livraison.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-action"
          onClick={() =>
            declarerPanne({ serie: appareilsMarque.find((a) => !dossierEnCours(dossiers, a.serie))?.serie ?? null, marque })
          }
        >
          Déclarer une panne {marque}
        </button>
      </div>
      <div className="grid g3" style={{ marginBottom: 16 }}>
        <div className="card">
          <div className="cb">
            <div className="note">Garantie standard</div>
            <div className="kpi" style={{ border: 0, padding: "4px 0" }}>
              <div className="v">{espace.moisGarantie} mois</div>
            </div>
            <div className="note">{espace.categories.map((c) => CATEGORIES[c]).join(", ")}</div>
          </div>
        </div>
        <div className="card">
          <div className="cb">
            <div className="note">Où trouver le n° de série</div>
            <p style={{ margin: "6px 0 0" }}>{espace.ouTrouverSerie}</p>
            <div className="note mono" style={{ marginTop: 6 }}>
              {(FORMATS_SERIE[marque] ?? FORMATS_SERIE["Autre"]!).aide}
            </div>
          </div>
        </div>
        <div className="card">
          <div className="cb">
            <div className="note">Circuit de réparation</div>
            <p style={{ margin: "6px 0 0" }}>{espace.circuit}</p>
            <div className="note" style={{ marginTop: 6 }}>
              Délai habituel : {espace.delai}
            </div>
          </div>
        </div>
      </div>

      <div className="between" style={{ marginBottom: 10 }}>
        <h3>Mes dossiers {marque}</h3>
      </div>
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="tw">
          <table>
            <thead>
              <tr>
                <th>Dossier</th>
                <th>Appareil</th>
                <th>Étape</th>
                <th>Dossier {marque}</th>
                <th>Dernière info</th>
              </tr>
            </thead>
            <tbody>
              {dossiersMarque.length === 0 && (
                <tr>
                  <td colSpan={5} className="empty">
                    Aucun dossier {marque}.
                  </td>
                </tr>
              )}
              {dossiersMarque.map((d) => (
                <tr key={d.id} className="click" onClick={() => ouvrirPanneau({ type: "dossier", id: d.id })}>
                  <td className="mono">
                    <button
                      type="button"
                      className="lien-simple"
                      onClick={(e) => {
                        e.stopPropagation();
                        ouvrirPanneau({ type: "dossier", id: d.id });
                      }}
                    >
                      {d.id}
                    </button>
                  </td>
                  <td>
                    {d.marque} {d.modele}
                  </td>
                  <td>{libelleEtape(d.etape)}</td>
                  <td>
                    {d.constructeur ? (
                      <>
                        <span className="mono">{d.constructeur.numero}</span>
                        <br />
                        <PuceConstructeur statut={d.constructeur.statut} />
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="note">
                    {d.constructeur && `${d.constructeur.info} · ${formatDateHeure(d.constructeur.maj)}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="between" style={{ marginBottom: 10 }}>
        <h3>Mes appareils {marque}</h3>
        <button type="button" className="btn btn-o btn-s" onClick={() => setAjoutOuvert((o) => !o)}>
          {ajoutOuvert ? "Fermer" : `Ajouter un appareil ${marque}`}
        </button>
      </div>
      {ajoutOuvert && (
        <AjoutAppareil
          appareils={appareils}
          marqueImposee={marque}
          onAjout={(a) => {
            ajouterAppareil(a);
            setAjoutOuvert(false);
          }}
        />
      )}
      <div className="liste">
        {appareilsMarque.length === 0 && <div className="empty">Aucun appareil {marque} enregistré.</div>}
        {appareilsMarque.map((a) => (
          <LigneAppareil key={a.serie} appareil={a} />
        ))}
      </div>
    </>
  );
}
