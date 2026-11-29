import { describe, expect, it, vi } from "vitest";

import { ErreurApi } from "../../common/errors/erreur-api";
import type { ReponseErp, RequeteErp } from "../../core/erp/client-erp";
import type { SessionsClient } from "../../core/session/sessions-client";
import { creerServiceAdresses } from "./adresses.service";
import type { AdresseClientErp } from "./convertir-adresses";
import { schemaAjoutAdresse, schemaModificationAdresse } from "./comptes.dto";

const ADRESSE: AdresseClientErp = {
  id: "adr-1",
  libelle: "Maison",
  destinataire: "Awa Diop",
  telephone: "+221770000001",
  region: "DAKAR",
  zoneLivraison: { code: "DKR-PLATEAU", libelle: "Plateau" },
  ville: "Dakar",
  commune: "Plateau",
  adresse: "12 rue Carnot",
  indications: null,
  parDefaut: true,
};

function reponse<T>(data: T): ReponseErp<T> {
  return {
    statut: 200,
    data,
    meta: null,
    requestId: "r",
    versionContrat: "1.3.0",
    rejeuIdempotent: false,
  };
}

function preparer(repondre: (requete: Omit<RequeteErp, "jetonClient">) => unknown) {
  const appeler = vi.fn(async (_idSession: string, requete: Omit<RequeteErp, "jetonClient">) =>
    reponse(repondre(requete)),
  );
  const sessions = { appeler } as unknown as SessionsClient;
  return { appeler, service: creerServiceAdresses({ sessions }) };
}

describe("carnet d'adresses", () => {
  it("liste les adresses au format du front", async () => {
    const { service } = preparer(() => [ADRESSE]);
    expect(await service.lister("s", "r")).toEqual([
      {
        id: "adr-1",
        label: "Maison",
        recipient: "Awa Diop",
        phone: "+221770000001",
        region: "DAKAR",
        deliveryZone: { code: "DKR-PLATEAU", name: "Plateau" },
        city: "Dakar",
        district: "Plateau",
        street: "12 rue Carnot",
        instructions: null,
        isDefault: true,
      },
    ]);
  });

  it("ajout : convertit vers les champs ERP sans envoyer les champs vides", async () => {
    const { appeler, service } = preparer(() => ADRESSE);
    const demande = schemaAjoutAdresse.parse({
      region: "DAKAR",
      deliveryZoneCode: "",
      city: "Dakar",
      district: "Plateau",
      street: "12 rue Carnot",
      label: " ",
      isDefault: true,
    });
    await service.ajouter("s", demande, "r");
    expect(appeler).toHaveBeenCalledWith("s", {
      methode: "POST",
      chemin: "/clients/moi/adresses",
      corps: {
        region: "DAKAR",
        zoneLivraisonCode: null,
        ville: "Dakar",
        commune: "Plateau",
        adresse: "12 rue Carnot",
        parDefaut: true,
      },
      requestId: "r",
    });
  });

  it("modification partielle : seule la zone retirée part à l'ERP", async () => {
    const { appeler, service } = preparer(() => ({ ...ADRESSE, zoneLivraison: null }));
    const demande = schemaModificationAdresse.parse({ deliveryZoneCode: null });
    const adresse = await service.modifier("s", "adr-1", demande, "r");
    expect(appeler.mock.calls[0]?.[1]).toMatchObject({
      methode: "PATCH",
      chemin: "/clients/moi/adresses/adr-1",
      corps: { zoneLivraisonCode: null },
    });
    expect(adresse.deliveryZone).toBeNull();
  });

  it("modification : un libellé ou des indications vides sont transmis comme null", async () => {
    const { appeler, service } = preparer(() => ADRESSE);
    const demande = schemaModificationAdresse.parse({ label: "  ", instructions: "   " });
    expect(demande).toEqual({ label: null, instructions: null });
    await service.modifier("s", "adr-1", demande, "r");
    expect(appeler.mock.calls[0]?.[1]).toMatchObject({
      methode: "PATCH",
      corps: { libelle: null, indications: null },
    });
  });

  it("modification : accepte explicitement null pour effacer le libellé et les indications", () => {
    expect(schemaModificationAdresse.parse({ label: null, instructions: null })).toEqual({
      label: null,
      instructions: null,
    });
  });

  it("relaie les refus de l'ERP avec les champs du front", async () => {
    const { service } = preparer(() => {
      throw new ErreurApi(400, "VALIDATION_INVALIDE", "Champs invalides", {
        champs: { commune: ["requis"], zoneLivraisonCode: ["inconnue"] },
      });
    });
    await expect(
      service.ajouter("s", { city: "Dakar", district: "", street: "x" }, "r"),
    ).rejects.toMatchObject({
      code: "VALIDATION_INVALIDE",
      details: { champs: { district: ["requis"], deliveryZoneCode: ["inconnue"] } },
    });
  });

  it("validation d'entrée : ville, commune et adresse requises à l'ajout", () => {
    const resultat = schemaAjoutAdresse.safeParse({ region: "DAKAR" });
    expect(resultat.success).toBe(false);
    expect(resultat.error?.issues.map((probleme) => probleme.path.join("."))).toEqual([
      "city",
      "district",
      "street",
    ]);
    expect(
      schemaAjoutAdresse.safeParse({ region: "PARIS", city: "a", district: "b", street: "c" })
        .success,
    ).toBe(false);
  });
});
