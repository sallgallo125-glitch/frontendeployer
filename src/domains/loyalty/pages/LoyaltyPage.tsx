import { Link } from "@tanstack/react-router";

import { apiErrorMessage } from "@/lib/api-client";
import { LoIcon } from "@/components/ui/lo-icon";

import { LoyaltyCardFace } from "../components/LoyaltyCardFace";
import { LoyaltyMembershipForm } from "../components/LoyaltyMembershipForm";
import { LoyaltySimulator } from "../components/LoyaltySimulator";
import { useLoyaltyProgram } from "../hooks";

const nombre = new Intl.NumberFormat("fr-FR");

/** Page « Fidélité LO+ » (/fidelite) : paliers, étapes, catalogue d'échange, simulateur et adhésion. */
export function LoyaltyPage() {
  const programme = useLoyaltyProgram();
  const data = programme.data;
  const compte = data?.userAccount ?? null;

  return (
    <main className="page-lo fid-page">
      <div className="container-lo">
        <nav className="fil-lo" aria-label="Fil d'Ariane">
          <Link to="/">Accueil</Link> / Fidélité LO+
        </nav>

        {/* ===== Hero ===== */}
        <section className="fid-hero">
          <div>
            <span className="fbadge">PROGRAMME DE FIDÉLITÉ LO+</span>
            <h1>Une seule carte, des points à chaque achat</h1>
            <p>
              Adhésion gratuite. 1 point par tranche de 10 000 FCFA d'achats, et 1 point vaut 100
              FCFA : bons d'achat, livraison offerte, diagnostic SAV ou accessoires. La même carte
              dans nos quatre boutiques, sur le site et au SAV.
            </p>
            <div className="fid-cta">
              <a href="#adhesion" className="btn-lo btn-r">
                Créer ma carte LO+
              </a>
              <a href="#simulateur" className="btn-lo btn-o">
                Commencer à cumuler
              </a>
            </div>
          </div>

          <div className="fid-carte-lo">
            <LoyaltyCardFace
              cardNumber={compte?.cardNumber ?? "•••• •••• ••••"}
              memberName={compte?.memberName ?? "Votre nom"}
              points={compte?.points ?? 0}
              tierCode={compte?.tierCode ?? "BLEU"}
              size="big"
            />
          </div>
        </section>

        {programme.isError && (
          <p className="msg erreur" role="alert" style={{ marginTop: 24 }}>
            {apiErrorMessage(programme.error, "Le programme LO+ n'a pas pu être chargé.")}
            <button
              type="button"
              className="auth-lien"
              style={{ marginLeft: 8, color: "inherit", textDecoration: "underline" }}
              onClick={() => void programme.refetch()}
            >
              Réessayer
            </button>
          </p>
        )}

        {/* ===== Niveaux ===== */}
        <section className="section-lo" aria-labelledby="fid-niveaux">
          <div className="sec-tete">
            <div>
              <h2 id="fid-niveaux">Les quatre niveaux LO+</h2>
              <p>
                Votre niveau dépend de vos achats des 12 derniers mois. La promotion est immédiate ;
                un éventuel changement à la baisse n'a lieu qu'au 1er janvier.
              </p>
            </div>
          </div>

          {programme.isPending ? (
            <div className="paliers" aria-busy="true">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="palier">
                  <div className="squelette" />
                  <div className="squelette" />
                  <div className="squelette" />
                </div>
              ))}
              <span className="sr-only-lo">Chargement des niveaux LO+…</span>
            </div>
          ) : (
            <div className="paliers">
              {data?.tiers.map((niveau, index) => (
                <div
                  key={niveau.code}
                  className={index === (data?.tiers.length ?? 0) - 1 ? "palier pmax" : "palier"}
                >
                  <span className="pem" aria-hidden="true">
                    <LoIcon name={niveau.icon} size={24} weight="duotone" />
                  </span>
                  <b>{niveau.name}</b>
                  <span className="seuil">{niveau.thresholdLabel}</span>
                  <ul>
                    {niveau.benefits.map((avantage) => (
                      <li key={avantage}>{avantage}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}

          {data && (
            <div className="fid-tableau-boite">
              <table className="fid-tableau">
                <caption className="sr-only-lo">
                  Comparaison des quatre niveaux LO+ : seuil, multiplicateur de points, validité des
                  points, bon d'anniversaire, livraison et service après-vente.
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Niveau</th>
                    <th scope="col">Achats sur 12 mois</th>
                    <th scope="col">Points</th>
                    <th scope="col">Validité</th>
                    <th scope="col">Anniversaire</th>
                    <th scope="col">Livraison</th>
                    <th scope="col">SAV</th>
                  </tr>
                </thead>
                <tbody>
                  {data.tiers.map((niveau) => (
                    <tr key={niveau.code}>
                      <th scope="row">
                        <LoIcon name={niveau.icon} size={16} weight="duotone" aria-hidden="true" />{" "}
                        {niveau.name}
                      </th>
                      <td>
                        {niveau.minSpendXof === 0
                          ? "Dès l'adhésion"
                          : `${nombre.format(niveau.minSpendXof)} FCFA`}
                      </td>
                      <td>
                        <b>×{niveau.multiplier.toLocaleString("fr-FR")}</b>
                      </td>
                      <td>{niveau.pointsValidityMonths} mois</td>
                      <td>
                        {niveau.birthdayVoucherXof === 0
                          ? "—"
                          : `${nombre.format(niveau.birthdayVoucherXof)} FCFA`}
                      </td>
                      <td>{niveau.shipping}</td>
                      <td>{niveau.sav}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* ===== Étapes ===== */}
        <section className="section-lo" aria-labelledby="fid-etapes">
          <div className="sec-tete">
            <div>
              <h2 id="fid-etapes">Comment ça marche</h2>
              <p>Quatre étapes, aucun frais, aucun engagement.</p>
            </div>
          </div>

          {programme.isPending ? (
            <div className="etapes" aria-busy="true">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="etape">
                  <div className="squelette" />
                  <div className="squelette" />
                </div>
              ))}
            </div>
          ) : (
            <div className="etapes">
              {data?.steps.map((etape, index) => (
                <div key={etape.id} className="etape">
                  <div className="etape-n">{index + 1}</div>
                  <h4>{etape.title}</h4>
                  <p>{etape.description}</p>
                </div>
              ))}
            </div>
          )}

          {data && (
            <div className="encart-lo" style={{ marginTop: 24 }}>
              <b>
                <LoIcon name="ℹ️" size={18} weight="duotone" /> Bon à savoir
              </b>
              <p>{data.rules.note}</p>
            </div>
          )}
        </section>

        {/* ===== Paiement en points ===== */}
        {data && (
          <section className="section-lo" aria-labelledby="fid-paiement">
            <div className="sec-tete">
              <div>
                <h2 id="fid-paiement">Payez vos achats en points</h2>
                <p>
                  Au moment de régler une commande, vos points LO+ remplacent tout ou partie du
                  montant à payer. Le montant exact est calculé et affiché à l'étape « Paiement ».
                </p>
              </div>
              <Link to="/shop" className="lien-plus">
                Voir la boutique →
              </Link>
            </div>

            <div className="fid-pay">
              <div className="fid-pay-c">
                <span className="fid-pay-n">
                  {nombre.format(data.pointsPayment.pointValueXof)} FCFA
                </span>
                <b>La valeur d'un point</b>
                <p>
                  {nombre.format(10)} points règlent{" "}
                  {nombre.format(10 * data.pointsPayment.pointValueXof)} FCFA de votre commande.
                </p>
              </div>
              <div className="fid-pay-c">
                <span className="fid-pay-n">
                  {nombre.format(data.pointsPayment.minPoints)} points
                </span>
                <b>Le minimum par commande</b>
                <p>
                  En dessous, vos points restent sur votre carte pour un prochain achat ou un
                  échange.
                </p>
              </div>
              <div className="fid-pay-c">
                <span className="fid-pay-n">{data.pointsPayment.maxPercent} %</span>
                <b>La part maximale réglable</b>
                <p>
                  {data.pointsPayment.maxPercent === 100
                    ? "Une commande peut être réglée entièrement en points, livraison comprise."
                    : "Le reste est réglé par le mode de paiement choisi."}
                </p>
              </div>
            </div>

            <div className="encart-lo" style={{ marginTop: 20 }}>
              <b>
                <LoIcon name="ℹ️" size={18} weight="duotone" /> Trois règles à connaître
              </b>
              <p>
                Les points les plus anciens sont utilisés en premier, pour qu'aucun point n'expire
                inutilement. La part payée en points ne rapporte pas de nouveaux points, mais la
                facture entière compte pour votre niveau. En cas d'annulation ou de retour, les
                points utilisés vous sont rendus.
              </p>
            </div>
          </section>
        )}

        {/* ===== Événements multiplicateurs ===== */}
        {data && data.events.length > 0 && (
          <section className="section-lo" aria-labelledby="fid-events">
            <div className="sec-tete">
              <div>
                <h2 id="fid-events">Les occasions qui multiplient vos points</h2>
                <p>
                  Sur certaines factures, vos points sont multipliés automatiquement — sans code ni
                  démarche.{" "}
                  {data.pointsPayment.combineRule === "max"
                    ? "Quand plusieurs occasions se présentent le même jour, nous retenons la plus avantageuse."
                    : "Quand plusieurs occasions se présentent le même jour, leurs multiplicateurs se cumulent."}
                </p>
              </div>
            </div>

            <ul className="fid-events">
              {data.events.map((evenement) => (
                <li key={evenement.code} className="fid-event">
                  <span className="fid-event-x">
                    ×{evenement.multiplier.toLocaleString("fr-FR")}
                  </span>
                  <div>
                    <b>{evenement.label}</b>
                    <p>{evenement.condition}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* ===== Simulateur ===== */}
        <section className="section-lo" id="simulateur" aria-labelledby="fid-simu-titre">
          <div className="sec-tete">
            <div>
              <h2 id="fid-simu-titre">Simulez vos points et vos gains</h2>
              <p>
                Indiquez votre budget annuel d'achats : nous estimons vos points, votre niveau et la
                valeur de vos points.
              </p>
            </div>
          </div>
          <LoyaltySimulator />
        </section>

        {/* ===== Récompenses ===== */}
        <section className="section-lo" aria-labelledby="fid-recomp">
          <div className="sec-tete">
            <div>
              <h2 id="fid-recomp">Échangez vos points</h2>
              <p>
                1 point = 100 FCFA. Convertissez vos points LO+ en bons d'achat, services ou
                accessoires, depuis votre espace client ou en boutique.
              </p>
            </div>
          </div>

          {programme.isPending ? (
            <div className="recomp" aria-busy="true">
              {[0, 1, 2].map((i) => (
                <div key={i} className="recomp-c">
                  <div className="squelette" />
                  <div className="squelette" />
                </div>
              ))}
            </div>
          ) : (
            <div className="recomp">
              {data?.rewards.map((recompense) => (
                <div key={recompense.id} className="recomp-c">
                  <span className="rem" aria-hidden="true">
                    <LoIcon name={recompense.icon} size={24} weight="duotone" />
                  </span>
                  <b>{recompense.title}</b>
                  <span className="pts">
                    {recompense.freeValue ? "Dès " : ""}
                    {nombre.format(recompense.points)} points
                  </span>
                  <p>{recompense.description}</p>
                </div>
              ))}
            </div>
          )}

          {data && (
            <p className="fid-note" style={{ textAlign: "center", marginTop: 12 }}>
              {compte ? (
                <>
                  Votre solde : <b>{nombre.format(compte.points)}</b> points LO+ ·{" "}
                </>
              ) : (
                <>Adhérez pour commencer à cumuler · </>
              )}
              <Link to="/compte" search={{ section: "lo-plus" }} className="fil-lo-lien">
                voir ma carte LO+
              </Link>
            </p>
          )}
        </section>

        {/* ===== Adhésion et parrainage ===== */}
        <section className="section-lo" id="adhesion" aria-labelledby="fid-adhesion">
          <h2 id="fid-adhesion" className="sr-only-lo">
            Adhérer au programme LO+
          </h2>
          <div className="grille-2-lo">
            <LoyaltyMembershipForm />

            <div className="carte-lo">
              <h3 className="fid-carte-titre">
                <LoIcon name="🤝" size={20} weight="duotone" /> Parrainage et règles du programme
              </h3>

              {programme.isPending && <div className="squelette" />}

              {data && (
                <>
                  <div className="encart-lo">
                    <b>Parrainage</b>
                    <p>
                      {data.rules.referrerPoints} points pour vous et {data.rules.refereePoints}{" "}
                      points pour votre filleul dès son premier achat d'au moins{" "}
                      {nombre.format(data.rules.referralMinPurchaseXof)} FCFA.
                    </p>
                  </div>

                  <dl className="infos-lo fid-regles">
                    <div className="info-lo">
                      <dt>Cumul</dt>
                      <dd>
                        1 point par tranche de {nombre.format(data.rules.trancheXof)} FCFA d'achats,
                        multiplié selon votre niveau
                      </dd>
                    </div>
                    <div className="info-lo">
                      <dt>Valeur d'un point</dt>
                      <dd>{nombre.format(data.rules.pointValueXof)} FCFA</dd>
                    </div>
                    <div className="info-lo">
                      <dt>Crédit des points</dt>
                      <dd>{data.rules.creditDelayHours} h après la livraison et le paiement</dd>
                    </div>
                    <div className="info-lo">
                      <dt>Validité des points</dt>
                      <dd>12 mois, 24 mois aux niveaux Gold et Platinium</dd>
                    </div>
                  </dl>
                </>
              )}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
