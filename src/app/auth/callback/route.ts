import { type EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

import { createServerSupabaseClient } from "@/lib/supabase/server";

function sanitizeRedirectPath(path: string | null): string {
  if (!path || !path.startsWith("/")) {
    return "/dashboard";
  }

  return path;
}

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const tokenHash = requestUrl.searchParams.get("token_hash");
  const type = requestUrl.searchParams.get("type");
  const nextPath = sanitizeRedirectPath(requestUrl.searchParams.get("next"));

  const supabase = await createServerSupabaseClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      const failureUrl = new URL("/auth/login", requestUrl.origin);
      failureUrl.searchParams.set("error", "Failed to sign in. Please try again.");
      failureUrl.searchParams.set("redirect", nextPath);

      return NextResponse.redirect(failureUrl);
    }
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: type as EmailOtpType,
    });

    if (error) {
      const failureUrl = new URL("/auth/login", requestUrl.origin);
      failureUrl.searchParams.set("error", "Magic link is invalid or expired. Please request a new one.");
      failureUrl.searchParams.set("redirect", nextPath);

      return NextResponse.redirect(failureUrl);
    }
  }

  return NextResponse.redirect(new URL(nextPath, requestUrl.origin));
}
