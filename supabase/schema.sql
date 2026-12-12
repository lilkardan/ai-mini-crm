-- AI Mini-CRM schema. Run once in Supabase → SQL Editor.
create table if not exists public.orders (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  customer    text not null,
  product     text not null,
  amount      numeric(12,2) not null default 0 check (amount >= 0),
  status      text not null default 'new'
              check (status in ('new','in_progress','shipped','completed','cancelled')),
  due_date    date,
  notes       text,
  created_at  timestamptz not null default now()
);

create index if not exists orders_user_created_idx on public.orders (user_id, created_at desc);

alter table public.orders enable row level security;

drop policy if exists "Users manage own orders" on public.orders;
create policy "Users manage own orders" on public.orders
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
