"use client";
// Port of Xc (phone + OTP form) and Jc (error messages). OTPs are simulated by mock-backend.
import { useEffect, useState } from "react";
import { CircleAlert, CircleCheckBig } from "lucide-react";
import { normalizePhone } from "@/lib/catalog";
import { DEMO_OTP_HINT, sendPhoneOtp, verifyOtp, type Customer, type OtpConfirmation } from "@/lib/mock-backend";

const RESEND_SECONDS = 30;

function errorMessage(code?: string): string {
  switch (code) {
    case "auth/invalid-verification-code":
      return "That OTP is not correct. Please check the SMS and try again.";
    case "app/invalid-phone":
      return "Please enter a valid 10-digit mobile number.";
    default:
      return "Something went wrong. Please try again.";
  }
}

interface Props {
  onVerified: (customer: Customer) => void;
  fixedPhone?: string;
  title?: string;
  verifyLabel?: string;
}

export function AuthForm({
  onVerified,
  fixedPhone = "",
  title = "Track your orders",
  verifyLabel = "Verify & see my orders",
}: Props) {
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState(fixedPhone);
  const [code, setCode] = useState("");
  const [confirmation, setConfirmation] = useState<OtpConfirmation | null>(null);
  const [busy, setBusy] = useState<"" | "otp" | "verify">("");
  const [error, setError] = useState("");
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((n) => n - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const run = async (kind: "otp" | "verify", action: () => Promise<void>) => {
    setBusy(kind);
    setError("");
    try {
      await action();
    } catch (err) {
      setError(errorMessage((err as { code?: string })?.code));
    } finally {
      setBusy("");
    }
  };

  const sendOtp = () => {
    if (!normalizePhone(phone)) return setError("Please enter a valid 10-digit mobile number.");
    return run("otp", async () => {
      setConfirmation(await sendPhoneOtp(phone));
      setStep("otp");
      setCode("");
      setCooldown(RESEND_SECONDS);
    });
  };

  const verify = () => {
    if (!confirmation || !/^\d{6}$/.test(code.trim())) return setError("Please enter the 6-digit OTP.");
    return run("verify", async () => onVerified(await verifyOtp(confirmation, code.trim())));
  };

  return (
    <div className="auth-form">
      <h3 className="auth-title">{title}</h3>
      {step === "phone" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendOtp();
          }}
          className="auth-fields"
        >
          {fixedPhone ? (
            <p className="auth-fixed-phone">
              Mobile number: <strong>+91 {normalizePhone(fixedPhone)}</strong>
            </p>
          ) : (
            <label className="auth-label">
              Mobile number used for the order
              <input
                type="tel"
                className="checkout-input"
                inputMode="tel"
                autoComplete="tel-national"
                maxLength={16}
                placeholder="10-digit mobile number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </label>
          )}
          <button type="submit" className="btn-checkout" disabled={!!busy}>
            {busy === "otp" ? "Sending OTP…" : "Send OTP"}
          </button>
          <p className="auth-hint">We&apos;ll text you a one-time code to confirm this number is yours.</p>
        </form>
      )}
      {step === "otp" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            verify();
          }}
          className="auth-fields"
        >
          <p className="auth-info">
            <CircleCheckBig size={16} /> We sent a 6-digit OTP to +91 {normalizePhone(phone)}.
          </p>
          <p className="auth-hint">{DEMO_OTP_HINT}</p>
          <label className="auth-label">
            OTP
            <input
              type="text"
              className="checkout-input auth-otp"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="6-digit code"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              required
              autoFocus
            />
          </label>
          <button type="submit" className="btn-checkout" disabled={!!busy}>
            {busy === "verify" ? "Verifying…" : verifyLabel}
          </button>
          <div className="auth-links">
            {!fixedPhone && (
              <button
                type="button"
                onClick={() => {
                  setStep("phone");
                  setError("");
                }}
              >
                Change number
              </button>
            )}
            <button type="button" onClick={sendOtp} disabled={cooldown > 0 || !!busy}>
              {cooldown > 0 ? `Resend OTP in ${cooldown}s` : "Resend OTP"}
            </button>
          </div>
        </form>
      )}
      {error && (
        <div className="checkout-submit-error" role="alert">
          <CircleAlert size={16} />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
