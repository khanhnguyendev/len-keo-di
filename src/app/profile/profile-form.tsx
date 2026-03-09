"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";

import { createBrowserSupabaseClient } from "@/lib/supabase/browser";

type Profile = {
  id: string;
  email: string;
  display_name: string;
  avatar_url: string | null;
};

type ApiError = {
  error?: {
    code?: string;
    message?: string;
  };
};

type ProfileFormProps = {
  initialProfile: Profile;
};

export function ProfileForm({ initialProfile }: ProfileFormProps) {
  const router = useRouter();
  const supabase = useMemo(() => createBrowserSupabaseClient(), []);

  const [name, setName] = useState(initialProfile.display_name);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setStatus(null);

    const response = await fetch("/api/profile", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ display_name: name }),
    });

    if (!response.ok) {
      const body = (await response.json()) as ApiError;
      setError(body.error?.message ?? "Failed to update profile.");
      setSaving(false);
      return;
    }

    setStatus("Profile updated successfully.");
    setSaving(false);
    router.refresh();
  };

  const onSignOut = async () => {
    await supabase.auth.signOut();
    router.push("/auth/login");
    router.refresh();
  };

  return (
    <div className="stack">
      {initialProfile.avatar_url ? (
        <Image
          alt="Avatar"
          height={72}
          src={initialProfile.avatar_url}
          style={{ borderRadius: "50%" }}
          unoptimized
          width={72}
        />
      ) : null}

      <form className="stack" onSubmit={onSave}>
        <label htmlFor="display_name">Display Name</label>
        <input
          id="display_name"
          maxLength={50}
          minLength={1}
          onChange={(event) => setName(event.target.value)}
          required
          type="text"
          value={name}
        />

        <label htmlFor="email">Email</label>
        <input disabled id="email" readOnly type="email" value={initialProfile.email} />

        <button className="button-primary" disabled={saving} type="submit">
          {saving ? "Saving..." : "Save"}
        </button>
      </form>

      {error ? <p className="error">{error}</p> : null}
      {status ? <p className="success">{status}</p> : null}

      <button className="button-secondary" onClick={onSignOut} type="button">
        Sign Out
      </button>
    </div>
  );
}
