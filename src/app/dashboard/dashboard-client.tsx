"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type TripSummary = {
  id: string;
  name: string;
  description: string | null;
  status: "planning" | "confirmed" | "archived";
  created_by: string;
  member_count: number;
  created_at: string;
  updated_at: string;
};

type ApiError = {
  error?: {
    code?: string;
    message?: string;
  };
};

export function DashboardClient() {
  const [trips, setTrips] = useState<TripSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const loadTrips = async () => {
    setLoading(true);
    setError(null);

    const response = await fetch("/api/trips");
    const body = (await response.json()) as { data?: TripSummary[] } & ApiError;

    if (!response.ok) {
      setError(body.error?.message ?? "Failed to load trips.");
      setLoading(false);
      return;
    }

    setTrips(body.data ?? []);
    setLoading(false);
  };

  useEffect(() => {
    void loadTrips();
  }, []);

  const onCreateTrip = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setCreating(true);
    setError(null);

    const response = await fetch("/api/trips", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name,
        description: description.trim().length > 0 ? description : null,
      }),
    });

    const body = (await response.json()) as { data?: TripSummary } & ApiError;

    if (!response.ok || !body.data) {
      setError(body.error?.message ?? "Failed to create trip.");
      setCreating(false);
      return;
    }

    const createdTrip = body.data;
    setTrips((current) => [{ ...createdTrip, member_count: 1 }, ...current]);
    setName("");
    setDescription("");
    setCreating(false);
  };

  return (
    <section className="card stack">
      <h1 style={{ margin: 0 }}>Your Trips</h1>
      <p className="hint" style={{ margin: 0 }}>
        Create a trip, then generate an invite from the trip detail page.
      </p>

      <form className="stack" onSubmit={onCreateTrip}>
        <label htmlFor="trip_name">Trip name</label>
        <input
          id="trip_name"
          maxLength={100}
          minLength={1}
          onChange={(event) => setName(event.target.value)}
          placeholder="Beach Weekend"
          required
          value={name}
        />

        <label htmlFor="trip_description">Description (optional)</label>
        <textarea
          id="trip_description"
          maxLength={500}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Optional notes"
          rows={3}
          value={description}
        />

        <button className="button-primary" disabled={creating} type="submit">
          {creating ? "Creating..." : "Create Trip"}
        </button>
      </form>

      {error ? <p className="error">{error}</p> : null}

      {loading ? <p className="hint">Loading trips...</p> : null}

      {!loading && trips.length === 0 ? (
        <div className="card" style={{ borderStyle: "dashed" }}>
          <p className="hint" style={{ margin: 0 }}>
            No trips yet. Create your first trip to start planning.
          </p>
        </div>
      ) : null}

      <div className="stack">
        {trips.map((trip) => (
          <article className="card stack" key={trip.id}>
            <div className="inline" style={{ justifyContent: "space-between" }}>
              <h2 style={{ margin: 0, fontSize: "1.2rem" }}>{trip.name}</h2>
              <span className="hint" style={{ textTransform: "capitalize" }}>
                {trip.status}
              </span>
            </div>

            {trip.description ? <p style={{ margin: 0 }}>{trip.description}</p> : null}

            <p className="hint" style={{ margin: 0 }}>
              Members: {trip.member_count}
            </p>

            <div className="inline">
              <Link className="button-secondary" href={`/trips/${trip.id}`}>
                Open Trip
              </Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
