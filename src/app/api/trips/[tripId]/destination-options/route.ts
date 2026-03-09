import { NextResponse } from "next/server";

import { errorResponse } from "@/lib/api-response";
import { getAuthUser } from "@/lib/auth";
import { loadDestinationVotingOptions } from "@/lib/destination-voting";
import { checkMembership } from "@/lib/membership";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createDestinationOptionSchema } from "@/lib/validation";

const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(_request: Request, { params }: { params: { tripId: string } }) {
  const { user, error } = await getAuthUser();

  if (error || !user) {
    return errorResponse(401, "UNAUTHORIZED", "You must be signed in to access this resource.");
  }

  if (!uuidRegex.test(params.tripId)) {
    return errorResponse(400, "VALIDATION_ERROR", "tripId must be a valid UUID.");
  }

  const supabase = await createServerSupabaseClient();
  const isMember = await checkMembership(params.tripId, user.id, supabase);

  if (!isMember) {
    return errorResponse(403, "FORBIDDEN", "You are not a member of this trip.");
  }

  const votingData = await loadDestinationVotingOptions(supabase, params.tripId, user.id);

  if (!votingData.ok) {
    return errorResponse(votingData.status, votingData.code, votingData.message);
  }

  return NextResponse.json({ data: votingData.options });
}

export async function POST(request: Request, { params }: { params: { tripId: string } }) {
  const { user, error } = await getAuthUser();

  if (error || !user) {
    return errorResponse(401, "UNAUTHORIZED", "You must be signed in to access this resource.");
  }

  if (!uuidRegex.test(params.tripId)) {
    return errorResponse(400, "VALIDATION_ERROR", "tripId must be a valid UUID.");
  }

  const supabase = await createServerSupabaseClient();
  const isMember = await checkMembership(params.tripId, user.id, supabase);

  if (!isMember) {
    return errorResponse(403, "FORBIDDEN", "You are not a member of this trip.");
  }

  const json = await request.json().catch(() => null);
  const validation = createDestinationOptionSchema.safeParse(json);

  if (!validation.success) {
    return errorResponse(
      400,
      "VALIDATION_ERROR",
      validation.error.issues[0]?.message ?? "Invalid destination option payload.",
    );
  }

  const { data: destinationOption, error: createError } = await supabase
    .from("destination_options")
    .insert({
      trip_id: params.tripId,
      name: validation.data.name,
      description: validation.data.description ?? null,
      proposed_by: user.id,
    })
    .select("id,trip_id,name,description,proposed_by,created_at")
    .maybeSingle();

  if (createError) {
    return errorResponse(500, "INTERNAL_ERROR", "Failed to create destination option.");
  }

  if (!destinationOption) {
    return errorResponse(500, "INTERNAL_ERROR", "Failed to create destination option.");
  }

  return NextResponse.json({ data: destinationOption }, { status: 201 });
}
