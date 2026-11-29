import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CarteCodeNumerique } from "./CarteCodeNumerique";
import { type CodeNumeriqueClient, guideActivation, informationsCode } from "./code-numerique";
import { CODES_NUMERIQUES_FICTIFS } from "./code-numerique.fictif";

const [windows, office, kaspersky, psn, apple] = CODES_NUMERIQUES_FICTIFS as [
  CodeNumeriqueClient,
  CodeNumeriqueClient,
  CodeNumeriqueClient,
  CodeNumeriqueClient,
  CodeNumeriqueClient,
];
const reveler = async () => ({
  code: "SECRET-CODE",
  instructionsActivation: null,
  urlActivation: null,
  urlTelechargement: null,
  expireLe: null,
});

describe("CarteCodeNumerique", () => {
  it("n'affiche que le code masqué avant la révélation", () => {
    const html = renderToStaticMarkup(<CarteCodeNumerique code={psn} onReveler={reveler} />);
    expect(html).toContain("XXXX-XXXX-QW2L");
    expect(html).toContain("Afficher le code");
    expect(html).not.toContain("SECRET-CODE");
  });

  it("annonce le code à venir tant qu'il n'est pas attribué (EN_ATTENTE)", () => {
    const html = renderToStaticMarkup(<CarteCodeNumerique code={apple} onReveler={reveler} />);
    expect(html).toContain("Votre code arrive");
    expect(html).not.toContain("Afficher le code");
  });

  it("intitule la zone « Votre clé de produit » pour une licence en billet", () => {
    const html = renderToStaticMarkup(
      <CarteCodeNumerique code={windows} disposition="billet" onReveler={reveler} />,
    );
    expect(html).toContain("Votre clé de produit");
    expect(html).toContain("ccn--billet");
    expect(html).toContain("software-download/windows11");
  });

  it("parle de « code d'activation » pour Kaspersky (méthode CODE)", () => {
    const html = renderToStaticMarkup(
      <CarteCodeNumerique code={kaspersky} disposition="billet" onReveler={reveler} />,
    );
    expect(html).toContain("Votre code d&#x27;activation");
    expect(html).not.toContain("clé de produit");
  });

  it("affiche la valeur faciale et la région d'une carte cadeau", () => {
    const html = renderToStaticMarkup(<CarteCodeNumerique code={psn} onReveler={reveler} />);
    expect(html).toMatch(/20\s€/);
    expect(html).toContain("France");
  });

  it("affiche la date de fin d'un abonnement", () => {
    const html = renderToStaticMarkup(<CarteCodeNumerique code={kaspersky} onReveler={reveler} />);
    expect(html).toContain("Valable jusqu&#x27;au 21/10/2027");
  });

  it("annonce le remboursement quand le code n'a pas pu être fourni (ECHEC, § 12.3)", () => {
    const html = renderToStaticMarkup(
      <CarteCodeNumerique code={{ ...psn, statut: "ECHEC", codeMasque: null }} onReveler={reveler} />,
    );
    expect(html).toContain("Nous n&#x27;avons pas pu vous fournir ce code");
    expect(html).not.toContain("Afficher le code");
  });
});

describe("informationsCode", () => {
  it("donne type, appareils et durée pour une licence", () => {
    expect(informationsCode(windows)).toEqual([
      ["Type", "Retail (transférable)"],
      ["Appareils", "1 appareil"],
      ["Durée", "Perpétuelle"],
      ["Version", "64 bits · Multilingue"],
    ]);
    expect(informationsCode(kaspersky)).toEqual([
      ["Type", "Abonnement"],
      ["Appareils", "11 appareils"],
      ["Durée", "1 an"],
    ]);
  });

  it("donne valeur et région pour une carte cadeau", () => {
    expect(informationsCode(apple)).toEqual([
      ["Valeur", expect.stringMatching(/^25\s€$/)],
      ["Région", "France"],
    ]);
  });
});

describe("guideActivation", () => {
  it("adapte les étapes au produit", () => {
    expect(guideActivation(windows)[1]).toContain("Modifier la clé de produit");
    expect(guideActivation(office)[0]).toContain("office.com/setup");
    expect(guideActivation(kaspersky)[0]).toContain("my.kaspersky.com");
    expect(guideActivation(psn)[0]).toContain("PlayStation Store");
    expect(guideActivation(apple)[0]).toContain("App Store");
    expect(guideActivation({ ...apple, produit: { ...apple.produit, designation: "Carte Google Play 10 €", marque: "Google" } })[0]).toContain(
      "Google Play",
    );
  });
});
