import { Link } from "@tanstack/react-router";

const ACTIVITES = [
  {
    titre: "Notre mission",
    texte:
      "Conseiller les particuliers, les PME, les ONG, les écoles et les administrations dans le choix de leur matériel informatique, multimédia et bureautique.",
  },
  {
    titre: "Notre savoir-faire",
    texte:
      "Vente au comptoir, installation réseau, sécurité électronique, maintenance et réparation dans notre atelier agréé.",
  },
  {
    titre: "Le suivi",
    texte:
      "Garantie constructeur, livraison et accompagnement après installation. Les délais et les conditions sont précisés au moment de la commande.",
  },
];

const JALONS = [
  {
    annee: "2011",
    titre: "Création à la Médina",
    texte: "Ouverture du premier point de vente spécialisé en matériel informatique et consommables.",
  },
  {
    annee: "2015",
    titre: "Ouverture du showroom de Sandaga",
    texte: "La gamme s'élargit à la téléphonie, au multimédia et à l'électroménager.",
  },
  {
    annee: "2019",
    titre: "Ouverture de l'atelier SAV",
    texte: "L'atelier prend en charge la réparation et le suivi après-vente.",
  },
  {
    annee: "2022",
    titre: "Réseaux et sécurité",
    texte: "L'entreprise développe ses activités d'installation réseau et de sécurité électronique.",
  },
];

const PARTENARIATS = [
  { titre: "Revendeur agréé Apple", detail: "Produits authentiques et garantie officielle" },
  { titre: "Partenaire HP", detail: "Impression et consommables d'origine" },
  { titre: "Partenaire Lenovo", detail: "Produits et service après-vente" },
  { titre: "Installateur Starlink", detail: "Installation et mise en service" },
  { titre: "Distributeur Kaspersky", detail: "Licences authentiques" },
  { titre: "Entreprise enregistrée au Sénégal", detail: "NINEA et registre de commerce" },
];

const COORDONNEES = [
  { label: "Showroom Médina", valeur: "+221 33 822 30 60" },
  { label: "Showroom Sandaga", valeur: "+221 33 823 81 87" },
  { label: "Mobile et WhatsApp", valeur: "+221 77 998 04 04" },
  { label: "E-mail", valeur: "modou@lomultimedia.com" },
  { label: "Siège social", valeur: "Dakar, Sénégal" },
  { label: "Forme juridique", valeur: "SARL de droit sénégalais, fondée en 2011" },
];

/** Page institutionnelle statique — aucun appel API (contenu non éditorialisé). */
export function AboutPage() {
  return (
    <main className="page-lo apropos">
      <header className="apropos-hero">
        <div className="container-lo apropos-hero-interieur">
          <div className="apropos-hero-texte">
            <h1>Informatique, multimédia et SAV à Dakar</h1>
            <p>
              Depuis 2011, LO Multimédia accompagne particuliers, entreprises et institutions dans
              leurs achats et leurs installations.
            </p>
          </div>
          <dl className="apropos-reperes" aria-label="Nos implantations et services">
            <div>
              <dt>Showrooms</dt>
              <dd>Médina et Sandaga</dd>
            </div>
            <div>
              <dt>Atelier</dt>
              <dd>Service après-vente à Dakar</dd>
            </div>
          </dl>
        </div>
      </header>

      <div className="container-lo apropos-contenu">
        <nav className="fil-lo" aria-label="Fil d'Ariane">
          <Link to="/">Accueil</Link> / À propos
        </nav>

        <section className="section-lo apropos-activites">
          <header className="apropos-entete-section">
            <h2>Ce que nous faisons</h2>
            <p>
              Du conseil en magasin à l'installation et au service après-vente, notre équipe suit
              les besoins de ses clients dans la durée.
            </p>
          </header>
          <div className="apropos-activites-liste">
            {ACTIVITES.map((activite) => (
              <article key={activite.titre} className="apropos-activite">
                <h3>{activite.titre}</h3>
                <p>{activite.texte}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="section-lo apropos-histoire">
          <header className="apropos-entete-section">
            <h2>Quelques repères</h2>
            <p>Les étapes qui ont marqué le développement de LO Multimédia à Dakar.</p>
          </header>
          <ol className="histoire">
            {JALONS.map((jalon) => (
              <li key={jalon.annee} className="jalon">
                <time dateTime={jalon.annee}>{jalon.annee}</time>
                <div>
                  <h3>{jalon.titre}</h3>
                  <p>{jalon.texte}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="section-lo apropos-partenariats">
          <header className="apropos-entete-section">
            <h2>Partenaires et agréments</h2>
            <p>Les marques et services représentés par LO Multimédia.</p>
          </header>
          <ul className="partenariats-liste">
            {PARTENARIATS.map((partenariat) => (
              <li key={partenariat.titre}>
                <strong>{partenariat.titre}</strong>
                <span>{partenariat.detail}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="section-lo apropos-informations">
          <header className="apropos-entete-section">
            <h2>Nous trouver</h2>
            <p>Pour une question sur un produit, une commande ou le SAV, contactez notre équipe.</p>
          </header>
          <dl className="infos-lo">
            {COORDONNEES.map((coord) => (
              <div key={coord.label} className="info-lo">
                <dt>{coord.label}</dt>
                <dd>{coord.valeur}</dd>
              </div>
            ))}
          </dl>
          <p className="apropos-liens">
            <Link to="/contact" className="btn-lo">
              Nous contacter
            </Link>
            <Link to="/faq" className="btn-lo secondaire">
              Consulter la FAQ
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}
