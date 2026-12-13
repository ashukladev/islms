import Image from "next/image";
import Link from "next/link";

const navigation = [
  { href: "/about", label: "About Us" },
  { href: "/programmes/is-climb", label: "IS Climb" },
  { href: "/programmes/compare", label: "Compare" },
  { href: "/how-it-works", label: "How It Works" },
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
          <Link className="nav-login" href="/login">
            Login
          </Link>
          <Link className="nav-apply" href="/programmes/is-climb">
            Apply Now →
          </Link>
        </nav>
        <details className="mobile-nav">
          <summary aria-label="Open navigation">Menu</summary>
          <nav aria-label="Mobile navigation">
            {navigation.map((item) => (
              <Link key={item.href} href={item.href}>
                {item.label}
              </Link>
            ))}
            <Link href="/login">Login</Link>
            <Link href="/programmes/is-climb">Apply Now →</Link>
          </nav>
        </details>
      </div>
    </header>
  );
}
