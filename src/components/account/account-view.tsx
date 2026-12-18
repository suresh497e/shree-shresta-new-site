"use client";
// Port of the AccountPage chunk ("Track Order": phone OTP, then the order list).
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, LogOut, Package, Phone, RefreshCw } from "lucide-react";
import { useAccount } from "@/context/account-context";
import { listMyOrders, type Order } from "@/lib/mock-backend";
import { estimatedReady, formatDateTime, orderStatus, orderTotalText, statusInfo } from "@/lib/order-status";
import { AuthForm } from "./auth-form";

function OrderCard({ order }: { order: Order }) {
  const status = orderStatus(order);
  const count = order.items.reduce((n, i) => n + (Number(i.quantity) || 0), 0);
  const ready = estimatedReady(order);
  return (
    <li>
      <Link href={`/account/orders/${order.id}`} className="account-order-card">
        <div className="account-order-main">
          <strong>#{order.orderNumber}</strong>
          <span className="account-order-sub">{formatDateTime(order.createdAt)}</span>
          <span className="account-order-sub">
            {count} item{count === 1 ? "" : "s"} · {orderTotalText(order)}
            {order.paymentStatus === "paid" ? " · Paid" : ""}
          </span>
          {ready && <span className="account-order-sub account-order-eta">Ready by {ready.label}</span>}
        </div>
        <span className={`order-pill status-${status}`}>{statusInfo(status).customerLabel}</span>
        <ChevronRight size={18} className="account-order-chevron" />
      </Link>
    </li>
  );
}

function MyOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(
    () =>
      listMyOrders()
        .then((r) => {
          setOrders(r.orders);
          setError("");
        })
        .catch(() => setError("We could not load your orders. Please check your connection and try again."))
        .finally(() => setLoading(false)),
    [],
  );
  useEffect(() => {
    load();
  }, [load]);

  return (
    <section className="account-section">
      <div className="account-section-head">
        <h2>
          <Package size={20} /> My orders
        </h2>
        <button
          type="button"
          className="account-icon-btn"
          onClick={() => {
            setLoading(true);
            load();
          }}
          disabled={loading}
          aria-label="Refresh orders"
        >
          <RefreshCw size={18} />
        </button>
      </div>
      {error && <p className="account-error">{error}</p>}
      {!loading && !error && orders.length === 0 && (
        <div className="account-empty">
          <p>No orders found for this number. Orders are linked to the mobile number entered at checkout.</p>
          <Link href="/" className="btn-checkout account-shop-btn">
            Start shopping
          </Link>
        </div>
      )}
      <ul className="account-orders">
        {orders.map((o) => (
          <OrderCard key={o.id} order={o} />
        ))}
      </ul>
      {loading && <p className="account-loading">Loading your orders…</p>}
    </section>
  );
}

export function AccountLoading() {
  return (
    <main className="account-page">
      <p className="account-loading">Loading…</p>
    </main>
  );
}

export function AccountView() {
  const { user, ready, signOut, setUser } = useAccount();
  if (!ready) return <AccountLoading />;
  if (!user)
    return (
      <main className="account-page">
        <div className="account-login-card">
          <p className="auth-reason">
            Enter the mobile number you ordered with. We&apos;ll send an OTP, then show all your orders and their status.
          </p>
          <AuthForm onVerified={setUser} />
        </div>
      </main>
    );
  return (
    <main className="account-page">
      <section className="account-section account-profile">
        <div className="account-avatar">
          <Phone size={26} />
        </div>
        <div className="account-profile-info">
          <h1 className="account-name">Order tracking</h1>
          <p className="account-contact">
            <span>Orders placed with +91 {user.phone}</span>
          </p>
        </div>
        <button type="button" className="account-signout" onClick={signOut}>
          <LogOut size={16} /> Use another number
        </button>
      </section>
      <MyOrders key={user.uid} />
    </main>
  );
}
