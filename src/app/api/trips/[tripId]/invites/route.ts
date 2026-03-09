import { randomUUID } from "crypto";

import { NextResponse } from "next/server";

import { errorResponse } from "@/lib/api-response";
import { getAuthUser } from "@/lib/auth";
import { checkOwnership } from "@/lib/membership";
import { createServerSupabaseClient } from "@/lib/supabase/server";

function generateInviteToken() {
  return randomUUID().replace(/-/g, "");
}

export async function GET(_request: Request, { params }: { params: { tripId: string } }) {
  const { user, error } = await getAuthUser();

  if (error || !user) {
    return errorResponse(401, "UNAUTHORIZED", "You must be signed in to access this resource.");
  }

  const supabase = await createServerSupabaseClient();
  const isOwner = await checkOwnership(params.tripId, user.id, supabase);

  if (!isOwner) {
    return errorResponse(403, "FORBIDDEN", "Only trip owners can manage invites.");
  }

  const { data: invites, error: invitesError } = await supabase
    .from("trip_invites")
    .select("id,trip_id,token,is_active,expires_at,created_at")
    .eq("trip_id", params.tripId)
    .order("created_at", { ascending: false });

  if (invitesError) {
    return errorResponse(500, "INTERNAL_ERROR", "Failed to fetch invites.");
  }

  return NextResponse.json({ data: invites ?? [] });
}

export async function POST(_request: Request, { params }: { params: { tripId: string } }) {
  const { user, error } = await getAuthUser();

  if (error || !user) {
    return errorResponse(401, "UNAUTHORIZED", "You must be signed in to access this resource.");
  }

  const supabase = await createServerSupabaseClient();
  const isOwner = await checkOwnership(params.tripId, user.id, supabase);

  if (!isOwner) {
    return errorResponse(403, "FORBIDDEN", "Only trip owners can manage invites.");
  }

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const token = generateInviteToken();
    const { data: invite, error: inviteError } = await supabase
      .from("trip_invites")
      .insert({
        trip_id: params.tripId,
        token,
        is_active: true,
        created_by: user.id,
        expires_at: null,
      })
      .select("id,trip_id,token,is_active,created_at")
      .maybeSingle();

    if (!inviteError && invite) {
      return NextResponse.json({ data: invite }, { status: 201 });
    }

    if (inviteError?.code !== "23505") {
      return errorResponse(500, "INTERNAL_ERROR", "Failed to create invite.");
    }
  }

  return errorResponse(500, "INTERNAL_ERROR", "Failed to generate a unique invite token.");
}
