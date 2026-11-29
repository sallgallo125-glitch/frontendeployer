/**
 * Configuration du programme LO+ (cahier des charges §5.1), source unique
 * côté serveur. Le back-office la modifie ; les routes publiques (programme,
 * espace membre, cartes cadeaux) la relisent à chaque requête.
 */

import { loyaltyEngineConfig, loyaltyRules } from "./fixtures/loyalty";

export interface LoPlusConfig {
  valeurPoint: number;
  tranche: number;
  seuilAccessoire: number;
  delaiCreditH: number;
  cumulEvenements: "max" | "produit";
  bonParrain: number;
  bonFilleul: number;
  achatMinParrainage: number;
  bonAvis: number;
  bonPartage: number;
  bonCarteCadeau: number;
  ptsPaiementMin: number;
  ptsPaiementMaxPct: number;
  cadeauMin: number;
  cadeauMax: number;
  cadeauPas: number;
  cadeauMsgMax: number;
  fraisLivraisonCadeau: number;
  cadeauSecurite: boolean;
  cadeauOtpSeuil: number;
  cadeauEssaisMax: number;
  cadeauOtpMin: number;
  gelMaxHeures: number;
  bonValiditeMois: number;
  cadeauValiditeMois: number;
  alerteExpirationJours: number;
  qrValiditeMin: number;
  seuilAjustement: number;
  quatreYeux: boolean;
  numSms: string;
  ussd: string;
}

export type ConfigKey = keyof LoPlusConfig;

export const DEFAULT_CONFIG: LoPlusConfig = {
  valeurPoint: 100,
  tranche: 10000,
  seuilAccessoire: 10000,
  delaiCreditH: 24,
  cumulEvenements: "max",
  bonParrain: 50,
  bonFilleul: 20,
  achatMinParrainage: 100000,
  bonAvis: 3,
  bonPartage: 5,
  bonCarteCadeau: 5,
  ptsPaiementMin: 10,
  ptsPaiementMaxPct: 100,
  cadeauMin: 5000,
  cadeauMax: 1000000,
  cadeauPas: 1000,
  cadeauMsgMax: 200,
  fraisLivraisonCadeau: 2500,
  cadeauSecurite: true,
  cadeauOtpSeuil: 100000,
  cadeauEssaisMax: 3,
  cadeauOtpMin: 5,
  gelMaxHeures: 72,
  bonValiditeMois: 6,
  cadeauValiditeMois: 12,
  alerteExpirationJours: 30,
  qrValiditeMin: 5,
  seuilAjustement: 500,
  quatreYeux: true,
  numSms: "34567",
  ussd: "*144#",
};

export const loPlusConfig: LoPlusConfig = { ...DEFAULT_CONFIG };

/** Répercute la configuration sur les règles lues par les routes publiques. */
export function syncConfig() {
  loyaltyRules.pointValueXof = loPlusConfig.valeurPoint;
  loyaltyRules.trancheXof = loPlusConfig.tranche;
  loyaltyRules.referrerPoints = loPlusConfig.bonParrain;
  loyaltyRules.refereePoints = loPlusConfig.bonFilleul;
  loyaltyRules.referralMinPurchaseXof = loPlusConfig.achatMinParrainage;
  loyaltyRules.creditDelayHours = loPlusConfig.delaiCreditH;
  loyaltyEngineConfig.voucherValidityMonths = loPlusConfig.bonValiditeMois;
  loyaltyEngineConfig.expiryAlertDays = loPlusConfig.alerteExpirationJours;
  loyaltyEngineConfig.qrValidityMinutes = loPlusConfig.qrValiditeMin;
  loyaltyEngineConfig.sharePoints = loPlusConfig.bonPartage;
}

/* ---------- Description des paramètres (écran « Configuration » du prototype) ---------- */

export interface ConfigItemSpec {
  key: ConfigKey;
  label: string;
  help: string;
  type: "int" | "select" | "bool" | "text";
  unit?: string;
  min?: number;
  max?: number;
  options?: [string, string][];
  pattern?: RegExp;
  patternHint?: string;
}

