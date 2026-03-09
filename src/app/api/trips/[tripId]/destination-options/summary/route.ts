import { NextResponse } from "next/server";

import { errorResponse } from "@/lib/api-response";
import { getAuthUser } from "@/lib/auth";
import { buildDestinationVoteSummary, loadDestinationVotingOptions } from "@/lib/destination-voting";
import { checkMembership } from "@/lib/membership";
import { createServerSupabaseClient } from "@/lib/supabase/server";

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

  const summary = buildDestinationVoteSummary(votingData.selectedDestinationOptionId, votingData.options);

  return NextResponse.json({
    data: summary,
  });
}
