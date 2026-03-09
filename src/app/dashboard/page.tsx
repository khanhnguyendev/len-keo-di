import Link from "next/link";
import { redirect } from "next/navigation";

import { createServerSupabaseClient } from "@/lib/supabase/server";

export default async function DashboardPage() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login?redirect=/dashboard");
  }

  return (
    <main className="stack">
      <section className="card stack">
        <h1 style={{ margin: 0 }}>Dashboard</h1>
        <p className="hint" style={{ margin: 0 }}>
          Auth is configured. Trip modules are intentionally not implemented in Phase 1.
        </p>
        <div className="inline">
          <Link className="button-secondary" href="/profile">
            View Profile
          </Link>
        </div>
      </section>
    </main>
  );
}
