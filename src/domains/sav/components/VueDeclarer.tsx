import { useState } from "react";
import { showToast } from "@/components/ui/Toast";
import { ACCESSOIRES, CONDITIONS_EXCLUSION, CRENEAUX, ESPACES_CONSTRUCTEURS, SYMPTOMES } from "../data/referentiels";
import type { AppareilSav, DossierSav, LivraisonSav, SaisieAppareil, VerdictGarantie } from "../types";
import { dossierEnCours, formatJourLong, joursEnlevement, numeroDossier } from "../utils/dossiers";
import {
  appareilDepuisSaisie,
  controlerGarantie,
  etatGarantieAppareil,
  motifRefusSaisie,
  type ControleGarantie,
} from "../utils/garantie";
import { PuceGarantie } from "./Communs";
import { useEtatSav } from "./EtatSav";
import { ChampsAppareil, PanneauVerification, saisieVide } from "./FormulaireAppareil";

const NOUVEL_APPAREIL = "__nouveau";
const ETAPES_DECLARATION = ["Appareil", "Panne", "Collecte & retour", "Confirmation"];

interface Panne {
  symptomes: string[];
  description: string;
  conditions: string[];
  accessoires: string[];
  photos: string[];
}

interface Remise {
  collecte: DossierSav["collecte"];
  retour: DossierSav["retour"];
  adresse: string;
  /** Jour d'enlèvement (minuit, heure locale). */
  jour: number;
  creneau: string;
}

interface Resultat {
  id: string;
  verdict: VerdictGarantie;
  remise: Remise;
}

/** Saisie équivalente pour un appareil déjà enregistré (aucun fichier demandé). */
const saisieDepuisAppareil = (a: AppareilSav, conditions: string[]): SaisieAppareil => ({
  categorie: a.categorie,
  marque: a.marque,
  modele: a.modele,
  serie: a.serie,
  justificatif: a.facture ? "FAC" : a.bonLivraison ? "BL" : "NONE",
  numeroJustificatif: a.facture ?? a.bonLivraison ?? "",
  dateAchat: a.date,
  conditions,
});

const basculer = (liste: string[], valeur: string) =>
  liste.includes(valeur) ? liste.filter((v) => v !== valeur) : [...liste, valeur];

function CasesACocher({ nom, options, valeurs, onChange }: { nom: string; options: string[]; valeurs: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="checks">
      {options.map((o) => (
        <label key={o}>
          <input type="checkbox" name={nom} checked={valeurs.includes(o)} onChange={() => onChange(basculer(valeurs, o))} />{" "}
          {o}
        </label>
      ))}
    </div>
  );
}

