"use client";
// Port of _l (CartDrawer): step 1 = cart lines, step 2 = checkout form.
import { ChevronLeft, CircleAlert, ShoppingCart } from "lucide-react";
import { useCheckout, useStorefront } from "@/context/storefront-context";
import { deliveryChargeLabel } from "@/lib/delivery";
import { CartLineRow, FreeItemRow } from "./cart-lines";
import { FreeItemPicker, OffersBar } from "./cart-offers";
import { CheckoutForm } from "./checkout-form";
import { CheckoutOtpModal, DispatchNoticeModal } from "./checkout-modals";
import { DeliverySlabs } from "./delivery-pricing";

function EmptyCart({ onClose }: { onClose: () => void }) {
  return (
    <div
      className="cart-empty"
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "1rem",
        padding: "3rem 1.5rem",
        textAlign: "center",
      }}
    >
      <ShoppingCart size={48} style={{ color: "var(--text-muted)", opacity: 0.5 }} />
      <p style={{ fontSize: "1.05rem", color: "var(--text-muted)" }}>Your cart is empty.</p>
      <button
        className="btn-continue-shopping"
        onClick={onClose}
        style={{
          background: "var(--primary)",
          color: "white",
          border: "none",
          padding: "0.75rem 1.5rem",
          borderRadius: "9999px",
          fontWeight: 600,
          cursor: "pointer",
          transition: "all 0.2s",
          marginTop: "0.5rem",
          fontFamily: "inherit",
        }}
      >
        Continue Shopping
      </button>
    </div>
  );
}

function CartSummary() {
  const { outOfStockItems, missingFreeItemCount, cartTotal, cartSavings, checkoutError, setCheckoutError, setCheckoutStep } =
    useStorefront();
  const { deliveryQuote } = useCheckout();
  const proceed = () => {
    if (outOfStockItems.length > 0) {
      const many = outOfStockItems.length > 1;
      const names = outOfStockItems.map((i) => i.name).join(", ");
      setCheckoutError(`${names} ${many ? "are" : "is"} out of stock. Please remove ${many ? "them" : "it"} to continue.`);
    } else if (missingFreeItemCount > 0) {
      setCheckoutError(
        `You have earned ${missingFreeItemCount} more free item(s)! Please select them from the list above before proceeding to checkout.`,
      );
    } else {
      setCheckoutError("");
      setCheckoutStep(2);
    }
  };
  return (
    <div className="checkout-section">
      <div
        className="checkout-total"
        style={{ borderTop: "1px solid var(--border)", paddingTop: "0.75rem", marginBottom: "0.35rem" }}
      >
        <span>Product subtotal:</span>
        <span>₹{cartTotal}</span>
      </div>
      {cartSavings > 0 && (
        <div className="checkout-total cart-savings">
          <span>You save:</span>
          <span>₹{cartSavings}</span>
        </div>
      )}
      {deliveryQuote.deliveryStatus !== "pending" && !deliveryQuote.loading && (
        <div className="checkout-total delivery-step1-row">
          <span>Delivery to your saved pin:</span>
          <span>{deliveryChargeLabel(deliveryQuote)}</span>
        </div>
      )}
      <div style={{ margin: "0 0 1.25rem" }}>
        <DeliverySlabs />
      </div>
      <div className="cart-actions-column" style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
        {checkoutError && (
          <div
            role="alert"
            style={{
              color: "#b91c1c",
              fontSize: "0.85rem",
              padding: "0.75rem",
              background: "#fef2f2",
              borderRadius: "6px",
              border: "1px solid #fecaca",
              display: "flex",
              alignItems: "flex-start",
              gap: "0.5rem",
            }}
          >
            <CircleAlert size={16} style={{ flexShrink: 0, marginTop: "2px" }} />
            <span>{checkoutError}</span>
          </div>
        )}
        <button className="btn-checkout" onClick={proceed}>
          Proceed to Checkout
        </button>
      </div>
    </div>
  );
}

export function CartDrawer() {
  const {
    cart,
    unavailableCount,
    freeCartItems,
    earnedFreeItemOffers,
    isCartOpen,
    setIsCartOpen,
    checkoutStep,
    setCheckoutStep,
    removeUnavailableItems,
  } = useStorefront();
  const { dispatchNoticeOpen, acceptDispatchNotice, cancelDispatchNotice } = useCheckout();
  const close = () => setIsCartOpen(false);
  const many = unavailableCount > 1;
  return (
    <>
      <DispatchNoticeModal
        open={dispatchNoticeOpen}
        onAccept={acceptDispatchNotice}
        onCancel={cancelDispatchNotice}
      />
      <CheckoutOtpModal />
      <div className={`cart-overlay ${isCartOpen ? "open" : ""}`} onClick={close} />
      <div className={`cart-sidebar ${isCartOpen ? "open" : ""}`} inert={!isCartOpen}>
        <div className="cart-header" style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <button
            className="cart-back-arrow"
            onClick={() => (checkoutStep === 2 ? setCheckoutStep(1) : close())}
            aria-label="Go Back"
            style={{
              background: "none",
              border: "none",
              color: "var(--text-dark)",
              cursor: "pointer",
              padding: "0.25rem",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <ChevronLeft size={28} />
          </button>
          <h2 className="cart-title">{checkoutStep === 2 ? "Checkout Details" : "Your Cart"}</h2>
        </div>
        {checkoutStep === 2 ? (
          <CheckoutForm />
        ) : (
          <>
            <OffersBar />
            <div className="cart-items">
              {unavailableCount > 0 && (
                <div className="cart-unavailable-notice">
                  <CircleAlert size={16} />
                  <span>
                    {unavailableCount} item{many ? "s" : ""} in your cart {many ? "are" : "is"} no longer available.
                  </span>
                  <button type="button" onClick={removeUnavailableItems}>
                    Remove
                  </button>
                </div>
              )}
              {cart.length === 0 ? (
                <EmptyCart onClose={close} />
              ) : (
                cart.map((item) => <CartLineRow key={item.cartItemId} item={item} />)
              )}
              {freeCartItems.length > 0 && (
                <div
                  className="cart-free-items-list"
                  style={{ marginTop: "0.5rem", borderTop: "1px solid var(--border)", paddingTop: "0.5rem" }}
                >
                  {freeCartItems.map((item) => (
                    <FreeItemRow key={`${item.offerId}-${item.slotIndex}`} item={item} />
                  ))}
                </div>
              )}
              {earnedFreeItemOffers.map((offer) => (
                <FreeItemPicker key={offer.id} offer={offer} />
              ))}
            </div>
            {cart.length > 0 && <CartSummary />}
          </>
        )}
      </div>
    </>
  );
}
