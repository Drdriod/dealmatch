-- Signed-in users could write to other people's profiles through the public_profiles view.
--
-- public_profiles is a plain (SECURITY DEFINER style) view over public.profiles. A view like this
-- is automatically writable, and a write through it is checked against the VIEW OWNER's rights,
-- so the row-level security on profiles does not apply. The role 'authenticated' held INSERT,
-- UPDATE, DELETE and TRUNCATE on the view (the default privileges of new objects in the public
-- schema; the earlier 'REVOKE ALL ... FROM PUBLIC' did not remove grants made to authenticated).
-- Result: any signed-in user could change another user's name, bio, avatar, city or state, and
-- could try to delete another user's profile row. The triggers on profiles already stop role and
-- verification changes, which is why that part was not exploitable.
--
-- The app only reads these views (checked: every use is a SELECT). Reads are untouched.
-- provider_stats is not writable (it aggregates) but gets the same clean-up.
--
-- Rollback (should not be needed):
--   GRANT INSERT, UPDATE, DELETE ON public.public_profiles TO authenticated;

REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.public_profiles FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.provider_stats  FROM anon, authenticated;
GRANT SELECT ON public.public_profiles TO anon, authenticated;
GRANT SELECT ON public.provider_stats  TO anon, authenticated;
