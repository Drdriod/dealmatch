-- Creates the private storage bucket that agent site-visit photos are uploaded to.
--
-- PROBLEM: the agent visit form (src/pages/Agent/VisitForm.jsx) uploads to a bucket called
-- 'verification-photos'. The storage policies for it exist in production, but the bucket itself was
-- never created (db/archive/agent-accountability.sql listed it as a manual dashboard step). Every
-- agent photo upload therefore fails with "Bucket not found".
-- CHANGE: creates the bucket as PRIVATE, 10 MB per file, images only. Nothing else changes; the
-- existing policies already limit who can upload (agents/admins, into their own folder is not
-- enforced there, see note) and who can read (admins, verifiers and the uploader).
-- NOTE: the upload policy checks the role but not the folder name. That is unchanged here and is a
-- separate small hardening item.
-- ROLLBACK: DELETE FROM storage.buckets WHERE id = 'verification-photos';  (only while it holds no files)
-- SAFE TO RE-RUN: does nothing if the bucket already exists.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('verification-photos', 'verification-photos', false, 10485760,
        ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'])
ON CONFLICT (id) DO NOTHING;
