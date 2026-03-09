import Link from "next/link";
import { redirect } from "next/navigation";

import { DashboardClient } from "./dashboard-client";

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
      <div className="inline" style={{ justifyContent: "flex-end" }}>
        <Link className="button-secondary" href="/profile">
          View Profile
        </Link>
      </div>
      <DashboardClient />
    </main>
  );
}
