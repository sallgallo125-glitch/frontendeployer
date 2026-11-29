// Comptes de test Orange Money du bac à sable Sonatel (marchand + client).
// Lit OM_CLIENT_ID et OM_CLIENT_SECRET dans le .env ; n'affiche jamais le jeton.
// Usage : npm run om:comptes-test (lit le .env)
const BASE = "https://api.sandbox.orange-sonatel.com";
const { OM_CLIENT_ID, OM_CLIENT_SECRET } = process.env;
if (!OM_CLIENT_ID || !OM_CLIENT_SECRET) {
  console.error("OM_CLIENT_ID ou OM_CLIENT_SECRET absent du .env");
  process.exit(1);
}

const reponseJeton = await fetch(`${BASE}/oauth/v1/token`, {
  method: "POST",
  headers: { "Content-Type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams({
    client_id: OM_CLIENT_ID,
    client_secret: OM_CLIENT_SECRET,
    grant_type: "client_credentials",
  }),
});
const jeton = await reponseJeton.json();
if (!reponseJeton.ok) {
  console.error("Jeton refusé :", reponseJeton.status, jeton.error, jeton.error_description);
  process.exit(1);
}
console.log("Jeton OAuth obtenu (valable", jeton.expires_in, "s).");

const reponse = await fetch(
  `${BASE}/api/assignments/v1/partner/sim-cards?nbCustomers=1&nbMerchants=1&nbRetailers=0`,
  { headers: { Accept: "application/json", Authorization: `Bearer ${jeton.access_token}` } },
);
console.log("Comptes de test :", reponse.status);
console.log(JSON.stringify(await reponse.json().catch(() => null), null, 2));
