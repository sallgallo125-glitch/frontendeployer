// Champs d'un appareil (catégorie, marque, n° de série, justificatif), réutilisés
// par l'ajout d'appareil et, plus tard, par la déclaration de panne.

import { CATEGORIES, ESPACES_CONSTRUCTEURS, FORMATS_SERIE, MARQUES_PAR_CATEGORIE } from "../data/referentiels";
import type { CategorieAppareil, PointControle, SaisieAppareil, TypeJustificatif, VerdictGarantie } from "../types";
import { estImei, type ControleGarantie } from "../utils/garantie";

export const saisieVide = (marqueImposee?: string): SaisieAppareil => {
  const categorie: CategorieAppareil = marqueImposee
    ? (ESPACES_CONSTRUCTEURS[marqueImposee]?.categories[0] ?? "autre")
    : "phone";
  return {
    categorie,
    marque: marqueImposee ?? MARQUES_PAR_CATEGORIE[categorie][0]!,
    modele: "",
    serie: "",
    justificatif: "FAC",
    numeroJustificatif: "",
    dateAchat: "",
    fichier: null,
  };
};

const classeEtat = (etat: string) => (etat === "ok" ? " ok" : etat === "bad" ? " bad" : "");

interface Props {
  prefixe: string;
  saisie: SaisieAppareil;
  controle: ControleGarantie;
  onChange: (saisie: SaisieAppareil) => void;
  /** Espace constructeur : la marque est imposée. */
  marqueImposee?: string | undefined;
}

