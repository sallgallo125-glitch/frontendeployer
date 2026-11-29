import { Link } from "@tanstack/react-router";

import { apiErrorMessage } from "@/lib/api-client";

import { DeliveryCalculator } from "../components/DeliveryCalculator";
import { StoreMap } from "../components/StoreMap";
import { useDeliveryMethods, useDeliveryStores, useDeliveryZones } from "../hooks";

const nombre = new Intl.NumberFormat("fr-FR");
const fcfa = (n: number) => `${nombre.format(Math.round(n))} FCFA`;

/** Page « Livraison » (/livraison) : zones et délais, boutiques, calculateur de frais. */
export function DeliveryPage() {
  const zones = useDeliveryZones();
  const methods = useDeliveryMethods();
  const stores = useDeliveryStores();

  const erreur = zones.error ?? methods.error ?? stores.error;

  return (
    <main className="page-lo livr-page">
      <div className="container-lo">
        <nav className="fil-lo" aria-label="Fil d'Ariane">
          <Link to="/">Accueil</Link> / Livraison
        </nav>

        <header className="tete-lo">
          <h1>Livraison partout au Sénégal</h1>
          <p>
            Dakar en 24 h, régions en 48 à 72 h, retrait gratuit en showroom. Estimez le coût et le
            délai de votre commande avant même de passer au paiement.
          </p>
        </header>

        {erreur && (
          <p className="msg erreur" role="alert">
            {apiErrorMessage(erreur, "Les informations de livraison n'ont pas pu être chargées.")}
            <button
              type="button"
              className="auth-lien"
              style={{ marginLeft: 8, color: "inherit", textDecoration: "underline" }}
              onClick={() => {
                void zones.refetch();
                void methods.refetch();
                void stores.refetch();
              }}
            >
              Réessayer
            </button>
          </p>
        )}

        {/* ===== Modes de réception ===== */}
        <section className="section-lo" aria-labelledby="livr-modes">
          <div className="sec-tete">
            <div>
              <h2 id="livr-modes">Trois façons de recevoir votre commande</h2>
              <p>Choisissez la formule qui vous convient, en ligne comme en showroom.</p>
            </div>
          </div>

          {methods.isPending ? (
            <div className="livr-modes" aria-busy="true">
              {[0, 1, 2].map((i) => (
                <div key={i} className="livr-mode">
                  <div className="squelette" />
                  <div className="squelette" />
                </div>
              ))}
              <span className="sr-only-lo">Chargement des modes de livraison…</span>
            </div>
          ) : (
            <div className="livr-modes">
              {methods.data?.map((method) => (
                <div key={method.id} className="livr-mode">
                  <span className="mem" aria-hidden="true">
                    {method.icon}
                  </span>
                  <b>{method.label}</b>
                  <span className="eta">{method.etaText}</span>
                  <small>{method.hint}</small>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ===== Zones et délais ===== */}
        <section className="section-lo" aria-labelledby="livr-zones">
          <div className="sec-tete">
            <div>
              <h2 id="livr-zones">Zones, délais et livraison offerte</h2>
              <p>
                Les frais définitifs dépendent du poids et du volume de votre colis ; le calculateur
                ci-dessous en tient compte.
              </p>
            </div>
          </div>

          {zones.isPending ? (
            <div className="liste-lo" aria-busy="true">
              {[0, 1, 2].map((i) => (
                <div key={i} className="squelette" />
              ))}
              <span className="sr-only-lo">Chargement des zones de livraison…</span>
            </div>
          ) : (
            <div className="livr-zones">
              <table className="livr-table">
                <caption className="sr-only-lo">
                  Zones de livraison, délais et seuils de livraison offerte
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Zone</th>
                    <th scope="col">Délai standard</th>
                    <th scope="col">Express</th>
                    <th scope="col">Livraison offerte dès</th>
                  </tr>
                </thead>
                <tbody>
                  {zones.data?.map((zone) => (
                    <tr key={zone.id}>
                      <td>
                        <b>{zone.zoneLabel}</b>
                        <small>{zone.region}</small>
                      </td>
                      <td>{zone.etaText}</td>
                      <td>
                        {zone.expressAvailable ? (
                          <span className="pill-lo ok">Disponible</span>
                        ) : (
                          <span className="pill-lo ko">Non disponible</span>
                        )}
                      </td>
                      <td>{fcfa(zone.freeShippingThresholdXof)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* ===== Carte des boutiques + calculateur ===== */}
        <section className="section-lo" id="calculateur" aria-labelledby="livr-calc">
          <div className="sec-tete">
            <div>
              <h2 id="livr-calc">Nos boutiques et vos frais de livraison</h2>
              <p>
                Localisez nos points de vente à Dakar et estimez immédiatement le coût et le délai
                de votre livraison.
              </p>
            </div>
          </div>

          <div className="livr-lay">
            {stores.isPending ? (
              <div className="mapbox-lo" aria-busy="true">
                <div className="squelette" style={{ height: 246 }} />
                <div className="squelette" />
                <div className="squelette" />
              </div>
            ) : (
              <StoreMap stores={stores.data ?? []} />
            )}

            {zones.isPending || methods.isPending ? (
              <div className="calcbox-lo" aria-busy="true">
                <div className="squelette" />
                <div className="squelette" />
                <div className="squelette" />
              </div>
            ) : (
              (zones.data?.length ?? 0) > 0 &&
              (methods.data?.length ?? 0) > 0 && (
                <DeliveryCalculator zones={zones.data ?? []} methods={methods.data ?? []} />
              )
            )}
          </div>
        </section>

        {/* ===== Bon à savoir ===== */}
        <section className="section-lo" aria-labelledby="livr-infos">
          <div className="sec-tete">
            <div>
              <h2 id="livr-infos">Bon à savoir</h2>
            </div>
          </div>
          <dl className="infos-lo">
            <div className="info-lo">
              <dt>Suivi</dt>
              <dd>Notification par SMS et WhatsApp à chaque étape, du départ à la remise.</dd>
            </div>
            <div className="info-lo">
              <dt>Paiement à la livraison</dt>
              <dd>Espèces, Wave ou Orange Money au moment de la remise, dans Dakar.</dd>
            </div>
            <div className="info-lo">
              <dt>Colis volumineux</dt>
              <dd>
                Électroménager, téléviseurs et baies réseau : un conseiller ajuste le transport avec
                vous.
              </dd>
            </div>
            <div className="info-lo">
              <dt>Retours</dt>
              <dd>
                7 jours pour changer d'avis. Détails dans la{" "}
                <Link to="/faq">FAQ livraison et retours</Link>.
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </main>
  );
}
