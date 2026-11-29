import type { AccountAddress } from "@/types/account";

/** Fixtures du domaine customer (profil, adresses, avis, favoris, SAV). */

export interface CustomerProfileFixture {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
}

/** Même forme que le carnet d'adresses du BFF (src/types/account.ts). */
export type CustomerAddressFixture = AccountAddress;

export interface CustomerReviewFixture {
  id: string;
  productId: string;
  productName: string;
  productSlug: string;
  rating: number;
  comment: string;
  status: "PUBLISHED" | "PENDING";
  createdAt: string;
}

export interface FavoriteFixture {
  productId: string;
  slug: string;
  name: string;
  salePriceXof: number;
  imageUrl: string;
}

export interface SupportTicketFixture {
  id: string;
  reference: string;
  subject: string;
  productName: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";
  createdAt: string;
  updatedAt: string;
}

export const customerProfileFixture: CustomerProfileFixture = {
  id: "c1f0a6d2-3c2b-4b9f-9c11-2f6a1d0e7a01",
  firstName: "Awa",
  lastName: "Diop",
  email: "awa.diop@example.com",
  phone: "+221 77 123 45 67",
};

export const customerAddressesFixture: CustomerAddressFixture[] = [
  {
    id: "a1d0b6c4-5e21-4f03-9a77-0b3c6d1e9f10",
    label: "Domicile",
    recipient: "Awa Diop",
    phone: "+221 77 123 45 67",
    region: "DAKAR",
    deliveryZone: { code: "fann-point-e", name: "Fann – Point E" },
    city: "Dakar",
    district: "Point E",
    street: "Rue 12 x Corniche",
    instructions: null,
    isDefault: true,
  },
  {
    id: "a2d0b6c4-5e21-4f03-9a77-0b3c6d1e9f11",
    label: "Bureau",
    recipient: "Awa Diop",
    phone: "+221 77 123 45 67",
    region: "DAKAR",
    deliveryZone: { code: "dakar-plateau", name: "Dakar Plateau" },
    city: "Dakar",
    district: "Plateau",
    street: "Immeuble Kébé, Avenue Bourguiba",
    instructions: "3e étage",
    isDefault: false,
  },
];

export const customerReviewsFixture: CustomerReviewFixture[] = [
  {
    id: "r-0001",
    productId: "p-hp-pavilion-15",
    productName: "HP Pavilion 15",
    productSlug: "hp-pavilion-15",
    rating: 5,
    comment: "Machine rapide, livrée le lendemain à Dakar. Très bon suivi.",
    status: "PUBLISHED",
    createdAt: "2026-07-18T09:12:00Z",
  },
  {
    id: "r-0002",
    productId: "p-starlink-kit",
    productName: "Kit Starlink Standard",
    productSlug: "kit-starlink-standard",
    rating: 4,
    comment: "Installation impeccable, débit conforme aux annonces.",
    status: "PENDING",
    createdAt: "2026-08-30T16:40:00Z",
  },
];

export const favoritesFixture: FavoriteFixture[] = [
  {
    productId: "p-hp-pavilion-15",
    slug: "hp-pavilion-15",
    name: "HP Pavilion 15 — i5 / 16 Go / 512 Go",
    salePriceXof: 549000,
    imageUrl: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=400",
  },
  {
    productId: "p-iphone-15",
    slug: "apple-iphone-15-128go",
    name: "Apple iPhone 15 — 128 Go",
    salePriceXof: 615000,
    imageUrl: "https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=400",
  },
];

export const supportTicketsFixture: SupportTicketFixture[] = [
  {
    id: "t-0001",
    reference: "SAV-2026-000045",
    subject: "Batterie qui ne tient plus la charge",
    productName: "HP Pavilion 15",
    status: "IN_PROGRESS",
    createdAt: "2026-08-21T10:05:00Z",
    updatedAt: "2026-09-02T14:20:00Z",
  },
  {
    id: "t-0002",
    reference: "SAV-2026-000012",
    subject: "Remplacement chargeur sous garantie",
    productName: "Lenovo IdeaPad 3",
    status: "RESOLVED",
    createdAt: "2026-05-03T08:30:00Z",
    updatedAt: "2026-05-11T11:00:00Z",
  },
];
