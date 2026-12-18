"use client";
// Port of the OrderTrackingPage chunk.
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Circle, CircleCheckBig, CircleX, Clock, ExternalLink, MessageCircle, RefreshCw } from "lucide-react";
import { PriceTag } from "@/components/shared/price-tag";
import { useAccount } from "@/context/account-context";
import { deliveryChargeLabel } from "@/lib/delivery";
import { WHATSAPP_URL } from "@/lib/contact";
import { getMyOrder, type Order } from "@/lib/mock-backend";
import {
  estimatedReady,
  formatDateTime,
  orderStatus,
  orderTotalText,
  safeHttpsUrl,
  statusInfo,
  statusTimeline,
} from "@/lib/order-status";
import { AccountLoading } from "./account-view";
import { AuthForm } from "./auth-form";

const BackLink = () => (
  <Link href="/account" className="account-back">
    <ArrowLeft size={18} /> My orders
  </Link>
);

interface LoadState {
  key: string | null;
  order: Order | null;
  state: "ready" | "missing" | "error";
}

export function OrderTrackingView({ orderId }: { orderId: string }) {
  const { user, ready, setUser, signOut } = useAccount();
  const [loaded, setLoaded] = useState<LoadState>({ key: null, order: null, state: "missing" });
  const [attempt, setAttempt] = useState(0);
  const uid = user?.uid;
  const key = `${uid}|${orderId}|${attempt}`;

  useEffect(() => {
    if (!ready || !uid) return;
    let stale = false;
    getMyOrder(orderId)
      .then((order) => {
        if (!stale) setLoaded({ key, order, state: order ? "ready" : "missing" });
      })
      .catch(() => {
        if (!stale) setLoaded({ key, order: null, state: "error" });
      });
    return () => {
      stale = true;
    };
  }, [ready, uid, orderId, key]);

  const refresh = () => setAttempt((n) => n + 1);

  if (!ready) return <AccountLoading />;
  if (!user)
    return (
      <main className="account-page">
        <div className="account-login-card">
          <p className="auth-reason">
            Enter the mobile number you ordered with. We&apos;ll send an OTP to show this order&apos;s status.
          </p>
          <AuthForm onVerified={setUser} />
        </div>
      </main>
    );
  if (loaded.key !== key)
    return (
      <main className="account-page">
        <BackLink />
        <p className="account-loading">Loading your order…</p>
      </main>
    );
  const { order } = loaded;
  if (!order)
    return (
      <main className="account-page">
        <BackLink />
        <section className="account-section">
          <p className="account-error">
            {loaded.state === "missing"
              ? `We couldn't find this order for +91 ${user.phone}. If you ordered with a different number, use that one.`
              : "We could not load this order. Please check your connection and try again."}
          </p>
          <button type="button" className="btn-add-more" onClick={loaded.state === "error" ? refresh : signOut}>
            {loaded.state === "error" ? "Try again" : "Use another number"}
          </button>
        </section>
      </main>
    );

  const status = orderStatus(order);
  const estimate = estimatedReady(order);
  const trackingUrl = safeHttpsUrl(order.trackingUrl);
  const question = encodeURIComponent(`Hi, I have a question about my order #${order.orderNumber}.`);
  return (
    <main className="account-page">
      <BackLink />
      <section className="account-section">
        <div className="tracking-head">
          <div>
            <h1 className="tracking-title">Order #{order.orderNumber}</h1>
            <p className="account-order-sub">Placed {formatDateTime(order.createdAt)}</p>
          </div>
          <div className="tracking-head-right">
            <span className={`order-pill status-${status}`}>{statusInfo(status).customerLabel}</span>
            <button type="button" className="account-icon-btn" onClick={refresh} aria-label="Refresh status">
              <RefreshCw size={18} />
            </button>
          </div>
        </div>
        <ol className="tracking-timeline">
          {statusTimeline(order).map((s) => {
            const cancelled = s.status === "cancelled";
            return (
              <li
                key={s.status}
                className={`tracking-step ${s.done ? "done" : ""} ${s.current ? "current" : ""} ${cancelled ? "cancelled" : ""}`}
              >
                <span className="tracking-dot">
                  {cancelled ? <CircleX size={20} /> : s.done ? <CircleCheckBig size={20} /> : <Circle size={20} />}
                </span>
                <div>
                  <strong>{statusInfo(s.status).customerLabel}</strong>
                  {(s.current || cancelled) && <p className="tracking-step-desc">{statusInfo(s.status).description}</p>}
                  {s.at && <span className="account-order-sub">{formatDateTime(s.at)}</span>}
                  {s.status === "preparing" && estimate && (
                    <p className="tracking-estimate">
                      <Clock size={15} />{" "}
                      <span>
                        Expected to be ready by <strong>{estimate.label}</strong>
                      </span>
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
        {trackingUrl && (
          <div className="tracking-courier">
            <a href={trackingUrl} target="_blank" rel="noopener noreferrer">
              Track shipment <ExternalLink size={14} />
            </a>
          </div>
        )}
      </section>
      <section className="account-section">
        <h2 className="tracking-subtitle">Items</h2>
        <ul className="tracking-items">
          {order.items.map((item, i) => (
            <li key={`${item.id}-${item.variantLabel}-${i}`}>
              <span>
                {item.name}
                {item.variantLabel !== "Standard" && <span className="item-variant"> ({item.variantLabel})</span>}
              </span>
              <span>
                {item.quantity} × <PriceTag price={item.price} originalPrice={item.originalPrice} /> ={" "}
                <strong>₹{item.price * item.quantity}</strong>
              </span>
            </li>
          ))}
          {order.freeItems.map((item, i) => (
            <li key={`free-${i}`} className="tracking-free">
              <span>🎁 {item.productName}</span>
              <span>1 × FREE</span>
            </li>
          ))}
        </ul>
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
          <div className="delivery-summary-row">
            <span>Delivery charge</span>
            <span>{deliveryChargeLabel(order)}</span>
          </div>
          <div className="delivery-summary-row tracking-total">
            <span>{order.paymentStatus === "paid" ? "Total paid" : "Total"}</span>
            <span>{orderTotalText(order)}</span>
          </div>
        </div>
      </section>
      <section className="account-section">
        <h2 className="tracking-subtitle">Delivery to</h2>
        <p className="tracking-address">
          <strong>{order.customer.name}</strong> · +91 {order.customer.phone}
          <br />
          {order.customer.address}
        </p>
        <a
          className="btn-whatsapp-retry tracking-help"
          href={`${WHATSAPP_URL}?text=${question}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          <MessageCircle size={18} /> Questions? Message us on WhatsApp
        </a>
      </section>
    </main>
  );
}
