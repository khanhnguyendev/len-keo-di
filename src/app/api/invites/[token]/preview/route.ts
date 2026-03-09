import { NextResponse } from "next/server";

import { errorResponse } from "@/lib/api-response";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(_request: Request, { params }: { params: { token: string } }) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.rpc("get_invite_preview", {
    invite_token: params.token,
  });

  if (error) {
    return errorResponse(500, "INTERNAL_ERROR", "Failed to load invite preview.");
  }

  const preview = Array.isArray(data) ? data[0] : null;

  if (!preview) {
    return errorResponse(404, "NOT_FOUND", "Invite not found or no longer active.");
  }

  return NextResponse.json({
    data: {
      trip_name: preview.trip_name,
      description: preview.description,
      member_count: Number(preview.member_count ?? 0),
    },
  });
}
