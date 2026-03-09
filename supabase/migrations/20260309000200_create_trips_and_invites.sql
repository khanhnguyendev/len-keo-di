-- Phase 2: Trips and invites foundation.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'trip_status') THEN
    CREATE TYPE public.trip_status AS ENUM ('planning', 'confirmed', 'archived');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'trip_member_role') THEN
    CREATE TYPE public.trip_member_role AS ENUM ('owner', 'member');
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS public.trips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
  description TEXT CHECK (description IS NULL OR char_length(description) <= 500),
  status public.trip_status NOT NULL DEFAULT 'planning',
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  selected_date_option_id UUID,
  selected_destination_option_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.trip_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID NOT NULL REFERENCES public.trips(id) ON DELETE RESTRICT,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  role public.trip_member_role NOT NULL DEFAULT 'member',
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (trip_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.trip_invites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID NOT NULL REFERENCES public.trips(id) ON DELETE RESTRICT,
  token TEXT NOT NULL UNIQUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS trips_created_by_idx ON public.trips(created_by);
CREATE INDEX IF NOT EXISTS trip_members_user_id_idx ON public.trip_members(user_id);
CREATE INDEX IF NOT EXISTS trip_invites_trip_id_idx ON public.trip_invites(trip_id);
CREATE INDEX IF NOT EXISTS trip_invites_token_idx ON public.trip_invites(token);

DROP TRIGGER IF EXISTS set_trips_updated_at ON public.trips;
CREATE TRIGGER set_trips_updated_at
BEFORE UPDATE ON public.trips
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.is_trip_member(target_trip_id UUID, target_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.trip_members tm
    WHERE tm.trip_id = target_trip_id
      AND tm.user_id = target_user_id
  );
$$;

CREATE OR REPLACE FUNCTION public.is_trip_owner(target_trip_id UUID, target_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.trip_members tm
    WHERE tm.trip_id = target_trip_id
      AND tm.user_id = target_user_id
      AND tm.role = 'owner'
  );
$$;

CREATE OR REPLACE FUNCTION public.get_invite_preview(invite_token TEXT)
RETURNS TABLE (
  trip_id UUID,
  trip_name TEXT,
  description TEXT,
  member_count BIGINT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    t.id AS trip_id,
    t.name AS trip_name,
    t.description,
    COUNT(tm.id)::BIGINT AS member_count
  FROM public.trip_invites ti
  JOIN public.trips t ON t.id = ti.trip_id
  LEFT JOIN public.trip_members tm ON tm.trip_id = t.id
  WHERE ti.token = invite_token
    AND ti.is_active = TRUE
  GROUP BY t.id, t.name, t.description;
$$;

CREATE OR REPLACE FUNCTION public.join_trip_by_token(invite_token TEXT)
RETURNS TABLE (
  trip_id UUID,
  already_member BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_user_id UUID := auth.uid();
  invite_trip_id UUID;
BEGIN
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'UNAUTHORIZED';
  END IF;

  SELECT ti.trip_id
  INTO invite_trip_id
  FROM public.trip_invites ti
  WHERE ti.token = invite_token
    AND ti.is_active = TRUE
  LIMIT 1;

  IF invite_trip_id IS NULL THEN
    RAISE EXCEPTION 'INVITE_NOT_FOUND';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.trip_members tm
    WHERE tm.trip_id = invite_trip_id
      AND tm.user_id = current_user_id
  ) THEN
    RETURN QUERY SELECT invite_trip_id, TRUE;
    RETURN;
  END IF;

  BEGIN
    INSERT INTO public.trip_members (trip_id, user_id, role)
    VALUES (invite_trip_id, current_user_id, 'member');
  EXCEPTION
    WHEN unique_violation THEN
      RETURN QUERY SELECT invite_trip_id, TRUE;
      RETURN;
  END;

  RETURN QUERY SELECT invite_trip_id, FALSE;
END;
$$;

REVOKE ALL ON FUNCTION public.get_invite_preview(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_invite_preview(TEXT) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.join_trip_by_token(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.join_trip_by_token(TEXT) TO authenticated;

ALTER TABLE public.trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_invites ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Trips are visible to trip members" ON public.trips;
CREATE POLICY "Trips are visible to trip members"
ON public.trips
FOR SELECT
USING (public.is_trip_member(id, auth.uid()));

DROP POLICY IF EXISTS "Authenticated users can create trips" ON public.trips;
CREATE POLICY "Authenticated users can create trips"
ON public.trips
FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL AND created_by = auth.uid());

DROP POLICY IF EXISTS "Trip owners can update trips" ON public.trips;
CREATE POLICY "Trip owners can update trips"
ON public.trips
FOR UPDATE
USING (created_by = auth.uid())
WITH CHECK (created_by = auth.uid());

DROP POLICY IF EXISTS "Trip members can view members in same trip" ON public.trip_members;
CREATE POLICY "Trip members can view members in same trip"
ON public.trip_members
FOR SELECT
USING (public.is_trip_member(trip_id, auth.uid()));

DROP POLICY IF EXISTS "Trip creators can add owner membership" ON public.trip_members;
CREATE POLICY "Trip creators can add owner membership"
ON public.trip_members
FOR INSERT
WITH CHECK (
  auth.uid() IS NOT NULL
  AND user_id = auth.uid()
  AND role = 'owner'
  AND EXISTS (
    SELECT 1
    FROM public.trips t
    WHERE t.id = trip_id
      AND t.created_by = auth.uid()
  )
);

DROP POLICY IF EXISTS "Trip owners can view invites" ON public.trip_invites;
CREATE POLICY "Trip owners can view invites"
ON public.trip_invites
FOR SELECT
USING (public.is_trip_owner(trip_id, auth.uid()));

DROP POLICY IF EXISTS "Trip owners can create invites" ON public.trip_invites;
CREATE POLICY "Trip owners can create invites"
ON public.trip_invites
FOR INSERT
WITH CHECK (
  auth.uid() IS NOT NULL
  AND created_by = auth.uid()
  AND public.is_trip_owner(trip_id, auth.uid())
);

DROP POLICY IF EXISTS "Trip owners can update invites" ON public.trip_invites;
CREATE POLICY "Trip owners can update invites"
ON public.trip_invites
FOR UPDATE
USING (public.is_trip_owner(trip_id, auth.uid()))
WITH CHECK (public.is_trip_owner(trip_id, auth.uid()));
