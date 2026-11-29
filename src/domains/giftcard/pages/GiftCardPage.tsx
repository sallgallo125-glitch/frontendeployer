import { useState } from "react";
import { Link } from "@tanstack/react-router";

import { GiftCardBalanceCheck } from "../components/GiftCardBalanceCheck";
import { GiftCardConditions } from "../components/GiftCardConditions";
import { GiftCardFace } from "../components/GiftCardFace";
import { GiftCardForm } from "../components/GiftCardForm";
import { GIFT_CARD_AMOUNTS } from "../data";
import { useGiftCardConfig } from "../hooks";
import { LoIcon } from "@/components/ui/lo-icon";

const nombre = new Intl.NumberFormat("fr-FR");

/** Page Carte cadeau (/carte-cadeau) — fidèle au prototype v5. */
export function GiftCardPage() {
  const [montant, setMontant] = useState<number>(GIFT_CARD_AMOUNTS[1]?.amountXof ?? 25000);
  // Bornes, validité et niveau de contrôle viennent de la configuration LO+ :
  // le back-office peut les modifier sans toucher à cette page.
  const { data: config, isLoading, error } = useGiftCardConfig();

  // Afficher un message d'erreur si la configuration ne charge pas
  if (error) {
    console.error("Erreur de chargement de la configuration carte cadeau:", error);
    // Ne pas bloquer le rendu, continuer avec config = undefined
  }

  // Si le composant est en cours de chargement, afficher un état de chargement
  if (isLoading) {
    return (
      <main className="page-lo">
        <div className="container-lo">
          <p>Chargement...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="page-lo">
      <div className="apropos-hero">
        <div className="container-lo">
          <h1>Carte cadeau LO Multimédia</h1>
          <p>
            Offrez le choix : valable 12 mois sur tout le catalogue, en ligne comme dans nos deux
            showrooms de Dakar.
          </p>
        </div>
      </div>

      <div className="container-lo">
        <nav className="fil-lo" aria-label="Fil d'Ariane">
          <Link to="/">Accueil</Link> / Carte cadeau
        </nav>

        <header className="tete-lo">
          <h2>Choisissez le montant</h2>
          <p>
            Carte numérique envoyée par e-mail, WhatsApp ou SMS, ou carte physique à retirer en
            showroom — et livrable à domicile
            {config ? ` pour ${nombre.format(config.homeDeliveryFeeXof)} FCFA` : ""}.
            {config
              ? ` Tout montant entre ${nombre.format(config.minXof)} et ${nombre.format(config.maxXof)} FCFA est possible, par multiples de ${nombre.format(config.stepXof)}.`
              : ""}
          </p>
        </header>

        {/* Le visuel exact de la carte remise au bénéficiaire. */}
        <div className="gc-apercu">
          <div className="gc-apercu-carte">
            <GiftCardFace amountXof={montant} size="fill" />
          </div>
          <div className="gc-apercu-txt">
            <h3>Voici la carte que recevra votre proche</h3>
            <p>
              Montant sélectionné : <b>{nombre.format(montant)} FCFA</b>. La couleur de la carte
              suit le montant choisi. Le bénéficiaire reçoit ce visuel, son code, votre message et
              la date de validité
              {config ? ` (${config.validityMonths} mois)` : ""}.
            </p>
            <p className="gc-apercu-note">
              Choisissez un montant ci-dessous, ou saisissez le vôtre dans le formulaire : l'aperçu
              se met à jour.
            </p>
          </div>
        </div>

        <div className="cadeau-grille">
          {GIFT_CARD_AMOUNTS.map((carte, index) => (
            <div key={carte.id} className={`cadeau cd${index + 1}`}>
              <LoIcon
                name="🎁"
                size={74}
                weight="duotone"
                className="cadeau-icone"
                aria-hidden="true"
              />
              <small>CARTE CADEAU</small>
              <b>{carte.label}</b>
              <span>{carte.usage}</span>
              <button
                type="button"
                className="cadeau-btn"
                aria-pressed={montant === carte.amountXof}
                onClick={() => setMontant(carte.amountXof)}
              >
                Offrir
              </button>
            </div>
          ))}
        </div>

        <section className="section-lo" aria-labelledby="gc-usage">
          <header className="tete-lo">
            <h2 id="gc-usage">Comment l'utiliser</h2>
            <p>
              La carte sert de moyen de paiement, en boutique comme sur le site, en une ou plusieurs
              fois jusqu'à épuisement du solde.
            </p>
          </header>

          <div className="gc-usage">
            <div className="gc-usage-c">
              <span className="gc-usage-n">1</span>
              <b>En showroom</b>
              <p>
                Présentez la carte ou son QR code en caisse, à la Médina comme à Sandaga. Le vendeur
                contrôle le porteur, puis encaisse le montant sur une facture.
              </p>
            </div>
            <div className="gc-usage-c">
              <span className="gc-usage-n">2</span>
              <b>Sur le site</b>
              <p>
                À l'étape « Paiement » de votre commande, saisissez le code de la carte. Le montant
                est déduit du total, et le reste se règle normalement.
              </p>
            </div>
            <div className="gc-usage-c">
              <span className="gc-usage-n">3</span>
              <b>Dans votre espace client</b>
              <p>
                Retrouvez vos cartes achetées et reçues, leur solde, l'historique d'utilisation, et
                suspendez une carte en cas de doute.
              </p>
              <Link to="/compte" search={{ section: "cartes-cadeaux" }} className="fil-lo-lien">
                Voir mes cartes cadeaux →
              </Link>
            </div>
          </div>

          {config?.security.enabled && (
            <div className="gc-secu">
              <h3>
                <LoIcon name="🔒" size={20} weight="duotone" aria-hidden="true" /> Le contrôle du
                porteur, à chaque utilisation
              </h3>
              <p>
                Une carte cadeau se règle comme de l'argent : nous vérifions donc que la personne
                qui l'utilise est bien l'acheteur ou le bénéficiaire.
              </p>
              <ul className="gc-secu-liste">
                <li>
                  <b>Toujours :</b> le nom complet et les 4 derniers chiffres du téléphone de
                  l'acheteur ou du bénéficiaire.
                </li>
                <li>
                  <b>En plus, un code reçu par SMS</b> si la carte a été offerte par une autre
                  personne, ou si le montant réglé atteint{" "}
                  {nombre.format(config.security.otpThresholdXof)} FCFA. Le code est valable{" "}
                  {config.security.otpValidityMinutes} minutes.
                </li>
                <li>
                  <b>Après {config.security.maxAttempts} essais infructueux</b>, la carte est gelée
                  par sécurité : le solde est conservé, et le service client la débloque après
                  vérification.
                </li>
              </ul>
              <p className="gc-secu-note">
                Une carte perdue ou volée est bloquée sur simple appel au +221 77 998 04 04, et son
                solde est transféré sur une nouvelle carte après contrôle.
              </p>
            </div>
          )}
        </section>

        <div className="grille-2-lo" style={{ marginTop: 28 }}>
          <GiftCardForm montantSelectionne={montant} />
          <div className="cadeau-colonne">
            <GiftCardBalanceCheck />
            <GiftCardConditions />
          </div>
        </div>
      </div>
    </main>
  );
}
