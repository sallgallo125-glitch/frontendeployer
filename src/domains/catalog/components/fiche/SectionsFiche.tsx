import { useEffect, useState, type FormEvent } from "react";
import * as Tabs from "@radix-ui/react-tabs";
import { ShieldCheck } from "@phosphor-icons/react";
import type { ProductDetail, ProductReview } from "@/types/catalog";
import {
  aDescription,
  aDesElements,
  noteAffichee,
  ongletsFiche,
  type OngletFiche,
} from "@/domains/catalog/utils/sectionsFiche";
import {
  caracteristiquesEssentielles,
  organiserFicheTechnique,
} from "@/domains/catalog/utils/resumeFiche";
import { besoinsAccessoires } from "@/domains/catalog/utils/accessoiresFiche";
import { CaracteristiquesCles } from "./CaracteristiquesCles";
import { LmCareFiche } from "./LmCareFiche";

/** Au-delà, la fiche technique est repliée derrière « Voir plus ». */
const LIGNES_FICHE_REPLIEE = 10;
/** Au-delà, la description est repliée derrière « Voir plus ». */
const CARACTERES_DESCRIPTION_REPLIEE = 420;
/** Jusque-là, « L'essentiel » suffit près de l'achat : le bloc principal ne ferait que le répéter. */
const LIGNES_DANS_ESSENTIEL_SEUL = 3;

const LIBELLES_ONGLETS: Record<OngletFiche, string> = {
  description: "Description",
  avis: "Avis clients",
  livraison: "Livraison & retours",
  lmcare: "LMCare",
};

const etoiles = (note: number) => "★".repeat(Math.round(note)) + "☆".repeat(5 - Math.round(note));
const dateLongue = (iso: string) =>
  new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" }).format(
    new Date(iso),
  );

interface SectionsFicheProps {
  product: ProductDetail;
  onglet: OngletFiche;
  onChangerOnglet: (onglet: OngletFiche) => void;
}

/**
 * Sections sous la zone d'achat : l'onglet Description réunit trois blocs côte à côte,
 * les autres ouvrent les avis, la livraison et les retours. Un contenu sans donnée est
 * masqué : rien n'est inventé (contrat e-commerce §11).
 */
export function SectionsFiche({ product, onglet, onChangerOnglet }: SectionsFicheProps) {
  const aDesAvis = product.reviews.count > 0 || product.reviews.items.length > 0;
  const aDesInformations =
    aDescription(product) ||
    aDesElements(product.specifications) ||
    aDesElements(product.boxContents);
  // LMCare protège un appareil : pas d'onglet sur un accessoire ou un consommable.
  const aLmCare = besoinsAccessoires(product.category, product.breadcrumb).length > 0;
  const onglets = ongletsFiche({ aDesInformations, aDesAvis, aLmCare });

  // Un seul contenu : un bloc simple, une barre d'onglets n'aurait rien à proposer.
  if (onglets.length === 1) {
    return (
      <div id="pd-onglets" className="pd-sections">
        <h2 className="pd-section-titre">Garantie et retours</h2>
        <LivraisonRetours product={product} />
      </div>
    );
  }

  const actif = onglets.includes(onglet) ? onglet : (onglets[0] ?? "livraison");

  return (
    <Tabs.Root
      id="pd-onglets"
      className="pd-sections"
      value={actif}
      onValueChange={(valeur) => onChangerOnglet(valeur as OngletFiche)}
    >
      <Tabs.List className="pd-onglets" aria-label="Informations sur le produit">
        {onglets.map((nom) => (
          <Tabs.Trigger key={nom} value={nom} className="pd-onglet">
            {nom === "lmcare" && <ShieldCheck size={16} weight="fill" aria-hidden="true" />}
            {LIBELLES_ONGLETS[nom]}
          </Tabs.Trigger>
        ))}
      </Tabs.List>
      {aDesInformations && (
        <Tabs.Content value="description" className="pd-onglet-corps">
          <BlocsInformations product={product} />
        </Tabs.Content>
      )}
      {aDesAvis && (
        <Tabs.Content value="avis" className="pd-onglet-corps">
          <AvisClients product={product} />
        </Tabs.Content>
      )}
      <Tabs.Content value="livraison" className="pd-onglet-corps">
        <LivraisonRetours product={product} />
      </Tabs.Content>
      {aLmCare && (
        <Tabs.Content value="lmcare" className="pd-onglet-corps">
          <LmCareFiche nomProduit={product.name} />
        </Tabs.Content>
      )}
    </Tabs.Root>
  );
}

