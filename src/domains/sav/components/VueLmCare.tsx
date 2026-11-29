import { useState } from "react";
import { showToast } from "@/components/ui/Toast";
import { NIVEAUX_LM_CARE } from "../data/referentiels";
import { useEtatSav } from "./EtatSav";

/** LM CARE : programme en préparation, simple inscription « être prévenu ». */
export function VueLmCare() {
  const { appareils, ouvrirAjoutAppareil, inscriptionLmCare, inscrireLmCare } = useEtatSav();
  const [serie, setSerie] = useState(inscriptionLmCare?.serie ?? appareils[0]?.serie ?? null);
  const [niveau, setNiveau] = useState(() => {
    const choisi = NIVEAUX_LM_CARE.findIndex((n) => n.nom === inscriptionLmCare?.niveau);
    return choisi >= 0 ? choisi : 2;
  });
  const appareil = appareils.find((a) => a.serie === serie);
  const nomNiveau = NIVEAUX_LM_CARE[niveau]?.nom ?? "";
  const inscrit = inscriptionLmCare?.niveau === nomNiveau && inscriptionLmCare.serie === serie;

  return (
    <>
      <div className="verdict warn" style={{ margin: "0 0 16px" }}>
        Bientôt disponible
        <small>
          LM CARE est en préparation. Les niveaux et les prix ci-dessous sont indicatifs et peuvent changer avant le
          lancement.
        </small>
      </div>
      <div className="head">
        <div>
          <h2>LM CARE</h2>
          <p>Prolongez la garantie de vos appareils et protégez-les contre les accidents du quotidien.</p>
        </div>
      </div>
      <div className="grid g3" style={{ marginBottom: 16 }}>
        {NIVEAUX_LM_CARE.map((n, i) => (
          <button
            key={n.nom}
            type="button"
            className="carte-niveau"
            style={{ borderColor: niveau === i ? "var(--lo)" : "var(--line)" }}
            aria-pressed={niveau === i}
            onClick={() => setNiveau(i)}
          >
            <div className="between">
              <h3 style={{ fontSize: 17 }}>{n.nom}</h3>
              {n.nom === "Premium" && <span className="chip c-lo">Le plus complet</span>}
            </div>
            <div className="total" style={{ fontSize: 18 }}>
              {Math.round(n.taux * 100)} % du prix
            </div>
            <div className="note">
              {appareil ? `d'achat de votre ${appareil.marque} ${appareil.modele}` : "d'achat de l'appareil"}
            </div>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13 }}>
              {n.avantages.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </button>
        ))}
      </div>
      <div className="card">
        <div className="cb stack">
          {appareils.length > 0 ? (
            <div className="f">
              <label htmlFor="lc-d">Appareil à protéger</label>
              <select id="lc-d" value={serie ?? ""} onChange={(e) => setSerie(e.target.value)}>
                {appareils.map((a) => (
                  <option key={a.serie} value={a.serie}>
                    {a.marque} {a.modele}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="between">
              <span className="note">Ajoutez un appareil pour choisir lequel protéger.</span>
              <button type="button" className="btn btn-o btn-s" onClick={ouvrirAjoutAppareil}>
                Ajouter un appareil
              </button>
            </div>
          )}
          {inscrit ? (
            <div className="verdict ok" style={{ margin: 0 }}>
              Votre intérêt pour LM CARE {nomNiveau} est noté
              <small>Vous pouvez choisir un autre niveau à tout moment.</small>
            </div>
          ) : (
            <button
              type="button"
              className="btn btn-p bigbtn"
              onClick={() => {
                inscrireLmCare({ niveau: nomNiveau, serie });
                showToast("Inscription enregistrée");
              }}
            >
              Être prévenu au lancement ({nomNiveau})
            </button>
          )}
          <p className="note" style={{ margin: 0 }}>
            Entreprise ou école ? Les contrats de maintenance LM CARE Entreprise (SLA, prêt de matériel, portail de
            parc) sont aussi en préparation : contactez le SAV.
          </p>
        </div>
      </div>
    </>
  );
}
