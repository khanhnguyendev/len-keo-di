import { NextResponse } from "next/server";

import { getAuthUser } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { profileUpdateSchema } from "@/lib/validation";

function errorResponse(status: number, code: string, message: string) {
  return NextResponse.json(
    {
      error: {
        code,
        message,
      },
    },
    { status },
  );
}

export async function GET() {
  const { user, error } = await getAuthUser();

  if (error || !user) {
    return errorResponse(401, "UNAUTHORIZED", "You must be signed in to access this resource.");
  }

  const supabase = await createServerSupabaseClient();
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id,email,display_name,avatar_url,created_at,updated_at")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    return errorResponse(500, "INTERNAL_ERROR", "Failed to fetch profile.");
  }

  if (!profile) {
    return errorResponse(404, "NOT_FOUND", "Profile has not been initialized yet.");
  }

  return NextResponse.json({ data: profile });
}

export async function PATCH(request: Request) {
  const { user, error } = await getAuthUser();

  if (error || !user) {
    return errorResponse(401, "UNAUTHORIZED", "You must be signed in to access this resource.");
  }

  const json = await request.json().catch(() => null);
  const validation = profileUpdateSchema.safeParse(json);

  if (!validation.success) {
    return errorResponse(400, "VALIDATION_ERROR", "display_name must be between 1 and 50 characters.");
  }

  const supabase = await createServerSupabaseClient();
  const { data: profile, error: updateError } = await supabase
    .from("profiles")
    .update({ display_name: validation.data.display_name })
    .eq("id", user.id)
    .select("id,email,display_name,avatar_url,created_at,updated_at")
    .maybeSingle();

  if (updateError) {
    return errorResponse(500, "INTERNAL_ERROR", "Failed to update profile.");
  }

  if (!profile) {
    return errorResponse(404, "NOT_FOUND", "Profile has not been initialized yet.");
  }

  return NextResponse.json({ data: profile });
}
