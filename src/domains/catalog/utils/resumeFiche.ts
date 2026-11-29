/**
 * Résumé du haut de la fiche produit, lu dans la fiche technique de l'ERP :
 * caractéristiques essentielles et compatibilité. Fonctions pures, testées seules ;
 * rien n'est inventé, une donnée absente donne une liste vide ou `null`.
 */
import type { SpecificationGroup, SpecificationItem } from "@/types/catalog";

const GROUPE_COMPATIBILITE = /compatib/i;
const GROUPE_INFORMATIONS = /informations produit/i;
/** Lignes de référence (fabricant, code article) : elles ne décrivent pas le produit. */
const LIGNE_REFERENCE = /référence|code article/i;
/** Valeur qui dit seulement une absence (« Sans écran », « Aucun ») ; « Sans fil » reste une qualité. */
const VALEUR_ABSENTE = /^(aucune?|non|sans(?! fil\b))\b/i;

/**
 * Caractéristiques à montrer en résumé : la première ligne de chaque groupe de la
 * fiche technique, dans l'ordre de l'ERP, puis les lignes suivantes des groupes
 * pour compléter, jusqu'à `max` lignes. Les informations produit (garantie, poids)
 * passent après les autres groupes ; une référence ou une valeur d'absence n'est pas un atout.
 */
export function caracteristiquesEssentielles(
  specifications: SpecificationGroup[] | null | undefined,
  max = 5,
): SpecificationItem[] {
  const groupes = (specifications ?? [])
    .filter((groupe) => !GROUPE_COMPATIBILITE.test(groupe.group))
    .sort((a, b) => Number(GROUPE_INFORMATIONS.test(a.group)) - Number(GROUPE_INFORMATIONS.test(b.group)))
    .map((groupe) =>
      groupe.items.filter((item) => {
        const valeur = item.value.trim();
        return valeur.length > 0 && !VALEUR_ABSENTE.test(valeur) && !LIGNE_REFERENCE.test(item.label);
      }),
    );
  const nombreDeRangs = Math.max(0, ...groupes.map((items) => items.length));
  const lignes = Array.from({ length: nombreDeRangs }, (_, rang) =>
    groupes.flatMap((items) => items[rang] ?? []),
  ).flat();
  return lignes.slice(0, max);
}

/** Texte « compatible avec » lu dans le groupe Compatibilité de la fiche technique, ou `null`. */
export function compatibilite(specifications: SpecificationGroup[] | null | undefined): string | null {
  const valeurs = (specifications ?? [])
    .filter((groupe) => GROUPE_COMPATIBILITE.test(groupe.group))
    .flatMap((groupe) => groupe.items.map((item) => item.value.trim()))
    .filter((valeur) => valeur.length > 0);
  return valeurs.length > 0 ? valeurs.join(", ") : null;
}

export interface FicheTechniqueOrganisee {
  groupes: { titre: string | null; items: SpecificationItem[] }[];
  references: SpecificationItem[];
}

/**
 * Fiche technique en liste continue : les groupes d'une seule ligne (souvent
 * « Processeur / Processeur » côté ERP) sont réunis en un bloc sans titre,
 * en tête ; les références (fabricant, code article) passent en pied, le reste du
 * groupe « Informations produit » (poids, dimensions…) rejoint la liste.
 */
export function organiserFicheTechnique(
  specifications: SpecificationGroup[] | null | undefined,
): FicheTechniqueOrganisee {
  const remplis = (specifications ?? [])
    .map((groupe) => ({ ...groupe, items: groupe.items.filter((item) => item.value.trim().length > 0) }))
    .filter((groupe) => groupe.items.length > 0);
  const estInformations = (groupe: SpecificationGroup) => GROUPE_INFORMATIONS.test(groupe.group);
  const estReference = (item: SpecificationItem) => LIGNE_REFERENCE.test(item.label);
  const estSeul = (groupe: SpecificationGroup) => groupe.items.length === 1;

  const seuls = remplis.filter((groupe) => !estInformations(groupe) && estSeul(groupe)).flatMap((groupe) => groupe.items);
  const autres = remplis
    .filter((groupe) => !estInformations(groupe) && !estSeul(groupe))
    .map((groupe) => ({ titre: groupe.group, items: groupe.items }));
  const informations = remplis.filter(estInformations).flatMap((groupe) => groupe.items);
  const enTete = [...seuls, ...informations.filter((item) => !estReference(item))];
  return {
    groupes: [...(enTete.length > 0 ? [{ titre: null, items: enTete }] : []), ...autres],
    references: informations.filter(estReference),
  };
}
