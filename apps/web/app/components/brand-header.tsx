"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

const navigation = [
  { href: "/", label: "Home" },
  {
    href: "/programmes/is-climb",
    label: "Programmes",
    matchPrefix: "/programmes",
  },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact" },
];

export function BrandHeader() {
  const pathname = usePathname();

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link
          className="brand-link"
          href="/"
          aria-label="Incepto Scholars home"
        >
          <Image
            src="/Incepto_Logo_Attached.png"
            alt="Incepto Scholars"
            width={160}
            height={48}
            priority
          />
        </Link>
        <nav className="desktop-nav" aria-label="Primary navigation">
          {navigation.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.matchPrefix ?? item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={active ? "nav-link active" : "nav-link"}
              >
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="header-actions">
          <Link
            className="nav-login"
            href="/login"
            target="_blank"
            rel="noopener noreferrer"
          >
            Login
          </Link>
          <Link className="nav-apply" href="/programmes/is-climb">
            Apply Now →
          </Link>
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
              <Link
                className="mobile-nav-link"
                href="/login"
                target="_blank"
                rel="noopener noreferrer"
              >
                Login
              </Link>
              <Link className="mobile-nav-link" href="/programmes/is-climb">
                Apply Now →
              </Link>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
