"use client";
// Port of Hl (OrderSuccessPage). The original passes the order through router state;
// here it comes from sessionStorage, so a refresh keeps the page. The online-payment
// branches are left out because the store has online payments switched off.
import { useEffect, useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CircleCheckBig, MessageCircle } from "lucide-react";
import { PriceTag } from "@/components/shared/price-tag";
import { ORDER_SUCCESS_KEY, type OrderSuccessState } from "@/context/storefront-context";
import { BRAND, LOGO } from "@/lib/contact";
import { deliveryChargeLabel, orderTotalLabel } from "@/lib/delivery";
import { ORDER_TRACKING_ENABLED } from "@/lib/features";

const subscribe = () => () => {};
const readState = () => {
  try {
    return sessionStorage.getItem(ORDER_SUCCESS_KEY) || "";
  } catch {
    return "";
  }
};

function parseState(raw: string | null): OrderSuccessState | null {
  if (!raw) return null;
  try {
    const state = JSON.parse(raw);
    return state?.order ? state : null;
  } catch {
    return null;
  }
}

function Detail({ label, value, full }: { label: string; value: string; full?: boolean }) {
  return (
    <div className={`detail-item ${full ? "full-width" : ""}`}>
      <span className="detail-label">{label}</span>
      <span className="detail-value">{value}</span>
    </div>
  );
}

const green = "#059669";

export function OrderSuccessView({ year }: { year: React.ReactNode }) {
  const router = useRouter();
  // null while prerendering/hydrating, "" when there is no saved order.
  const raw = useSyncExternalStore(subscribe, readState, () => null);
  const state = useMemo(() => parseState(raw), [raw]);
  const missing = raw !== null && !state;
  useEffect(() => {
    if (missing) router.replace("/");
  }, [missing, router]);

  const goHome = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    router.push("/");
  };

  const order = state?.order;
  return (
    <div className="app-container order-success-page">
      <header className="header">
        <div className="brand" onClick={goHome} style={{ cursor: "pointer" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={LOGO} alt={BRAND} className="header-logo-thin" />
        </div>
      </header>
      <main className="success-content">
        {state && order && (
          <div className="success-card">
            <div className="success-icon-wrapper">
              <CircleCheckBig size={64} className="success-icon-check" />
            </div>
            <h1 className="success-title">One Last Step: Send Your Order</h1>
            <p className="success-subtitle">
              Thank you for ordering from {BRAND}. We receive your order once you press Send in WhatsApp.
            </p>
            <div className="order-badge-row">
              <span className="order-id-tag">
                Order Number: <strong>#{order.orderNumber}</strong>
              </span>
              <span className="order-status-tag whatsapp">📲 WhatsApp Order</span>
            </div>
            <div className="whatsapp-help-box">
              <p>
                {state.whatsappWebUrl ? "WhatsApp Web should have opened in a new tab" : "WhatsApp should have opened"} with your
                order already typed. If it didn&apos;t, use the button below, then press Send:
              </p>
              <a
                href={state.whatsappWebUrl ?? state.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-whatsapp-retry"
              >
                <MessageCircle size={20} />
                {state.whatsappWebUrl ? "Send via WhatsApp Web" : "Send Order via WhatsApp"}
              </a>
              {state.whatsappWebUrl && (
                <p style={{ margin: "1rem 0 0" }}>
                  Have WhatsApp installed on this computer?{" "}
                  <a href={state.whatsappUrl} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "underline" }}>
                    Open the app instead
                  </a>
                </p>
              )}
            </div>
            <div className="success-details-section">
              <h3 className="details-heading">Delivery &amp; Customer Details</h3>
              <div className="details-grid">
                <Detail label="Name" value={order.customer.name} />
                <Detail label="Phone" value={order.customer.phone} />
                <Detail label="Delivery Address" value={order.customer.address} full />
                {order.customer.notes && <Detail label="Special Notes" value={order.customer.notes} full />}
              </div>
            </div>
            <div className="success-items-section">
              <h3 className="details-heading">Order Summary</h3>
              <div className="success-items-list">
                {order.items.map((item, i) => (
                  <div key={i} className="success-item-row">
                    <div className="item-info">
                      <span className="item-name">{item.name}</span>
                      {item.variantLabel !== "Standard" && <span className="item-variant">({item.variantLabel})</span>}
                    </div>
                    <span className="item-qty-price">
                      {item.quantity} x <PriceTag price={item.price} originalPrice={item.originalPrice} /> ={" "}
                      <strong>₹{item.price * item.quantity}</strong>
                    </span>
                  </div>
                ))}
                {order.freeItems.length > 0 && (
                  <>
                    <div style={{ padding: "0.5rem 0", borderTop: "1px dashed #e5e7eb", marginTop: "0.5rem" }}>
                      <span
                        style={{
                          fontSize: "0.8rem",
                          fontWeight: 700,
                          color: green,
                          textTransform: "uppercase",
                          letterSpacing: "0.05em",
                        }}
                      >
                        Free Items Earned
                      </span>
                    </div>
                    {order.freeItems.map((item, i) => (
                      <div key={`free-${i}`} className="success-item-row">
                        <div className="item-info">
                          <span className="item-name" style={{ color: green }}>
                            🎁 {item.productName}
                          </span>
                        </div>
                        <span className="item-qty-price" style={{ color: green, fontWeight: 800 }}>
                          1 x FREE
                        </span>
                      </div>
                    ))}
                  </>
                )}
              </div>
              <div className="delivery-summary">
                <div className="delivery-summary-row">
                  <span>Product subtotal</span>
                  <span>₹{order.subtotal}</span>
                </div>
                {order.savings > 0 && (
                  <div className="delivery-summary-row cart-savings">
                    <span>You saved</span>
                    <span>₹{order.savings}</span>
                  </div>
                )}
                {order.distanceKm !== null && (
                  <div className="delivery-summary-row">
                    <span>Delivery distance</span>
                    <span>
                      {order.distanceSource === "estimated" ? "~" : ""}
                      {order.distanceKm.toFixed(1)} km
                    </span>
                  </div>
                )}
                <div
                  className={`delivery-summary-row ${
                    order.deliveryStatus === "courier" || order.deliveryStatus === "pending" ? "courier" : ""
                  }`}
                >
                  <span>Delivery charge</span>
                  <span>{deliveryChargeLabel(order)}</span>
                </div>
              </div>
              <div className="success-total-row">
                <span>Grand Total:</span>
                <span className="grand-total-amount">{orderTotalLabel(order)}</span>
              </div>
            </div>
            <div className="success-actions-row">
              {ORDER_TRACKING_ENABLED && (
                <Link className="btn-success-home success-track-btn" href={`/account/orders/${order.id}`}>
                  Track your order
                </Link>
              )}
              <button className="btn-success-home btn-success-secondary" onClick={goHome}>
                Continue Shopping
              </button>
            </div>
          </div>
        )}
      </main>
      <footer className="footer" style={{ marginTop: "3rem" }}>
        <div className="footer-bottom" style={{ borderTop: "none", padding: "1rem 0" }}>
          <p>© {year} {BRAND}. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
