import { describe, expect, it } from "vitest";

import { code128Bars, code128Values } from "./code128";
import { encodeQr, isDark } from "./qr";

describe("QR Code", () => {
  it("choisit la plus petite version qui contient le texte", () => {
    expect(encodeQr("HELLO").size).toBe(21); // version 1
    expect(encodeQr(`LOPLUS1.${"x".repeat(40)}`).version).toBe(4); // 48 octets
  });

  it("dessine les trois motifs de repérage", () => {
    const qr = encodeQr("LO+");
    const n = qr.size;
    for (const [x, y] of [
      [0, 0],
      [n - 7, 0],
      [0, n - 7],
    ] as const) {
      // Bord noir, anneau blanc, centre noir.
      expect(isDark(qr, x, y)).toBe(true);
      expect(isDark(qr, x + 1, y + 1)).toBe(false);
      expect(isDark(qr, x + 3, y + 3)).toBe(true);
    }
  });

  it("refuse un texte trop long pour la version 20", () => {
    expect(() => encodeQr("x".repeat(900))).toThrow();
  });
});

describe("Code 128", () => {
  it("calcule la clé de contrôle modulo 103", () => {
    // 104 + 48×1 + 42×2 + 42×3 + 17×4 + 18×5 + 19×6 + 35×7 = 879 ; 879 mod 103 = 55.
    const values = code128Values("PJJ123C");
    expect(values[0]).toBe(104);
    expect(values.at(-2)).toBe(55);
    expect(values.at(-1)).toBe(106);
  });

  it("produit 11 modules par caractère et 13 pour l'arrêt", () => {
    const { width } = code128Bars("BON-AB12-CD34", 0);
    // départ + 13 caractères + clé = 15 symboles de 11 modules, arrêt de 13.
    expect(width).toBe(15 * 11 + 13);
  });

  it("refuse un caractère hors du jeu B", () => {
    expect(() => code128Values("é")).toThrow();
  });
});
