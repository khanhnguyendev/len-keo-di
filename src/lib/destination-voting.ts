import type { SupabaseClient } from "@supabase/supabase-js";

type TripSelectionRow = {
  selected_destination_option_id: string | null;
};

type DestinationOptionRow = {
  id: string;
  trip_id: string;
  name: string;
  description: string | null;
  proposed_by: string;
  created_at: string;
};

type DestinationVoteRow = {
  destination_option_id: string;
  user_id: string;
  created_at: string;
};

type ProfileRow = {
  id: string;
  display_name: string;
  avatar_url: string | null;
};

export type DestinationOptionVoter = {
  user_id: string;
  display_name: string;
  avatar_url: string | null;
  voted_at: string;
};

export type DestinationOptionListItem = {
  id: string;
  trip_id: string;
  name: string;
  description: string | null;
  proposed_by: {
    user_id: string;
    display_name: string;
    avatar_url: string | null;
  };
  vote_count: number;
  voted_by_me: boolean;
  is_selected: boolean;
  voters: DestinationOptionVoter[];
  created_at: string;
};

export type DestinationVoteSummary = {
  selected_destination_option_id: string | null;
  total_options: number;
  total_votes: number;
  leading_option_ids: string[];
  options: Array<{
    id: string;
    name: string;
    description: string | null;
    proposed_by: {
      user_id: string;
      display_name: string;
      avatar_url: string | null;
    };
    vote_count: number;
    is_selected: boolean;
    voters: DestinationOptionVoter[];
    created_at: string;
  }>;
};

export type LoadDestinationVotingOptionsResult =
  | {
      ok: true;
      selectedDestinationOptionId: string | null;
      options: DestinationOptionListItem[];
    }
  | {
      ok: false;
      status: 404 | 500;
      code: "NOT_FOUND" | "INTERNAL_ERROR";
      message: string;
    };

export async function loadDestinationVotingOptions(
  supabase: SupabaseClient,
  tripId: string,
  userId: string,
): Promise<LoadDestinationVotingOptionsResult> {
  const { data: trip, error: tripError } = await supabase
    .from("trips")
    .select("selected_destination_option_id")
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
    .from("destination_options")
    .select("id,trip_id,name,description,proposed_by,created_at")
    .eq("trip_id", tripId)
    .order("created_at", { ascending: true })
    .returns<DestinationOptionRow[]>();

  if (optionsError) {
    return {
      ok: false,
      status: 500,
      code: "INTERNAL_ERROR",
      message: "Failed to fetch destination options.",
    };
  }

  const safeOptions = options ?? [];
  if (safeOptions.length === 0) {
    return {
      ok: true,
      selectedDestinationOptionId: typedTrip.selected_destination_option_id,
      options: [],
    };
  }

  const optionIds = safeOptions.map((option) => option.id);
  const { data: votes, error: votesError } = await supabase
    .from("destination_votes")
    .select("destination_option_id,user_id,created_at")
    .in("destination_option_id", optionIds)
    .order("created_at", { ascending: true })
    .returns<DestinationVoteRow[]>();

  if (votesError) {
    return {
      ok: false,
      status: 500,
      code: "INTERNAL_ERROR",
      message: "Failed to fetch destination votes.",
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
  const votesByOption = new Map<string, DestinationVoteRow[]>();

  for (const vote of votes ?? []) {
    const existingVotes = votesByOption.get(vote.destination_option_id) ?? [];
    existingVotes.push(vote);
    votesByOption.set(vote.destination_option_id, existingVotes);
  }

  const mappedOptions: DestinationOptionListItem[] = safeOptions.map((option) => {
    const optionVotes = votesByOption.get(option.id) ?? [];
    const proposer = profileById.get(option.proposed_by);

    return {
      id: option.id,
      trip_id: option.trip_id,
      name: option.name,
      description: option.description,
      proposed_by: {
        user_id: option.proposed_by,
        display_name: proposer?.display_name ?? "Unknown",
        avatar_url: proposer?.avatar_url ?? null,
      },
      vote_count: optionVotes.length,
      voted_by_me: optionVotes.some((vote) => vote.user_id === userId),
      is_selected: typedTrip.selected_destination_option_id === option.id,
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
    selectedDestinationOptionId: typedTrip.selected_destination_option_id,
    options: mappedOptions,
  };
}

export function buildDestinationVoteSummary(
  selectedDestinationOptionId: string | null,
  options: DestinationOptionListItem[],
): DestinationVoteSummary {
  const totalVotes = options.reduce((sum, option) => sum + option.vote_count, 0);
  const highestVoteCount = options.reduce((max, option) => Math.max(max, option.vote_count), 0);
  const leadingOptionIds =
    highestVoteCount > 0
      ? options.filter((option) => option.vote_count === highestVoteCount).map((option) => option.id)
      : [];

  return {
    selected_destination_option_id: selectedDestinationOptionId,
    total_options: options.length,
    total_votes: totalVotes,
    leading_option_ids: leadingOptionIds,
    options: options.map((option) => ({
      id: option.id,
      name: option.name,
      description: option.description,
      proposed_by: option.proposed_by,
      vote_count: option.vote_count,
      is_selected: option.is_selected,
      voters: option.voters,
      created_at: option.created_at,
    })),
  };
}
