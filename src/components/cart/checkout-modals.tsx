"use client";
// Ports of Zc (CheckoutOtpModal) and fl (DispatchNoticeModal).
import { useEffect } from "react";
import { Clock, MessageCircle, X } from "lucide-react";
import { AuthForm } from "@/components/account/auth-form";
import { useCheckout } from "@/context/storefront-context";
import { DISPATCH_NOTICE } from "@/lib/order-status";

function useEscape(active: boolean, onEscape: () => void) {
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onEscape();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, onEscape]);
}

export function CheckoutOtpModal() {
  const { phoneOtpFor, confirmCheckoutPhone, cancelCheckoutOtp } = useCheckout();
  useEscape(!!phoneOtpFor, cancelCheckoutOtp);
  if (!phoneOtpFor) return null;
  return (
    <div className="auth-modal-overlay" role="dialog" aria-modal="true" aria-label="Confirm your mobile number">
      <div className="auth-modal">
        <button type="button" className="auth-modal-close" onClick={cancelCheckoutOtp} aria-label="Close">
          <X size={20} />
        </button>
        <p className="auth-reason">
          One last step: confirm your mobile number so we can reach you about this order. You can track it with this number
          later.
        </p>
        <AuthForm
          key={phoneOtpFor}
          fixedPhone={phoneOtpFor}
          title="Confirm your number"
          verifyLabel="Verify & place order"
          onVerified={confirmCheckoutPhone}
        />
      </div>
    </div>
  );
}

interface DispatchProps {
  open: boolean;
  onAccept: () => void;
  onCancel: () => void;
}

export function DispatchNoticeModal({ open, onAccept, onCancel }: DispatchProps) {
  useEscape(open, onCancel);
  if (!open) return null;
  return (
    <div
      className="auth-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dispatch-modal-title"
      aria-describedby="dispatch-modal-text"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="auth-modal dispatch-modal">
        <button type="button" className="auth-modal-close" onClick={onCancel} aria-label="Close">
          <X size={20} />
        </button>
        <div className="dispatch-modal-icon">
          <Clock size={28} />
        </div>
        <h2 id="dispatch-modal-title" className="dispatch-modal-title">
          Before you place your order
        </h2>
        <p id="dispatch-modal-text" className="dispatch-modal-text">
          {DISPATCH_NOTICE}
        </p>
        <div className="dispatch-modal-actions">
          <button type="button" className="btn-checkout" onClick={onAccept} autoFocus>
            <MessageCircle size={20} />
            I agree, order via WhatsApp
          </button>
          <button type="button" className="dispatch-modal-cancel" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
