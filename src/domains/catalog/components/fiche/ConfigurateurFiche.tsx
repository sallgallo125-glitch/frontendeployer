/** Une option du configurateur, quelle que soit sa source (variante, disque dur, licence). */
export interface OptionConfigurateur {
  id: string;
  label: string;
  detail: string;
  selectionnee: boolean;
  desactivee?: boolean;
  classe?: string;
  titre?: string;
  /** Mention sous le prix (stock limité de la variante visée). */
  note?: string;
  choisir: () => void;
}

export interface GroupeConfigurateur {
  id: string;
  titre: string;
  options: OptionConfigurateur[];
}

/** Groupes affichés en liste déroulante : choix longs (disque dur, licences). */
const GROUPES_EN_LISTE = new Set(["hdd", "licence"]);

/**
 * Configurateur de la fiche : déclinaisons en boutons, disque dur et licences en listes.
 * Chaque choix affiche le prix de la variante (ERP) ou son supplément.
 */
export function ConfigurateurFiche({ groupes }: { groupes: GroupeConfigurateur[] }) {
  const groupesListes = groupes.filter((groupe) => GROUPES_EN_LISTE.has(groupe.id));
  const groupesBoutons = groupes.filter((groupe) => !GROUPES_EN_LISTE.has(groupe.id));

  return (
    <>
      {groupesBoutons.length > 0 && (
        <div className="pd-groupes">
          {groupesBoutons.map((groupe) => (
            <div key={groupe.id} className="pd-groupe" role="group" aria-labelledby={`pd-grp-${groupe.id}`}>
              <h2 id={`pd-grp-${groupe.id}`} className="pd-groupe-titre">{groupe.titre}</h2>
              <div className="pd-options">
                {groupe.options.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    className={`pd-opt${option.selectionnee ? " on" : ""}${option.classe ? ` ${option.classe}` : ""}`}
                    aria-pressed={option.selectionnee}
                    disabled={option.desactivee}
                    title={option.titre}
                    onClick={option.choisir}
                  >
                    <b>{option.label}</b>
                    {/* Le prix total suit le choix : seuls un supplément ou l'épuisement restent affichés. */}
                    {(option.desactivee || option.detail.startsWith("+")) && <span>{option.detail}</span>}
                    {option.note && <small>{option.note}</small>}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Disque dur et licences : choix longs, une liste prend moins de place que des boutons. */}
      {groupesListes.length > 0 && (
        <div className="pd-listes">
          {groupesListes.map((groupe) => (
            <div key={groupe.id} className="pd-liste">
              <label htmlFor={`pd-${groupe.id}`} className="pd-groupe-titre">{groupe.titre}</label>
              <select
                id={`pd-${groupe.id}`}
                value={groupe.options.find((option) => option.selectionnee)?.id}
                onChange={(event) => groupe.options.find((option) => option.id === event.target.value)?.choisir()}
              >
                {groupe.options.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.detail === "Inclus" ? `${option.label} (inclus)` : `${option.label} ${option.detail}`}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
