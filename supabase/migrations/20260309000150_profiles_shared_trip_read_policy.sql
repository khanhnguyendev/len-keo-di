-- Phase 1 pre-Phase-2 fix:
-- Allow authenticated users to read profile rows for users who share at least one trip.

CREATE OR REPLACE FUNCTION public.can_read_profile(target_profile_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN FALSE;
  END IF;

  IF auth.uid() = target_profile_id THEN
    RETURN TRUE;
  END IF;

  -- trip_members is introduced in a later migration phase.
  IF to_regclass('public.trip_members') IS NULL THEN
    RETURN FALSE;
  END IF;

  RETURN EXISTS (
    SELECT 1
    FROM public.trip_members my_membership
    JOIN public.trip_members other_membership
      ON other_membership.trip_id = my_membership.trip_id
    WHERE my_membership.user_id = auth.uid()
      AND other_membership.user_id = target_profile_id
  );
END;
$$;

DROP POLICY IF EXISTS "Users can read shared trip member profiles" ON public.profiles;
CREATE POLICY "Users can read shared trip member profiles"
ON public.profiles
FOR SELECT
USING (public.can_read_profile(id));
