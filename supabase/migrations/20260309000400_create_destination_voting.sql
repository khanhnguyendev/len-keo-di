-- Phase 4: Destination voting foundation.

CREATE TABLE IF NOT EXISTS public.destination_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID NOT NULL REFERENCES public.trips(id) ON DELETE RESTRICT,
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
  description TEXT CHECK (description IS NULL OR char_length(description) <= 500),
  proposed_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.destination_votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  destination_option_id UUID NOT NULL REFERENCES public.destination_options(id) ON DELETE RESTRICT,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (destination_option_id, user_id)
);

CREATE INDEX IF NOT EXISTS destination_options_trip_id_idx ON public.destination_options(trip_id);
CREATE INDEX IF NOT EXISTS destination_votes_destination_option_id_idx ON public.destination_votes(destination_option_id);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'trips_selected_destination_option_id_fkey'
      AND conrelid = 'public.trips'::regclass
  ) THEN
    ALTER TABLE public.trips
    ADD CONSTRAINT trips_selected_destination_option_id_fkey
    FOREIGN KEY (selected_destination_option_id)
    REFERENCES public.destination_options(id)
    ON DELETE SET NULL;
  END IF;
END
$$;

ALTER TABLE public.destination_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.destination_votes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Trip members can view destination options" ON public.destination_options;
CREATE POLICY "Trip members can view destination options"
ON public.destination_options
FOR SELECT
USING (public.is_trip_member(trip_id, auth.uid()));

DROP POLICY IF EXISTS "Trip members can add destination options" ON public.destination_options;
CREATE POLICY "Trip members can add destination options"
ON public.destination_options
FOR INSERT
WITH CHECK (
  auth.uid() IS NOT NULL
  AND proposed_by = auth.uid()
  AND public.is_trip_member(trip_id, auth.uid())
);

DROP POLICY IF EXISTS "Trip members can view destination votes" ON public.destination_votes;
CREATE POLICY "Trip members can view destination votes"
ON public.destination_votes
FOR SELECT
USING (
  EXISTS (
    SELECT 1
    FROM public.destination_options doo
    WHERE doo.id = destination_option_id
      AND public.is_trip_member(doo.trip_id, auth.uid())
  )
);

DROP POLICY IF EXISTS "Trip members can vote on destination options" ON public.destination_votes;
CREATE POLICY "Trip members can vote on destination options"
ON public.destination_votes
FOR INSERT
WITH CHECK (
  auth.uid() IS NOT NULL
  AND user_id = auth.uid()
  AND EXISTS (
    SELECT 1
    FROM public.destination_options doo
    WHERE doo.id = destination_option_id
      AND public.is_trip_member(doo.trip_id, auth.uid())
  )
);

DROP POLICY IF EXISTS "Users can remove their own destination votes" ON public.destination_votes;
CREATE POLICY "Users can remove their own destination votes"
ON public.destination_votes
FOR DELETE
USING (
  user_id = auth.uid()
  AND EXISTS (
    SELECT 1
    FROM public.destination_options doo
    WHERE doo.id = destination_option_id
      AND public.is_trip_member(doo.trip_id, auth.uid())
  )
);
