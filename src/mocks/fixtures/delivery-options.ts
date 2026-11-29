import type { DeliveryOptions, DeliveryRegion, RegionCode } from "@/types/delivery";

/**
 * Options de livraison simulées, même forme que GET /api/v1/delivery/options
 * (BFF → ERP). Valeurs d'exemple : en mode ERP, elles viennent de l'ERP.
 */
const region = (
  code: RegionCode,
  name: string,
  feeXof: number | null,
  delais: [number, number],
  extra: Partial<DeliveryRegion> = {},
): DeliveryRegion => ({
  code,
  name,
  isDefault: false,
  feeXof,
  minDays: delais[0],
  maxDays: delais[1],
  hasZones: false,
  ...extra,
});

export const deliveryOptionsFixture: DeliveryOptions = {
  modes: [
    {
      code: "LIVRAISON_DOMICILE",
      name: "Livraison à domicile",
      description: "Livrée par nos livreurs, frais selon la région ou la zone.",
      feeXof: null,
      feeToConfirm: true,
      acceptedPaymentModes: ["A_LA_LIVRAISON", "EN_LIGNE"],
    },
    {
      code: "RETRAIT_BOUTIQUE",
      name: "Retrait en boutique",
      description: "Gratuit, dans l'une de nos boutiques.",
      feeXof: 0,
      feeToConfirm: false,
      acceptedPaymentModes: ["EN_BOUTIQUE", "EN_LIGNE"],
    },
  ],
  regions: [
    region("DAKAR", "Dakar", 2500, [0, 1], { isDefault: true, hasZones: true }),
    region("DIOURBEL", "Diourbel", 4000, [2, 3]),
    region("FATICK", "Fatick", 4000, [2, 3]),
    region("KAFFRINE", "Kaffrine", 5000, [2, 4]),
    region("KAOLACK", "Kaolack", 4000, [2, 3]),
    region("KEDOUGOU", "Kédougou", null, [3, 5]),
    region("KOLDA", "Kolda", 6000, [3, 5]),
    region("LOUGA", "Louga", 4500, [2, 3]),
    region("MATAM", "Matam", null, [3, 5]),
    region("SAINT_LOUIS", "Saint-Louis", 4500, [2, 3]),
    region("SEDHIOU", "Sédhiou", 6000, [3, 5]),
    region("TAMBACOUNDA", "Tambacounda", 6000, [3, 5]),
    region("THIES", "Thiès", 3500, [1, 2]),
    region("ZIGUINCHOR", "Ziguinchor", 6000, [3, 5]),
  ],
  zones: [
    { code: "almadies", name: "Almadies", region: "DAKAR", feeXof: 2500, minDays: 0, maxDays: 1 },
    {
      code: "dakar-plateau",
      name: "Dakar Plateau",
      region: "DAKAR",
      feeXof: 1500,
      minDays: 0,
      maxDays: 1,
    },
    {
      code: "fann-point-e",
      name: "Fann – Point E",
      region: "DAKAR",
      feeXof: 2000,
      minDays: 0,
      maxDays: 1,
    },
    { code: "medina", name: "Médina", region: "DAKAR", feeXof: 1500, minDays: 0, maxDays: 1 },
    { code: "pikine", name: "Pikine", region: "DAKAR", feeXof: 3000, minDays: 1, maxDays: 1 },
  ],
  stores: [
    {
      id: "b0000000-0000-4000-8000-000000000001",
      code: "PLATEAU",
      name: "LO Multimédia Plateau",
      address: "Avenue Lamine Guèye",
      city: "Dakar",
      phone: "+221 33 800 00 01",
      openingHours: "Lun–Sam 9h–19h",
      preparationHours: 2,
    },
  ],
};
