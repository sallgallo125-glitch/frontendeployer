import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FicheEssentielle } from "./CaracteristiquesCles";

const lignes = [
  { label: "Puce", value: "A17 Pro" },
  { label: "Capacité", value: "256 Go" },
];

describe("FicheEssentielle", () => {
  it("affiche chaque caractéristique en texte, sans icône", () => {
    const html = renderToStaticMarkup(<FicheEssentielle items={lignes} onVoirTout={() => {}} />);
    expect(html).toContain("L&#x27;essentiel");
    expect(html).toContain("<dt>Puce</dt><dd>A17 Pro</dd>");
    expect(html).toContain("<dt>Capacité</dt><dd>256 Go</dd>");
    expect(html).not.toContain("<svg");
  });

  it("propose d'aller à la fiche technique complète", () => {
    const html = renderToStaticMarkup(<FicheEssentielle items={lignes} onVoirTout={() => {}} />);
    expect(html).toContain("Toute la fiche technique");
  });
});
