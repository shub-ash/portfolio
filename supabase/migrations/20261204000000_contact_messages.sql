-- Contact form submissions.
-- RLS is enabled with NO policies: the anon/authenticated roles cannot read or
-- write this table at all. Only the `contact` Edge Function (service role) can.
create table if not exists public.contact_messages (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  name        text not null check (char_length(name) between 2 and 120),
  email       text not null check (char_length(email) between 5 and 254),
  message     text not null check (char_length(message) between 10 and 4000),
  ip_hash     text,
  user_agent  text
);

alter table public.contact_messages enable row level security;

create index if not exists contact_messages_ip_hash_created_at_idx
  on public.contact_messages (ip_hash, created_at desc);
