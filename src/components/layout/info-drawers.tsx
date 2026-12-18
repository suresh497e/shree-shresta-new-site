"use client";
// Ports of vl (AboutDrawer) and yl (ContactDrawer).
import { useState } from "react";
import { MapPin, MessageCircle, X } from "lucide-react";
import { ADDRESS_LINES, BRAND, EMAILS, LOGO, MAPS_URL, PHONES, STORE_NAME, WHATSAPP_URL } from "@/lib/contact";

interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

function Drawer({ isOpen, onClose, title, children }: DrawerProps & { title: string; children: React.ReactNode }) {
  return (
    <>
      <div className={`about-overlay ${isOpen ? "open" : ""}`} onClick={onClose} />
      <div className={`about-drawer ${isOpen ? "open" : ""}`} inert={!isOpen}>
        <div className="about-drawer-header">
          <h2 className="section-title" style={{ margin: 0 }}>
            {title}
          </h2>
          <button className="btn-close" onClick={onClose} aria-label={`Close ${title}`}>
            <X size={24} />
          </button>
        </div>
        <div className="about-drawer-body">{children}</div>
      </div>
    </>
  );
}

export function AboutDrawer({ isOpen, onClose }: DrawerProps) {
  // The logo is only fetched once the drawer has been opened.
  const [opened, setOpened] = useState(isOpen);
  if (isOpen && !opened) setOpened(true);
  return (
    <Drawer isOpen={isOpen} onClose={onClose} title="About Us">
      <div style={{ width: "240px", margin: "0 auto 1.5rem" }}>
        {opened && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={LOGO}
            alt={BRAND}
            loading="lazy"
            decoding="async"
            style={{ width: "100%", height: "auto", display: "block" }}
          />
        )}
      </div>
      <p className="about-desc">
        Founded by visionary entrepreneurs, <strong>Shree Shresta Wood-Pressed Oils</strong> aims to infuse vitality and
        strength into our families. Modern lifestyles are hectic and demanding, and refined oils make it worse by stripping
        away essential nutrients and energy.
      </p>
      <p className="about-desc">
        At Shree Shresta, we understand these challenges and have made it our mission to provide a solution through our
        high-quality wood-pressed oils. They are crafted using traditional methods that retain the essential nutrients, so
        you and your family receive the full benefits of nature&apos;s goodness.
      </p>
      <p className="about-desc">
        We source the best seeds, use traditional wood-pressing methods and conduct rigorous quality checks to ensure purity
        and consistency. Our motto: <em>&quot;Health begins with the oil you choose&quot;</em>.
      </p>
      <div className="about-badges" style={{ marginTop: "1.5rem" }}>
        <span className="badge">🌿 100% Pure</span>
        <span className="badge">🌳 Wood Pressed</span>
        <span className="badge">💧 Single Pressed</span>
        <span className="badge">❌ Preservative Free</span>
      </div>
    </Drawer>
  );
}

const contactLink: React.CSSProperties = {
  display: "block",
  color: "var(--primary)",
  fontWeight: 700,
  marginTop: "0.25rem",
  textDecoration: "none",
  overflowWrap: "anywhere",
};
const textStyle: React.CSSProperties = { margin: 0, fontSize: "0.95rem", color: "var(--text-dark)" };

function ContactItem({ icon, title, children }: { icon: string; title: string; children: React.ReactNode }) {
  return (
    <div className="contact-item-box" style={{ display: "flex", gap: "1rem", alignItems: "flex-start" }}>
      <div style={{ fontSize: "1.5rem", background: "var(--primary-light)", padding: "0.5rem", borderRadius: "8px" }}>{icon}</div>
      <div>
        <h4 style={{ margin: "0 0 0.25rem", color: "var(--primary-dark)" }}>{title}</h4>
        {children}
      </div>
    </div>
  );
}

export function ContactDrawer({ isOpen, onClose }: DrawerProps) {
  return (
    <Drawer isOpen={isOpen} onClose={onClose} title="Contact Us">
      <div className="contact-drawer-content" style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
        <ContactItem icon="📍" title="Our Store">
          <p style={{ ...textStyle, lineHeight: "1.4" }}>
            <strong>{STORE_NAME}</strong>
            {ADDRESS_LINES.map((line) => (
              <span key={line} style={{ display: "block" }}>
                {line}
              </span>
            ))}
          </p>
          <a
            href={MAPS_URL}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.25rem",
              color: "var(--primary)",
              fontSize: "0.9rem",
              fontWeight: 600,
              marginTop: "0.5rem",
              textDecoration: "none",
            }}
          >
            <MapPin size={16} /> Open Google Maps
          </a>
        </ContactItem>
        <ContactItem icon="📞" title="Call Us">
          <p style={textStyle}>Available during business hours</p>
          {PHONES.map((phone) => (
            <a key={phone.href} href={phone.href} style={{ ...contactLink, fontSize: "1.1rem" }}>
              {phone.label}
            </a>
          ))}
        </ContactItem>
        <ContactItem icon="✉️" title="Email Us">
          {EMAILS.map((email) => (
            <a key={email} href={`mailto:${email}`} style={contactLink}>
              {email}
            </a>
          ))}
        </ContactItem>
        <ContactItem icon="💬" title="WhatsApp">
          <p style={textStyle}>Order directly or ask questions</p>
          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.35rem",
              background: "#25D366",
              color: "white",
              padding: "0.5rem 1rem",
              borderRadius: "9999px",
              fontWeight: 600,
              fontSize: "0.9rem",
              marginTop: "0.5rem",
              textDecoration: "none",
              boxShadow: "0 4px 10px rgba(37, 211, 102, 0.25)",
            }}
          >
            <MessageCircle size={16} /> Chat on WhatsApp
          </a>
        </ContactItem>
      </div>
    </Drawer>
  );
}
