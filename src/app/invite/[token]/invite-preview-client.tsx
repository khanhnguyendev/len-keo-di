"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type InvitePreview = {
  trip_name: string;
  description: string | null;
  member_count: number;
};

type ApiError = {
  data?: {
    trip_id?: string;
  };
  error?: {
    code?: string;
    message?: string;
  };
};

type InvitePreviewClientProps = {
  token: string;
};

export function InvitePreviewClient({ token }: InvitePreviewClientProps) {
  const router = useRouter();

  const [preview, setPreview] = useState<InvitePreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadPreview = async () => {
      const response = await fetch(`/api/invites/${token}/preview`);
      const body = (await response.json()) as { data?: InvitePreview } & ApiError;

      if (!response.ok || !body.data) {
        setError(body.error?.message ?? "Invite not found.");
        setLoading(false);
        return;
      }

      setPreview(body.data);
      setLoading(false);
    };

    void loadPreview();
  }, [token]);

  const onJoin = async () => {
    setJoining(true);
    setError(null);

    const response = await fetch(`/api/invites/${token}/join`, {
      method: "POST",
    });

    const body = (await response.json()) as { data?: { trip_id: string } } & ApiError;

    if (response.status === 401) {
      router.push(`/auth/login?redirect=/invite/${token}`);
      return;
    }

    if (response.status === 409 && body.data?.trip_id) {
      router.push(`/trips/${body.data.trip_id}`);
      return;
    }

    if (!response.ok || !body.data) {
      setError(body.error?.message ?? "Failed to join trip.");
      setJoining(false);
      return;
    }

    router.push(`/trips/${body.data.trip_id}`);
  };

  if (loading) {
    return <p className="hint">Loading invite...</p>;
  }

  if (!preview) {
    return <p className="error">{error ?? "Invite not found."}</p>;
  }

  return (
    <section className="card stack" style={{ maxWidth: 620, margin: "0 auto" }}>
      <h1 style={{ margin: 0 }}>You&apos;re invited to {preview.trip_name}!</h1>

      {preview.description ? <p style={{ margin: 0 }}>{preview.description}</p> : null}

      <p className="hint" style={{ margin: 0 }}>
        Join {preview.member_count} trip member{preview.member_count === 1 ? "" : "s"} to plan together.
      </p>

      <div className="inline">
        <button className="button-primary" disabled={joining} onClick={onJoin} type="button">
          {joining ? "Joining..." : "Join Trip"}
        </button>
        <Link className="button-secondary" href="/auth/login">
          Sign In
        </Link>
      </div>

      {error ? <p className="error">{error}</p> : null}
    </section>
  );
}
