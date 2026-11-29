import { createHmac } from "node:crypto";

import { describe, expect, it } from "vitest";

import { FORMAT_WAVE, signatureValide, signer, TOLERANCE_SIGNATURE_SECONDES } from "./signature";

const SECRET = "secret-de-test-de-trente-deux-caracteres";
const CORPS = '{"type":"checkout.completed"}';

describe("signature HMAC des webhooks", () => {
  it("accepte une signature correcte et récente", async () => {
    const t = 1_800_000_000;
    expect(await signatureValide(SECRET, CORPS, await signer(SECRET, CORPS, t), t + 10)).toBe(true);
  });

  it("refuse un corps modifié, un autre secret, une signature absente ou mal formée", async () => {
    const t = 1_800_000_000;
    const entete = await signer(SECRET, CORPS, t);
    expect(await signatureValide(SECRET, CORPS.replace("completed", "failed"), entete, t)).toBe(
      false,
    );
    expect(await signatureValide("un-autre-secret-de-trente-deux-car", CORPS, entete, t)).toBe(
      false,
    );
    expect(await signatureValide(SECRET, CORPS, null, t)).toBe(false);
    expect(await signatureValide(SECRET, CORPS, "n'importe quoi", t)).toBe(false);
  });

  it("refuse une signature trop ancienne (rejeu d'un vieux message)", async () => {
    const t = 1_800_000_000;
    const entete = await signer(SECRET, CORPS, t);
    expect(await signatureValide(SECRET, CORPS, entete, t + TOLERANCE_SIGNATURE_SECONDES + 1)).toBe(
      false,
    );
  });

  it("format Wave : HMAC de `t` + corps sans séparateur, plusieurs v1 acceptés", async () => {
    const t = 1_800_000_000;
    // Calcul de l'exemple Node de la documentation Wave (docs.wave.com/webhook).
    const attendue = createHmac("sha256", SECRET).update(`${t}${CORPS}`).digest("hex");
    const entete = `t=${t},v1=${"0".repeat(64)},v1=${attendue}`;
    expect(await signatureValide(SECRET, CORPS, entete, t, FORMAT_WAVE)).toBe(true);
    expect(await signer(SECRET, CORPS, t, FORMAT_WAVE)).toBe(`t=${t},v1=${attendue}`);
    // Le format par défaut (`t.corps`) ne doit pas l'accepter.
    expect(await signatureValide(SECRET, CORPS, entete, t)).toBe(false);
  });
});
