-- Test for 20261210100000_lock_profile_views.sql. STAGING ONLY, never production.
-- Read-only: it checks privileges and writes nothing.
-- Success looks like: ERROR: PROFILE_VIEWS_LOCK_TESTS_PASSED (nothing was changed)
-- A local scratch-database replica of the hole (update and delete of another user's profile
-- through the view, before the fix; blocked after) passed on 10 Dec 2026. This file is the
-- staging run, which has not been done yet.

DO $$
DECLARE
  v_view text;
  v_role text;
  v_priv text;
BEGIN
  FOREACH v_view IN ARRAY ARRAY['public.public_profiles', 'public.provider_stats'] LOOP
    FOREACH v_role IN ARRAY ARRAY['anon', 'authenticated'] LOOP
      FOREACH v_priv IN ARRAY ARRAY['INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER'] LOOP
        IF has_table_privilege(v_role, v_view, v_priv) THEN
          RAISE EXCEPTION 'FAIL: % still has % on %', v_role, v_priv, v_view;
        END IF;
      END LOOP;
      IF NOT has_table_privilege(v_role, v_view, 'SELECT') THEN
        RAISE EXCEPTION 'FAIL: % lost SELECT on %', v_role, v_view;
      END IF;
    END LOOP;
  END LOOP;
  RAISE EXCEPTION 'PROFILE_VIEWS_LOCK_TESTS_PASSED (nothing was changed)';
END $$;
