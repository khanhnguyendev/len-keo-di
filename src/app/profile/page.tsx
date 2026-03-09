import { redirect } from "next/navigation";

import { ProfileForm } from "./profile-form";

import { createServerSupabaseClient } from "@/lib/supabase/server";

type ProfileRecord = {
  id: string;
  email: string;
  display_name: string;
  avatar_url: string | null;
};

export default async function ProfilePage() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login?redirect=/profile");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id,email,display_name,avatar_url")
    .eq("id", user.id)
    .maybeSingle<ProfileRecord>();

  return (
    <main className="stack">
      <section className="card stack" style={{ maxWidth: 560, margin: "0 auto" }}>
        <h1 style={{ margin: 0 }}>Profile</h1>
        <p className="hint" style={{ margin: 0 }}>
          Update your display name used across shared trip screens.
        </p>

        <ProfileForm
          initialProfile={{
            id: user.id,
            email: profile?.email ?? user.email ?? "",
            display_name: profile?.display_name ?? "",
            avatar_url: profile?.avatar_url ?? null,
          }}
        />
      </section>
    </main>
  );
}
