/** Fixtures du domaine orders : même forme que le BFF (src/types/order.ts). */
import type { Order } from "@/types/order";

export type OrderFixture = Order;

const adresseAwa = {
  recipient: "Awa Diop",
  phone: "+221 77 123 45 67",
  region: "DAKAR" as const,
  deliveryZone: { code: "fann-point-e", name: "Fann – Point E" },
  city: "Dakar",
  district: "Point E",
  street: "Rue 12 x Corniche",
  instructions: null,
};

function commande(base: {
  id: string;
  reference: string;
  status: Order["status"];
  paymentStatus: Order["paymentStatus"];
  createdAt: string;
  lines: { name: string; quantity: number; unitPriceXof: number }[];
  deliveryFeeXof: number;
  cancellable: boolean;
  history: Order["status"][];
}): Order {
  const lines = base.lines.map((ligne, index) => ({
    productId: `p-${base.id}-${index}`,
    variantId: null,
    sku: `ART-${base.id}-${index}`,
    productName: ligne.name,
    variantLabel: null,
    quantity: ligne.quantity,
    unitPriceXof: ligne.unitPriceXof,
    lineTotalXof: ligne.quantity * ligne.unitPriceXof,
  }));
  const subtotalXof = lines.reduce((total, ligne) => total + ligne.lineTotalXof, 0);
  return {
    id: base.id,
    reference: base.reference,
    status: base.status,
    paymentStatus: base.paymentStatus,
    createdAt: base.createdAt,
    updatedAt: base.createdAt,
    totalXof: subtotalXof + base.deliveryFeeXof,
    itemCount: lines.reduce((total, ligne) => total + ligne.quantity, 0),
    deliveryMode: "LIVRAISON_DOMICILE",
    cancellable: base.cancellable,
    paymentMode: "A_LA_LIVRAISON",
    lines,
    subtotalXof,
    deliveryFeeXof: base.deliveryFeeXof,
    deliveryFeeToConfirm: false,
    onlinePaymentAmountXof: null,
    onlinePaymentDeadline: null,
    delivery: {
      mode: "LIVRAISON_DOMICILE",
      feeXof: base.deliveryFeeXof,
      address: adresseAwa,
      store: null,
    },
    note: null,
    history: base.history.map((status) => ({ status, date: base.createdAt, comment: null })),
  };
}

export const ordersFixture: OrderFixture[] = [
  commande({
    id: "o-0003",
    reference: "DEV-LMP-2026-000123",
    status: "EN_ATTENTE_CONFIRMATION",
    paymentStatus: "EN_ATTENTE",
    createdAt: "2026-09-28T09:15:00Z",
    lines: [
      { name: "HP Pavilion 15 — i5 / 16 Go", quantity: 1, unitPriceXof: 549000 },
      { name: "Sacoche 15,6 pouces", quantity: 1, unitPriceXof: 12500 },
    ],
    deliveryFeeXof: 2000,
    cancellable: true,
    history: ["EN_ATTENTE_CONFIRMATION"],
  }),
  commande({
    id: "o-0002",
    reference: "DEV-LMP-2026-000098",
    status: "LIVREE",
    paymentStatus: "PAYEE",
    createdAt: "2026-07-14T13:42:00Z",
    lines: [{ name: "Kit Starlink Standard", quantity: 1, unitPriceXof: 425000 }],
    deliveryFeeXof: 2500,
    cancellable: false,
    history: ["EN_ATTENTE_CONFIRMATION", "CONFIRMEE", "EN_PREPARATION", "EXPEDIEE", "LIVREE"],
  }),
];
