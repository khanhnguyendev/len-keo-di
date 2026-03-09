import Link from "next/link";

export default function LandingPage() {
  return (
    <main className="stack">
      <section className="card stack">
        <h1 style={{ margin: 0, fontSize: "2rem" }}>Group trips, coordinated.</h1>
        <p className="hint" style={{ margin: 0 }}>
          Len Keo Di helps friends decide dates, destinations, and shared costs in one workspace.
        </p>
        <div className="inline">
          <Link className="button-primary" href="/auth/login">
            Start Planning
          </Link>
          <Link className="button-secondary" href="/auth/login">
            Sign In
          </Link>
        </div>
      </section>
    </main>
  );
}
