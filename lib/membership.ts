import type { SupabaseClient } from "@supabase/supabase-js";

import { createServerSupabaseClient } from "@/lib/supabase/server";

async function getClient(client?: SupabaseClient) {
  return client ?? createServerSupabaseClient();
}

export async function checkMembership(
  tripId: string,
  userId: string,
  client?: SupabaseClient,
): Promise<boolean> {
  const supabase = await getClient(client);
  const { data, error } = await supabase
    .from("trip_members")
    .select("id")
    .eq("trip_id", tripId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    return false;
  }

  return Boolean(data);
}

export async function checkOwnership(
  tripId: string,
  userId: string,
  client?: SupabaseClient,
): Promise<boolean> {
  const supabase = await getClient(client);
  const { data, error } = await supabase
    .from("trip_members")
    .select("id")
    .eq("trip_id", tripId)
    .eq("user_id", userId)
    .eq("role", "owner")
    .maybeSingle();

  if (error) {
    return false;
  }

  return Boolean(data);
}
