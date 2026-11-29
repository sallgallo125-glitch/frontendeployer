interface PriceDisplayProps {
  salePriceXof: number;
  compareAtPriceXof?: number;
  className?: string;
}

export function PriceDisplay({
  salePriceXof,
  compareAtPriceXof,
  className = "",
}: PriceDisplayProps) {
  const hasDiscount = compareAtPriceXof && compareAtPriceXof > salePriceXof;
  const discountPercent = hasDiscount
    ? Math.round(((compareAtPriceXof - salePriceXof) / compareAtPriceXof) * 100)
    : 0;

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("fr-FR").format(price);
  };

  return (
    <div className={`price-display ${className}`}>
      {hasDiscount && (
        <span className="price-compare">
          {formatPrice(compareAtPriceXof)} FCFA
        </span>
      )}
      <span className="price-sale">{formatPrice(salePriceXof)} FCFA</span>
      {hasDiscount && (
        <span className="price-badge">-{discountPercent}%</span>
      )}
    </div>
  );
}
