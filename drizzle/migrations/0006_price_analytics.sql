ALTER TABLE public.sessions ADD COLUMN price_shown_usd integer, ADD COLUMN is_test boolean NOT NULL DEFAULT false;
ALTER TABLE public.events ADD COLUMN price_shown_usd integer, ADD COLUMN is_test boolean NOT NULL DEFAULT false, ADD COLUMN value_usd numeric;
ALTER TABLE public.early_access ADD COLUMN price_arm text, ADD COLUMN price_shown_usd integer, ADD COLUMN fair_price_usd numeric, ADD COLUMN call_opt_in boolean NOT NULL DEFAULT false;

DROP POLICY "public insert known events" ON public.events;
CREATE POLICY "public insert known events" ON public.events FOR INSERT TO anon, authenticated WITH CHECK (
  event_name IN ('age_confirm','alert_shown','alarm_triggered','booking_request','booking_start','call_opt_in','early_access_click','early_access_submit','early_access_view','fair_price_answered','fair_price_submit','meals_done','next_view','price_view','pricing_view','recipe_view','reserve_click','reserve_submit','safety_done','start_click','summary_print_click','summary_save_click','summary_view','support_group_click','symptoms_done','tried_done','welcome_view')
  AND (price_arm IS NULL OR price_arm IN ('A','B'))
  AND (price_shown_usd IS NULL OR price_shown_usd IN (99,199))
  AND (value_usd IS NULL OR (value_usd >= 0 AND value_usd <= 10000))
  AND (channel IS NULL OR channel ~ '^[a-z0-9_-]{1,40}$')
);

CREATE OR REPLACE FUNCTION public.start_session(p_id uuid, p_price_arm text, p_channel text, p_is_test boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF p_price_arm NOT IN ('A','B') THEN RAISE EXCEPTION 'bad arm'; END IF;
  INSERT INTO public.sessions (id, price_arm, price_shown_usd, channel, is_test)
  VALUES (p_id, p_price_arm, CASE WHEN p_price_arm = 'A' THEN 199 ELSE 99 END,
          CASE WHEN p_channel ~ '^[a-z0-9_-]{1,40}$' THEN p_channel ELSE 'direct' END, coalesce(p_is_test,false))
  ON CONFLICT (id) DO UPDATE SET
    price_arm = coalesce(public.sessions.price_arm, EXCLUDED.price_arm),
    price_shown_usd = coalesce(public.sessions.price_shown_usd, CASE WHEN coalesce(public.sessions.price_arm, EXCLUDED.price_arm) = 'A' THEN 199 ELSE 99 END),
    channel = coalesce(public.sessions.channel, EXCLUDED.channel),
    is_test = public.sessions.is_test OR EXCLUDED.is_test;
END $$;
REVOKE EXECUTE ON FUNCTION public.start_session(uuid, text, text, boolean) FROM public;
GRANT EXECUTE ON FUNCTION public.start_session(uuid, text, text, boolean) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.set_reservation_feedback(p_session_id uuid, p_fair_price_usd numeric, p_call_opt_in boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF p_fair_price_usd IS NOT NULL AND (p_fair_price_usd < 0 OR p_fair_price_usd > 10000) THEN RAISE EXCEPTION 'bad price'; END IF;
  UPDATE public.early_access SET
    fair_price_usd = coalesce(p_fair_price_usd, fair_price_usd),
    call_opt_in = call_opt_in OR coalesce(p_call_opt_in,false)
  WHERE session_id = p_session_id AND created_at > now() - interval '1 day';
END $$;
REVOKE EXECUTE ON FUNCTION public.set_reservation_feedback(uuid, numeric, boolean) FROM public;
GRANT EXECUTE ON FUNCTION public.set_reservation_feedback(uuid, numeric, boolean) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.early_access_fill()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  SELECT s.price_arm, s.price_shown_usd INTO NEW.price_arm, NEW.price_shown_usd FROM public.sessions s WHERE s.id = NEW.session_id;
  IF lower(NEW.email) = 'test@example.com' AND NEW.session_id IS NOT NULL THEN
    UPDATE public.sessions SET is_test = true WHERE id = NEW.session_id;
    UPDATE public.events SET is_test = true WHERE session_id = NEW.session_id;
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.early_access_fill() FROM public, anon, authenticated;
CREATE TRIGGER early_access_fill BEFORE INSERT ON public.early_access FOR EACH ROW EXECUTE FUNCTION public.early_access_fill();