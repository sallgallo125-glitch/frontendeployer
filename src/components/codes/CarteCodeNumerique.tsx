import { Check, Copy, DownloadSimple, Eye, EyeSlash } from "@phosphor-icons/react";
import { useEffect, useId, useState } from "react";
import {
  type CodeNumeriqueClient,
  type CodeRevele,
  LIBELLES_PLATEFORME,
  LIBELLES_REGION,
  LIBELLES_STATUT,
  familleBadgePlateforme,
  formatDateAchat,
  formatValeurFaciale,
  guideActivation,
  informationsCode,
  libelleCode,
} from "./code-numerique";

/**
 * Carte d'un code numérique livré (style : `lo/composants/carte-code-numerique.css`).
 * Deux dispositions : `jaquette` pour la bibliothèque « Mes codes », `billet`
 * pour la page d'une commande. Ne connaît pas l'API : la page fournit
 * `onReveler`, qui appelle la révélation (le code n'arrive qu'au clic).
 */
interface CarteCodeNumeriqueProps {
  code: CodeNumeriqueClient;
  disposition?: "jaquette" | "billet";
  onReveler: (id: string) => Promise<CodeRevele>;
}

type EtatRevelation =
  | { etat: "masque" }
  | { etat: "chargement" }
  | { etat: "revele"; donnees: CodeRevele }
  | { etat: "erreur" };

