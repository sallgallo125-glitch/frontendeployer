// Copie le catalogue de l'ERP dans src/server/erp/instantane-catalogue.json.
// Usage, ERP démarré : ERP_API_URL=http://localhost:3000 ERP_CLE_CANAL=... node scripts/instantane-catalogue.mjs
import { writeFileSync } from "node:fs";

const base = `${process.env.ERP_API_URL}/api/v1/ecommerce`;
const lire = async (chemin) => {
  const reponse = await fetch(base + chemin, { headers: { "X-Cle-Canal": process.env.ERP_CLE_CANAL ?? "" } });
  if (!reponse.ok) throw new Error(`${chemin} : ${reponse.status}`);
  return reponse.json();
};

const produits = [];
for (let page = 1; ; page++) {
  const { data, meta } = await lire(`/catalogue/produits?limit=100&page=${page}`);
  produits.push(...data);
  if (page >= (meta?.totalPages ?? 1)) break;
}
const details = {};
for (const { slug } of produits) details[slug] = (await lire(`/catalogue/produits/${encodeURIComponent(slug)}`)).data;

const copie = {
  configuration: (await lire("/configuration")).data,
  categories: (await lire("/catalogue/categories")).data,
  marques: (await lire("/catalogue/marques")).data,
  produits,
  details,
};
writeFileSync("src/server/erp/instantane-catalogue.json", JSON.stringify(copie));
console.log(`${produits.length} produits copiés`);
