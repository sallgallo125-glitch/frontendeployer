import { ETAPES } from "../data/referentiels";
import { formatDateHeure, indexEtape, libelleEtape, progression } from "../utils/dossiers";
import { formatDate } from "../utils/garantie";
import { PuceGarantie } from "./Communs";
import { useEtatSav } from "./EtatSav";

export function VueDossiers() {
  const { dossiers, ouvrirPanneau, declarerPanne } = useEtatSav();

  return (
    <>
      <div className="head">
        <div>
          <h2>Mes réparations</h2>
          {dossiers.length > 0 && (
            <p>
              {dossiers.length} dossier{dossiers.length > 1 ? "s" : ""}. Touchez un dossier pour voir le suivi, le
              devis et la livraison.
            </p>
          )}
        </div>
        <button type="button" className="btn btn-action" onClick={() => declarerPanne({})}>
          Déclarer une panne
        </button>
      </div>
      <div className="liste">
        {dossiers.length === 0 && <div className="empty">Aucune réparation pour le moment.</div>}
        {dossiers.map((d) => (
          <button
            key={d.id}
            type="button"
            className="ligne ligne-reparation"
            onClick={() => ouvrirPanneau({ type: "dossier", id: d.id })}
          >
            <div>
              <b>
                {d.marque} {d.modele}
              </b>
              <div className="note mono">{d.id}</div>
            </div>
            <div>
              <div className="prog">
                <i style={{ width: `${progression(d)}%` }} />
              </div>
              <div className="note" style={{ marginTop: 6 }}>
                {ETAPES[indexEtape(d.etape)]?.consigne} · déposé le {formatDate(d.depot)}
              </div>
            </div>
            <span className="chip c-lo">{libelleEtape(d.etape)}</span>
            <PuceGarantie garantie={d.garantie} />
          </button>
        ))}
      </div>
    </>
  );
}

export function VueNotifications() {
  const { dossiers, notifications, marquerToutLu, ouvrirPanneau } = useEtatSav();
  const triees = [...notifications].sort((a, b) => b.le - a.le);
  const nonLues = notifications.some((n) => !n.lue);

  return (
    <>
      <div className="head">
        <div>
          <h2>Notifications</h2>
          <p>Le suivi de vos demandes.</p>
        </div>
        {nonLues && (
          <button type="button" className="btn btn-o" onClick={marquerToutLu}>
            Tout marquer comme lu
          </button>
        )}
      </div>
      <div className="card plat">
        <div className="cb">
          {triees.length === 0 && <div className="empty">Aucune notification.</div>}
          {triees.map((n) => (
            <div key={`${n.le}-${n.dossierId}`} className={`notif${n.lue ? " read" : ""}`}>
              <span className="d" />
              <div>
                <div>{n.message}</div>
                <div className="note">
                  {formatDateHeure(n.le)}
                  {dossiers.some((d) => d.id === n.dossierId) && (
                    <>
                      {" · "}
                      <button
                        type="button"
                        className="btn btn-s"
                        style={{ padding: 0, color: "var(--lo)" }}
                        onClick={() => ouvrirPanneau({ type: "dossier", id: n.dossierId })}
                      >
                        {n.dossierId}
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

export function VueAide() {
  return (
    <>
      <div className="head">
        <div>
          <h2>Aide &amp; contact</h2>
        </div>
      </div>
      <div className="grid g2">
        <div className="card plat">
          <div className="ch">
            <h3>Nous joindre</h3>
          </div>
          <div className="cb">
            <dl className="kv">
              <dt>Showroom Médina</dt>
              <dd>
                <a className="lien-contact" href="tel:+221338223060">
                  +221 33 822 30 60
                </a>
              </dd>
              <dt>Showroom Sandaga</dt>
              <dd>
                <a className="lien-contact" href="tel:+221338238187">
                  +221 33 823 81 87
                </a>
              </dd>
              <dt>Appel et WhatsApp</dt>
              <dd>
                <a className="lien-contact" href="https://wa.me/221779980404" target="_blank" rel="noreferrer">
                  +221 77 998 04 04
                </a>
              </dd>
              <dt>Horaires</dt>
              <dd>Lundi – samedi, 9 h – 19 h</dd>
            </dl>
          </div>
        </div>
        <div className="card plat">
          <div className="ch">
            <h3>Questions fréquentes</h3>
          </div>
          <div className="cb stack">
            {[
              [
                "Où trouver mon numéro de série ?",
                "Téléphone : composez *#06# pour l'IMEI. Ordinateur, imprimante, TV : étiquette « S/N » sous ou derrière l'appareil.",
              ],
              ["Je n'ai plus ma facture", "Le bon de livraison suffit. Sans aucun des deux, la réparation est faite sur devis."],
              [
                "Qu'est-ce que le code de remise ?",
                "Un code à 4 chiffres que vous donnez au livreur. Sans lui, l'appareil n'est pas remis : personne d'autre ne peut le récupérer à votre place.",
              ],
              [
                "Combien de temps dure une réparation ?",
                "Diagnostic sous 72h après réception. Lenovo, Asus ou Epson : 5 à 15 jours ouvrés selon la pièce.",
              ],
            ].map(([question, reponse]) => (
              <details key={question}>
                <summary>
                  <b>{question}</b>
                </summary>
                <p className="note">{reponse}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
