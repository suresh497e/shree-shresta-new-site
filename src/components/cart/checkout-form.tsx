"use client";
// Checkout form from _l (CartDrawer step 2).
import { useState } from "react";
import { CircleAlert, MapPin, MessageCircle } from "lucide-react";
import { useCheckout, useStorefront } from "@/context/storefront-context";
import { normalizePhone } from "@/lib/catalog";
import { ORDER_TRACKING_ENABLED } from "@/lib/features";
import { DeliveryPicker } from "./delivery-picker";
import { DeliveryQuoteRows } from "./delivery-pricing";

const labelStyle: React.CSSProperties = {
  display: "block",
  fontSize: "0.85rem",
  fontWeight: 700,
  color: "var(--primary-dark)",
  marginBottom: "0.35rem",
};

function SubmitLabel() {
  const { isSubmitting, deliveryQuote } = useCheckout();
  if (isSubmitting)
    return (
      <>
        <span
          className="spinner"
          style={{
            display: "inline-block",
            width: "18px",
            height: "18px",
            border: "2px solid rgba(255,255,255,0.3)",
            borderRadius: "50%",
            borderTopColor: "#fff",
            animation: "spin 1s ease-in-out infinite",
            marginRight: "8px",
          }}
        />
        Sending Order...
      </>
    );
  if (deliveryQuote.deliveryStatus === "pending")
    return (
      <>
        <MapPin size={20} /> Set delivery pin to continue
      </>
    );
  return (
    <>
      <MessageCircle size={20} /> Order via WhatsApp
    </>
  );
}

export function CheckoutForm() {
  const { cartTotal, cartSavings, setCheckoutStep, setIsCartOpen } = useStorefront();
  const { submitError, isSubmitting, formData, handleInputChange, handleCheckout, setDeliveryLocation, deliveryQuote } =
    useCheckout();
  const [phoneTouched, setPhoneTouched] = useState(false);
  const phoneInvalid = phoneTouched && !!formData.phone && !normalizePhone(formData.phone);
  return (
    <div
      className="checkout-section"
      style={{ flexGrow: 1, display: "flex", flexDirection: "column", padding: "1.5rem", overflowY: "auto" }}
    >
      <form
        className="checkout-form"
        onSubmit={(e) => handleCheckout(e)}
        style={{ display: "flex", flexDirection: "column", gap: "1rem", flexGrow: 1 }}
      >
        <div>
          <label htmlFor="checkout-name" style={labelStyle}>
            Full Name *
          </label>
          <input
            id="checkout-name"
            type="text"
            name="name"
            placeholder="Enter your full name"
            className="checkout-input"
            maxLength={100}
            value={formData.name}
            onChange={handleInputChange}
            required
          />
        </div>
        <div>
          <label htmlFor="checkout-phone" style={labelStyle}>
            Phone Number *
          </label>
          <input
            id="checkout-phone"
            type="tel"
            name="phone"
            placeholder="10-digit mobile number"
            className="checkout-input"
            inputMode="tel"
            autoComplete="tel-national"
            maxLength={16}
            value={formData.phone}
            onChange={handleInputChange}
            onBlur={() => setPhoneTouched(true)}
            aria-invalid={phoneInvalid}
            required
          />
          {phoneInvalid ? (
            <p className="checkout-field-error">Please enter a valid 10-digit mobile number (e.g. 98765 43210).</p>
          ) : (
            <p className="checkout-field-hint">
              {ORDER_TRACKING_ENABLED
                ? "Use your own number: you'll track this order with it (OTP)."
                : "We'll use this number to contact you about your order."}
            </p>
          )}
        </div>
        <div>
          <span style={labelStyle}>Delivery Location</span>
          <DeliveryPicker location={formData.location || null} onChange={setDeliveryLocation} />
        </div>
        <div>
          <label htmlFor="checkout-address" style={labelStyle}>
            Full Address *
          </label>
          <textarea
            id="checkout-address"
            name="address"
            placeholder="Flat / house no., building, street, landmark"
            className="checkout-input"
            rows={3}
            value={formData.address}
            onChange={handleInputChange}
            required
          />
        </div>
        <div>
          <label htmlFor="checkout-notes" style={labelStyle}>
            Optional Notes
          </label>
          <textarea
            id="checkout-notes"
            name="notes"
            placeholder="Delivery instructions, preferences..."
            className="checkout-input"
            rows={2}
            value={formData.notes}
            onChange={handleInputChange}
          />
        </div>
        <DeliveryQuoteRows cartTotal={cartTotal} cartSavings={cartSavings} quote={deliveryQuote} />
        <div
          style={{
            marginTop: "auto",
            paddingTop: "1.5rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.75rem",
            alignItems: "center",
          }}
        >
          {submitError && (
            <div className="checkout-submit-error" role="alert">
              <CircleAlert size={16} />
              <span>{submitError}</span>
            </div>
          )}
          <button
            type="submit"
            className="btn-checkout"
            disabled={isSubmitting || deliveryQuote.loading || deliveryQuote.deliveryStatus === "pending"}
            style={{ width: "100%" }}
          >
            <SubmitLabel />
          </button>
          <button
            type="button"
            className="btn-add-more"
            onClick={() => setCheckoutStep(1)}
            style={{
              background: "none",
              border: "1px solid var(--text-muted)",
              color: "var(--text-dark)",
              padding: "0.85rem",
              borderRadius: "9999px",
              fontWeight: 700,
              cursor: "pointer",
              fontSize: "1rem",
              transition: "all 0.2s",
              width: "100%",
              fontFamily: "inherit",
            }}
          >
            ← Back to Cart Items
          </button>
          <button
            type="button"
            className="btn-close-cart"
            onClick={() => setIsCartOpen(false)}
            style={{
              background: "none",
              border: "none",
              color: "var(--text-muted)",
              fontSize: "0.9rem",
              fontWeight: 700,
              cursor: "pointer",
              textDecoration: "underline",
              marginTop: "0.25rem",
              textAlign: "center",
              fontFamily: "inherit",
            }}
          >
            Close &amp; Continue Shopping
          </button>
        </div>
      </form>
    </div>
  );
}
