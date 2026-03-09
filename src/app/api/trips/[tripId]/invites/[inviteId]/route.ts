import { NextResponse } from "next/server";

import { errorResponse } from "@/lib/api-response";
import { getAuthUser } from "@/lib/auth";
import { checkOwnership } from "@/lib/membership";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { updateInviteSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  { params }: { params: { tripId: string; inviteId: string } },
) {
  const { user, error } = await getAuthUser();

  if (error || !user) {
    return errorResponse(401, "UNAUTHORIZED", "You must be signed in to access this resource.");
  }

  const supabase = await createServerSupabaseClient();
  const isOwner = await checkOwnership(params.tripId, user.id, supabase);

  if (!isOwner) {
    return errorResponse(403, "FORBIDDEN", "Only trip owners can manage invites.");
  }

  const json = await request.json().catch(() => null);
  const validation = updateInviteSchema.safeParse(json);

  if (!validation.success) {
    return errorResponse(400, "VALIDATION_ERROR", "is_active must be a boolean.");
  }

  const { data: invite, error: updateError } = await supabase
    .from("trip_invites")
    .update({ is_active: validation.data.is_active })
    .eq("id", params.inviteId)
    .eq("trip_id", params.tripId)
    .select("id,trip_id,token,is_active,expires_at,created_at")
    .maybeSingle();

  if (updateError) {
    return errorResponse(500, "INTERNAL_ERROR", "Failed to update invite.");
  }

  if (!invite) {
    return errorResponse(404, "NOT_FOUND", "Invite not found.");
  }

  return NextResponse.json({ data: invite });
}
