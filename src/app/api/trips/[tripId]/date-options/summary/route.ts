import { NextResponse } from "next/server";

import { errorResponse } from "@/lib/api-response";
import { getAuthUser } from "@/lib/auth";
import { buildDateVoteSummary, loadDateVotingOptions } from "@/lib/date-voting";
import { checkMembership } from "@/lib/membership";
import { createServerSupabaseClient } from "@/lib/supabase/server";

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

  const summary = buildDateVoteSummary(votingData.selectedDateOptionId, votingData.options);

  return NextResponse.json({
    data: summary,
  });
}
