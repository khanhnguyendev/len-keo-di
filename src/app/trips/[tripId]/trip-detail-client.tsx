"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

const STATUS_OPTIONS = ["planning", "confirmed", "archived"] as const;

type TripMember = {
  user_id: string;
  display_name: string;
  avatar_url: string | null;
  role: "owner" | "member";
  joined_at: string;
};

type TripDetail = {
  id: string;
  name: string;
  description: string | null;
  status: (typeof STATUS_OPTIONS)[number];
  selected_date_option_id: string | null;
  selected_destination_option_id: string | null;
  members: TripMember[];
};

type InviteRecord = {
  id: string;
  trip_id: string;
  token: string;
  is_active: boolean;
  created_at: string;
};

type DateOptionVoter = {
  user_id: string;
  display_name: string;
  avatar_url: string | null;
  voted_at: string;
};

type DateOptionRecord = {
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

type DateVoteSummary = {
  selected_date_option_id: string | null;
  total_options: number;
  total_votes: number;
  leading_option_ids: string[];
};

type DestinationOptionVoter = {
  user_id: string;
  display_name: string;
  avatar_url: string | null;
  voted_at: string;
};

type DestinationOptionRecord = {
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

type DestinationVoteSummary = {
  selected_destination_option_id: string | null;
  total_options: number;
  total_votes: number;
  leading_option_ids: string[];
};

type ApiError = {
  error?: {
    code?: string;
    message?: string;
  };
};

type TripDetailClientProps = {
  tripId: string;
  currentUserId: string;
};

function formatDateRange(startDate: string, endDate: string) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return `${formatter.format(new Date(`${startDate}T00:00:00Z`))} - ${formatter.format(new Date(`${endDate}T00:00:00Z`))}`;
}

function calculateNights(startDate: string, endDate: string) {
  const start = new Date(`${startDate}T00:00:00Z`).getTime();
  const end = new Date(`${endDate}T00:00:00Z`).getTime();

  if (Number.isNaN(start) || Number.isNaN(end) || end < start) {
    return 0;
  }

  return Math.round((end - start) / (24 * 60 * 60 * 1000));
}

export function TripDetailClient({ tripId, currentUserId }: TripDetailClientProps) {
  const [trip, setTrip] = useState<TripDetail | null>(null);
  const [isOwner, setIsOwner] = useState(false);
  const [invites, setInvites] = useState<InviteRecord[]>([]);
  const [dateOptions, setDateOptions] = useState<DateOptionRecord[]>([]);
  const [dateSummary, setDateSummary] = useState<DateVoteSummary | null>(null);
  const [destinationOptions, setDestinationOptions] = useState<DestinationOptionRecord[]>([]);
  const [destinationSummary, setDestinationSummary] = useState<DestinationVoteSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [dateLoading, setDateLoading] = useState(true);
  const [destinationLoading, setDestinationLoading] = useState(true);
  const [savingTrip, setSavingTrip] = useState(false);
  const [creatingInvite, setCreatingInvite] = useState(false);
  const [addingDateOption, setAddingDateOption] = useState(false);
  const [addingDestinationOption, setAddingDestinationOption] = useState(false);
  const [votingOptionId, setVotingOptionId] = useState<string | null>(null);
  const [finalizingOptionId, setFinalizingOptionId] = useState<string | null>(null);
  const [votingDestinationOptionId, setVotingDestinationOptionId] = useState<string | null>(null);
  const [finalizingDestinationOptionId, setFinalizingDestinationOptionId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dateError, setDateError] = useState<string | null>(null);
  const [destinationError, setDestinationError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<(typeof STATUS_OPTIONS)[number]>("planning");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [destinationName, setDestinationName] = useState("");
  const [destinationDescription, setDestinationDescription] = useState("");

  const inviteOrigin = useMemo(() => {
    if (typeof window === "undefined") {
      return "";
    }

    return window.location.origin;
  }, []);

  const minSelectableDate = useMemo(() => {
    const now = new Date();
    const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
    return localDate.toISOString().slice(0, 10);
  }, []);

  const loadDateVoting = useCallback(async () => {
    setDateLoading(true);
    setDateError(null);

    const [optionsResponse, summaryResponse] = await Promise.all([
      fetch(`/api/trips/${tripId}/date-options`),
      fetch(`/api/trips/${tripId}/date-options/summary`),
    ]);

    const optionsBody = (await optionsResponse.json()) as { data?: DateOptionRecord[] } & ApiError;
    if (!optionsResponse.ok) {
      setDateOptions([]);
      setDateSummary(null);
      setDateError(optionsBody.error?.message ?? "Failed to load date options.");
      setDateLoading(false);
      return;
    }

    const summaryBody = (await summaryResponse.json()) as { data?: DateVoteSummary } & ApiError;
    if (!summaryResponse.ok || !summaryBody.data) {
      setDateOptions(optionsBody.data ?? []);
      setDateSummary(null);
      setDateError(summaryBody.error?.message ?? "Failed to load date vote summary.");
      setDateLoading(false);
      return;
    }

    setDateOptions(optionsBody.data ?? []);
    setDateSummary(summaryBody.data);
    setDateLoading(false);
  }, [tripId]);

  const loadDestinationVoting = useCallback(async () => {
    setDestinationLoading(true);
    setDestinationError(null);

    const [optionsResponse, summaryResponse] = await Promise.all([
      fetch(`/api/trips/${tripId}/destination-options`),
      fetch(`/api/trips/${tripId}/destination-options/summary`),
    ]);

    const optionsBody = (await optionsResponse.json()) as { data?: DestinationOptionRecord[] } & ApiError;
    if (!optionsResponse.ok) {
      setDestinationOptions([]);
      setDestinationSummary(null);
      setDestinationError(optionsBody.error?.message ?? "Failed to load destination options.");
      setDestinationLoading(false);
      return;
    }

    const summaryBody = (await summaryResponse.json()) as { data?: DestinationVoteSummary } & ApiError;
    if (!summaryResponse.ok || !summaryBody.data) {
      setDestinationOptions(optionsBody.data ?? []);
      setDestinationSummary(null);
      setDestinationError(summaryBody.error?.message ?? "Failed to load destination vote summary.");
      setDestinationLoading(false);
      return;
    }

    setDestinationOptions(optionsBody.data ?? []);
    setDestinationSummary(summaryBody.data);
    setDestinationLoading(false);
  }, [tripId]);

  useEffect(() => {
    const run = async () => {
      setLoading(true);
      setError(null);

      const tripResponse = await fetch(`/api/trips/${tripId}`);
      const tripBody = (await tripResponse.json()) as { data?: TripDetail } & ApiError;
      if (!tripResponse.ok || !tripBody.data) {
        setError(tripBody.error?.message ?? "Failed to load trip details.");
        setLoading(false);
        setDateLoading(false);
        setDestinationLoading(false);
        return;
      }

      setTrip(tripBody.data);
      const membership = tripBody.data.members.find((member) => member.user_id === currentUserId);
      const owner = membership?.role === "owner";
      setIsOwner(owner);
      setName(tripBody.data.name);
      setDescription(tripBody.data.description ?? "");
      setStatus(tripBody.data.status);

      if (owner) {
        const invitesResponse = await fetch(`/api/trips/${tripId}/invites`);
        const invitesBody = (await invitesResponse.json()) as { data?: InviteRecord[] } & ApiError;
        if (!invitesResponse.ok) {
          setError(invitesBody.error?.message ?? "Failed to load invites.");
          setLoading(false);
          setDateLoading(false);
          setDestinationLoading(false);
          return;
        }

        setInvites(invitesBody.data ?? []);
      } else {
        setInvites([]);
      }

      await Promise.all([loadDateVoting(), loadDestinationVoting()]);
      setLoading(false);
    };

    void run();
  }, [currentUserId, tripId, loadDateVoting, loadDestinationVoting]);

  const onUpdateTrip = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavingTrip(true);
    setError(null);

    const response = await fetch(`/api/trips/${tripId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name,
        description: description.trim().length > 0 ? description : null,
        status,
      }),
    });

    const body = (await response.json()) as { data?: TripDetail } & ApiError;

    if (!response.ok || !body.data) {
      setError(body.error?.message ?? "Failed to update trip.");
      setSavingTrip(false);
      return;
    }

    setTrip((current) =>
      current
        ? {
            ...current,
            name: body.data?.name ?? current.name,
            description: body.data?.description ?? current.description,
            status: body.data?.status ?? current.status,
          }
        : body.data ?? null,
    );

    setSavingTrip(false);
  };

  const onCreateInvite = async () => {
    setCreatingInvite(true);
    setError(null);

    const response = await fetch(`/api/trips/${tripId}/invites`, {
      method: "POST",
    });

    const body = (await response.json()) as { data?: InviteRecord } & ApiError;

    if (!response.ok || !body.data) {
      setError(body.error?.message ?? "Failed to create invite.");
      setCreatingInvite(false);
      return;
    }

    setInvites((current) => [body.data as InviteRecord, ...current]);
    setCreatingInvite(false);
  };

  const onToggleInvite = async (inviteId: string, isActive: boolean) => {
    setError(null);

    const response = await fetch(`/api/trips/${tripId}/invites/${inviteId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ is_active: !isActive }),
    });

    const body = (await response.json()) as { data?: InviteRecord } & ApiError;

    if (!response.ok || !body.data) {
      setError(body.error?.message ?? "Failed to update invite.");
      return;
    }

    setInvites((current) =>
      current.map((invite) =>
        invite.id === inviteId ? { ...invite, is_active: body.data?.is_active ?? invite.is_active } : invite,
      ),
    );
  };

  const onAddDateOption = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setDateError(null);
    setAddingDateOption(true);

    const response = await fetch(`/api/trips/${tripId}/date-options`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        start_date: startDate,
        end_date: endDate,
      }),
    });

    const body = (await response.json()) as { data?: DateOptionRecord } & ApiError;

    if (!response.ok) {
      setDateError(body.error?.message ?? "Failed to add date option.");
      setAddingDateOption(false);
      return;
    }

    setStartDate("");
    setEndDate("");
    await loadDateVoting();
    setAddingDateOption(false);
  };

  const onToggleDateVote = async (option: DateOptionRecord) => {
    setDateError(null);
    setVotingOptionId(option.id);

    const response = await fetch(`/api/trips/${tripId}/date-options/${option.id}/vote`, {
      method: option.voted_by_me ? "DELETE" : "POST",
    });

    const body = (await response.json()) as { data?: { message?: string } } & ApiError;

    if (!response.ok) {
      setDateError(body.error?.message ?? "Failed to save vote.");
      setVotingOptionId(null);
      return;
    }

    await loadDateVoting();
    setVotingOptionId(null);
  };

  const onSelectFinalDate = async (optionId: string) => {
    if (!isOwner) {
      return;
    }

    if (!window.confirm("Set these as the final dates for the trip?")) {
      return;
    }

    setDateError(null);
    setFinalizingOptionId(optionId);

    const response = await fetch(`/api/trips/${tripId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        selected_date_option_id: optionId,
      }),
    });

    const body = (await response.json()) as { data?: TripDetail } & ApiError;

    if (!response.ok || !body.data) {
      setDateError(body.error?.message ?? "Failed to finalize dates.");
      setFinalizingOptionId(null);
      return;
    }

    setTrip((current) => {
      if (!current) {
        return current;
      }

      return {
        ...current,
        selected_date_option_id: body.data?.selected_date_option_id ?? optionId,
      };
    });

    await loadDateVoting();
    setFinalizingOptionId(null);
  };

  const onAddDestinationOption = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setDestinationError(null);
    setAddingDestinationOption(true);

    const response = await fetch(`/api/trips/${tripId}/destination-options`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: destinationName,
        description: destinationDescription.trim().length > 0 ? destinationDescription : null,
      }),
    });

    const body = (await response.json()) as { data?: DestinationOptionRecord } & ApiError;

    if (!response.ok) {
      setDestinationError(body.error?.message ?? "Failed to add destination option.");
      setAddingDestinationOption(false);
      return;
    }

    setDestinationName("");
    setDestinationDescription("");
    await loadDestinationVoting();
    setAddingDestinationOption(false);
  };

  const onToggleDestinationVote = async (option: DestinationOptionRecord) => {
    setDestinationError(null);
    setVotingDestinationOptionId(option.id);

    const response = await fetch(`/api/trips/${tripId}/destination-options/${option.id}/vote`, {
      method: option.voted_by_me ? "DELETE" : "POST",
    });

    const body = (await response.json()) as { data?: { message?: string } } & ApiError;

    if (!response.ok) {
      setDestinationError(body.error?.message ?? "Failed to save vote.");
      setVotingDestinationOptionId(null);
      return;
    }

    await loadDestinationVoting();
    setVotingDestinationOptionId(null);
  };

  const onSelectFinalDestination = async (optionId: string) => {
    if (!isOwner) {
      return;
    }

    if (!window.confirm("Set this as the final destination for the trip?")) {
      return;
    }

    setDestinationError(null);
    setFinalizingDestinationOptionId(optionId);

    const response = await fetch(`/api/trips/${tripId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        selected_destination_option_id: optionId,
      }),
    });

    const body = (await response.json()) as { data?: TripDetail } & ApiError;

    if (!response.ok || !body.data) {
      setDestinationError(body.error?.message ?? "Failed to finalize destination.");
      setFinalizingDestinationOptionId(null);
      return;
    }

    setTrip((current) => {
      if (!current) {
        return current;
      }

      return {
        ...current,
        selected_destination_option_id: body.data?.selected_destination_option_id ?? optionId,
      };
    });

    await loadDestinationVoting();
    setFinalizingDestinationOptionId(null);
  };

  if (loading) {
    return <p className="hint">Loading trip...</p>;
  }

  if (!trip) {
    return <p className="error">Trip not found or you do not have access.</p>;
  }

  return (
    <div className="stack">
      <section className="card stack">
        <div className="inline" style={{ justifyContent: "space-between" }}>
          <h1 style={{ margin: 0 }}>{trip.name}</h1>
          <Link className="button-secondary" href="/dashboard">
            Back to Dashboard
          </Link>
        </div>

        <p className="hint" style={{ margin: 0 }}>
          Status: <span style={{ textTransform: "capitalize" }}>{trip.status}</span>
        </p>

        <form className="stack" onSubmit={onUpdateTrip}>
          <label htmlFor="trip_name">Trip name</label>
          <input
            id="trip_name"
            maxLength={100}
            minLength={1}
            onChange={(event) => setName(event.target.value)}
            required
            value={name}
          />

          <label htmlFor="trip_description">Description</label>
          <textarea
            id="trip_description"
            maxLength={500}
            onChange={(event) => setDescription(event.target.value)}
            rows={3}
            value={description}
          />

          <label htmlFor="trip_status">Status</label>
          <select
            id="trip_status"
            onChange={(event) => setStatus(event.target.value as (typeof STATUS_OPTIONS)[number])}
            value={status}
          >
            {STATUS_OPTIONS.map((statusOption) => (
              <option key={statusOption} value={statusOption}>
                {statusOption}
              </option>
            ))}
          </select>

          <button className="button-primary" disabled={savingTrip} type="submit">
            {savingTrip ? "Saving..." : "Save Trip"}
          </button>
        </form>

        {error ? <p className="error">{error}</p> : null}
      </section>

      <section className="card stack">
        <div className="inline" style={{ justifyContent: "space-between" }}>
          <h2 style={{ margin: 0 }}>Where are we going?</h2>
          {destinationSummary ? (
            <span className="hint">
              {destinationSummary.total_votes} votes across {destinationSummary.total_options} option
              {destinationSummary.total_options === 1 ? "" : "s"}
            </span>
          ) : null}
        </div>

        {destinationSummary && destinationSummary.leading_option_ids.length > 0 ? (
          <p className="hint" style={{ margin: 0 }}>
            {destinationSummary.leading_option_ids.length > 1 ? "Tie for top choice right now." : "Top choice emerging."}
          </p>
        ) : null}

        <form className="stack" onSubmit={onAddDestinationOption}>
          <label htmlFor="destination_name">Destination Name</label>
          <input
            id="destination_name"
            maxLength={100}
            minLength={1}
            onChange={(event) => setDestinationName(event.target.value)}
            required
            value={destinationName}
          />

          <label htmlFor="destination_description">Description (optional)</label>
          <textarea
            id="destination_description"
            maxLength={500}
            onChange={(event) => setDestinationDescription(event.target.value)}
            rows={3}
            value={destinationDescription}
          />

          <button className="button-primary" disabled={addingDestinationOption} type="submit">
            {addingDestinationOption ? "Adding..." : "Suggest Destination"}
          </button>
        </form>

        {destinationError ? <p className="error">{destinationError}</p> : null}

        {destinationLoading ? <p className="hint">Loading destination options...</p> : null}

        {!destinationLoading && destinationOptions.length === 0 ? (
          <div className="card" style={{ borderStyle: "dashed" }}>
            <p className="hint" style={{ margin: 0 }}>
              No destinations proposed yet. Where&apos;s the next adventure?
            </p>
          </div>
        ) : null}

        <div className="stack">
          {destinationOptions.map((option) => {
            const isVoteBusy = votingDestinationOptionId === option.id;
            const isFinalizeBusy = finalizingDestinationOptionId === option.id;

            return (
              <article
                className="card stack"
                key={option.id}
                style={
                  option.is_selected
                    ? {
                        borderColor: "#16a34a",
                        boxShadow: "0 0 0 2px rgba(22, 163, 74, 0.25)",
                      }
                    : undefined
                }
              >
                <div className="inline" style={{ justifyContent: "space-between" }}>
                  <h3 style={{ margin: 0 }}>{option.name}</h3>
                  {option.is_selected ? (
                    <span className="success" style={{ fontWeight: 700 }}>
                      FINAL DESTINATION
                    </span>
                  ) : null}
                </div>

                {option.description ? (
                  <p style={{ margin: 0 }}>{option.description}</p>
                ) : (
                  <p className="hint" style={{ margin: 0 }}>
                    No description provided.
                  </p>
                )}

                <p className="hint" style={{ margin: 0 }}>
                  Proposed by {option.proposed_by.display_name}
                </p>

                <p style={{ margin: 0, fontWeight: 600 }}>Votes: {option.vote_count}</p>

                <p className="hint" style={{ margin: 0 }}>
                  {option.voters.length > 0
                    ? `Voters: ${option.voters.map((voter) => voter.display_name).join(", ")}`
                    : "No votes yet."}
                </p>

                <div className="inline">
                  <button
                    className={option.voted_by_me ? "button-primary" : "button-secondary"}
                    disabled={isVoteBusy || finalizingDestinationOptionId !== null}
                    onClick={() => onToggleDestinationVote(option)}
                    type="button"
                  >
                    {isVoteBusy ? "Saving..." : option.voted_by_me ? "Unvote" : "Vote"}
                  </button>

                  {isOwner ? (
                    <button
                      className={option.is_selected ? "button-secondary" : "button-primary"}
                      disabled={isFinalizeBusy || votingDestinationOptionId !== null}
                      onClick={() => onSelectFinalDestination(option.id)}
                      type="button"
                    >
                      {isFinalizeBusy
                        ? "Saving..."
                        : option.is_selected
                          ? "Selected"
                          : "Select as Final Destination"}
                    </button>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="card stack">
        <div className="inline" style={{ justifyContent: "space-between" }}>
          <h2 style={{ margin: 0 }}>When are we going?</h2>
          {dateSummary ? (
            <span className="hint">
              {dateSummary.total_votes} votes across {dateSummary.total_options} option
              {dateSummary.total_options === 1 ? "" : "s"}
            </span>
          ) : null}
        </div>

        <form className="stack" onSubmit={onAddDateOption}>
          <div className="inline" style={{ alignItems: "flex-end" }}>
            <div style={{ flex: "1 1 12rem" }}>
              <label htmlFor="date_start">Start Date</label>
              <input
                id="date_start"
                min={minSelectableDate}
                onChange={(event) => setStartDate(event.target.value)}
                required
                type="date"
                value={startDate}
              />
            </div>
            <div style={{ flex: "1 1 12rem" }}>
              <label htmlFor="date_end">End Date</label>
              <input
                id="date_end"
                min={startDate || minSelectableDate}
                onChange={(event) => setEndDate(event.target.value)}
                required
                type="date"
                value={endDate}
              />
            </div>
          </div>

          <button className="button-primary" disabled={addingDateOption} type="submit">
            {addingDateOption ? "Adding..." : "Add Date Proposal"}
          </button>
        </form>

        {dateError ? <p className="error">{dateError}</p> : null}

        {dateLoading ? <p className="hint">Loading date options...</p> : null}

        {!dateLoading && dateOptions.length === 0 ? (
          <div className="card" style={{ borderStyle: "dashed" }}>
            <p className="hint" style={{ margin: 0 }}>
              No dates suggested yet. When should we go?
            </p>
          </div>
        ) : null}

        <div className="stack">
          {dateOptions.map((option) => {
            const nights = calculateNights(option.start_date, option.end_date);
            const canVote = !option.is_selected;
            const isVoteBusy = votingOptionId === option.id;
            const isFinalizeBusy = finalizingOptionId === option.id;

            return (
              <article
                className="card stack"
                key={option.id}
                style={
                  option.is_selected
                    ? {
                        borderColor: "#16a34a",
                        boxShadow: "0 0 0 2px rgba(22, 163, 74, 0.25)",
                      }
                    : undefined
                }
              >
                <div className="inline" style={{ justifyContent: "space-between" }}>
                  <h3 style={{ margin: 0 }}>{formatDateRange(option.start_date, option.end_date)}</h3>
                  {option.is_selected ? (
                    <span className="success" style={{ fontWeight: 700 }}>
                      OFFICIAL DATES
                    </span>
                  ) : null}
                </div>

                <p className="hint" style={{ margin: 0 }}>
                  {nights} night{nights === 1 ? "" : "s"} • Suggested by {option.proposed_by.display_name}
                </p>

                <p style={{ margin: 0, fontWeight: 600 }}>Votes: {option.vote_count}</p>

                <p className="hint" style={{ margin: 0 }}>
                  {option.voters.length > 0
                    ? `Voters: ${option.voters.map((voter) => voter.display_name).join(", ")}`
                    : "No votes yet."}
                </p>

                <div className="inline">
                  {canVote ? (
                    <button
                      className={option.voted_by_me ? "button-primary" : "button-secondary"}
                      disabled={isVoteBusy || finalizingOptionId !== null}
                      onClick={() => onToggleDateVote(option)}
                      type="button"
                    >
                      {isVoteBusy ? "Saving..." : option.voted_by_me ? "Unvote" : "Vote"}
                    </button>
                  ) : (
                    <button className="button-secondary" disabled type="button">
                      Voting closed for selected date
                    </button>
                  )}

                  {isOwner ? (
                    <button
                      className={option.is_selected ? "button-secondary" : "button-primary"}
                      disabled={isFinalizeBusy || votingOptionId !== null}
                      onClick={() => onSelectFinalDate(option.id)}
                      type="button"
                    >
                      {isFinalizeBusy
                        ? "Saving..."
                        : option.is_selected
                          ? "Selected"
                          : "Select as Final"}
                    </button>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="card stack">
        <div className="inline" style={{ justifyContent: "space-between" }}>
          <h2 style={{ margin: 0 }}>Members</h2>
          <span className="hint">{trip.members.length} total</span>
        </div>

        <div className="stack">
          {trip.members.map((member) => (
            <div className="inline" key={member.user_id} style={{ justifyContent: "space-between" }}>
              <span>
                {member.display_name} <span className="hint">({member.role})</span>
              </span>
            </div>
          ))}
        </div>
      </section>

      {isOwner ? (
        <section className="card stack">
          <div className="inline" style={{ justifyContent: "space-between" }}>
            <h2 style={{ margin: 0 }}>Invites</h2>
            <button className="button-primary" disabled={creatingInvite} onClick={onCreateInvite} type="button">
              {creatingInvite ? "Creating..." : "Generate Invite"}
            </button>
          </div>

          {invites.length === 0 ? (
            <p className="hint" style={{ margin: 0 }}>
              No invites yet.
            </p>
          ) : null}

          <div className="stack">
            {invites.map((invite) => (
              <article className="card stack" key={invite.id}>
                <p className="hint" style={{ margin: 0, wordBreak: "break-all" }}>
                  {inviteOrigin ? `${inviteOrigin}/invite/${invite.token}` : invite.token}
                </p>
                <div className="inline" style={{ justifyContent: "space-between" }}>
                  <span className="hint">{invite.is_active ? "Active" : "Inactive"}</span>
                  <button
                    className="button-secondary"
                    onClick={() => onToggleInvite(invite.id, invite.is_active)}
                    type="button"
                  >
                    Set {invite.is_active ? "Inactive" : "Active"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
