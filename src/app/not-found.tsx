import Link from "next/link";

export default function NotFound() {
  return (
    <main style={{ padding: "6rem 2rem", textAlign: "center" }}>
      <h1 style={{ color: "var(--primary-dark)", marginBottom: "1.5rem" }}>Page not found</h1>
      <Link href="/" className="contact-link-btn">
        ← Back to Store
      </Link>
    </main>
  );
}
