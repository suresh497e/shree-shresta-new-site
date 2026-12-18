// Ports of hl (DeliverySlabs) and gl (DeliveryQuote rows).
import type { QuoteState } from "@/context/storefront-context";
import { formatINR } from "@/lib/catalog";
import {
  DELIVERY_SLABS,
  deliveryChargeLabel,
  MAX_DELIVERY_KM,
  orderTotalLabel,
  type DeliveryCharge,
  type DeliverySlab,
} from "@/lib/delivery";

function slabCharges(slab: DeliverySlab): string {
  const rate = (c: DeliveryCharge) => (c.perKm ? `${formatINR(c.perKm)}/km` : formatINR(c.flat ?? 0));
  if (slab.charges.length === 1) return rate(slab.charges[0]);
  return slab.charges
    .map((c, i) => {
      const range =
        i === 0 ? `below ${formatINR(c.below)}` : `${formatINR(slab.charges[i - 1].below)}–${formatINR(c.below - 1)}`;
      return `${rate(c)} (${range})`;
    })
    .join(", ");
}

export function DeliverySlabs() {
  return (
    <details className="delivery-slabs">
      <summary>🚚 Home delivery charges &amp; free delivery offers</summary>
      <table>
        <thead>
          <tr>
            <th>Distance</th>
            <th>FREE delivery on</th>
            <th>Below that</th>
          </tr>
        </thead>
        <tbody>
          {DELIVERY_SLABS.map((slab, i) => (
            <tr key={slab.maxDistanceKm}>
              <td>
                {i === 0 ? `Within ${slab.maxDistanceKm} km` : `${DELIVERY_SLABS[i - 1].maxDistanceKm}–${slab.maxDistanceKm} km`}
              </td>
              <td>{formatINR(slab.freeDeliveryMinimum)}+</td>
              <td>{slabCharges(slab)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>Beyond {MAX_DELIVERY_KM} km: our team will contact you with the delivery charges.</p>
    </details>
  );
}

function chargeText(q: QuoteState): string {
  if (q.loading) return "Calculating…";
  if (q.deliveryStatus === "pending") return "Set your pin above";
  if (q.deliveryStatus === "paid" && q.ratePerKm)
    return `₹${q.deliveryCharge} (${q.billableDistanceKm} km × ₹${q.ratePerKm})`;
  return deliveryChargeLabel(q);
}

interface QuoteProps {
  cartTotal: number;
  cartSavings: number;
  quote: QuoteState;
}

export function DeliveryQuoteRows({ cartTotal, cartSavings, quote }: QuoteProps) {
  const toFree = quote.deliveryStatus === "paid" ? (quote.freeDeliveryMinimum ?? 0) - cartTotal : 0;
  const pending = quote.deliveryStatus === "pending";
  return (
    <div className="delivery-quote">
      <div className="delivery-quote-row">
        <span>Product subtotal</span>
        <span>₹{cartTotal}</span>
      </div>
      {cartSavings > 0 && (
        <div className="delivery-quote-row cart-savings">
          <span>You save</span>
          <span>₹{cartSavings}</span>
        </div>
      )}
      {quote.distanceKm !== null && (
        <div className="delivery-quote-row">
          <span>Distance from store</span>
          <span>
            {quote.distanceSource === "estimated" ? "~" : ""}
            {quote.distanceKm.toFixed(1)} km
          </span>
        </div>
      )}
      <div className={`delivery-quote-row ${quote.deliveryStatus}`}>
        <span>Delivery charge</span>
        <span>{chargeText(quote)}</span>
      </div>
      {toFree > 0 && (
        <div className="delivery-quote-nudge">
          Add ₹{toFree} more for <strong>FREE delivery</strong>
        </div>
      )}
      <div className="delivery-quote-row delivery-quote-total">
        <span>Total</span>
        <span>{quote.loading ? "…" : pending ? `₹${cartTotal} + delivery` : orderTotalLabel(quote)}</span>
      </div>
      {quote.deliveryStatus === "courier" && (
        <p className="delivery-quote-note">
          You&apos;re beyond {MAX_DELIVERY_KM} km — place your order and our team will contact you with the courier charges
          (based on package weight) before dispatch.
        </p>
      )}
      {pending && !quote.loading && (
        <p className="delivery-quote-note">Set your delivery pin above to see the exact delivery charge.</p>
      )}
    </div>
  );
}
