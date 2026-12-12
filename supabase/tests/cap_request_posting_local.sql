-- LOCAL scratch test only (defines a fake auth.uid and a minimal transactions table). Not for staging or production.
drop schema if exists auth cascade; create schema auth;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true),'')::uuid $$;
drop table if exists public.transactions cascade; drop type if exists tx_model, tx_status cascade;
create type tx_model as enum ('NEAREST_AVAILABLE','MULTI_ATTRIBUTE_REVERSE','PROPERTY_SALE');
create type tx_status as enum ('OPEN','FUNDED');
create table public.transactions (id bigserial primary key, model tx_model, status tx_status default 'OPEN', requester_id uuid, created_at timestamptz default now());
\i supabase/migrations/20261212100000_cap_request_posting.sql
do $$
declare a uuid := '00000000-0000-0000-0000-00000000000a'; b uuid := '00000000-0000-0000-0000-00000000000b'; i int; blocked boolean := false;
begin
  perform set_config('test.uid', a::text, false);
  for i in 1..10 loop insert into public.transactions(model,requester_id) values ('NEAREST_AVAILABLE',a); end loop;
  begin insert into public.transactions(model,requester_id) values ('NEAREST_AVAILABLE',a); exception when others then blocked := true; end;
  if not blocked then raise exception 'FAIL: 11th request in an hour was allowed'; end if;
  perform set_config('test.uid', b::text, false);
  insert into public.transactions(model,requester_id) values ('MULTI_ATTRIBUTE_REVERSE',b);
  perform set_config('test.uid', a::text, false);
  insert into public.transactions(model,requester_id) values ('PROPERTY_SALE',a);  -- other models unaffected
  perform set_config('test.uid', '', false);
  insert into public.transactions(model,requester_id) values ('NEAREST_AVAILABLE',a); -- service role: not limited
  -- old requests do not count toward the hourly limit
  update public.transactions set created_at = now() - interval '2 hours' where requester_id = a;
  perform set_config('test.uid', a::text, false);
  insert into public.transactions(model,requester_id) values ('NEAREST_AVAILABLE',a);
  -- 30 open limit
  perform set_config('test.uid', b::text, false);
  update public.transactions set created_at = now() - interval '2 hours' where requester_id = b;
  for i in 1..29 loop insert into public.transactions(model,requester_id,created_at) values ('NEAREST_AVAILABLE',b, now() - interval '3 hours'); end loop;
  blocked := false;
  begin insert into public.transactions(model,requester_id) values ('NEAREST_AVAILABLE',b); exception when others then blocked := true; end;
  if not blocked then raise exception 'FAIL: 31st open request was allowed'; end if;
  raise notice 'CAP_TESTS_PASSED';
end $$;
