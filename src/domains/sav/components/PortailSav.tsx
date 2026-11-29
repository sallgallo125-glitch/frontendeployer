import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { SiteChrome } from "@/components/layout/SiteChrome";
import { LoIcon } from "@/components/ui/lo-icon";
import type { VueSav } from "../types";
import { FournisseurEtatSav, useEtatSav } from "./EtatSav";
import { TiroirDossier } from "./TiroirDossier";
import { TiroirRapport } from "./TiroirRapport";
import { VueAccueil } from "./VueAccueil";
import { VueAppareils } from "./VueAppareils";
import { VueDeclarer } from "./VueDeclarer";
import { VueAide, VueDossiers, VueNotifications } from "./VueDossiers";
import { TiroirFacture, VueFactures } from "./VueFactures";
import { VueLmCare } from "./VueLmCare";
import { VueMarque } from "./VueMarque";

const TITRES: Record<VueSav, string> = {
  accueil: "Accueil",
  appareils: "Mes appareils",
  declarer: "Déclarer une panne",
  dossiers: "Mes réparations",
  notifs: "Notifications",
  factures: "Mes factures",
  lmcare: "LM CARE",
  aide: "Aide & contact",
  marque: "Espace constructeur",
};

const MENU: VueSav[] = ["accueil", "appareils", "declarer", "dossiers", "notifs", "factures", "lmcare", "aide"];
const ICONES: Record<VueSav, string> = {
  accueil: "🏠",
  appareils: "📱",
  declarer: "🛠️",
  dossiers: "📦",
  notifs: "🔔",
  factures: "🧾",
  lmcare: "🛡️",
  aide: "❓",
  marque: "🏢",
};

interface Props {
  vue: VueSav;
  marque?: string | undefined;
  allerA: (vue: VueSav, marque?: string) => void;
}

export function PortailSav(props: Props) {
  return (
    <FournisseurEtatSav allerA={props.allerA}>
      <Portail {...props} />
    </FournisseurEtatSav>
  );
}

/** Panneau latéral ouvert (suivi, rapport ou facture). */
function PanneauOuvert() {
  const { panneau, dossiers, factures } = useEtatSav();
  if (!panneau) return null;
  if (panneau.type === "facture") {
    const facture = factures.find((f) => f.numero === panneau.numero);
    return facture ? <TiroirFacture facture={facture} /> : null;
  }
  const dossier = dossiers.find((d) => d.id === panneau.id);
  if (!dossier) return null;
  return panneau.type === "rapport" ? (
    <TiroirRapport dossier={dossier} complet={panneau.complet} />
  ) : (
    <TiroirDossier dossier={dossier} />
  );
}

function Pastille({ nombre, alerte }: { nombre: number; alerte?: boolean }) {
  if (!nombre) return null;
  return <span className={`sav-pastille${alerte ? " alerte" : ""}`}>{nombre}</span>;
}

function Portail({ vue, marque }: Props) {
  const { allerA, notifications, factures, declaration, declarerPanne, demandeEnvoyee } = useEtatSav();
  // En pleine saisie, cliquer sur le menu ne vide pas le formulaire ; après un envoi, il en ouvre un neuf.
  const ouvrirVue = (v: VueSav) =>
    v === "declarer" && (vue !== "declarer" || demandeEnvoyee) ? declarerPanne({}) : allerA(v);
  const nonLues = notifications.filter((n) => !n.lue).length;
  const aPayer = factures.filter((f) => f.statut === "a_payer").length;

  let contenu: ReactNode;
  switch (vue) {
    case "accueil":
      contenu = <VueAccueil />;
      break;
    case "appareils":
      contenu = <VueAppareils />;
      break;
    case "declarer":
      // Une nouvelle demande (autre appareil pré-sélectionné) repart d'un formulaire vierge.
      contenu = <VueDeclarer key={declaration.essai} />;
      break;
    case "dossiers":
      contenu = <VueDossiers />;
      break;
    case "notifs":
      contenu = <VueNotifications />;
      break;
    case "factures":
      contenu = <VueFactures />;
      break;
    case "lmcare":
      contenu = <VueLmCare />;
      break;
    case "aide":
      contenu = <VueAide />;
      break;
    case "marque":
      contenu = <VueMarque marque={marque} />;
      break;
  }

  return (
    <SiteChrome>
      <main className="compte">
        <div className="container-lo compte-grille">
          {/* Mobile : le même menu, en liste déroulante, comme la page Compte. */}
          <div className="compte-menu-mobile">
            <label htmlFor="sav-vue" className="sr-only-lo">
              Rubrique du SAV
            </label>
            <select id="sav-vue" value={vue} onChange={(e) => ouvrirVue(e.target.value as VueSav)}>
              {vue === "marque" && <option value="marque">SAV {marque}</option>}
              {MENU.map((v) => (
                <option key={v} value={v}>
                  {TITRES[v]}
                  {v === "notifs" && nonLues > 0 ? ` (${nonLues})` : ""}
                </option>
              ))}
            </select>
          </div>

          <nav className="compte-menu" aria-label="Rubriques du SAV">
            <h2>Mon SAV</h2>
            {MENU.map((v) => (
              <button
                key={v}
                type="button"
                className={v === vue ? "actif" : undefined}
                aria-current={v === vue ? "page" : undefined}
                onClick={() => ouvrirVue(v)}
              >
                <LoIcon name={ICONES[v]} size={18} aria-hidden="true" />
                {TITRES[v]}
                {v === "notifs" && <Pastille nombre={nonLues} />}
                {v === "factures" && <Pastille nombre={aPayer} alerte />}
                {v === "lmcare" && <span className="sav-pastille">Bientôt</span>}
              </button>
            ))}
            <div className="separateur" />
            <Link to="/compte" search={{ section: "mon-espace" }} className="sav-retour">
              <LoIcon name="←" size={18} aria-hidden="true" />
              Mon espace client
            </Link>
          </nav>

          <div className="compte-contenu sav-app">
            <div className="sav-page">{contenu}</div>
            <PanneauOuvert />
          </div>
        </div>
      </main>
    </SiteChrome>
  );
}
