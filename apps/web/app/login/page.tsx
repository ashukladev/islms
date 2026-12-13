import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthSession } from "../../lib/auth-server";
import { BrandFooter } from "../components/brand-footer";
import { BrandHeader } from "../components/brand-header";
import { LoginForm } from "../components/login-form";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage() {
  const session = await getAuthSession();
  if (session.authenticated && session.principal) {
    if (session.principal.role === "student") {
      redirect("/scholars");
    }
    if (session.principal.role === "mentor") {
      redirect("/admin/mentor");
    }
    redirect(session.principal.twoFactorEnabled ? "/admin" : "/setup-2fa");
  }

  return (
    <>
      <BrandHeader />
      <main className="auth-main">
        <section className="auth-card" aria-labelledby="login-heading">
          <p className="eyebrow">Incepto Scholars</p>
          <h1 id="login-heading">Welcome back</h1>
          <p className="auth-intro">Sign in to continue to your workspace.</p>
          <LoginForm />
        </section>
      </main>
      <BrandFooter />
    </>
  );
}