export const CONFIG_GROUPS: { title: string; items: ConfigItemSpec[] }[] = [
  {
    title: "Points et gains",
    items: [
      {
        key: "valeurPoint",
        label: "Valeur d'un point",
        type: "int",
        unit: "F",
        min: 1,
        max: 10000,
        help: "Combien de francs vaut un point. Décision du client : 1 point = 100 F.",
      },
      {
        key: "tranche",
        label: "Tranche de gain",
        type: "int",
        unit: "F TTC",
        min: 1000,
        max: 1000000,
        help: "Un point de base par tranche entière de ce montant. Le reliquat est reporté sur l'achat suivant.",
      },
      {
        key: "seuilAccessoire",
        label: "Seuil accessoire",
        type: "int",
        unit: "F",
        min: 0,
        max: 1000000,
        help: "Un accessoire dont le prix unitaire est inférieur à ce seuil ne rapporte aucun point.",
      },
      {
        key: "delaiCreditH",
        label: "Délai de crédit",
        type: "int",
        unit: "heures",
        min: 0,
        max: 720,
        help: "Les points sont crédités ce nombre d'heures après la livraison complète et le paiement.",
      },
      {
        key: "cumulEvenements",
        label: "Cumul des événements",
        type: "select",
        options: [
          ["max", "Meilleur seul retenu"],
          ["produit", "Produit des multiplicateurs"],
        ],
        help: "Que faire quand plusieurs événements (anniversaire, Journée LO+, première transaction) coïncident.",
      },
    ],
  },
  {
    title: "Bonus en points",
    items: [
      {
        key: "bonParrain",
        label: "Bonus du parrain",
        type: "int",
        unit: "points",
        min: 0,
        max: 10000,
        help: "Crédité quand le filleul fait son premier achat éligible.",
      },
      {
        key: "bonFilleul",
        label: "Bonus du filleul",
        type: "int",
        unit: "points",
        min: 0,
        max: 10000,
        help: "Crédité au filleul lors de son premier achat éligible.",
      },
      {
        key: "achatMinParrainage",
        label: "Premier achat du filleul",
        type: "int",
        unit: "F",
        min: 0,
        max: 10000000,
        help: "Montant minimum du premier achat pour activer le parrainage.",
      },
      {
        key: "bonAvis",
        label: "Avis certifié",
        type: "int",
        unit: "points",
        min: 0,
        max: 10000,
        help: "Un avis rédigé sur un produit réellement acheté.",
      },
      {
        key: "bonPartage",
        label: "Partage sur un réseau",
        type: "int",
        unit: "points",
        min: 0,
        max: 10000,
        help: "Une fois par réseau et par mois.",
      },
      {
        key: "bonCarteCadeau",
        label: "Achat d'une carte cadeau",
        type: "int",
        unit: "points",
        min: 0,
        max: 10000,
        help: "Points fixes offerts à l'acheteur, à la place du gain proportionnel.",
      },
    ],
  },
  {
    title: "Paiement en points",
    items: [
      {
        key: "ptsPaiementMin",
        label: "Minimum de points pour payer",
        type: "int",
        unit: "points",
        min: 1,
        max: 10000,
        help: "Un client ne peut pas payer avec moins de points que ce minimum.",
      },
      {
        key: "ptsPaiementMaxPct",
        label: "Part maximale payable en points",
        type: "int",
        unit: "% de la facture",
        min: 1,
        max: 100,
        help: "100 % autorise à payer toute la facture en points. La part payée en points ne rapporte pas de points.",
      },
    ],
  },
  {
    title: "Cartes cadeaux : vente",
    items: [
      {
        key: "cadeauMin",
        label: "Montant minimum d'une carte numérique",
        type: "int",
        unit: "F",
        min: 1000,
        max: 10000000,
        help: "Plus petite somme qu'on peut offrir en carte numérique (montant libre).",
      },
      {
        key: "cadeauMax",
        label: "Montant maximum d'une carte numérique",
        type: "int",
        unit: "F",
        min: 1000,
        max: 100000000,
        help: "Plus grande somme qu'on peut offrir en carte numérique.",
      },
      {
        key: "cadeauPas",
        label: "Pas du montant libre",
        type: "int",
        unit: "F",
        min: 1,
        max: 1000000,
        help: "Le montant d'une carte numérique est un multiple de ce pas.",
      },
      {
        key: "cadeauMsgMax",
        label: "Longueur du message personnalisé",
        type: "int",
        unit: "caractères",
        min: 20,
        max: 1000,
        help: "Nombre maximum de caractères du message joint à la carte (carte de vœux imprimée).",
      },
      {
        key: "fraisLivraisonCadeau",
        label: "Frais de livraison d'une carte physique",
        type: "int",
        unit: "F",
        min: 0,
        max: 100000,
        help: "Ajoutés au prix quand la carte physique est livrée à domicile. Le retrait en boutique est gratuit.",
      },
    ],
  },
  {
    title: "Cartes cadeaux : sécurité",
    items: [
      {
        key: "cadeauSecurite",
        label: "Contrôle du porteur à chaque utilisation",
        type: "bool",
        help: "Nom, 4 derniers chiffres du téléphone, code SMS, identité de l'acheteur obligatoire. Ne le désactivez pas hors démonstration.",
      },
      {
        key: "cadeauOtpSeuil",
        label: "Code SMS obligatoire à partir de",
        type: "int",
        unit: "F",
        min: 1000,
        max: 100000000,
        help: "À partir de ce montant, un code de confirmation est exigé, même pour l'acheteur.",
      },
      {
        key: "cadeauEssaisMax",
        label: "Échecs avant gel automatique",
        type: "int",
        unit: "essais",
        min: 1,
        max: 10,
        help: "Après ce nombre d'échecs de contrôle de suite, la carte est gelée jusqu'à la décision du responsable.",
      },
      {
        key: "cadeauOtpMin",
        label: "Validité du code de confirmation",
        type: "int",
        unit: "minutes",
        min: 1,
        max: 60,
        help: "Durée pendant laquelle le code reçu par SMS ou WhatsApp reste valable.",
      },
      {
        key: "gelMaxHeures",
        label: "Délai de décision après un gel",
        type: "int",
        unit: "heures",
        min: 1,
        max: 720,
        help: "Un gel temporaire doit être tranché par le responsable dans ce délai.",
      },
    ],
  },
  {
    title: "Validités et alertes",
    items: [
      {
        key: "bonValiditeMois",
        label: "Validité d'un bon d'achat",
        type: "int",
        unit: "mois",
        min: 1,
        max: 60,
        help: "Durée de validité d'un bon obtenu en échange de points.",
      },
      {
        key: "cadeauValiditeMois",
        label: "Validité d'une carte cadeau",
        type: "int",
        unit: "mois",
        min: 1,
        max: 60,
        help: "Comptée à partir de l'activation de la carte.",
      },
      {
        key: "alerteExpirationJours",
        label: "Alerte d'expiration des points",
        type: "int",
        unit: "jours",
        min: 1,
        max: 365,
        help: "Le client est prévenu ce nombre de jours avant l'expiration.",
      },
      {
        key: "qrValiditeMin",
        label: "Validité du QR Code",
        type: "int",
        unit: "minutes",
        min: 1,
        max: 60,
        help: "Durée pendant laquelle un QR Code affiché dans l'application est accepté en caisse.",
      },
    ],
  },
  {
    title: "Contrôle des ajustements",
    items: [
      {
        key: "seuilAjustement",
        label: "Seuil d'ajustement",
        type: "int",
        unit: "points",
        min: 1,
        max: 100000,
        help: "Au-delà de ce nombre de points, un ajustement manuel demande un second valideur.",
      },
      {
        key: "quatreYeux",
        label: "Principe des quatre yeux",
        type: "bool",
        help: "Le demandeur d'un ajustement ne peut pas le valider lui-même.",
      },
    ],
  },
  {
    title: "Canaux du client",
    items: [
      {
        key: "numSms",
        label: "Numéro court SMS",
        type: "text",
        pattern: /^\d{3,6}$/,
        patternHint: "3 à 6 chiffres",
        help: "Numéro auquel le client envoie ses SMS.",
      },
      {
        key: "ussd",
        label: "Code USSD",
        type: "text",
        pattern: /^\*\d{2,4}(\*\d{1,4})*#$/,
        patternHint: "forme *144#",
        help: "Code composé par le client pour ouvrir le menu.",
      },
    ],
  },
];

