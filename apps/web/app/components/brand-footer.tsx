import Link from "next/link";

export function BrandFooter() {
  return (
    <footer className="site-footer">
      <div className="page-wrap">
        <div className="footer-grid">
          <div>
            <p className="font-display text-lg font-bold tracking-wide text-[var(--on-dark)]">
              INCEPTO SCHOLARS
            </p>
            <p className="mt-2 text-sm font-medium text-[var(--brand-gold)]">
              Guiding Beyond Borders
            </p>
            <p className="mt-4 text-xs leading-relaxed text-[var(--on-dark-muted)]">
              A division of Prismpoint Consulting Pvt. Ltd. | CIN:
              U70200UP2025PTC226754
            </p>
          </div>

          <div>
            <h2 className="footer-heading">Quick Links</h2>
            <nav className="footer-links" aria-label="Footer quick links">
              <Link href="/programmes/compare">Programmes</Link>
              <Link href="/how-it-works">How It Works</Link>
              <Link href="/about">About Us</Link>
              <Link href="/login" target="_blank" rel="noopener noreferrer">
                Scholar Vault
              </Link>
              <Link href="/programmes/is-climb">Apply Now</Link>
              <Link href="/contact">Contact Us</Link>
            </nav>
          </div>

          <div>
            <h2 className="footer-heading">Contact</h2>
            <div className="footer-links">
              <a href="mailto:hello@example.com">hello@example.com</a>
              <span>We respond within 1 business day.</span>
              <span>LinkedIn · Instagram</span>
            </div>
          </div>

          <div>
            <h2 className="footer-heading">Legal</h2>
            <div className="footer-links">
              <span>Privacy Policy</span>
              <span>Refund &amp; Cancellation Policy</span>
              <span>Terms &amp; Conditions</span>
              <span>Cookie Policy</span>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <p className="m-0">
            © 2026 Incepto Scholars · Prismpoint Consulting Pvt. Ltd. · All
            rights reserved.
          </p>
          <p className="m-0">
            Incepto Scholars is an independent doctoral mentoring service. We
            are not affiliated with, endorsed by, or acting as agents of any
            university.
          </p>
        </div>
      </div>
    </footer>
  );
}
