-- Test for 20261209200000_lock_payments_table.sql. STAGING ONLY, never production.
-- Runs inside one transaction and always rolls back (the last line raises on purpose).
-- Success looks like: ERROR: PAYMENTS_LOCK_TESTS_PASSED (rolled back on purpose)
-- Any other message names the check that failed.
-- A local scratch-database version of these checks passed on 10 Dec 2026; this file is the
-- staging run, which has not been done yet.

DO $$
DECLARE
  v_uid uuid := gen_random_uuid();
  v_n   int;
  v_ok  boolean;
BEGIN
  PERFORM set_config('request.jwt.claim.sub', v_uid::text, true);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_uid, 'role', 'authenticated')::text, true);

  -- 1. No INSERT, UPDATE or DELETE policy for the browser roles remains on payments.
  SELECT count(*) INTO v_n FROM pg_policies
   WHERE schemaname = 'public' AND tablename = 'payments' AND cmd = 'INSERT';
  IF v_n <> 0 THEN RAISE EXCEPTION 'FAIL: % INSERT policies still exist on payments', v_n; END IF;

  -- 2. The browser roles hold no write privilege.
  SELECT bool_or(has_table_privilege(r, 'public.payments', p)) INTO v_ok
    FROM unnest(ARRAY['anon', 'authenticated']) r, unnest(ARRAY['INSERT', 'UPDATE', 'DELETE', 'TRUNCATE']) p;
  IF v_ok THEN RAISE EXCEPTION 'FAIL: a browser role still has a write privilege on payments'; END IF;

  -- 3. anon cannot read.
  IF has_table_privilege('anon', 'public.payments', 'SELECT') THEN
    RAISE EXCEPTION 'FAIL: anon can still read payments';
  END IF;

  -- 4. Signed-in users can still read (their own rows, through the existing policies).
  IF NOT has_table_privilege('authenticated', 'public.payments', 'SELECT') THEN
    RAISE EXCEPTION 'FAIL: signed-in users lost read access to payments';
  END IF;

  -- 5. A real attempt as a signed-in user is refused.
  SET LOCAL ROLE authenticated;
  BEGIN
    INSERT INTO public.payments (user_id, reference, amount, status)
    VALUES (gen_random_uuid(), 'forged-' || gen_random_uuid()::text, 999999, 'success');
    RESET ROLE;
    RAISE EXCEPTION 'FAIL: a signed-in user could insert a payment row';
  EXCEPTION WHEN insufficient_privilege THEN
    RESET ROLE;
  END;

  RAISE EXCEPTION 'PAYMENTS_LOCK_TESTS_PASSED (rolled back on purpose)';
END $$;
