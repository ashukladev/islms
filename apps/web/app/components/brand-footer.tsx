import Image from "next/image";
import Link from "next/link";

export function BrandFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <Link href="/" aria-label="Incepto Scholars home">
          <Image src="/incepto_icon.png" alt="" width={527} height={531} />
        </Link>
        <p>Incepto Scholars</p>
        <nav aria-label="Footer navigation">
          <Link href="/about">About</Link>
          <Link href="/programmes/is-climb">IS Climb</Link>
          <Link href="/contact">Contact</Link>
          <Link href="/login">Log in</Link>
        </nav>
      </div>
    </footer>
  );
}
