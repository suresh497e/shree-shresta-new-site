import { ADDRESS_LINES, EMAILS, MAPS_URL, PHONES, STORE_NAME, WHATSAPP_URL } from "@/lib/contact";

export function ContactSection() {
  return (
    <section className="contact-section" id="contact">
      <h2 className="section-title center">Contact Us</h2>
      <div className="contact-grid">
        <div className="contact-card">
          <div className="contact-icon">📍</div>
          <h3>Visit Us</h3>
          <p>
            <strong>{STORE_NAME}</strong>
            <br />
            {ADDRESS_LINES.join(", ")}
          </p>
          <a href={MAPS_URL} target="_blank" rel="noopener noreferrer" className="contact-link-btn">
            Open in Maps
          </a>
        </div>
        <div className="contact-card">
          <div className="contact-icon">📞</div>
          <h3>Call Us</h3>
          <p>We&apos;re available during business hours to answer your queries.</p>
          {PHONES.map((phone) => (
            <a key={phone.href} href={phone.href} className="contact-link-btn">
              {phone.label}
            </a>
          ))}
        </div>
        <div className="contact-card">
          <div className="contact-icon">✉️</div>
          <h3>Email Us</h3>
          <p>Write to us any time and we&apos;ll get back to you.</p>
          {EMAILS.map((email) => (
            <a key={email} href={`mailto:${email}`} className="contact-link-btn">
              {email}
            </a>
          ))}
        </div>
        <div className="contact-card">
          <div className="contact-icon">💬</div>
          <h3>WhatsApp</h3>
          <p>Order directly or ask questions on WhatsApp.</p>
          <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="contact-link-btn whatsapp">
            Chat on WhatsApp
          </a>
        </div>
      </div>
    </section>
  );
}
