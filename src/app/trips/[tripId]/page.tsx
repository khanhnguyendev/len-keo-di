import { redirect } from "next/navigation";

import { TripDetailClient } from "./trip-detail-client";

import { createServerSupabaseClient } from "@/lib/supabase/server";

export default async function TripPage({ params }: { params: { tripId: string } }) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/auth/login?redirect=/trips/${params.tripId}`);
  }

  return (
    <main className="stack">
      <TripDetailClient currentUserId={user.id} tripId={params.tripId} />
    </main>
  );
}
