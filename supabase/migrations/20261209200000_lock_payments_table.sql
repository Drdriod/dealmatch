-- C1: signed-in users could insert (and edit) rows in public.payments.
--
-- Two INSERT policies only checked that the caller was logged in, and the table grants let
-- 'authenticated' write every column, including status and amount. A user could therefore
-- invent "success" payments, which inflates the revenue dashboards and could pre-empt a
-- real reference. Payments are written by the server with the service role (which bypasses
-- row-level security), and no browser code writes this table, so nobody else needs write access.
--
-- Reads are untouched: users still see their own payments and staff still see all of them.
--
-- Rollback (only if something unexpectedly needs browser writes):
--   GRANT INSERT, UPDATE, DELETE ON public.payments TO authenticated;
--   CREATE POLICY "Service inserts payments" ON public.payments FOR INSERT
--     WITH CHECK ((SELECT auth.uid()) IS NOT NULL);

DROP POLICY IF EXISTS "Service inserts payments" ON public.payments;
DROP POLICY IF EXISTS "Service role inserts payments" ON public.payments;

REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.payments FROM anon, authenticated;
REVOKE SELECT ON public.payments FROM anon;