/** Description, caractéristiques principales et détails techniques, chacun seulement s'il a des données. */
function BlocsInformations({ product }: { product: ProductDetail }) {
  const [ficheOuverte, setFicheOuverte] = useState(false);
  const [descriptionOuverte, setDescriptionOuverte] = useState(false);

  const essentielles = caracteristiquesEssentielles(product.specifications, 6);
  const fiche = organiserFicheTechnique(product.specifications);
  const lignesFiche =
    fiche.groupes.reduce((total, groupe) => total + groupe.items.length, 0) +
    fiche.references.length;
  const ficheRepliable = lignesFiche > LIGNES_FICHE_REPLIEE;
  const descriptionRepliable = product.description.length > CARACTERES_DESCRIPTION_REPLIEE;

  return (
    <div className="pd-blocs">
      {(aDescription(product) || aDesElements(product.boxContents)) && (
        <div id="pd-description" className="pd-bloc">
          <h2 className="pd-bloc-titre">Description</h2>
          {product.description && (
            <>
              <p
                className={`pd-description${descriptionRepliable && !descriptionOuverte ? " repliee" : ""}`}
              >
                {product.description}
              </p>
              {descriptionRepliable && (
                <button
                  type="button"
                  className="pd-voir-plus"
                  aria-expanded={descriptionOuverte}
                  onClick={() => setDescriptionOuverte((ouverte) => !ouverte)}
                >
                  {descriptionOuverte ? "Voir moins" : "Voir plus"}
                </button>
              )}
            </>
          )}
          {aDesElements(product.highlights) && (
            <ul className="pd-coches">
              {product.highlights.map((point, index) => (
                <li key={`${point}-${index}`}>{point}</li>
              ))}
            </ul>
          )}
          {/* Contenu de la boîte : seulement s'il est connu (V1). */}
          {aDesElements(product.boxContents) && (
            <div className="pd-carton">
              <h3>Contenu du carton</h3>
              <ul className="pd-puces">
                {product.boxContents.map((content, index) => (
                  <li key={`${content}-${index}`}>{content}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {essentielles.length > LIGNES_DANS_ESSENTIEL_SEUL && (
        <div className="pd-bloc">
          <h2 className="pd-bloc-titre">Caractéristiques principales</h2>
          <CaracteristiquesCles items={essentielles} />
        </div>
      )}

      {lignesFiche > 0 && (
        <div id="pd-caracteristiques" className="pd-bloc">
          <h2 className="pd-bloc-titre">Détails techniques</h2>
          <div className={`pd-tech${ficheRepliable && !ficheOuverte ? " repliee" : ""}`}>
            {fiche.groupes.map((groupe, index) => (
              <div key={groupe.titre ?? `sans-titre-${index}`}>
                {groupe.titre && <h3>{groupe.titre}</h3>}
                <dl>
                  {groupe.items.map((item, itemIndex) => (
                    <div key={`${item.label}-${itemIndex}`}>
                      <dt>{item.label}</dt>
                      <dd>{item.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
            {fiche.references.length > 0 && (
              <div>
                <h3>Références</h3>
                <dl>
                  {fiche.references.map((item, index) => (
                    <div key={`${item.label}-${index}`}>
                      <dt>{item.label}</dt>
                      <dd>{item.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>
          {ficheRepliable && (
            <button
              type="button"
              className="pd-voir-plus"
              aria-expanded={ficheOuverte}
              onClick={() => setFicheOuverte((ouverte) => !ouverte)}
            >
              {ficheOuverte ? "Voir moins" : "Voir plus"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function AvisClients({ product }: { product: ProductDetail }) {
  const note = noteAffichee(product.reviews);
  const [avisLocaux, setAvisLocaux] = useState<ProductReview[]>([]);
  const publierAvis = (avis: ProductReview) => setAvisLocaux((precedents) => [avis, ...precedents]);
  // Les avis tout juste publiés restent en page : la liste vient de l'ERP, l'enrichissement est local.
  const avisAffiches = [...avisLocaux, ...product.reviews.items];

  return (
    <div id="pd-avis" className={`pd-avis-ensemble${note ? " avec-resume" : ""}`}>
      {note && <ResumeAvis avis={product.reviews} />}
      <div className="pd-avis-colonne">
        {avisAffiches.length > 0 ? (
          <div className="pd-avis-liste" tabIndex={0} role="region" aria-label="Avis des clients">
            {avisAffiches.map((review) => (
              <article key={review.id} className="pd-avis">
                <span className="pd-avis-avatar" aria-hidden="true">
                  {review.author.charAt(0).toUpperCase()}
                </span>
                <div className="pd-avis-corp">
                  <p className="pd-avis-tete">
                    <span className="pd-etoiles" aria-hidden="true">
                      {etoiles(review.rating)}
                    </span>
                    <b className="pd-avis-auteur">{review.author}</b>
                    <time dateTime={review.createdAt}>— {dateLongue(review.createdAt)}</time>
                  </p>
                  <p className="pd-avis-texte">{review.comment}</p>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="pd-gris">
            Les avis détaillés seront affichés après les premiers achats vérifiés.
          </p>
        )}
        <FormulaireAvis onAvisPublie={publierAvis} />
      </div>
    </div>
  );
}

/** Jauge circulaire de la note moyenne, puis la répartition des avis par étoile. */
function ResumeAvis({ avis }: { avis: ProductDetail["reviews"] }) {
  const pourcentage = Math.round((avis.average / 5) * 100);
  const repartition = repartitionNotes(avis.items);
  const plusGros = Math.max(1, ...repartition);

  return (
    <aside className="pd-avis-resume">
      <div
        className="pd-avis-jauge"
        style={{
          background: `conic-gradient(var(--pd-orange) 0 ${pourcentage}%, var(--pd-lavande-forte) 0)`,
        }}
      >
        <div className="pd-avis-jauge-corp">
          <b>
            {avis.average.toLocaleString("fr-FR", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </b>
          <span className="pd-etoiles" aria-hidden="true">
            {etoiles(avis.average)}
          </span>
          <em>
            {avis.count} avis client{avis.count > 1 ? "s" : ""}
          </em>
        </div>
      </div>
      <ul className="pd-avis-repartition">
        {[5, 4, 3, 2, 1].map((niveau) => (
          <li key={niveau}>
            <span className="pd-avis-niveau" aria-hidden="true">
              ★ {niveau}
            </span>
            <span className="pd-avis-barre">
              <span
                style={{
                  width: `${Math.round(((repartition[niveau - 1] ?? 0) / plusGros) * 100)}%`,
                }}
              />
            </span>
            <span className="pd-avis-compte">{repartition[niveau - 1] ?? 0}</span>
          </li>
        ))}
      </ul>
    </aside>
  );
}

function repartitionNotes(items: { rating: number }[]) {
  const compte = [0, 0, 0, 0, 0];
  for (const item of items) {
    if (item.rating >= 1 && item.rating <= 5) {
      const index = item.rating - 1;
      compte[index] = (compte[index] ?? 0) + 1;
    }
  }
  return compte;
}

/** Le formulaire « Ajouter un avis » : tout est nécessaire sauf l'attachement. */
function FormulaireAvis({ onAvisPublie }: { onAvisPublie: (avis: ProductReview) => void }) {
  const [contact, setContact] = useState({ nom: "", email: "" });
  const [note, setNote] = useState(0);
  const [texte, setTexte] = useState("");
  const [seSouvenir, setSeSouvenir] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [confirme, setConfirme] = useState(false);

  useEffect(() => {
    try {
      const enregistre = localStorage.getItem("pd-avis-contact");
      if (enregistre) {
        const data = JSON.parse(enregistre) as { nom?: string; email?: string };
        const nom = data.nom ?? "";
        const email = data.email ?? "";
        setContact({ nom, email });
        setSeSouvenir(true);
      }
    } catch {
      localStorage.removeItem("pd-avis-contact");
    }
  }, []);

  const soumettre = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!contact.nom.trim() || note === 0 || !texte.trim()) {
      setErreur("Merci de renseigner votre nom, votre note et votre avis.");
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(contact.email.trim())) {
      setErreur("Merci de saisir une adresse e-mail valide.");
      return;
    }
    if (seSouvenir) {
      localStorage.setItem(
        "pd-avis-contact",
        JSON.stringify({ nom: contact.nom.trim(), email: contact.email.trim() }),
      );
    } else {
      localStorage.removeItem("pd-avis-contact");
    }
    onAvisPublie({
      id: `local-${Date.now()}`,
      author: contact.nom.trim(),
      rating: note,
      comment: texte.trim(),
      createdAt: new Date().toISOString(),
    });
    setErreur(null);
    setConfirme(true);
    setNote(0);
    setTexte("");
  };

  return (
    <form className="pd-avis-form" onSubmit={soumettre} noValidate>
      <h3>Ajouter un avis</h3>
      <p className="pd-avis-form-intro">
        Votre adresse courriel ne sera pas publiée. Les champs obligatoires sont marqués d'un{" "}
        <i className="pd-avis-obligatoire">*</i>.
      </p>
      <div className="pd-avis-form-champs">
        <input
          type="text"
          value={contact.nom}
          placeholder="Nom *"
          onChange={(e) => setContact((precedent) => ({ ...precedent, nom: e.target.value }))}
        />
        <input
          type="email"
          value={contact.email}
          placeholder="E-mail *"
          onChange={(e) => setContact((precedent) => ({ ...precedent, email: e.target.value }))}
        />
      </div>
      <div className="pd-avis-form-etoiles" role="radiogroup" aria-label="Votre note">
        {[1, 2, 3, 4, 5].map((valeur) => (
          <button
            key={valeur}
            type="button"
            className={note >= valeur ? "on" : undefined}
            aria-label={`${valeur} étoile${valeur > 1 ? "s" : ""}`}
            onClick={() => {
              setNote(valeur);
              setConfirme(false);
            }}
          >
            ★
          </button>
        ))}
      </div>
      <textarea
        value={texte}
        placeholder="Votre avis *"
        rows={7}
        onChange={(e) => setTexte(e.target.value)}
      />
      <label className="pd-avis-form-souvenir">
        <input
          type="checkbox"
          checked={seSouvenir}
          onChange={(e) => setSeSouvenir(e.target.checked)}
        />
        Enregistrez mon nom, mon adresse e-mail et mon site web dans ce navigateur pour mon prochain
        commentaire.
      </label>
      {erreur && (
        <p className="pd-avis-form-erreur" role="alert">
          {erreur}
        </p>
      )}
      {confirme && (
        <p className="pd-avis-form-confirmation">Merci ! Votre avis a été publié au-dessus.</p>
      )}
      <button type="submit" className="pd-btn principal">
        Soumettre
      </button>
    </form>
  );
}

function LivraisonRetours({ product }: { product: ProductDetail }) {
  return (
    <div className="pd-retours">
      <p className="pd-gris">Les frais de livraison sont calculés au paiement.</p>
      {product.warrantyMonths > 0 && (
        <p>
          <b>Garantie constructeur :</b> {product.warrantyMonths} mois, pièces et main-d'œuvre,
          assurés par notre atelier agréé à Dakar.
        </p>
      )}
      <h3>Retourner un produit en 4 étapes</h3>
      <ol className="pd-etapes">
        <li>
          <b>Contactez-nous</b>
          <span>Sous 7 jours après la réception, par WhatsApp ou au showroom.</span>
        </li>
        <li>
          <b>Préparez le colis</b>
          <span>Produit complet, dans son emballage d'origine, avec la facture.</span>
        </li>
        <li>
          <b>Dépôt ou enlèvement</b>
          <span>Au showroom Sandaga ou Médina, ou enlèvement gratuit à Dakar.</span>
        </li>
        <li>
          <b>Échange ou remboursement</b>
          <span>Sous 72 h après vérification par l'atelier.</span>
        </li>
      </ol>
      <h3>Non couvert par la garantie</h3>
      <ul className="pd-croix">
        <li>Casse, chute ou contact avec un liquide</li>
        <li>Réparation par un atelier non agréé</li>
        <li>Logiciels installés par le client et virus</li>
      </ul>
    </div>
  );
}
