-- xmas-avelujo-invitation: esquema inicial.
-- Ejecutar en el SQL editor de Supabase (o con `supabase db push`).
--
-- Seguridad: RLS activado y SIN políticas. Ni la anon key ni la authenticated
-- pueden leer o escribir nada; todo pasa por el servidor de Next.js con la
-- service role key, que se salta RLS. Así un invitado no puede editar a otro
-- desde el navegador.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- updated_at automático
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Invitados
-- ---------------------------------------------------------------------------
create table if not exists public.guests (
  id                 uuid primary key default gen_random_uuid(),
  full_name          text        not null,
  email              text        not null default '',
  gender             text        check (gender in ('male', 'female')),
  plus_ones          int         not null default 0 check (plus_ones >= 0),
  is_courtesy        boolean     not null default false,
  courtesy_plus_ones int         not null default 0 check (courtesy_plus_ones >= 0),
  is_godparent       boolean     not null default false,
  is_attending       boolean,
  phone              text,
  gift_type          text        check (gift_type in ('fisico', 'efectivo', 'pago_movil', 'binance', 'paypal', 'otro')),
  gift_description   text,
  gift_amount_usd    numeric,
  gift_amount_bs     numeric,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

-- Correo único, pero varios invitados pueden no tener correo.
create unique index if not exists guests_email_unique
  on public.guests (email)
  where email <> '';

create index if not exists guests_created_at_idx on public.guests (created_at desc);

drop trigger if exists guests_set_updated_at on public.guests;
create trigger guests_set_updated_at
  before update on public.guests
  for each row execute function public.set_updated_at();

alter table public.guests enable row level security;

-- ---------------------------------------------------------------------------
-- Cuentas del panel (hash scrypt generado con `bun run password`)
-- ---------------------------------------------------------------------------
create table if not exists public.admin_users (
  username   text primary key check (username = lower(username) and username <> ''),
  role       text not null default 'ADMIN' check (role in ('ADMIN')),
  salt       text not null,
  pass_hash  text not null,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

-- ---------------------------------------------------------------------------
-- Importación atómica: reemplaza la lista completa en una transacción.
-- ---------------------------------------------------------------------------
create or replace function public.replace_guests(rows jsonb)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  inserted integer;
begin
  delete from public.guests where true;

  insert into public.guests (
    id, full_name, email, gender, plus_ones, is_courtesy, courtesy_plus_ones,
    is_godparent, is_attending, phone, gift_type, gift_description,
    gift_amount_usd, gift_amount_bs, created_at, updated_at
  )
  select
    r.id, r.full_name, coalesce(r.email, ''), r.gender, coalesce(r.plus_ones, 0),
    coalesce(r.is_courtesy, false), coalesce(r.courtesy_plus_ones, 0),
    coalesce(r.is_godparent, false), r.is_attending, r.phone, r.gift_type,
    r.gift_description, r.gift_amount_usd, r.gift_amount_bs,
    coalesce(r.created_at, now()), coalesce(r.updated_at, r.created_at, now())
  from jsonb_populate_recordset(null::public.guests, rows) as r;

  get diagnostics inserted = row_count;
  return inserted;
end;
$$;

-- Solo el servidor (service role) puede llamarla.
revoke all on function public.replace_guests(jsonb) from public, anon, authenticated;
grant execute on function public.replace_guests(jsonb) to service_role;
