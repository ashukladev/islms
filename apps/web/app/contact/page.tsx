import type { Metadata } from "next";
import { MarketingShell } from "../components/marketing-shell";

export const metadata: Metadata = { title: "Contact Us" };

export default function ContactPage() {
  return (
    <MarketingShell>
      <section className="page-hero">
        <p className="eyebrow">Contact</p>
        <h1>Contact Incepto Scholars</h1>
        <p>
          For admissions, programme, or partnership enquiries, contact the
          Incepto Scholars representative who introduced you to the programme.
        </p>
      </section>
      <section className="content-section">
        <div className="contact-card">
          <h2>Before contacting us</h2>
          <p>
            It helps to include the programme name and the purpose of your
            enquiry.
          </p>
          <p className="muted">
            Public inquiry submission is not enabled in this release.
          </p>
        </div>
      </section>
    </MarketingShell>
  );
}
