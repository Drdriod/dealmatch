-- Limits how fast one signed-in person can post requests ("I need someone now" / bids).
--
-- PROBLEM: the app inserts requests straight into public.transactions. Nothing limits how many a
-- single account can post, so one account could flood providers with requests.
-- CHANGE: a BEFORE INSERT trigger that refuses a new request when the same requester has already
-- posted 5 in the last hour or has 10 still open. These two numbers (5 an hour, 10 open) were set stricter at the founder's request on 12 Dec; they are starting values chosen with
-- the founder, not a legal or commission rule; change them in this function if
-- they feel wrong. Service-role and admin inserts (no signed-in user) are not limited.
-- ROLLBACK: DROP TRIGGER trg_cap_request_posting ON public.transactions;
--           DROP FUNCTION public.fn_cap_request_posting();
-- DEPLOY: needs no app change. The app already shows a friendly message for database errors.

CREATE OR REPLACE FUNCTION public.fn_cap_request_posting()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_last_hour int;
  v_open      int;
BEGIN
  IF auth.uid() IS NULL OR NEW.requester_id IS NULL THEN
    RETURN NEW;
  END IF;
  IF NEW.model::text NOT IN ('NEAREST_AVAILABLE', 'MULTI_ATTRIBUTE_REVERSE') THEN
    RETURN NEW;
  END IF;

  -- One account at a time, so two quick posts cannot both pass the count.
  PERFORM pg_advisory_xact_lock(hashtextextended('post_request:' || NEW.requester_id::text, 0));

  SELECT count(*) FILTER (WHERE created_at > now() - interval '1 hour'),
         count(*) FILTER (WHERE status::text = 'OPEN')
    INTO v_last_hour, v_open
    FROM public.transactions
   WHERE requester_id = NEW.requester_id
     AND model::text IN ('NEAREST_AVAILABLE', 'MULTI_ATTRIBUTE_REVERSE');

  IF v_last_hour >= 5 THEN
    RAISE EXCEPTION 'You have posted a lot of requests in the last hour. Please wait a little before posting another.'
      USING ERRCODE = 'P0001';
  END IF;
  IF v_open >= 10 THEN
    RAISE EXCEPTION 'You have many open requests already. Close or complete some before posting another.'
      USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.fn_cap_request_posting() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_cap_request_posting ON public.transactions;
CREATE TRIGGER trg_cap_request_posting
  BEFORE INSERT ON public.transactions
  FOR EACH ROW EXECUTE FUNCTION public.fn_cap_request_posting();
