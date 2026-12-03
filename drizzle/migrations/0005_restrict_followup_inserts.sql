DROP POLICY IF EXISTS "public insert followup" ON public.reservation_followup;
CREATE POLICY "public insert followup" ON public.reservation_followup
FOR INSERT TO anon, authenticated
WITH CHECK (
  (fair_price IS NULL OR fair_price = ANY (ARRAY['Under $25','$25-$49','$50-$99','$100-$149','$150-$199','$200-$300','Not sure']))
  AND (call_email IS NULL OR (call_opt_in = true AND length(call_email) <= 255 AND call_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'))
  AND (fair_price IS NOT NULL OR call_opt_in IS NOT NULL)
);