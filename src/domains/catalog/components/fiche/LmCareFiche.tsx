import { Check, ShieldCheck } from "@phosphor-icons/react";
import { showToast } from "@/components/ui/Toast";

/** Formules affichées en attendant l'ERP : présentation seule, rien n'est ajouté au panier. */
const FORMULES = [
  {
    nom: "Essentiel",
    prix: "25 000 FCFA",
    duree: "+12 mois de garantie",
    avantages: ["Pièces et main-d'œuvre", "Diagnostic atelier offert"],
  },
  {
    nom: "Confort",
    prix: "45 000 FCFA",
    ancienPrix: "69 000",
    duree: "+24 mois de garantie",
    avantages: ["Pièces et main-d'œuvre", "Prise en charge prioritaire", "Enlèvement et retour à domicile à Dakar"],
    choisie: true,
  },
  {
    nom: "Premium",
    prix: "75 000 FCFA",
    duree: "+36 mois de garantie",
    avantages: ["Tout Confort inclus", "Casse accidentelle et liquide", "Ordinateur de prêt pendant la réparation"],
  },
];

const ETAPES = [
  { titre: "Ajoutez LMCare", texte: "Au moment de l'achat, ou dans les 30 jours qui suivent en showroom." },
  { titre: "Une panne ?", texte: "Contactez le SAV par WhatsApp : diagnostic sous 24 h." },
  { titre: "Réparé et rendu", texte: "Réparation à l'atelier agréé, sans frais, dans le délai de votre formule." },
];

export function LmCareFiche({ nomProduit }: { nomProduit: string }) {
  return (
    <div className="pd-lmcare">
      <div className="pd-lmcare-tete">
        <span aria-hidden="true">
          <ShieldCheck size={26} weight="fill" />
        </span>
        <div>
          <h2>LMCare — le contrat de service LO Multimédia</h2>
          <p>
            Prolongez la garantie de votre {nomProduit} et profitez d'une prise en charge prioritaire dans notre atelier
            agréé de Dakar.
          </p>
        </div>
      </div>

      <div className="pd-lmcare-formules">
        {FORMULES.map((formule) => (
          <div key={formule.nom} className={`pd-lmcare-formule${formule.choisie ? " choisie" : ""}`}>
            {formule.choisie && <span className="pd-lmcare-badge">Le plus choisi</span>}
            <h3>{formule.nom}</h3>
            <p className="pd-lmcare-prix">
              <b>{formule.prix}</b>
              {formule.ancienPrix && <s>{formule.ancienPrix}</s>}
            </p>
            <p className="pd-lmcare-duree">{formule.duree}</p>
            <ul>
              {formule.avantages.map((avantage) => (
                <li key={avantage}>
                  <Check size={15} weight="bold" aria-hidden="true" />
                  {avantage}
                </li>
              ))}
            </ul>
            <button
              type="button"
              className={`pd-btn ${formule.choisie ? "principal" : "contour"}`}
              onClick={() => showToast("LMCare sera bientôt disponible.", "info")}
            >
              Choisir
            </button>
          </div>
        ))}
      </div>

      <h3 className="pd-lmcare-titre">Comment ça marche ?</h3>
      <ol className="pd-lmcare-etapes">
        {ETAPES.map((etape) => (
          <li key={etape.titre}>
            <b>{etape.titre}</b>
            <span>{etape.texte}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
