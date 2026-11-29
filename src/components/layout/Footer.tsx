import { useState } from "react";
import { Link } from "@tanstack/react-router";

import { LoIcon } from "@/components/ui/lo-icon";
import { PaymentBrand } from "@/components/ui/payment-brand";
import { NewsletterForm } from "@/domains/content/components/NewsletterForm";

export function Footer() {
  const [openSection, setOpenSection] = useState<string | null>(null);

  const toggleSection = (section: string) => {
    setOpenSection((prev) => (prev === section ? null : section));
  };

  return (
    <footer className="pied">
      <div className="container-lo">
        <div className="pied-grille">
          <div>
            <div className="logo">
              <span className="logo-mark">
                <img
                  src="/logos/logo-white.webp"
                  alt="LO Multimédia"
                />
              </span>
              <span className="logo-txt">
                <b>LO Multimédia</b>
                <span>L'INNOVATION, NOTRE PASSION!</span>
              </span>
            </div>
            <p className="desc">
              LO Multimédia SARL — la référence high-tech au Sénégal depuis 2011.
              Produits originaux, garantie constructeur et SAV agréé à Dakar.
            </p>
            <div className="pied-paie">
              <span>
                <PaymentBrand name="wave" /> Wave
              </span>
              <span>
                <PaymentBrand name="orange" /> Orange Money
              </span>
              <span>
                <PaymentBrand name="free" /> Free Money
              </span>
              <span>
                <PaymentBrand name="visa" /> Visa
              </span>
              <span>
                <PaymentBrand name="cash" /> Espèces
              </span>
            </div>
            <NewsletterForm variant="pied" />
          </div>

          <div className={`pied-col ${openSection === "boutique" ? "open" : ""}`}>
            <h4 onClick={() => toggleSection("boutique")}>
              Boutique
              <span className="pied-chevron" aria-hidden="true">{openSection === "boutique" ? "−" : "+"}</span>
            </h4>
            <div className="pied-links">
              <Link to="/shop" search={{ category: "informatique" }}>Informatique</Link>
              <Link to="/shop" search={{ category: "smartphones" }}>Smartphones &amp; tablettes</Link>
              <Link to="/shop" search={{ category: "multimedia" }}>Multimédia &amp; audio</Link>
              <Link to="/shop" search={{ category: "reseau" }}>Réseau et sécurité</Link>
              <Link to="/offres">Offres et ventes flash</Link>
              <Link to="/shop" className="categorie-lien">
                Toutes les catégories <LoIcon name="arrow-right" size={14} aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className={`pied-col ${openSection === "services" ? "open" : ""}`}>
            <h4 onClick={() => toggleSection("services")}>
              Aide et services
              <span className="pied-chevron" aria-hidden="true">{openSection === "services" ? "−" : "+"}</span>
            </h4>
            <div className="pied-links">
              <Link to="/cart">Suivre ma commande</Link>
              <a href="#sav">Service après-vente</a>
              <Link to="/faq">FAQ, livraison et retours</Link>
              <Link to="/livraison">Livraison et frais de port</Link>
              <Link to="/fidelite">Fidélité Lo+</Link>
              <Link to="/carte-cadeau">Carte cadeau</Link>
              <Link to="/revendeur">Entreprises et revendeurs</Link>
              <Link to="/entreprise">Entreprises et organisations</Link>
              <Link to="/entreprise/devis">Demander un devis</Link>
              <Link to="/entreprise/espace/devis">Espace entreprise</Link>
              <Link to="/a-propos">À propos</Link>
              <Link to="/blog">Blog et guides d'achat</Link>
              <Link to="/contact">Contact</Link>
            </div>
          </div>

          <div className={`pied-col ${openSection === "contact" ? "open" : ""}`}>
            <h4 onClick={() => toggleSection("contact")}>
              Nous trouver
              <span className="pied-chevron" aria-hidden="true">{openSection === "contact" ? "−" : "+"}</span>
            </h4>
            <div className="pied-links">
              <div className="contact-li">
                <LoIcon name="🏪" size={18} aria-hidden="true" />
                <span>
                  Showroom Médina · +221 33 822 30 60
                  <br />
                  Showroom Sandaga · +221 33 823 81 87
                </span>
              </div>
              <div className="contact-li">
                <LoIcon name="📱" size={18} aria-hidden="true" />
                <span>+221 77 998 04 04 — Appel et WhatsApp</span>
              </div>
              <div className="contact-li">
                <LoIcon name="✉️" size={18} aria-hidden="true" />
                <span>contact@lomultimedia.com</span>
              </div>
              <div className="contact-li">
                <LoIcon name="🕒" size={18} aria-hidden="true" />
                <span>Lundi – samedi, 9 h – 19 h</span>
              </div>
              <Link to="/contact" className="btn-pied">
                <LoIcon name="💬" size={18} aria-hidden="true" /> Nous écrire
              </Link>
            </div>
          </div>
        </div>

        <div className="pied-bas">
          <span>© 2026 LO Multimédia SARL — Dakar, Sénégal</span>
          <div className="liens">
            <Link to="/legal/$slug" params={{ slug: "mentions-legales" }}>Mentions légales</Link>
            <Link to="/legal/$slug" params={{ slug: "cgv" }}>CGU / CGV</Link>
            <Link to="/legal/$slug" params={{ slug: "confidentialite" }}>Confidentialité</Link>
            <Link to="/legal/$slug" params={{ slug: "cookies" }}>Préférences cookies</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
