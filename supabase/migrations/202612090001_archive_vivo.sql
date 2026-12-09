-- Arquivo Vivo: registros autobiográficos privados.
-- Acesso exclusivamente pelo backend Supabase (service role); sem políticas RLS para clientes.
begin;

create table if not exists public.archive_entries (
  id text primary key,
  user_id bigint not null references public.users(id) on delete cascade,
  entry_date text not null,
  title text not null,
  body_html text not null,
  excerpt text not null default '',
  movement_index integer not null default 5 check (movement_index between 0 and 5),
  is_special boolean not null default false,
  is_original boolean not null default false,
  source_order integer,
  media_items jsonb not null default '[]'::jsonb check (jsonb_typeof(media_items) = 'array'),
  editorial_note text,
  future_question text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists archive_entries_user_order_idx
  on public.archive_entries(user_id, source_order asc, created_at desc);

alter table public.archive_entries enable row level security;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'archive-media',
  'archive-media',
  false,
  12582912,
  array['image/jpeg','image/png','image/webp','image/gif']
)
on conflict (id) do update
set public = false,
    file_size_limit = 12582912,
    allowed_mime_types = excluded.allowed_mime_types;

commit;
