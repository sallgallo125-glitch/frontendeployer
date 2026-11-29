import { describe, expect, it } from "vitest";
import { clientDepuisCompte } from "./client";

describe("clientDepuisCompte", () => {
  it("reprend le client connecté", () => {
    expect(clientDepuisCompte({ firstName: "Awa", lastName: "Diop", phone: "+221 77 123 45 67" })).toEqual({
      nom: "Awa Diop",
      prenom: "Awa",
      telephone: "+221 77 123 45 67",
      initiales: "AD",
    });
  });

  it("reste lisible sans nom de famille ni téléphone", () => {
    expect(clientDepuisCompte({ firstName: "Awa", lastName: "", phone: "" })).toEqual({
      nom: "Awa",
      prenom: "Awa",
      telephone: "",
      initiales: "A",
    });
  });

  it("n'invente rien sans compte", () => {
    expect(clientDepuisCompte(null)).toEqual({ nom: "", prenom: "", telephone: "", initiales: "" });
  });
});
