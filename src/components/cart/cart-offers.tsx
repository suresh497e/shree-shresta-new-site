"use client";
// Offer progress bar and free-item picker from _l. store-config.json currently has no offers.
import { Check, Gift } from "lucide-react";
import { useCartActions, useStorefront } from "@/context/storefront-context";
import type { Offer } from "@/lib/catalog";

export function OffersBar() {
  const { storeConfig, cartTotal } = useStorefront();
  const offers = (storeConfig.offers || []).filter((o) => o.enabled).sort((a, b) => a.threshold - b.threshold);
  if (!offers.length) return null;
  const next = offers.find((o) => o.threshold > cartTotal);
  const max = offers[offers.length - 1].threshold;
  return (
    <div className="cart-offers-bar">
      <div className={`cart-offers-message ${next ? "" : "all-unlocked"}`}>
        {next
          ? `Add items worth ₹${next.threshold - cartTotal} to unlock ${next.label}!`
          : "🎉 You've unlocked all offers!"}
      </div>
      <div className="cart-progress-track">
        <div className="cart-progress-fill" style={{ width: `${Math.min(100, (cartTotal / max) * 100)}%` }} />
        <div className="cart-progress-milestones">
          {offers.map((o, i) => {
            const reached = cartTotal >= o.threshold;
            return (
              <div
                key={o.id}
                className={`cart-milestone ${reached ? "reached" : ""}`}
                style={{ left: `${(o.threshold / max) * 100}%` }}
              >
                <div className="cart-milestone-dot">{reached ? <Check size={14} strokeWidth={4} /> : i + 1}</div>
                <div className="cart-milestone-label" style={{ marginTop: "0.25rem" }}>
                  {o.label}
                </div>
                <div className="cart-milestone-amount">₹{o.threshold}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function FreeItemPicker({ offer }: { offer: Offer }) {
  const { productsData, freeSelections } = useStorefront();
  const { updateFreeItemSlot } = useCartActions();
  const slots = offer.freeItemQty || 1;
  const eligibleIds = new Set((offer.eligibleProducts || []).map((p) => String(p.id)));
  const eligible = productsData.filter((p) => eligibleIds.has(String(p.id)) && p.isActive !== false);
  return (
    <div className="free-item-section">
      <h4 className="free-item-section-title">
        <Gift size={18} />
        {offer.label}: Choose {slots} FREE item{slots > 1 ? "s" : ""}!
      </h4>
      <div className="free-item-picker">
        {Array.from({ length: slots }, (_, i) => (
          <div key={i} className="free-item-picker-slot">
            <span className="free-item-picker-label">Free Item {i + 1}</span>
            <select
              className="free-item-picker-select"
              aria-label={`Free item ${i + 1}`}
              value={freeSelections[offer.id]?.[i]?.productId ?? ""}
              onChange={(e) =>
                updateFreeItemSlot(offer.id, i, eligible.find((p) => String(p.id) === e.target.value) || null)
              }
            >
              <option value="">-- Select your free item --</option>
              {eligible.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>
    </div>
  );
}
