import type { SupabaseClient } from "@supabase/supabase-js";

type TripSelectionRow = {
  selected_date_option_id: string | null;
};

type DateOptionRow = {
  id: string;
  trip_id: string;
  start_date: string;
  end_date: string;
  proposed_by: string;
  created_at: string;
};

type DateVoteRow = {
  date_option_id: string;
  user_id: string;
  created_at: string;
};

type ProfileRow = {
  id: string;
  display_name: string;
  avatar_url: string | null;
};

export type DateOptionVoter = {
  user_id: string;
  display_name: string;
  avatar_url: string | null;
  voted_at: string;
};

export type DateOptionListItem = {
  id: string;
  trip_id: string;
  start_date: string;
  end_date: string;
  proposed_by: {
    user_id: string;
    display_name: string;
    avatar_url: string | null;
  };
  vote_count: number;
  voted_by_me: boolean;
  is_selected: boolean;
  voters: DateOptionVoter[];
  created_at: string;
};

export type DateVoteSummary = {
  selected_date_option_id: string | null;
  total_options: number;
  total_votes: number;
  leading_option_ids: string[];
  options: Array<{
    id: string;
    start_date: string;
    end_date: string;
    proposed_by: {
      user_id: string;
      display_name: string;
      avatar_url: string | null;
    };
    vote_count: number;
    is_selected: boolean;
    voters: DateOptionVoter[];
    created_at: string;
  }>;
};

export type LoadDateVotingOptionsResult =
  | {
      ok: true;
      selectedDateOptionId: string | null;
      options: DateOptionListItem[];
    }
  | {
      ok: false;
      status: 404 | 500;
      code: "NOT_FOUND" | "INTERNAL_ERROR";
      message: string;
    };

export async function loadDateVotingOptions(
  supabase: SupabaseClient,
  tripId: string,
  userId: string,
): Promise<LoadDateVotingOptionsResult> {
  const { data: trip, error: tripError } = await supabase
    .from("trips")
    .select("selected_date_option_id")
    .eq("id", tripId)
    .maybeSingle();

  if (tripError) {
    return {
      ok: false,
      status: 500,
      code: "INTERNAL_ERROR",
      message: "Failed to fetch trip details.",
    };
  }

  const typedTrip = trip as TripSelectionRow | null;

  if (!typedTrip) {
    return {
      ok: false,
      status: 404,
      code: "NOT_FOUND",
      message: "Trip not found.",
    };
  }

  const { data: options, error: optionsError } = await supabase
    .from("trip_date_options")
    .select("id,trip_id,start_date,end_date,proposed_by,created_at")
    .eq("trip_id", tripId)
    .order("created_at", { ascending: true })
    .returns<DateOptionRow[]>();

  if (optionsError) {
    return {
      ok: false,
      status: 500,
      code: "INTERNAL_ERROR",
      message: "Failed to fetch date options.",
    };
  }

  const safeOptions = options ?? [];
  if (safeOptions.length === 0) {
    return {
      ok: true,
      selectedDateOptionId: typedTrip.selected_date_option_id,
      options: [],
    };
  }

  const optionIds = safeOptions.map((option) => option.id);
  const { data: votes, error: votesError } = await supabase
    .from("trip_date_votes")
    .select("date_option_id,user_id,created_at")
    .in("date_option_id", optionIds)
    .order("created_at", { ascending: true })
    .returns<DateVoteRow[]>();

  if (votesError) {
    return {
      ok: false,
      status: 500,
      code: "INTERNAL_ERROR",
      message: "Failed to fetch date votes.",
    };
  }

  const profileIds = new Set<string>();
  for (const option of safeOptions) {
    profileIds.add(option.proposed_by);
  }

  for (const vote of votes ?? []) {
    profileIds.add(vote.user_id);
  }

  const { data: profiles, error: profilesError } = await supabase
    .from("profiles")
    .select("id,display_name,avatar_url")
    .in("id", Array.from(profileIds))
    .returns<ProfileRow[]>();

  if (profilesError) {
    return {
      ok: false,
      status: 500,
      code: "INTERNAL_ERROR",
      message: "Failed to fetch member profiles.",
    };
  }

  const profileById = new Map((profiles ?? []).map((profile) => [profile.id, profile]));
  const votesByOption = new Map<string, DateVoteRow[]>();

  for (const vote of votes ?? []) {
    const existingVotes = votesByOption.get(vote.date_option_id) ?? [];
    existingVotes.push(vote);
    votesByOption.set(vote.date_option_id, existingVotes);
  }

  const mappedOptions: DateOptionListItem[] = safeOptions.map((option) => {
    const optionVotes = votesByOption.get(option.id) ?? [];
    const proposer = profileById.get(option.proposed_by);

    return {
      id: option.id,
      trip_id: option.trip_id,
      start_date: option.start_date,
      end_date: option.end_date,
      proposed_by: {
        user_id: option.proposed_by,
        display_name: proposer?.display_name ?? "Unknown",
        avatar_url: proposer?.avatar_url ?? null,
      },
      vote_count: optionVotes.length,
      voted_by_me: optionVotes.some((vote) => vote.user_id === userId),
      is_selected: typedTrip.selected_date_option_id === option.id,
      voters: optionVotes.map((vote) => {
        const voter = profileById.get(vote.user_id);
        return {
          user_id: vote.user_id,
          display_name: voter?.display_name ?? "Unknown",
          avatar_url: voter?.avatar_url ?? null,
          voted_at: vote.created_at,
        };
      }),
      created_at: option.created_at,
    };
  });

  return {
    ok: true,
    selectedDateOptionId: typedTrip.selected_date_option_id,
    options: mappedOptions,
  };
}

export function buildDateVoteSummary(
  selectedDateOptionId: string | null,
  options: DateOptionListItem[],
): DateVoteSummary {
  const totalVotes = options.reduce((sum, option) => sum + option.vote_count, 0);
  const highestVoteCount = options.reduce((max, option) => Math.max(max, option.vote_count), 0);
  const leadingOptionIds =
    highestVoteCount > 0 ? options.filter((option) => option.vote_count === highestVoteCount).map((option) => option.id) : [];

  return {
    selected_date_option_id: selectedDateOptionId,
    total_options: options.length,
    total_votes: totalVotes,
    leading_option_ids: leadingOptionIds,
    options: options.map((option) => ({
      id: option.id,
      start_date: option.start_date,
      end_date: option.end_date,
      proposed_by: option.proposed_by,
      vote_count: option.vote_count,
      is_selected: option.is_selected,
      voters: option.voters,
      created_at: option.created_at,
    })),
  };
}
