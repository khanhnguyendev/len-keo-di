-- Phase 3: Date voting foundation.

CREATE TABLE IF NOT EXISTS public.trip_date_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID NOT NULL REFERENCES public.trips(id) ON DELETE RESTRICT,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL CHECK (end_date >= start_date),
  proposed_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.trip_date_votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date_option_id UUID NOT NULL REFERENCES public.trip_date_options(id) ON DELETE RESTRICT,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (date_option_id, user_id)
);

CREATE INDEX IF NOT EXISTS trip_date_options_trip_id_idx ON public.trip_date_options(trip_id);
CREATE INDEX IF NOT EXISTS trip_date_votes_date_option_id_idx ON public.trip_date_votes(date_option_id);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'trips_selected_date_option_id_fkey'
      AND conrelid = 'public.trips'::regclass
  ) THEN
    ALTER TABLE public.trips
    ADD CONSTRAINT trips_selected_date_option_id_fkey
    FOREIGN KEY (selected_date_option_id)
    REFERENCES public.trip_date_options(id)
    ON DELETE SET NULL;
  END IF;
END
$$;

ALTER TABLE public.trip_date_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_date_votes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Trip members can view date options" ON public.trip_date_options;
CREATE POLICY "Trip members can view date options"
ON public.trip_date_options
FOR SELECT
USING (public.is_trip_member(trip_id, auth.uid()));

DROP POLICY IF EXISTS "Trip members can add date options" ON public.trip_date_options;
CREATE POLICY "Trip members can add date options"
ON public.trip_date_options
FOR INSERT
WITH CHECK (
  auth.uid() IS NOT NULL
  AND proposed_by = auth.uid()
  AND public.is_trip_member(trip_id, auth.uid())
);

DROP POLICY IF EXISTS "Trip members can view date votes" ON public.trip_date_votes;
CREATE POLICY "Trip members can view date votes"
ON public.trip_date_votes
FOR SELECT
USING (
  EXISTS (
    SELECT 1
    FROM public.trip_date_options tdo
    WHERE tdo.id = date_option_id
      AND public.is_trip_member(tdo.trip_id, auth.uid())
  )
);

DROP POLICY IF EXISTS "Trip members can vote on date options" ON public.trip_date_votes;
CREATE POLICY "Trip members can vote on date options"
ON public.trip_date_votes
FOR INSERT
WITH CHECK (
  auth.uid() IS NOT NULL
  AND user_id = auth.uid()
  AND EXISTS (
    SELECT 1
    FROM public.trip_date_options tdo
    WHERE tdo.id = date_option_id
      AND public.is_trip_member(tdo.trip_id, auth.uid())
  )
);

DROP POLICY IF EXISTS "Users can remove their own date votes" ON public.trip_date_votes;
CREATE POLICY "Users can remove their own date votes"
ON public.trip_date_votes
FOR DELETE
USING (
  user_id = auth.uid()
  AND EXISTS (
    SELECT 1
    FROM public.trip_date_options tdo
    WHERE tdo.id = date_option_id
      AND public.is_trip_member(tdo.trip_id, auth.uid())
  )
);
