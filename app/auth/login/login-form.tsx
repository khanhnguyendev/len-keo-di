"use client";

import { useMemo, useState } from "react";

import { createBrowserSupabaseClient } from "@/lib/supabase/browser";

type LoginFormProps = {
  redirectTo: string;
  initialError?: string;
};

function sanitizeRedirect(value: string): string {
  return value.startsWith("/") ? value : "/dashboard";
}

export function LoginForm({ redirectTo, initialError }: LoginFormProps) {
  const supabase = useMemo(() => createBrowserSupabaseClient(), []);
  const safeRedirect = sanitizeRedirect(redirectTo);

  const [email, setEmail] = useState("");
  const [emailLoading, setEmailLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(initialError ?? null);

  const onGoogleLogin = async () => {
    if (typeof window === "undefined") {
      return;
    }

    setError(null);
    setMessage(null);
    setGoogleLoading(true);

    const callbackUrl = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeRedirect)}`;

    const { error: authError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: callbackUrl,
      },
    });

    if (authError) {
      setError(authError.message);
    }

    setGoogleLoading(false);
  };

  const onEmailLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (typeof window === "undefined") {
      return;
    }

    setError(null);
    setMessage(null);
    setEmailLoading(true);

    const callbackUrl = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeRedirect)}`;

    const { error: authError } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: callbackUrl,
      },
    });

    if (authError) {
      setError(authError.message);
    } else {
      setMessage("Magic link sent. Check your inbox to continue.");
      setEmail("");
    }

    setEmailLoading(false);
  };

  return (
    <div className="stack">
      <button
        className="button-primary"
        disabled={googleLoading || emailLoading}
        onClick={onGoogleLogin}
        type="button"
      >
        {googleLoading ? "Connecting..." : "Continue with Google"}
      </button>

      <form className="stack" onSubmit={onEmailLogin}>
        <label htmlFor="email">Magic Link via Email</label>
        <input
          autoComplete="email"
          id="email"
          name="email"
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          required
          type="email"
          value={email}
        />
        <button className="button-secondary" disabled={emailLoading || googleLoading} type="submit">
          {emailLoading ? "Sending..." : "Send Link"}
        </button>
      </form>

      {error ? <p className="error">{error}</p> : null}
      {message ? <p className="success">{message}</p> : null}
    </div>
  );
}
