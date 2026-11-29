import { useEffect, useState } from "react";
import { showToast } from "@/components/ui/Toast";
import { ESPACES_CONSTRUCTEURS } from "../data/referentiels";
import type { AppareilSav } from "../types";
import { dossierEnCours } from "../utils/dossiers";
import {
  appareilDepuisSaisie,
  controlerGarantie,
  etatGarantieAppareil,
  formatDate,
  motifRefusSaisie,
} from "../utils/garantie";
import { useEtatSav } from "./EtatSav";
import { ChampsAppareil, PanneauVerification, saisieVide } from "./FormulaireAppareil";

interface PropsAjout {
  appareils: AppareilSav[];
  onAjout: (appareil: AppareilSav) => void;
  marqueImposee?: string | undefined;
}

export function LigneAppareil({ appareil }: { appareil: AppareilSav }) {
  const { allerA, declarerPanne, dossiers, ouvrirPanneau, retirerAppareil } = useEtatSav();
  const [retraitDemande, setRetraitDemande] = useState(false);
  const reparation = dossierEnCours(dossiers, appareil.serie);
  const garantie = etatGarantieAppareil(appareil);
  const sansJustificatif = !appareil.facture && !appareil.bonLivraison;
  return (
    <div className="ligne ligne-appareil">
      <div>
        <b>
          {appareil.marque} {appareil.modele}
        </b>
        <div className="note mono">{appareil.serie}</div>
      </div>
      {sansJustificatif ? (
        <span className="chip c-mute">Sans justificatif : sur devis</span>
      ) : (
        <div>
          <div className="between">
            <span className="chip c-warn">{garantie.active ? "Garantie à confirmer" : "Garantie expirée"}</span>
            <span className="note">
              {garantie.active ? "Fin" : "Fini"} le {formatDate(garantie.fin)}
            </span>
          </div>
          <div className="gbar">
            <i
              style={{
                width: `${garantie.pourcentage}%`,
                background: garantie.active ? "var(--ok)" : "var(--crit)",
              }}
            />
          </div>
        </div>
      )}
      <div className="note">
        {!sansJustificatif && <div>Acheté le {formatDate(appareil.date)}</div>}
        <div>
          {appareil.facture && (
            <>
              Facture <span className="mono">{appareil.facture}</span>
            </>
          )}
          {appareil.bonLivraison && (
            <>
              BL <span className="mono">{appareil.bonLivraison}</span>
            </>
          )}
        </div>
      </div>
      <div className="row">
        {reparation ? (
          <button type="button" className="btn btn-p btn-s" onClick={() => ouvrirPanneau({ type: "dossier", id: reparation.id })}>
            Voir la réparation
          </button>
        ) : (
          <button type="button" className="btn btn-action btn-s" onClick={() => declarerPanne({ serie: appareil.serie })}>
            Déclarer une panne
          </button>
        )}
        {ESPACES_CONSTRUCTEURS[appareil.marque] && (
          <button type="button" className="btn btn-o btn-s" onClick={() => allerA("marque", appareil.marque)}>
            Espace {appareil.marque}
          </button>
        )}
        {!reparation &&
          (retraitDemande ? (
            <>
              <button
                type="button"
                className="btn btn-d btn-s"
                onClick={() => {
                  retirerAppareil(appareil.serie);
                  showToast("Appareil retiré", "info");
                }}
              >
                Confirmer le retrait
              </button>
              <button type="button" className="btn btn-o btn-s" onClick={() => setRetraitDemande(false)}>
                Garder
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-o btn-s" onClick={() => setRetraitDemande(true)}>
              Retirer
            </button>
          ))}
      </div>
    </div>
  );
}

export function AjoutAppareil({
  appareils,
  onAjout,
  marqueImposee,
}: PropsAjout) {
  const [saisie, setSaisie] = useState(() => saisieVide(marqueImposee));
  const controle = controlerGarantie(saisie);

  const enregistrer = () => {
    const refus = motifRefusSaisie(saisie, controle);
    if (refus) {
      showToast(refus, "error");
      return;
    }
    if (appareils.some((a) => a.serie === controle.serie.valeur)) {
      showToast("Cet appareil est déjà enregistré.", "error");
      return;
    }
    onAjout(appareilDepuisSaisie(saisie, controle));
    showToast("Appareil ajouté");
  };

  return (
    <div className="grid g-21" style={{ marginBottom: 16 }}>
      <div className="card">
        <div className="ch">
          <h3>Ajouter un appareil{marqueImposee ? ` ${marqueImposee}` : ""}</h3>
        </div>
        <div className="cb">
          <ChampsAppareil
            prefixe="ad"
            saisie={saisie}
            controle={controle}
            onChange={setSaisie}
            marqueImposee={marqueImposee}
          />
          <div className="wnav">
            <span />
            <button type="button" className="btn btn-p" onClick={enregistrer}>
              Enregistrer l'appareil
            </button>
          </div>
        </div>
      </div>
      <PanneauVerification points={controle.points} verdict={controle.verdict} />
    </div>
  );
}

export function VueAppareils() {
  const { appareils, ajouterAppareil: onAjout, ajoutDemande, effacerDemandeAjout } = useEtatSav();
  const [ajoutOuvert, setAjoutOuvert] = useState(ajoutDemande);

  // Arrivée par un bouton « Ajouter un appareil » : le formulaire est déjà ouvert.
  useEffect(() => {
    if (ajoutDemande) {
      setAjoutOuvert(true);
      effacerDemandeAjout();
    }
  }, [ajoutDemande, effacerDemandeAjout]);

  return (
    <>
      <div className="head">
        <div>
          <h2>Mes appareils</h2>
          <p>Enregistrez vos appareils avec leur numéro de série et votre preuve d'achat pour déclarer une panne plus vite.</p>
        </div>
        <button type="button" className="btn btn-p" onClick={() => setAjoutOuvert((o) => !o)}>
          {ajoutOuvert ? "Fermer" : "Ajouter un appareil"}
        </button>
      </div>
      {ajoutOuvert && (
        <AjoutAppareil
          appareils={appareils}
          onAjout={(a) => {
            onAjout(a);
            setAjoutOuvert(false);
          }}
        />
      )}
      <div className="liste">
        {appareils.length === 0 && <div className="empty">Aucun appareil enregistré pour le moment.</div>}
        {appareils.map((a) => (
          <LigneAppareil key={a.serie} appareil={a} />
        ))}
      </div>
    </>
  );
}
