import Link from "next/link";
import { MarketingShell } from "./components/marketing-shell";

export default function Home() {
  return (
    <MarketingShell>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">Learning for purposeful growth</p>
          <h1>Incepto Scholars</h1>
          <p className="hero-lead">
            Structured programmes for young people to develop confidence,
            character, communication, and practical leadership skills.
          </p>
          <div className="hero-actions">
            <Link className="button button-primary" href="/programmes/is-climb">
              Explore IS Climb
            </Link>
            <Link
              className="button button-secondary"
              href="/programmes/compare"
            >
              Compare programmes
            </Link>
          </div>
        </div>
        <div className="hero-panel">
          <p>Designed around</p>
          <ul>
            <li>Reflective learning</li>
            <li>Real-world practice</li>
            <li>Mentored progress</li>
          </ul>
        </div>
      </section>

      <section className="content-section">
        <p className="eyebrow">A guided learning experience</p>
        <h2>From understanding to application</h2>
        <div className="card-grid">
          <article className="feature-card">
            <span>01</span>
            <h3>Learn</h3>
            <p>Build knowledge through clear, structured learning themes.</p>
          </article>
          <article className="feature-card">
            <span>02</span>
            <h3>Practise</h3>
            <p>
              Turn ideas into action through guided exercises and reflection.
            </p>
          </article>
          <article className="feature-card">
            <span>03</span>
            <h3>Grow</h3>
            <p>
              Track progress with mentors and continue beyond the programme.
            </p>
          </article>
        </div>
      </section>
    </MarketingShell>
  );
}
