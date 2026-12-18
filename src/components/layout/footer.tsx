// Port of Cc (Footer).
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { ADDRESS_LINES, BRAND, EMAILS, LOGO, MAPS_URL, PHONES, TAGLINE, WHATSAPP_URL } from "@/lib/contact";
import { CurrentYear } from "./current-year";

export function Footer() {
  return (
    <footer className="site-footer" id="footer">
      <div className="footer-content">
        <div className="footer-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={LOGO} alt={BRAND} className="footer-logo" />
          <div>
            <p>{TAGLINE}</p>
          </div>
        </div>
        <div className="footer-info">
          <a href={MAPS_URL} target="_blank" rel="noopener noreferrer" className="footer-link">
            <MapPin size={16} />
            <span>{ADDRESS_LINES.join(", ")}</span>
          </a>
          {PHONES.map((phone) => (
            <a key={phone.href} href={phone.href} className="footer-link">
              <Phone size={16} />
              <span>{phone.label}</span>
            </a>
          ))}
          {EMAILS.map((email) => (
            <a key={email} href={`mailto:${email}`} className="footer-link">
              <Mail size={16} />
              <span>{email}</span>
            </a>
          ))}
          <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="footer-link">
            <MessageCircle size={16} />
            <span>Chat on WhatsApp</span>
          </a>
        </div>
      </div>
      <div className="footer-bottom">
        <p>
          © <CurrentYear /> {BRAND}. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
