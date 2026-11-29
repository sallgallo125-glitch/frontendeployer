import { useState } from "react";
import { Link } from "@tanstack/react-router";

import { apiErrorMessage } from "@/lib/api-client";
import { LoIcon } from "@/components/ui/lo-icon";

import { useCertifications, useVerifyCertification } from "../hooks";
import { certificationVerifySchema } from "../schemas";
import type { CertificationVerification } from "../types";

const dateFr = (iso: string) =>
  new Intl.DateTimeFormat("fr-FR", { dateStyle: "long" }).format(new Date(`${iso}T00:00:00`));

/**
 * Page publique « Vérifier un agrément » : c'est elle qui protège réellement
 * les documents. Une copie volée ne vaut rien si n'importe qui peut contrôler,
 * numéro en main, à quelle entreprise l'agrément a été délivré.
 */
export function CertificationVerifyPage() {
  const [numero, setNumero] = useState("");
  const [champErreur, setChampErreur] = useState("");
  const [resultat, setResultat] = useState<CertificationVerification | null>(null);
  const verifier = useVerifyCertification();
  const agrements = useCertifications();

  const soumettre = (event: React.FormEvent) => {
    event.preventDefault();
    const controle = certificationVerifySchema.safeParse({ number: numero });
    if (!controle.success) {
      setChampErreur(controle.error.issues[0]?.message ?? "Numéro invalide.");
      setResultat(null);
      return;
    }
    setChampErreur("");
    verifier.mutate(controle.data.number, {
      onSuccess: (reponse) => setResultat(reponse),
      onError: (error) => {
        setResultat(null);
        setChampErreur(apiErrorMessage(error, "La vérification n'a pas abouti."));
      },
    });
  };

  return (
    <main className="page-lo">
      <div className="apropos-hero">
        <div className="container-lo">
          <h1>Vérifier un agrément</h1>
          <p>
            Un document vous a été présenté au nom de LO Multimédia ? Saisissez son numéro : nous
            vous indiquons à qui il a été délivré et jusqu'à quand il est valable.
          </p>
        </div>
      </div>

      <div className="container-lo">
        <nav className="fil-lo" aria-label="Fil d'Ariane">
          <Link to="/">Accueil</Link> / Vérifier un agrément
        </nav>

        <div className="grille-2-lo" style={{ marginTop: 24 }}>
          <div className="carte-lo">
            <h2 className="fid-carte-titre">
              <LoIcon name="🔎" size={20} weight="duotone" aria-hidden="true" /> Numéro d'agrément
            </h2>
            <form onSubmit={soumettre} noValidate>
              <div className="champ">
                <label htmlFor="cert-numero">Numéro inscrit sur le document</label>
                <input
                  id="cert-numero"
                  type="text"
                  value={numero}
                  autoComplete="off"
                  placeholder="Ex. HP-AMP-2026-0148"
                  onChange={(event) => setNumero(event.target.value.toUpperCase())}
                  aria-invalid={champErreur ? true : undefined}
                  aria-describedby={champErreur ? "cert-numero-erreur" : undefined}
                />
                {champErreur && (
                  <p id="cert-numero-erreur" className="champ-erreur" role="alert">
                    {champErreur}
                  </p>
                )}
              </div>
              <button type="submit" className="btn-lo btn-r" disabled={verifier.isPending}>
                {verifier.isPending ? "Vérification…" : "Vérifier ce document"}
              </button>
            </form>

            {resultat && (
              <div
                className={`cert-resultat${resultat.found && resultat.status === "VALID" ? " cert-resultat-ok" : " cert-resultat-ko"}`}
                role="status"
              >
                <b>
                  {resultat.found && resultat.status === "VALID"
                    ? "✓ Agrément authentique"
                    : "✗ Document non reconnu"}
                </b>
                <p>{resultat.message}</p>
                {resultat.found && (
                  <dl className="infos-lo">
                    <div className="info-lo">
                      <dt>Titulaire</dt>
                      <dd>{resultat.holder}</dd>
                    </div>
                    <div className="info-lo">
                      <dt>Marque</dt>
                      <dd>{resultat.brand}</dd>
                    </div>
                    <div className="info-lo">
                      <dt>Document</dt>
                      <dd>{resultat.name}</dd>
                    </div>
                    <div className="info-lo">
                      <dt>Délivré le</dt>
                      <dd>{dateFr(resultat.issuedOn)}</dd>
                    </div>
                    <div className="info-lo">
                      <dt>Valable jusqu'au</dt>
                      <dd>{dateFr(resultat.validUntil)}</dd>
                    </div>
                  </dl>
                )}
              </div>
            )}
          </div>

          <div className="carte-lo">
            <h2 className="fid-carte-titre">
              <LoIcon name="🏅" size={20} weight="duotone" aria-hidden="true" /> Nos agréments en
              cours
            </h2>
            <p className="fid-note">
              Voici les documents dont nous sommes titulaires. Tout autre document présenté sous
              notre nom doit être considéré comme suspect : signalez-le au +221 77 998 04 04.
            </p>

            {agrements.isPending && <div className="squelette" />}
            {agrements.isError && (
              <p className="msg erreur" role="alert">
                {apiErrorMessage(agrements.error, "La liste n'a pas pu être chargée.")}
              </p>
            )}

            {agrements.data && (
              <ul className="cert-liste">
                {agrements.data.map((agrement) => (
                  <li key={agrement.id}>
                    <b>{agrement.brand}</b>
                    <span className="cert-liste-num">{agrement.number}</span>
                    <small>valable jusqu'au {dateFr(agrement.validUntil)}</small>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="encart-lo" style={{ margin: "24px 0 40px" }}>
          <b>
            <LoIcon name="ℹ️" size={18} weight="duotone" aria-hidden="true" /> Pourquoi cette page
          </b>
          <p>
            Nos certificats sont affichés en filigrane et ne sont jamais téléchargeables. Si un
            document circule malgré tout, cette page permet à vos clients, à vos fournisseurs ou à
            une administration de vérifier en quelques secondes qu'il a bien été délivré à LO
            Multimédia SARL — et à personne d'autre.
          </p>
        </div>
      </div>
    </main>
  );
}