export const CONFIG_ITEMS = CONFIG_GROUPS.flatMap((group) => group.items);

/** Paramètres sensibles : leur changement est journalisé en avertissement. */
export const SENSITIVE_KEYS: ConfigKey[] = [
  "valeurPoint",
  "tranche",
  "cadeauSecurite",
  "quatreYeux",
  "seuilAjustement",
  "cadeauOtpSeuil",
  "cadeauEssaisMax",
  "cadeauMax",
];

export function formatConfigValue(spec: ConfigItemSpec, value: unknown): string {
  if (spec.type === "select")
    return spec.options?.find((o) => o[0] === value)?.[1] ?? String(value);
  if (spec.type === "bool") return value ? "Oui" : "Non";
  if (spec.type === "text") return String(value);
  return `${Number(value).toLocaleString("fr-FR")} ${spec.unit ?? ""}`.trim();
}

export interface ConfigChange {
  key: ConfigKey;
  label: string;
  before: string;
  after: string;
}

/**
 * Valide un lot de nouvelles valeurs. Retourne les erreurs par clé, les
 * changements réels et les avertissements du prototype (cnfRead).
 */
export function validateConfig(input: Record<string, unknown>) {
  const errors: Record<string, string> = {};
  const next: Partial<LoPlusConfig> = {};
  for (const spec of CONFIG_ITEMS) {
    if (!(spec.key in input)) continue;
    const raw = input[spec.key];
    if (spec.type === "bool") {
      (next as Record<string, unknown>)[spec.key] = raw === true || raw === "1" || raw === "true";
    } else if (spec.type === "select") {
      const value = String(raw);
      if (!spec.options?.some((o) => o[0] === value))
        errors[spec.key] = `${spec.label} : valeur inconnue.`;
      else (next as Record<string, unknown>)[spec.key] = value;
    } else if (spec.type === "text") {
      const value = String(raw ?? "").trim();
      if (spec.pattern && !spec.pattern.test(value))
        errors[spec.key] = `${spec.label} : format invalide (${spec.patternHint}).`;
      else (next as Record<string, unknown>)[spec.key] = value;
    } else {
      const text = String(raw ?? "")
        .replace(/\s/g, "")
        .replace(",", ".");
      const value = Number(text);
      if (text === "" || !Number.isFinite(value) || !Number.isInteger(value))
        errors[spec.key] = `${spec.label} : entrez un nombre entier.`;
      else if (value < (spec.min ?? -Infinity) || value > (spec.max ?? Infinity))
        errors[spec.key] =
          `${spec.label} : la valeur doit être comprise entre ${(spec.min ?? 0).toLocaleString("fr-FR")} et ${(spec.max ?? 0).toLocaleString("fr-FR")} ${spec.unit ?? ""}.`.trim();
      else (next as Record<string, unknown>)[spec.key] = value;
    }
  }

  const merged: LoPlusConfig = { ...loPlusConfig, ...next };
  if (Object.keys(errors).length === 0) {
    if (merged.cadeauMin >= merged.cadeauMax) {
      errors["cadeauMin"] =
        "Carte cadeau : le montant minimum doit être inférieur au montant maximum.";
    } else if (merged.cadeauMin % merged.cadeauPas !== 0) {
      errors["cadeauMin"] =
        `Carte cadeau : le montant minimum doit être un multiple du pas (${merged.cadeauPas.toLocaleString("fr-FR")} F).`;
    } else if (merged.cadeauMax % merged.cadeauPas !== 0) {
      errors["cadeauMax"] =
        `Carte cadeau : le montant maximum doit être un multiple du pas (${merged.cadeauPas.toLocaleString("fr-FR")} F).`;
    }
  }

  const changes: ConfigChange[] = [];
  const warnings: string[] = [];
  if (Object.keys(errors).length === 0) {
    for (const spec of CONFIG_ITEMS) {
      if (!(spec.key in next)) continue;
      const before = loPlusConfig[spec.key];
      const after = merged[spec.key];
      if (before !== after)
        changes.push({
          key: spec.key,
          label: spec.label,
          before: formatConfigValue(spec, before),
          after: formatConfigValue(spec, after),
        });
    }
    const changed = (key: ConfigKey) => changes.some((c) => c.key === key);
    if (changed("quatreYeux") && !merged.quatreYeux)
      warnings.push(
        "Sans quatre yeux, une seule personne peut créditer ou retirer des points : risque de fraude interne.",
      );
    if (merged.qrValiditeMin > 15)
      warnings.push(
        "Un QR Code valable plus de 15 minutes facilite l'usage frauduleux d'une capture d'écran (le cahier prévoit 5 minutes).",
      );
    if (changed("cadeauOtpSeuil") && merged.cadeauOtpSeuil > 500000)
      warnings.push(
        "Un seuil de code SMS supérieur à 500 000 F laisse passer de gros montants sans confirmation.",
      );
    if (changed("cadeauEssaisMax") && merged.cadeauEssaisMax > 5)
      warnings.push(
        "Plus de 5 essais avant gel laisse le temps de deviner l'identité du titulaire.",
      );
    if (changed("cadeauMax") && merged.cadeauMax > loPlusConfig.cadeauMax)
      warnings.push("Un plafond plus haut augmente le montant en jeu en cas de fraude.");
    if (changed("ptsPaiementMaxPct") && merged.ptsPaiementMaxPct > loPlusConfig.ptsPaiementMaxPct)
      warnings.push(
        "Autoriser plus de points en paiement augmente le passif consommé en une seule vente.",
      );
    if (merged.bonParrain > 0 && merged.bonFilleul > merged.bonParrain)
      warnings.push("Le bonus du filleul dépasse celui du parrain : vérifiez que c'est voulu.");
  }

  return {
    errors,
    changes,
    warnings,
    next: merged,
    securityOff: changes.some((c) => c.key === "cadeauSecurite") && !merged.cadeauSecurite,
  };
}

/** Réinitialisation (tests) : valeurs par défaut du cahier. */
export function resetConfig() {
  Object.assign(loPlusConfig, DEFAULT_CONFIG);
  syncConfig();
}
