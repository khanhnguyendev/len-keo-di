import { NextResponse } from "next/server";

import { errorResponse } from "@/lib/api-response";
import { getAuthUser } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function POST(_request: Request, { params }: { params: { token: string } }) {
  const { user, error } = await getAuthUser();

  if (error || !user) {
    return errorResponse(401, "UNAUTHORIZED", "You must be signed in to join this trip.");
  }

  const supabase = await createServerSupabaseClient();
  const { data, error: joinError } = await supabase.rpc("join_trip_by_token", {
    invite_token: params.token,
  });

  if (joinError) {
    if (joinError.message.includes("INVITE_NOT_FOUND")) {
      return errorResponse(404, "NOT_FOUND", "Invite not found or no longer active.");
    }

    if (joinError.message.includes("UNAUTHORIZED")) {
      return errorResponse(401, "UNAUTHORIZED", "You must be signed in to join this trip.");
    }

    return errorResponse(500, "INTERNAL_ERROR", "Failed to join trip.");
  }

  const joinResult = Array.isArray(data) ? data[0] : null;

  if (!joinResult) {
    return errorResponse(404, "NOT_FOUND", "Invite not found or no longer active.");
  }

  if (joinResult.already_member) {
    return errorResponse(409, "CONFLICT", "You are already a member of this trip.", {
      data: {
        trip_id: joinResult.trip_id,
      },
    });
  }

  return NextResponse.json({
    data: {
      trip_id: joinResult.trip_id,
      message: "Successfully joined trip",
    },
  });
}
