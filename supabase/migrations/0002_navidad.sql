-- xmas-avelujo-invitation: lectura de la carta y respuestas de los destinatarios.
-- Ejecutar en el SQL editor de Supabase después de 0001_init.sql.
-- Es idempotente: se puede volver a correr sin romper nada.

-- ---------------------------------------------------------------------------
-- Cuándo abrió cada destinatario su carta
-- ---------------------------------------------------------------------------
alter table public.guests
  add column if not exists opened_at      timestamptz,
  add column if not exists last_opened_at timestamptz,
  add column if not exists open_count     integer not null default 0 check (open_count >= 0);

-- Marca la apertura en una sola sentencia (sin carreras entre dos pestañas).
create or replace function public.mark_letter_opened(guest uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.guests
     set opened_at      = coalesce(opened_at, now()),
         last_opened_at = now(),
         open_count     = open_count + 1
   where id = guest;
$$;

revoke all on function public.mark_letter_opened(uuid) from public, anon, authenticated;
grant execute on function public.mark_letter_opened(uuid) to service_role;

-- ---------------------------------------------------------------------------
-- Respuestas escritas dentro de la carta
-- Una por destinatario (la puede editar); las del enlace general no tienen guest_id.
-- ---------------------------------------------------------------------------
create table if not exists public.letter_replies (
  id          uuid primary key default gen_random_uuid(),
  guest_id    uuid unique references public.guests (id) on delete cascade,
  author_name text        not null check (char_length(author_name) between 1 and 80),
  message     text        not null check (char_length(message) between 1 and 2000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists letter_replies_created_at_idx on public.letter_replies (created_at desc);

drop trigger if exists letter_replies_set_updated_at on public.letter_replies;
create trigger letter_replies_set_updated_at
  before update on public.letter_replies
  for each row execute function public.set_updated_at();

-- Igual que el resto: RLS sin políticas, solo el servidor (service role) entra.
alter table public.letter_replies enable row level security;