export function VueDeclarer() {
  const { appareils, dossiers, dossiersOuverts, declaration, ajouterAppareil, enregistrerDemande, ouvrirPanneau, allerA } =
    useEtatSav();
  const marqueImposee = declaration.marque ?? undefined;
  const [jours] = useState(() => joursEnlevement(new Date()));
  const appareilsProposes = marqueImposee ? appareils.filter((a) => a.marque === marqueImposee) : appareils;
  const [etape, setEtape] = useState(0);
  const [choix, setChoix] = useState(
    () =>
      declaration.serie ??
      appareilsProposes.find((a) => !dossierEnCours(dossiers, a.serie))?.serie ??
      NOUVEL_APPAREIL,
  );
  const [nouvelle, setNouvelle] = useState(() => saisieVide(marqueImposee));
  const [panne, setPanne] = useState<Panne>({ symptomes: [], description: "", conditions: [], accessoires: [], photos: [] });
  const [remise, setRemise] = useState<Remise>({
    collecte: "enlevement",
    retour: "livraison",
    adresse: "",
    jour: jours[0]!,
    creneau: CRENEAUX[0]!,
  });
  const [cgv, setCgv] = useState(false);
  const [resultat, setResultat] = useState<Resultat | null>(null);

  const nouveau = choix === NOUVEL_APPAREIL;
  const controleNouveau = controlerGarantie({ ...nouvelle, conditions: panne.conditions });
  const appareilChoisi: AppareilSav | null = nouveau
    ? motifRefusSaisie(nouvelle, controleNouveau)
      ? null
      : appareilDepuisSaisie(nouvelle, controleNouveau)
    : (appareils.find((a) => a.serie === choix) ?? null);
  const controle: ControleGarantie | null = nouveau
    ? controleNouveau
    : appareilChoisi
      ? controlerGarantie(saisieDepuisAppareil(appareilChoisi, panne.conditions))
      : null;
  const sousGarantie = controle?.verdict.garantie === "ok";
  const garantieAConfirmer = controle?.verdict.garantie === "verif";
  const avecAdresse = remise.collecte === "enlevement" || remise.retour === "livraison";

  const majPanne = (champs: Partial<Panne>) => setPanne((p) => ({ ...p, ...champs }));
  const majRemise = (champs: Partial<Remise>) => setRemise((r) => ({ ...r, ...champs }));

  /** Motif empêchant de passer à l'étape suivante, ou null. */
  const motifBlocage = (): string | null => {
    if (etape === 0) {
      const serie = nouveau ? controleNouveau.serie.valeur : appareilChoisi?.serie;
      const reparation = serie ? dossierEnCours(dossiers, serie) : undefined;
      if (reparation) return `Une réparation est déjà en cours pour cet appareil (${reparation.id}).`;
      return nouveau ? motifRefusSaisie(nouvelle, controleNouveau) : appareilChoisi ? null : "Choisissez un appareil.";
    }
    if (etape === 1) {
      if (!panne.symptomes.length) return "Cochez au moins un symptôme.";
      if (panne.description.trim().length < 10) return "Décrivez la panne en quelques mots (10 caractères minimum).";
    }
    if (etape === 2 && avecAdresse && remise.adresse.trim().length < 10) return "Indiquez une adresse précise.";
    return null;
  };

  const suivant = () => {
    const motif = motifBlocage();
    if (motif) {
      showToast(motif, "error");
      return;
    }
    setEtape((e) => e + 1);
    window.scrollTo(0, 0);
  };

  const envoyer = () => {
    if (!cgv) {
      showToast("Cochez les conditions SAV pour envoyer.", "error");
      return;
    }
    if (!appareilChoisi || !controle) return;
    const id = numeroDossier(dossiersOuverts);
    const garantie = controle.verdict.garantie === "pending" ? "verif" : controle.verdict.garantie;
    const maintenant = Date.now();
    const dossier: DossierSav = {
      id,
      marque: appareilChoisi.marque,
      modele: appareilChoisi.modele,
      categorie: appareilChoisi.categorie,
      serie: appareilChoisi.serie,
      justificatif: appareilChoisi.facture ? "FAC" : appareilChoisi.bonLivraison ? "BL" : "NONE",
      numeroJustificatif: appareilChoisi.facture ?? appareilChoisi.bonLivraison ?? "",
      garantie,
      etape: remise.collecte === "enlevement" ? "collecte" : "brouillon",
      panne: panne.description.trim(),
      symptomes: panne.symptomes,
      depot: maintenant,
      recu: null,
      technicien: null,
      collecte: remise.collecte,
      retour: remise.retour,
      adresse: remise.adresse.trim(),
      diagnostic: "",
      accessoires: panne.accessoires,
      devis: null,
      ...(ESPACES_CONSTRUCTEURS[appareilChoisi.marque] && garantie === "ok"
        ? {
            constructeur: {
              marque: appareilChoisi.marque,
              numero: "À ouvrir",
              statut: "declare" as const,
              maj: maintenant,
              info: `Déclaration à ${appareilChoisi.marque} en préparation`,
            },
          }
        : {}),
    };
    const livraison: LivraisonSav | null =
      remise.collecte === "enlevement"
        ? {
            dossierId: id,
            type: "enlevement",
            livreur: null,
            jour: remise.jour,
            creneau: remise.creneau,
            statut: "a_planifier",
            code: String(1000 + Math.floor(Math.random() * 8999)),
          }
        : null;
    // Un appareil saisi ici rejoint « Mes appareils », sans doublon.
    if (nouveau && !appareils.some((a) => a.serie === appareilChoisi.serie)) ajouterAppareil(appareilChoisi);
    enregistrerDemande(dossier, livraison);
    setResultat({ id, verdict: controle.verdict, remise });
    window.scrollTo(0, 0);
  };

  if (resultat)
    return (
      <div className="card" style={{ maxWidth: 640, margin: "0 auto" }}>
        <div className="cb">
          <div className="ticket">
            <div className="note">Votre demande est enregistrée</div>
            <div className="big">{resultat.id}</div>
            <p>Conservez ce numéro pour suivre votre demande.</p>
            <div className={`verdict ${resultat.verdict.ton}`} style={{ textAlign: "left" }}>
              {resultat.verdict.titre}
              <small>{resultat.verdict.sousTitre}</small>
            </div>
            {resultat.remise.collecte === "enlevement" && (
              <p className="note">
                Enlèvement prévu {formatJourLong(resultat.remise.jour)}, {resultat.remise.creneau}.
                Vous recevrez le nom du livreur la veille.
              </p>
            )}
            {resultat.remise.collecte === "boutique" && (
              <p className="note">Présentez ce numéro en boutique avec votre appareil.</p>
            )}
            {resultat.remise.collecte === "partenaire" && (
              <p className="note">Présentez ce numéro au point partenaire avec votre appareil.</p>
            )}
            <div className="row" style={{ justifyContent: "center", marginTop: 12 }}>
              <button type="button" className="btn btn-p" onClick={() => ouvrirPanneau({ type: "dossier", id: resultat.id })}>
                Voir le suivi
              </button>
              <button type="button" className="btn btn-o" onClick={() => allerA("accueil")}>
                Retour à l'accueil
              </button>
            </div>
          </div>
        </div>
      </div>
    );

  const navigation = (libelleSuivant: string, action = suivant) => (
    <div className="wnav">
      <button type="button" className="btn btn-o" disabled={etape === 0} onClick={() => setEtape((e) => e - 1)}>
        Retour
      </button>
      <button type="button" className="btn btn-p" onClick={action}>
        {libelleSuivant}
      </button>
    </div>
  );

  return (
    <>
      <div className="head">
        <div>
          <h2>Déclarer une panne</h2>
        </div>
      </div>
      <div className="steps">
        {ETAPES_DECLARATION.map((titre, i) => (
          <div key={titre} className={`step${i === etape ? " on" : i < etape ? " done" : ""}`}>
            <span className="mono">{String(i + 1).padStart(2, "0")}</span>
            <b>{titre}</b>
          </div>
        ))}
      </div>
      <div className="grid g-21">
        <div className="card">
          <div className="cb">
            {etape === 0 && (
              <>
                <h3 style={{ marginBottom: 10 }}>Quel appareil est en panne ?</h3>
                <div className="radios" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))" }}>
                  {appareilsProposes.map((a) => {
                    const enReparation = !!dossierEnCours(dossiers, a.serie);
                    return (
                      <label key={a.serie}>
                        <input
                          type="radio"
                          name="wdev"
                          checked={choix === a.serie}
                          disabled={enReparation}
                          onChange={() => setChoix(a.serie)}
                        />
                        <span>
                          {a.marque} {a.modele}
                          <small className="mono">{a.serie}</small>
                          <small>
                            {enReparation
                              ? "Réparation en cours"
                              : !a.facture && !a.bonLivraison
                                ? "Sans justificatif"
                                : etatGarantieAppareil(a).active
                                  ? "Garantie à confirmer"
                                  : "Garantie expirée"}
                          </small>
                        </span>
                      </label>
                    );
                  })}
                  <label>
                    <input type="radio" name="wdev" checked={nouveau} onChange={() => setChoix(NOUVEL_APPAREIL)} />
                    <span>
                      {appareilsProposes.length > 0 ? "Autre appareil" : "Mon appareil"}
                      <small>Saisir le n° de série et la preuve d'achat</small>
                    </span>
                  </label>
                </div>
                {nouveau && (
                  <div style={{ marginTop: 14 }}>
                    <ChampsAppareil
                      prefixe="nw"
                      saisie={nouvelle}
                      controle={controleNouveau}
                      onChange={setNouvelle}
                      marqueImposee={marqueImposee}
                    />
                  </div>
                )}
                {navigation("Continuer")}
              </>
            )}

            {etape === 1 && (
              <>
                <div className="fgrid">
                  <div className="f full">
                    <label>
                      Symptômes <span className="req">*</span>
                    </label>
                    <CasesACocher nom="sym" options={SYMPTOMES} valeurs={panne.symptomes} onChange={(v) => majPanne({ symptomes: v })} />
                  </div>
                  <div className="f full">
                    <label htmlFor="w-desc">
                      Décrivez la panne <span className="req">*</span>
                    </label>
                    <textarea
                      id="w-desc"
                      placeholder="Depuis quand ? Dans quelles circonstances ?"
                      value={panne.description}
                      onChange={(e) => majPanne({ description: e.target.value })}
                    />
                  </div>
                  <div className="f full">
                    <label>L'appareil a-t-il subi…</label>
                    <CasesACocher
                      nom="cond"
                      options={CONDITIONS_EXCLUSION}
                      valeurs={panne.conditions}
                      onChange={(v) => majPanne({ conditions: v })}
                    />
                    <div className="hint">Soyez précis : ces cas peuvent exclure la garantie, le technicien le vérifiera.</div>
                  </div>
                  <div className="f full">
                    <label>Accessoires remis avec l'appareil</label>
                    <CasesACocher
                      nom="acc"
                      options={ACCESSOIRES}
                      valeurs={panne.accessoires}
                      onChange={(v) => majPanne({ accessoires: v })}
                    />
                  </div>
                  <div className="f full">
                    <label className="drop" htmlFor="w-ph">
                      Ajouter des photos (dégâts, étiquette du n° de série)
                    </label>
                    <input
                      id="w-ph"
                      type="file"
                      accept="image/*"
                      multiple
                      hidden
                      onChange={(e) => majPanne({ photos: [...(e.target.files ?? [])].map((f) => f.name) })}
                    />
                    <div className="thumbs">
                      {panne.photos.map((p) => (
                        <span key={p}>{p}</span>
                      ))}
                    </div>
                  </div>
                </div>
                {navigation("Continuer")}
              </>
            )}

            {etape === 2 && (
              <>
                <div className="fgrid">
                  <div className="f full">
                    <label>
                      Comment nous remettre l'appareil ? <span className="req">*</span>
                    </label>
                    <div className="radios">
                      {(
                        [
                          ["enlevement", "Enlèvement à domicile", "Un livreur LMIH passe le récupérer"],
                          ["boutique", "Dépôt en boutique", "Showroom Médina ou Sandaga"],
                          ["partenaire", "Point partenaire", "Réseau partenaire hors Dakar"],
                        ] as const
                      ).map(([valeur, libelle, aide]) => (
                        <label key={valeur}>
                          <input
                            type="radio"
                            name="col"
                            checked={remise.collecte === valeur}
                            onChange={() => majRemise({ collecte: valeur })}
                          />
                          <span>
                            {libelle}
                            <small>{aide}</small>
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                  {avecAdresse && (
                    <div className="f full">
                      <label htmlFor="w-adr">
                        Adresse {remise.collecte === "enlevement" ? "d'enlèvement" : "de livraison"}{" "}
                        <span className="req">*</span>
                      </label>
                      <textarea
                        id="w-adr"
                        style={{ minHeight: 60 }}
                        value={remise.adresse}
                        onChange={(e) => majRemise({ adresse: e.target.value })}
                      />
                      <div className="hint">Précisez un repère (immeuble, étage, mosquée, pharmacie…).</div>
                    </div>
                  )}
                  {remise.collecte === "enlevement" && (
                    <>
                      <div className="f">
                        <label htmlFor="w-j">Jour</label>
                        <select id="w-j" value={remise.jour} onChange={(e) => majRemise({ jour: Number(e.target.value) })}>
                          {jours.map((j) => (
                            <option key={j} value={j}>
                              {formatJourLong(j)}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="f">
                        <label htmlFor="w-s">Créneau</label>
                        <select id="w-s" value={remise.creneau} onChange={(e) => majRemise({ creneau: e.target.value })}>
                          {CRENEAUX.map((c) => (
                            <option key={c}>{c}</option>
                          ))}
                        </select>
                      </div>
                    </>
                  )}
                  <div className="f full">
                    <label>
                      Après la réparation <span className="req">*</span>
                    </label>
                    <div className="radios">
                      {(
                        [
                          ["livraison", "Livraison à domicile", "Remise contre un code à 4 chiffres"],
                          ["retrait", "Retrait en boutique", "Sur présentation du n° de dossier"],
                        ] as const
                      ).map(([valeur, libelle, aide]) => (
                        <label key={valeur}>
                          <input
                            type="radio"
                            name="ret"
                            checked={remise.retour === valeur}
                            onChange={() => majRemise({ retour: valeur })}
                          />
                          <span>
                            {libelle}
                            <small>{aide}</small>
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                  {avecAdresse && (
                    <div className="f full">
                      <div className="note">
                        {sousGarantie ? (
                          <>
                            Enlèvement et livraison <b>offerts</b> : appareil sous garantie.
                          </>
                        ) : garantieAConfirmer ? (
                          <>
                            Enlèvement et livraison <b>offerts</b> si la garantie est confirmée, sinon 2 000 FCFA chacun à
                            Dakar.
                          </>
                        ) : (
                          <>
                            Enlèvement et livraison : <b>2 000 FCFA</b> chacun à Dakar, ajoutés au devis.
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </div>
                {navigation("Vérifier ma demande")}
              </>
            )}

            {etape === 3 && appareilChoisi && controle && (
              <>
                <dl className="kv">
                  <dt>Appareil</dt>
                  <dd>
                    {appareilChoisi.marque} {appareilChoisi.modele}
                    <br />
                    <span className="mono note">{appareilChoisi.serie}</span>
                  </dd>
                  <dt>Preuve d'achat</dt>
                  <dd>
                    {appareilChoisi.facture ? (
                      <>
                        Facture <span className="mono">{appareilChoisi.facture}</span>
                      </>
                    ) : appareilChoisi.bonLivraison ? (
                      <>
                        BL <span className="mono">{appareilChoisi.bonLivraison}</span>
                      </>
                    ) : (
                      "Aucune"
                    )}
                  </dd>
                  <dt>Garantie</dt>
                  <dd>
                    <PuceGarantie garantie={controle.verdict.garantie === "pending" ? "verif" : controle.verdict.garantie} />
                  </dd>
                  <dt>Panne</dt>
                  <dd>
                    {panne.symptomes.join(", ")}
                    <br />
                    <span className="note">{panne.description}</span>
                  </dd>
                  {panne.conditions.length > 0 && (
                    <>
                      <dt>Signalé</dt>
                      <dd>{panne.conditions.join(", ")}</dd>
                    </>
                  )}
                  <dt>Accessoires</dt>
                  <dd>{panne.accessoires.join(", ") || "Aucun"}</dd>
                  <dt>Remise</dt>
                  <dd>
                    {remise.collecte === "enlevement" ? (
                      <>
                        Enlèvement {formatJourLong(remise.jour)}, {remise.creneau}
                        <br />
                        <span className="note">{remise.adresse}</span>
                      </>
                    ) : remise.collecte === "boutique" ? (
                      "Dépôt en boutique"
                    ) : (
                      "Point partenaire"
                    )}
                  </dd>
                  <dt>Retour</dt>
                  <dd>{remise.retour === "livraison" ? "Livraison à domicile" : "Retrait en boutique"}</dd>
                </dl>
                <label style={{ display: "flex", gap: 8, marginTop: 16, fontSize: 13 }}>
                  <input type="checkbox" checked={cgv} onChange={(e) => setCgv(e.target.checked)} style={{ marginTop: 3 }} />
                  J'ai sauvegardé mes données et j'accepte les conditions SAV (diagnostic hors garantie 5 000 FCFA, retrait
                  sous 90 jours).
                </label>
                {navigation("Envoyer ma demande", envoyer)}
              </>
            )}
          </div>
        </div>
        {controle ? (
          <div>
            <PanneauVerification points={controle.points} verdict={controle.verdict} />
            {appareilChoisi && ESPACES_CONSTRUCTEURS[appareilChoisi.marque] && sousGarantie && (
              <p className="note" style={{ margin: "10px 0 0" }}>
                Un dossier sera ouvert chez {appareilChoisi.marque} par notre équipe.
              </p>
            )}
          </div>
        ) : (
          <aside className="verify">
            <h4>Vérification de la garantie</h4>
            <p className="note">Choisissez un appareil.</p>
          </aside>
        )}
      </div>
    </>
  );
}
