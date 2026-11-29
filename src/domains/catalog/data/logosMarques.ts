/**
 * Logos de marque présents dans `public/logos/marques/`, par slug de marque.
 * Le contrat ERP ne transmet pas de logo : une marque absente de la liste affiche son nom.
 */
const FICHIERS: Record<string, string> = {
  apc: "apc.svg",
  belkin: "belkin.svg",
  bose: "bose.svg",
  brother: "brother.svg",
  canon: "canon.svg",
  cisco: "cisco.svg",
  crucial: "crucial.png",
  dji: "dji.svg",
  epson: "epson.svg",
  hikvision: "hikvision.svg",
  hisense: "hisense.svg",
  ingelec: "ingelec.png",
  insta360: "insta360.svg",
  jabra: "jabra.svg",
  jbl: "jbl.svg",
  legrand: "legrand.svg",
  logitech: "logitech.svg",
  mikrotik: "mikrotik.svg",
  nexans: "nexans.svg",
  qnap: "qnap.svg",
  sony: "sony.svg",
  synology: "synology.svg",
  tecno: "tecno.svg",
  "tp-link": "tplink.svg",
  ubiquiti: "ubiquiti.svg",
  xiaomi: "xiaomi.svg",
};

export function logoMarque(slug: string): string | undefined {
  const fichier = FICHIERS[slug];
  return fichier ? `/logos/marques/${fichier}` : undefined;
}