export function ChampsAppareil({ prefixe, saisie, controle, onChange, marqueImposee }: Props) {
  const maj = (champs: Partial<SaisieAppareil>) => onChange({ ...saisie, ...champs });
  const categories = marqueImposee
    ? (ESPACES_CONSTRUCTEURS[marqueImposee]?.categories ?? [])
    : (Object.keys(CATEGORIES) as CategorieAppareil[]);
  const marques = marqueImposee ? [marqueImposee] : MARQUES_PAR_CATEGORIE[saisie.categorie];
  const imei = estImei(saisie.categorie, saisie.serie) || saisie.categorie === "phone";
  const sansJustif = saisie.justificatif === "NONE";
  const dateFuture = !!saisie.dateAchat && new Date(saisie.dateAchat).getTime() > Date.now();

  const aideSerie =
    controle.serie.etat === "wait"
      ? imei
        ? "15 chiffres : composez *#06# sur le téléphone."
        : (ESPACES_CONSTRUCTEURS[saisie.marque]?.ouTrouverSerie ??
          `Étiquette S/N : ${(FORMATS_SERIE[saisie.marque] ?? FORMATS_SERIE["Autre"]!).aide}.`)
      : controle.serie.message;
  const aideJustif =
    controle.justificatif.etat === "wait"
      ? "Tel qu'il figure sur le document."
      : controle.justificatif.message;

  return (
    <div className="fgrid">
      <div className="f">
        <label htmlFor={`${prefixe}-cat`}>
          Catégorie <span className="req">*</span>
        </label>
        <select
          id={`${prefixe}-cat`}
          value={saisie.categorie}
          onChange={(e) => {
            const categorie = e.target.value as CategorieAppareil;
            const liste = marqueImposee ? [marqueImposee] : MARQUES_PAR_CATEGORIE[categorie];
            maj({ categorie, marque: liste.includes(saisie.marque) ? saisie.marque : liste[0]! });
          }}
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              {CATEGORIES[c]}
            </option>
          ))}
        </select>
      </div>
      <div className="f">
        <label htmlFor={`${prefixe}-marque`}>
          Marque <span className="req">*</span>
        </label>
        <select id={`${prefixe}-marque`} value={saisie.marque} onChange={(e) => maj({ marque: e.target.value })}>
          {marques.map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
      </div>
      <div className="f full">
        <label htmlFor={`${prefixe}-modele`}>
          {saisie.marque === "Autre" ? "Marque et modèle" : "Modèle"} <span className="req">*</span>
        </label>
        <input
          id={`${prefixe}-modele`}
          placeholder={saisie.marque === "Autre" ? "ex. Google Pixel 8" : "ex. ThinkPad E14, Galaxy A54…"}
          value={saisie.modele}
          onChange={(e) => maj({ modele: e.target.value })}
        />
      </div>
      <div className={`f full${classeEtat(controle.serie.etat)}`}>
        <label htmlFor={`${prefixe}-sn`}>
          {imei ? "IMEI" : "N° de série (S/N)"} <span className="req">*</span>
        </label>
        <input
          id={`${prefixe}-sn`}
          className="mono"
          autoComplete="off"
          spellCheck={false}
          style={{ textTransform: "uppercase" }}
          value={saisie.serie}
          onChange={(e) => maj({ serie: e.target.value })}
        />
        <div className="hint">{aideSerie}</div>
      </div>
      <div className="f full">
        <label>
          Justificatif d'achat <span className="req">*</span>
        </label>
        <div className="radios">
          {(
            [
              ["FAC", "Facture", "Papier ou PDF"],
              ["BL", "Bon de livraison", "Papier ou PDF"],
              ["NONE", "Je n'en ai pas", "Réparation sur devis"],
            ] as [TypeJustificatif, string, string][]
          ).map(([valeur, libelle, aide]) => (
            <label key={valeur}>
              <input
                type="radio"
                name={`${prefixe}-pt`}
                value={valeur}
                checked={saisie.justificatif === valeur}
                onChange={() => maj({ justificatif: valeur })}
              />
              <span>
                {libelle}
                <small>{aide}</small>
              </span>
            </label>
          ))}
        </div>
      </div>
      {!sansJustif && (
        <>
          <div className={`f${classeEtat(controle.justificatif.etat)}`}>
            <label htmlFor={`${prefixe}-pn`}>
              {saisie.justificatif === "BL" ? "N° de bon de livraison" : "N° de facture"}{" "}
              <span className="req">*</span>
            </label>
            <input
              id={`${prefixe}-pn`}
              className="mono"
              autoComplete="off"
              style={{ textTransform: "uppercase" }}
              value={saisie.numeroJustificatif}
              onChange={(e) => maj({ numeroJustificatif: e.target.value })}
            />
            <div className="hint">{aideJustif}</div>
          </div>
          <div className={`f${dateFuture ? " bad" : ""}`}>
            <label htmlFor={`${prefixe}-pd`}>
              Date d'achat <span className="req">*</span>
            </label>
            <input
              id={`${prefixe}-pd`}
              type="date"
              max={new Date().toISOString().slice(0, 10)}
              value={saisie.dateAchat}
              onChange={(e) => maj({ dateAchat: e.target.value })}
            />
            <div className="hint">
              {dateFuture ? "La date ne peut pas être dans le futur." : "Telle qu'indiquée sur le justificatif."}
            </div>
          </div>
          <div className="f full">
            <label htmlFor={`${prefixe}-file`}>
              Photo ou PDF du justificatif <span className="req">*</span>
            </label>
            <input
              id={`${prefixe}-file`}
              type="file"
              accept="image/*,application/pdf"
              style={{ padding: 6 }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                maj({ fichier: f ? `${f.name} (${Math.round(f.size / 1024)} Ko)` : null });
              }}
            />
            <div className="hint">
              {saisie.fichier ? `Reçu : ${saisie.fichier}` : "Obligatoire pour valider la garantie."}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

const ICONES: Record<string, string> = { ok: "✓", bad: "!", warn: "?", wait: "·", na: "·" };

export function PanneauVerification({ points, verdict }: { points: PointControle[]; verdict: VerdictGarantie }) {
  return (
    <aside className="verify">
      <h4>Vérification de la garantie</h4>
      <ul className="vlist">
        {points.map((p, i) => (
          <li key={i}>
            <span className={`vi ${p.etat === "na" ? "wait" : p.etat}`}>{ICONES[p.etat]}</span>
            <span>
              <b>{p.titre}</b>
              <br />
              <span className="note">{p.detail}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className={`verdict ${verdict.ton}`}>
        {verdict.titre}
        <small>{verdict.sousTitre}</small>
      </div>
    </aside>
  );
}
