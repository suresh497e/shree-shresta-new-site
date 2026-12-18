// Ports of Kc (PriceTag) and qc (DiscountBadge).
export function PriceTag({
  price,
  originalPrice,
  className = "",
  style,
}: {
  price: number;
  originalPrice?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  const discounted = Number(originalPrice) > Number(price);
  return (
    <span className={`price-tag ${className}`} style={style}>
      {discounted && (
        <s className="price-tag-original">
          <span className="visually-hidden">Original price </span>₹{originalPrice}
        </s>
      )}
      <span className="price-tag-current">
        {discounted && <span className="visually-hidden">, now </span>}₹{price}
      </span>
    </span>
  );
}

export function DiscountBadge({ discount }: { discount: number }) {
  return discount > 0 ? <span className="discount-badge">{discount}% OFF</span> : null;
}
