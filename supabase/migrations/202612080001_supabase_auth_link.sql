-- Link existing Entrelinhas accounts to Supabase Auth without changing their numeric IDs.
-- Apply once in the Supabase SQL Editor before deploying the updated Edge Function.
begin;

alter table public.users
  add column if not exists auth_user_id uuid
  references auth.users(id) on delete set null;

create unique index if not exists users_auth_user_id_unique
  on public.users(auth_user_id)
  where auth_user_id is not null;

commit;
