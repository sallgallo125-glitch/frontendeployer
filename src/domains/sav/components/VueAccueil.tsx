import { CATEGORIES, ESPACES_CONSTRUCTEURS, ETAPES } from "../data/referentiels";
import type { DossierSav, LivraisonSav } from "../types";
import {
  estEnCours,
  formatFcfa,
  formatJourRelatif,
  indexEtape,
  livraisonActive,
  progression,
  totalDevis,
} from "../utils/dossiers";
import { PuceGarantie } from "./Communs";
import { useEtatSav } from "./EtatSav";

function ProchaineAction({ dossier, livraisons }: { dossier: DossierSav; livraisons: LivraisonSav[] }) {
  if (dossier.etape === "devis" && dossier.devis?.statut === "envoye") {
    return (
      <div className="verdict warn">
        Devis de {formatFcfa(totalDevis(dossier.devis))} en attente de votre accord
        <small>La réparation démarre dès votre réponse.</small>
      </div>
    );
  }
  const livraison = livraisonActive(dossier, livraisons);
  if (livraison) {
    return (
      <div className="verdict ok">
        {livraison.type === "enlevement" ? "Enlèvement" : "Livraison"} {formatJourRelatif(livraison.jour)} ·{" "}
        {livraison.creneau}
        <small>
          {livraison.statut === "en_route" && "Le livreur est en route. "}
          Livreur : {livraison.livreur ?? "Non assigné"} · Code de remise :{" "}
          <b className="mono">{livraison.code}</b>
        </small>
      </div>
    );
  }
  if (dossier.etape === "pret") {
    return (
      <div className="verdict ok">
        Votre appareil est prêt<small>Choisissez retrait en boutique ou livraison.</small>
      </div>
    );
  }
  return null;
}

export function VueAccueil() {
  const { client, dossiers, livraisons, allerA, ouvrirPanneau, declarerPanne, ouvrirAjoutAppareil } = useEtatSav();
  const enCours = dossiers.filter(estEnCours);

  return (
    <>
      <div className="hero" style={{ gridTemplateColumns: "minmax(0,1fr)" }}>
        <div>
          <h2>Bonjour {client.prenom}</h2>
          <p>
            {enCours.length === 0
              ? "Aucune réparation en cours."
              : `${enCours.length} réparation${enCours.length > 1 ? "s" : ""} en cours.`}
          </p>
          <div className="row">
            <button type="button" className="btn btn-action" onClick={() => declarerPanne({})}>
              Déclarer une panne
            </button>
            <button
              type="button"
              className="btn btn-o"
              style={{ background: "transparent", color: "#fff", borderColor: "rgba(255,255,255,.35)" }}
              onClick={ouvrirAjoutAppareil}
            >
              Ajouter un appareil
            </button>
          </div>
        </div>
      </div>

      <div className="between" style={{ margin: "6px 0 10px" }}>
        <h3>Réparations en cours</h3>
        <button type="button" className="btn btn-o btn-s" onClick={() => allerA("dossiers")}>
          Tout voir
        </button>
      </div>
      <div className="liste">
        {enCours.length === 0 && <div className="empty">Aucune réparation en cours.</div>}
        {enCours.map((dossier) => {
          const pct = progression(dossier);
          return (
            <div key={dossier.id} className="ligne ligne-reparation">
              <div>
                <b>
                  {dossier.marque} {dossier.modele}
                </b>
                <div className="note mono">{dossier.id}</div>
              </div>
              <div>
                <div className="between note">
                  <span>{ETAPES[indexEtape(dossier.etape)]?.consigne}</span>
                  <span className="num">{pct} %</span>
                </div>
                <div className="prog" style={{ marginTop: 6 }}>
                  <i style={{ width: `${pct}%` }} />
                </div>
              </div>
              <PuceGarantie garantie={dossier.garantie} />
              <button
                type="button"
                className="btn btn-p btn-s"
                onClick={() => ouvrirPanneau({ type: "dossier", id: dossier.id })}
              >
                Voir le suivi
              </button>
              <ProchaineAction dossier={dossier} livraisons={livraisons} />
            </div>
          );
        })}
      </div>

      <h3 style={{ margin: "22px 0 10px" }}>Espaces SAV constructeurs</h3>
      <div className="liste">
        {Object.entries(ESPACES_CONSTRUCTEURS).map(([marque, espace]) => (
          <button key={marque} type="button" className="ligne ligne-marque" onClick={() => allerA("marque", marque)}>
            <b>{marque}</b>
            <span className="note">
              {espace.categories.map((c) => CATEGORIES[c]).join(", ")} · délai {espace.delai}
            </span>
            <span className="chip c-lo">{espace.moisGarantie} mois</span>
          </button>
        ))}
      </div>
    </>
  );
}
