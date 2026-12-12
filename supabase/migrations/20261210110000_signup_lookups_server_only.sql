-- The four sign-up lookup functions were callable by anyone, signed in or not, straight from the
-- browser or a script (/rest/v1/rpc/...):
--   check_phone_exists, check_username_exists   tell a stranger whether a phone or username is registered
--   check_signup_conflicts                      also says whether an EMAIL is registered
--   check_device_exists                         returns an EMAIL address for a known device fingerprint
-- The app now asks the server instead (api/platform.js, resource signup-check): rate-limited,
-- yes or no only. Only the server's service role may call these functions from now on.
--
-- DEPLOY ORDER: the code that calls the server must be live BEFORE this runs, or the sign-up
-- form's live checks stop working (the form itself still signs people up; the database still
-- refuses duplicates).
--
-- Rollback:
--   GRANT EXECUTE ON FUNCTION public.check_phone_exists(text), public.check_username_exists(text),
--     public.check_device_exists(text), public.check_signup_conflicts(text, text, text) TO anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.check_phone_exists(text)                 FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.check_username_exists(text)              FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.check_device_exists(text)                FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.check_signup_conflicts(text, text, text) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.check_phone_exists(text)                 TO service_role;
GRANT EXECUTE ON FUNCTION public.check_username_exists(text)              TO service_role;
GRANT EXECUTE ON FUNCTION public.check_device_exists(text)                TO service_role;
GRANT EXECUTE ON FUNCTION public.check_signup_conflicts(text, text, text) TO service_role;
