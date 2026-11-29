/**
 * « Toute route est protégée par défaut » (REGLES-BACKEND-SITE.md §7) :
 * chaque gestionnaire d'une route `src/routes/api.*.ts` doit passer par
 * `routePublique()` ou `routeClient()`.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const DOSSIER_ROUTES = join(process.cwd(), "src/routes");

const METHODES = ["GET", "POST", "PUT", "PATCH", "DELETE"];

describe("routes API protégées", () => {
  const fichiers = readdirSync(DOSSIER_ROUTES).filter(
    (nom) => nom.startsWith("api."),
  );

  it.each(fichiers)("%s : chaque méthode passe par routePublique() ou routeClient()", (nom) => {
    const source = readFileSync(join(DOSSIER_ROUTES, nom), "utf8");
    const declarees = METHODES.filter((methode) => new RegExp(`\\b${methode}\\s*:`).test(source));
    expect(declarees.length).toBeGreaterThan(0);
    for (const methode of declarees) {
      expect(source, `${nom} ${methode}`).toMatch(
        new RegExp(`\\b${methode}\\s*:\\s*route(Publique|Client)\\(`),
      );
    }
  });
});
