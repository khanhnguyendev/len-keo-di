import Link from "next/link";

import { LoginForm } from "./login-form";

type LoginPageProps = {
  searchParams?: {
    redirect?: string;
    error?: string;
  };
};

export default function LoginPage({ searchParams }: LoginPageProps) {
  const redirectTo = searchParams?.redirect ?? "/dashboard";

  return (
    <main className="stack">
      <section className="card stack" style={{ maxWidth: 520, margin: "0 auto" }}>
        <h1 style={{ margin: 0 }}>Welcome to Len Keo Di.</h1>
        <p className="hint" style={{ margin: 0 }}>
          Continue with Google or request a magic link via email.
        </p>
        <LoginForm redirectTo={redirectTo} initialError={searchParams?.error} />
        <p className="hint" style={{ margin: 0 }}>
          By continuing, you agree to our Terms and Privacy Policy.
        </p>
      </section>
      <p className="hint" style={{ textAlign: "center", margin: 0 }}>
        <Link href="/">Back to landing</Link>
      </p>
    </main>
  );
}
