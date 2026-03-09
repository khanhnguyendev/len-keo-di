"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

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
  members: TripMember[];
};

type InviteRecord = {
  id: string;
  trip_id: string;
  token: string;
  is_active: boolean;
  created_at: string;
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

export function TripDetailClient({ tripId, currentUserId }: TripDetailClientProps) {
  const [trip, setTrip] = useState<TripDetail | null>(null);
  const [isOwner, setIsOwner] = useState(false);
  const [invites, setInvites] = useState<InviteRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingTrip, setSavingTrip] = useState(false);
  const [creatingInvite, setCreatingInvite] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<(typeof STATUS_OPTIONS)[number]>("planning");

  const inviteOrigin = useMemo(() => {
    if (typeof window === "undefined") {
      return "";
    }

    return window.location.origin;
  }, []);

  useEffect(() => {
    const run = async () => {
      setLoading(true);
      setError(null);

      const tripResponse = await fetch(`/api/trips/${tripId}`);
      const tripBody = (await tripResponse.json()) as { data?: TripDetail } & ApiError;
      if (!tripResponse.ok || !tripBody.data) {
        setError(tripBody.error?.message ?? "Failed to load trip details.");
        setLoading(false);
        return;
      }

      setTrip(tripBody.data);
      const membership = tripBody.data.members.find((member) => member.user_id === currentUserId);
      const owner = membership?.role === "owner";
      setIsOwner(owner);
      setName(tripBody.data.name);
      setDescription(tripBody.data.description ?? "");
      setStatus(tripBody.data.status);

      if (!owner) {
        setInvites([]);
        setLoading(false);
        return;
      }

      const invitesResponse = await fetch(`/api/trips/${tripId}/invites`);
      const invitesBody = (await invitesResponse.json()) as { data?: InviteRecord[] } & ApiError;
      if (!invitesResponse.ok) {
        setError(invitesBody.error?.message ?? "Failed to load invites.");
        setLoading(false);
        return;
      }

      setInvites(invitesBody.data ?? []);
      setLoading(false);
    };

    void run();
  }, [currentUserId, tripId]);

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
