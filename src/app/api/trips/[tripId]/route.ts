import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";

import { errorResponse } from "@/lib/api-response";
import { getAuthUser } from "@/lib/auth";
import { checkMembership, checkOwnership } from "@/lib/membership";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { updateTripSchema } from "@/lib/validation";

function isValidStatusTransition(currentStatus: string, nextStatus: string) {
  const allowedTransitions: Record<string, string[]> = {
    planning: ["planning", "confirmed"],
    confirmed: ["confirmed", "archived"],
    archived: ["archived"],
  };

  return allowedTransitions[currentStatus]?.includes(nextStatus) ?? false;
}

type OptionValidationResult =
  | { type: "ok" }
  | { type: "validation_error"; message: string }
  | { type: "internal_error" };

async function validateSelectedOptionBelongsToTrip({
  supabase,
  tripId,
  optionId,
  table,
  fieldName,
}: {
  supabase: SupabaseClient;
  tripId: string;
  optionId: string;
  table: "trip_date_options" | "destination_options";
  fieldName: "selected_date_option_id" | "selected_destination_option_id";
}): Promise<OptionValidationResult> {
  const { data, error } = await supabase
    .from(table)
    .select("id")
    .eq("id", optionId)
    .eq("trip_id", tripId)
    .maybeSingle();

  if (error) {
    if (error.code === "42P01" || error.code === "PGRST205") {
      return {
        type: "validation_error",
        message: `${fieldName} cannot be set yet. Option records are not available in this environment.`,
      };
    }

    return { type: "internal_error" };
  }

  if (!data) {
    return {
      type: "validation_error",
      message: `${fieldName} must reference an option that belongs to this trip.`,
    };
  }

  return { type: "ok" };
}

export async function GET(_request: Request, { params }: { params: { tripId: string } }) {
  const { user, error } = await getAuthUser();

  if (error || !user) {
    return errorResponse(401, "UNAUTHORIZED", "You must be signed in to access this resource.");
  }

  const supabase = await createServerSupabaseClient();
  const isMember = await checkMembership(params.tripId, user.id, supabase);

  if (!isMember) {
    return errorResponse(403, "FORBIDDEN", "You are not a member of this trip.");
  }

  const { data: trip, error: tripError } = await supabase
    .from("trips")
    .select("id,name,description,status,created_by,selected_date_option_id,selected_destination_option_id,created_at,updated_at")
    .eq("id", params.tripId)
    .maybeSingle();

  if (tripError) {
    return errorResponse(500, "INTERNAL_ERROR", "Failed to fetch trip.");
  }

  if (!trip) {
    return errorResponse(404, "NOT_FOUND", "Trip not found.");
  }

  const { data: memberRows, error: membersError } = await supabase
    .from("trip_members")
    .select("user_id,role,joined_at")
    .eq("trip_id", params.tripId)
    .order("joined_at", { ascending: true });

  if (membersError) {
    return errorResponse(500, "INTERNAL_ERROR", "Failed to fetch trip members.");
  }

  const memberIds = (memberRows ?? []).map((member) => member.user_id);
  const { data: profiles, error: profilesError } = await supabase
    .from("profiles")
    .select("id,display_name,avatar_url")
    .in("id", memberIds);

  if (profilesError) {
    return errorResponse(500, "INTERNAL_ERROR", "Failed to fetch member profiles.");
  }

  const profileById = new Map((profiles ?? []).map((profile) => [profile.id, profile]));

  const members = (memberRows ?? []).map((member) => {
    const profile = profileById.get(member.user_id);

    return {
      user_id: member.user_id,
      display_name: profile?.display_name ?? "Unknown",
      avatar_url: profile?.avatar_url ?? null,
      role: member.role,
      joined_at: member.joined_at,
    };
  });

  return NextResponse.json({
    data: {
      ...trip,
      members,
    },
  });
}

