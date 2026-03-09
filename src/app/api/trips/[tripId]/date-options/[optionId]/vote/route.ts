import { NextResponse } from "next/server";

import { errorResponse } from "@/lib/api-response";
import { getAuthUser } from "@/lib/auth";
import { checkMembership } from "@/lib/membership";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function ensureDateOptionBelongsToTrip(
  tripId: string,
  optionId: string,
) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("trip_date_options")
    .select("id")
    .eq("trip_id", tripId)
    .eq("id", optionId)
    .maybeSingle();

  if (error) {
    return { type: "internal_error" as const };
  }

  if (!data) {
    return { type: "not_found" as const };
  }

  return { type: "ok" as const, supabase };
}

export async function POST(_request: Request, { params }: { params: { tripId: string; optionId: string } }) {
  const { user, error } = await getAuthUser();

  if (error || !user) {
    return errorResponse(401, "UNAUTHORIZED", "You must be signed in to access this resource.");
  }

  if (!uuidRegex.test(params.optionId)) {
    return errorResponse(400, "VALIDATION_ERROR", "optionId must be a valid UUID.");
  }

  const membershipClient = await createServerSupabaseClient();
  const isMember = await checkMembership(params.tripId, user.id, membershipClient);

  if (!isMember) {
    return errorResponse(403, "FORBIDDEN", "You are not a member of this trip.");
  }

  const optionValidation = await ensureDateOptionBelongsToTrip(params.tripId, params.optionId);

  if (optionValidation.type === "internal_error") {
    return errorResponse(500, "INTERNAL_ERROR", "Failed to validate date option.");
  }

  if (optionValidation.type === "not_found") {
    return errorResponse(404, "NOT_FOUND", "Date option not found.");
  }

  const { error: voteError } = await optionValidation.supabase.from("trip_date_votes").insert({
    date_option_id: params.optionId,
    user_id: user.id,
  });

  if (voteError?.code === "23505") {
    return errorResponse(409, "CONFLICT", "You have already voted for this date option.");
  }

  if (voteError) {
    return errorResponse(500, "INTERNAL_ERROR", "Failed to record vote.");
  }

  return NextResponse.json(
    {
      data: {
        message: "Vote recorded",
      },
    },
    { status: 201 },
  );
}

export async function DELETE(_request: Request, { params }: { params: { tripId: string; optionId: string } }) {
  const { user, error } = await getAuthUser();

  if (error || !user) {
    return errorResponse(401, "UNAUTHORIZED", "You must be signed in to access this resource.");
  }

  if (!uuidRegex.test(params.optionId)) {
    return errorResponse(400, "VALIDATION_ERROR", "optionId must be a valid UUID.");
  }

  const membershipClient = await createServerSupabaseClient();
  const isMember = await checkMembership(params.tripId, user.id, membershipClient);

  if (!isMember) {
    return errorResponse(403, "FORBIDDEN", "You are not a member of this trip.");
  }

  const optionValidation = await ensureDateOptionBelongsToTrip(params.tripId, params.optionId);

  if (optionValidation.type === "internal_error") {
    return errorResponse(500, "INTERNAL_ERROR", "Failed to validate date option.");
  }

  if (optionValidation.type === "not_found") {
    return errorResponse(404, "NOT_FOUND", "Date option not found.");
  }

  const { data: deletedVotes, error: deleteError } = await optionValidation.supabase
    .from("trip_date_votes")
    .delete()
    .eq("date_option_id", params.optionId)
    .eq("user_id", user.id)
    .select("id");

  if (deleteError) {
    return errorResponse(500, "INTERNAL_ERROR", "Failed to remove vote.");
  }

  if (!deletedVotes || deletedVotes.length === 0) {
    return errorResponse(404, "NOT_FOUND", "No vote found to remove.");
  }

  return NextResponse.json({
    data: {
      message: "Vote removed",
    },
  });
}
