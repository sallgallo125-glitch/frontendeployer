import { Link } from "@tanstack/react-router";

import { ContactForm } from "../components/ContactForm";
import { LoIcon } from "@/components/ui/lo-icon";

const COORDONNEES = [
  {
    icone: "🏪",
    titre: "Showroom Médina",
    lignes: [
      "Avenue Blaise Diagne, Médina, Dakar",
      "Téléphone : +221 33 822 30 60",
      "Mobile / WhatsApp : +221 77 998 04 04",
      "Horaires : lundi – samedi, 9 h – 19 h",
      "Atelier SAV : sur place",
    ],
  },
  {
    icone: "🏬",
    titre: "Showroom Sandaga",
    lignes: [
      "Marché Sandaga, Dakar Plateau",
      "Téléphone : +221 33 823 81 87",
      "Horaires : lundi – samedi, 9 h – 19 h",
      "Retrait de commande : gratuit",
    ],
  },
  {
    icone: "✉️",
    titre: "E-mails",
    lignes: [
      "Direction : modou@lomultimedia.com",
      "Commercial : prime@lomultimedia.com",
      "Réponse sous 24 h ouvrées",
    ],
  },
];

/** Page Contact (/contact) : informations institutionnelles + formulaire. */
export function ContactPage() {
  return (
    <main className="page-lo">
      <div className="apropos-hero">
        <div className="container-lo">
          <h1>Nous contacter</h1>
          <p>
            Deux showrooms à Dakar, une équipe joignable par téléphone, WhatsApp et e-mail — et un
            assistant IA en dehors des heures d'ouverture.
          </p>
        </div>
      </div>

      <div className="container-lo">
        <nav className="fil-lo" aria-label="Fil d'Ariane">
          <Link to="/">Accueil</Link> / Contact
        </nav>

        <div className="contact-layout">
          <section className="contact-infos" aria-label="Coordonnées">
            {COORDONNEES.map((item) => (
              <div key={item.titre} className="carte-lo contact-carte">
                <span className="ic" aria-hidden="true">
                  <LoIcon name={item.icone} size={26} weight="duotone" />
                </span>
                <div>
                  <b>{item.titre}</b>
                  {item.lignes.map((ligne) => (
                    <span key={ligne}>{ligne}</span>
                  ))}
                </div>
              </div>
            ))}

            <div className="encart-lo rouge">
              <b>
                <LoIcon name="🤖" size={18} weight="duotone" /> Hors heures d'ouverture
              </b>
              <p>
                Notre assistant IA répond 24 h/24, enregistre votre demande et un conseiller vous
                rappelle dès l'ouverture.
              </p>
            </div>
          </section>

          <ContactForm />
        </div>
      </div>
    </main>
  );
}