export async function PATCH(request: Request, { params }: { params: { tripId: string } }) {
  const { user, error } = await getAuthUser();

  if (error || !user) {
    return errorResponse(401, "UNAUTHORIZED", "You must be signed in to access this resource.");
  }

  const supabase = await createServerSupabaseClient();
  const isOwner = await checkOwnership(params.tripId, user.id, supabase);

  if (!isOwner) {
    return errorResponse(403, "FORBIDDEN", "Only trip owners can update trip details.");
  }

  const json = await request.json().catch(() => null);
  const validation = updateTripSchema.safeParse(json);

  if (!validation.success) {
    const hasNoFieldsError = validation.error.issues.some((issue) => issue.message === "At least one field must be provided.");

    return errorResponse(
      400,
      "VALIDATION_ERROR",
      hasNoFieldsError
        ? "At least one updatable field is required."
        : "Invalid payload. name is 1-100 chars, description max is 500 chars, selected option ids must be UUID or null.",
    );
  }

  const { data: currentTrip, error: currentTripError } = await supabase
    .from("trips")
    .select("status")
    .eq("id", params.tripId)
    .maybeSingle();

  if (currentTripError) {
    return errorResponse(500, "INTERNAL_ERROR", "Failed to fetch current trip status.");
  }

  if (!currentTrip) {
    return errorResponse(404, "NOT_FOUND", "Trip not found.");
  }

  if (validation.data.status && !isValidStatusTransition(currentTrip.status, validation.data.status)) {
    return errorResponse(
      400,
      "VALIDATION_ERROR",
      `Invalid status transition from ${currentTrip.status} to ${validation.data.status}.`,
    );
  }

  if (validation.data.selected_date_option_id) {
    const selectedDateValidation = await validateSelectedOptionBelongsToTrip({
      supabase,
      tripId: params.tripId,
      optionId: validation.data.selected_date_option_id,
      table: "trip_date_options",
      fieldName: "selected_date_option_id",
    });

    if (selectedDateValidation.type === "validation_error") {
      return errorResponse(400, "VALIDATION_ERROR", selectedDateValidation.message);
    }

    if (selectedDateValidation.type === "internal_error") {
      return errorResponse(500, "INTERNAL_ERROR", "Failed to validate selected_date_option_id.");
    }
  }

  if (validation.data.selected_destination_option_id) {
    const selectedDestinationValidation = await validateSelectedOptionBelongsToTrip({
      supabase,
      tripId: params.tripId,
      optionId: validation.data.selected_destination_option_id,
      table: "destination_options",
      fieldName: "selected_destination_option_id",
    });

    if (selectedDestinationValidation.type === "validation_error") {
      return errorResponse(400, "VALIDATION_ERROR", selectedDestinationValidation.message);
    }

    if (selectedDestinationValidation.type === "internal_error") {
      return errorResponse(500, "INTERNAL_ERROR", "Failed to validate selected_destination_option_id.");
    }
  }

  const updatePayload: {
    name?: string;
    description?: string | null;
    status?: "planning" | "confirmed" | "archived";
    selected_date_option_id?: string | null;
    selected_destination_option_id?: string | null;
  } = {};

  if (validation.data.name !== undefined) {
    updatePayload.name = validation.data.name;
  }

  if (validation.data.description !== undefined) {
    updatePayload.description = validation.data.description;
  }

  if (validation.data.status !== undefined) {
    updatePayload.status = validation.data.status;
  }

  if (validation.data.selected_date_option_id !== undefined) {
    updatePayload.selected_date_option_id = validation.data.selected_date_option_id;
  }

  if (validation.data.selected_destination_option_id !== undefined) {
    updatePayload.selected_destination_option_id = validation.data.selected_destination_option_id;
  }

  const { data: trip, error: updateError } = await supabase
    .from("trips")
    .update(updatePayload)
    .eq("id", params.tripId)
    .select("id,name,description,status,created_by,selected_date_option_id,selected_destination_option_id,created_at,updated_at")
    .maybeSingle();

  if (updateError) {
    return errorResponse(500, "INTERNAL_ERROR", "Failed to update trip.");
  }

  if (!trip) {
    return errorResponse(404, "NOT_FOUND", "Trip not found.");
  }

  return NextResponse.json({ data: trip });
}
