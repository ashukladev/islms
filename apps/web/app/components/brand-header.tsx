import Image from "next/image";
import Link from "next/link";

const navigation = [
  { href: "/", label: "Home" },
  { href: "/programmes/compare", label: "Programmes" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/about", label: "About Us" },
  { href: "/login", label: "Student Login" },
  { href: "/contact", label: "Contact" },
];

export function BrandHeader() {
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link
          className="brand-link"
          href="/"
          aria-label="Incepto Scholars home"
        >
          <Image
            src="/Incepto_Logo.png"
            alt="Incepto Scholars"
            width={1436}
            height={736}
            priority
          />
        </Link>
        <nav className="desktop-nav" aria-label="Primary navigation">
          {navigation.map((item) => (
            <Link key={item.href} href={item.href}>
              {item.label}
            </Link>
          ))}
          <Link className="nav-apply" href="/programmes/is-climb">
            Apply Now →
          </Link>
        </nav>
        <details className="mobile-nav">
          <summary aria-label="Open navigation">Menu</summary>
          <nav className="mobile-nav-list" aria-label="Mobile navigation">
            {navigation.map((item) => (
              <Link
                className="mobile-nav-link"
                key={item.href}
                href={item.href}
              >
                {item.label}
              </Link>
            ))}
            <Link className="mobile-nav-link" href="/programmes/is-climb">
              Apply Now →
            </Link>
          </nav>
        </details>
      </div>
    </header>
  );
}