export function CarteCodeNumerique({ code, disposition = "jaquette", onReveler }: CarteCodeNumeriqueProps) {
  const [revelation, setRevelation] = useState<EtatRevelation>({ etat: "masque" });
  const [visible, setVisible] = useState(false);
  const [copie, setCopie] = useState(false);
  const [guideOuvert, setGuideOuvert] = useState(false);
  const idGuide = useId();

  useEffect(() => {
    if (!copie) return;
    const minuteur = setTimeout(() => setCopie(false), 2000);
    return () => clearTimeout(minuteur);
  }, [copie]);

  const obtenirCode = async (): Promise<CodeRevele | null> => {
    if (revelation.etat === "revele") return revelation.donnees;
    setRevelation({ etat: "chargement" });
    try {
      const donnees = await onReveler(code.id);
      setRevelation({ etat: "revele", donnees });
      return donnees;
    } catch {
      setRevelation({ etat: "erreur" });
      return null;
    }
  };

  const basculerVisibilite = async () => {
    if (visible) return setVisible(false);
    if (await obtenirCode()) setVisible(true);
  };

  const copier = async () => {
    const donnees = await obtenirCode();
    if (!donnees) return;
    try {
      await navigator.clipboard.writeText(donnees.code);
      setCopie(true);
    } catch {
      // Presse-papiers refusé (contexte non sécurisé) : on montre le code à copier à la main.
      setVisible(true);
    }
  };

  const livre = code.statut === "LIVREE";
  const donneesRevelees = revelation.etat === "revele" ? revelation.donnees : null;
  // Les instructions de l'ERP (un seul texte) remplacent le guide par défaut une fois le code révélé.
  const instructions = donneesRevelees?.instructionsActivation ?? null;
  const urlActivation = donneesRevelees?.urlActivation ?? null;
  const urlTelechargement = donneesRevelees?.urlTelechargement ?? code.urlTelechargement ?? null;
  const expireLe = donneesRevelees?.expireLe ?? code.expireLe;
  const texteCode =
    visible && revelation.etat === "revele" ? revelation.donnees.code : (code.codeMasque ?? "");
  const intitule = disposition === "billet" ? `Votre ${libelleCode(code).toLowerCase()}` : null;

  const zoneCode = livre ? (
    <div className="ccn-zone-code">
      {intitule && <p className="ccn-intitule">{intitule}</p>}
      <div className="ccn-code" aria-label={libelleCode(code)}>
        <span aria-live="polite">{texteCode}</span>
      </div>
      <div className="ccn-boutons">
        <button
          type="button"
          className="ccn-btn ccn-btn--primaire"
          onClick={basculerVisibilite}
          disabled={revelation.etat === "chargement"}
          aria-pressed={visible}
        >
          {visible ? <EyeSlash size={16} aria-hidden /> : <Eye size={16} aria-hidden />}
          {revelation.etat === "chargement" ? "Chargement…" : visible ? "Masquer" : "Afficher le code"}
        </button>
        <button
          type="button"
          className="ccn-btn ccn-btn--secondaire"
          onClick={copier}
          disabled={revelation.etat === "chargement"}
        >
          {copie ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
          {copie ? "Copié" : "Copier"}
        </button>
      </div>
      {revelation.etat === "erreur" && (
        <p className="ccn-erreur" role="alert">
          Impossible d'afficher le code pour le moment. Réessayez dans un instant.
        </p>
      )}
    </div>
  ) : (
    <div className="ccn-zone-code">
      {intitule && <p className="ccn-intitule">{intitule}</p>}
      <p className={`ccn-message ccn-message--${code.statut.toLowerCase()}`}>{messageSansCode(code)}</p>
    </div>
  );

  const guide = livre && (
    <div className="ccn-guide">
      <button
        type="button"
        className="ccn-lien"
        aria-expanded={guideOuvert}
        aria-controls={idGuide}
        onClick={() => setGuideOuvert((ouvert) => !ouvert)}
      >
        Comment activer ?
      </button>
      <div id={idGuide} className="ccn-etapes" hidden={!guideOuvert}>
        {instructions ? (
          <p className="ccn-instructions">{instructions}</p>
        ) : (
          <ol>
            {guideActivation(code).map((etape) => (
              <li key={etape}>{etape}</li>
            ))}
          </ol>
        )}
        {urlActivation && (
          <a href={urlActivation} target="_blank" rel="noopener noreferrer">
            Ouvrir la page d'activation
          </a>
        )}
        {urlTelechargement && (
          <a href={urlTelechargement} target="_blank" rel="noopener noreferrer">
            <DownloadSimple size={14} aria-hidden /> Télécharger depuis le site officiel
          </a>
        )}
      </div>
    </div>
  );

  const entete = (
    <div className="ccn-entete">
      <div className="ccn-titre-ligne">
        <h3>{code.produit.designation}</h3>
        <span className={`ccn-statut ccn-statut--${code.statut.toLowerCase()}`}>
          {LIBELLES_STATUT[code.statut]}
        </span>
      </div>
      {code.edition && <p className="ccn-sous-titre">{code.edition}</p>}
    </div>
  );

  const informations = (
    <dl className="ccn-infos">
      {informationsCode(code).map(([libelle, valeur]) => (
        <div key={libelle}>
          <dt>{libelle}</dt>
          <dd>{valeur}</dd>
        </div>
      ))}
    </dl>
  );

  const pied = (
    <p className="ccn-pied">
      <span>Commande {code.commandeReference}</span>
      <span>Achetée le {formatDateAchat(code.achatLe)}</span>
      {livre && expireLe && <span>Valable jusqu'au {formatDateAchat(expireLe)}</span>}
    </p>
  );

  if (disposition === "billet") {
    return (
      <article className="ccn ccn--billet">
        <VisuelCode code={code} />
        <div className="ccn-corps">
          {entete}
          {informations}
          {guide}
          {pied}
        </div>
        {zoneCode}
      </article>
    );
  }

  return (
    <article className="ccn ccn--jaquette">
      <VisuelCode code={code} />
      <div className="ccn-corps">
        {entete}
        {informations}
        {zoneCode}
        {guide}
        {pied}
      </div>
    </article>
  );
}

function messageSansCode(code: CodeNumeriqueClient): string {
  switch (code.statut) {
    case "EN_ATTENTE":
      return "Votre code arrive : il apparaîtra ici dès qu'il sera prêt.";
    case "ECHEC":
      return "Nous n'avons pas pu vous fournir ce code. Si vous avez été débité, vous serez remboursé.";
    default:
      return "Cet achat a été remboursé : le code a été annulé et n'est plus disponible.";
  }
}

/** Jaquette du produit, ou visuel de remplacement aux couleurs du site. */
function VisuelCode({ code }: { code: CodeNumeriqueClient }) {
  const famille =
    code.typeNumerique === "LICENCE_LOGICIELLE"
      ? "licence"
      : code.typeNumerique === "CARTE_CADEAU" || code.typeNumerique === "MONNAIE_VIRTUELLE"
        ? "cadeau"
        : "jeu";
  return (
    <div className={`ccn-visuel ccn-visuel--${famille}`} aria-hidden>
      {code.produit.imageUrl ? (
        <img src={code.produit.imageUrl} alt="" loading="lazy" />
      ) : famille === "cadeau" && code.valeurFaciale ? (
        <span className="ccn-valeur">{formatValeurFaciale(code.valeurFaciale, code.deviseFaciale)}</span>
      ) : null}
      <div className="ccn-badges">
        {code.plateforme && (
          <span className={`ccn-badge ccn-badge--${familleBadgePlateforme(code.plateforme)}`}>
            {LIBELLES_PLATEFORME[code.plateforme]}
          </span>
        )}
        {code.region && <span className="ccn-badge ccn-badge--region">{LIBELLES_REGION[code.region]}</span>}
      </div>
      {!code.produit.imageUrl && <span className="ccn-titre-visuel">{code.produit.designation}</span>}
    </div>
  );
}
