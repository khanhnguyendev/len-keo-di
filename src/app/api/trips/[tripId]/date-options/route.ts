import { NextResponse } from "next/server";

import { errorResponse } from "@/lib/api-response";
import { getAuthUser } from "@/lib/auth";
import { loadDateVotingOptions } from "@/lib/date-voting";
import { checkMembership } from "@/lib/membership";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createDateOptionSchema } from "@/lib/validation";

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

  const votingData = await loadDateVotingOptions(supabase, params.tripId, user.id);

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

  const supabase = await createServerSupabaseClient();
  const isMember = await checkMembership(params.tripId, user.id, supabase);

  if (!isMember) {
    return errorResponse(403, "FORBIDDEN", "You are not a member of this trip.");
  }

  const json = await request.json().catch(() => null);
  const validation = createDateOptionSchema.safeParse(json);

  if (!validation.success) {
    return errorResponse(400, "VALIDATION_ERROR", validation.error.issues[0]?.message ?? "Invalid date option payload.");
  }

  const { data: dateOption, error: createError } = await supabase
    .from("trip_date_options")
    .insert({
      trip_id: params.tripId,
      start_date: validation.data.start_date,
      end_date: validation.data.end_date,
      proposed_by: user.id,
    })
    .select("id,trip_id,start_date,end_date,proposed_by,created_at")
    .maybeSingle();

  if (createError?.code === "23514") {
    return errorResponse(400, "VALIDATION_ERROR", "End date cannot be before start date.");
  }

  if (createError) {
    return errorResponse(500, "INTERNAL_ERROR", "Failed to create date option.");
  }

  if (!dateOption) {
    return errorResponse(500, "INTERNAL_ERROR", "Failed to create date option.");
  }

  return NextResponse.json({ data: dateOption }, { status: 201 });
}
