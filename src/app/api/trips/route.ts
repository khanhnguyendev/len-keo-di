import { NextResponse } from "next/server";

import { getAuthUser } from "@/lib/auth";
import { errorResponse } from "@/lib/api-response";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createTripSchema } from "@/lib/validation";

export async function GET() {
  const { user, error } = await getAuthUser();

  if (error || !user) {
    return errorResponse(401, "UNAUTHORIZED", "You must be signed in to access this resource.");
  }

  const supabase = await createServerSupabaseClient();
  const { data: trips, error: tripsError } = await supabase
    .from("trips")
    .select(
      "id,name,description,status,created_by,selected_date_option_id,selected_destination_option_id,created_at,updated_at,trip_members!inner(user_id)",
    )
    .eq("trip_members.user_id", user.id)
    .order("created_at", { ascending: false });

  if (tripsError) {
    return errorResponse(500, "INTERNAL_ERROR", "Failed to fetch trips.");
  }

  const tripIds = (trips ?? []).map((trip) => trip.id);
  const memberCountByTrip = new Map<string, number>();

  if (tripIds.length > 0) {
    const { data: membershipRows, error: memberCountError } = await supabase
      .from("trip_members")
      .select("trip_id")
      .in("trip_id", tripIds);

    if (memberCountError) {
      return errorResponse(500, "INTERNAL_ERROR", "Failed to fetch trip member counts.");
    }

    membershipRows?.forEach((row) => {
      memberCountByTrip.set(row.trip_id, (memberCountByTrip.get(row.trip_id) ?? 0) + 1);
    });
  }

  const data = (trips ?? []).map((trip) => ({
    id: trip.id,
    name: trip.name,
    description: trip.description,
    status: trip.status,
    created_by: trip.created_by,
    selected_date_option_id: trip.selected_date_option_id,
    selected_destination_option_id: trip.selected_destination_option_id,
    created_at: trip.created_at,
    updated_at: trip.updated_at,
    member_count: memberCountByTrip.get(trip.id) ?? 0,
  }));

  return NextResponse.json({ data });
}

export async function POST(request: Request) {
  const { user, error } = await getAuthUser();

  if (error || !user) {
    return errorResponse(401, "UNAUTHORIZED", "You must be signed in to access this resource.");
  }

  const json = await request.json().catch(() => null);
  const validation = createTripSchema.safeParse(json);

  if (!validation.success) {
    return errorResponse(400, "VALIDATION_ERROR", "name is required (1-100 chars), description max is 500 chars.");
  }

  const supabase = await createServerSupabaseClient();
  const { data: trip, error: createTripError } = await supabase
    .from("trips")
    .insert({
      name: validation.data.name,
      description: validation.data.description ?? null,
      status: "planning",
      created_by: user.id,
    })
    .select("id,name,description,status,created_by,selected_date_option_id,selected_destination_option_id,created_at,updated_at")
    .maybeSingle();

  if (createTripError) {
    return errorResponse(500, "INTERNAL_ERROR", "Failed to create trip.");
  }

  if (!trip) {
    return errorResponse(500, "INTERNAL_ERROR", "Failed to create trip.");
  }

  const { error: memberInsertError } = await supabase.from("trip_members").insert({
    trip_id: trip.id,
    user_id: user.id,
    role: "owner",
  });

  if (memberInsertError) {
    return errorResponse(500, "INTERNAL_ERROR", "Trip created but failed to create owner membership.");
  }

  return NextResponse.json({ data: trip }, { status: 201 });
}
