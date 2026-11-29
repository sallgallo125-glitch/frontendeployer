import { Money } from "@phosphor-icons/react";

const PAYMENT_LOGOS = {
  wave: "/wave.png",
  orange: "/orange-money.png",
  free: "/free-money.png",
  visa: "https://cdn.simpleicons.org/visa/1a1f71",
} as const;

type PaymentBrandName = keyof typeof PAYMENT_LOGOS;

export function PaymentBrand({ name }: { name: PaymentBrandName | "cash" }) {
  if (name === "cash") {
    return <Money size={16} weight="regular" aria-hidden="true" />;
  }

  return <img src={PAYMENT_LOGOS[name]} alt="" aria-hidden="true" />;
}
