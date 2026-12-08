-- Forma: фото профілю і учні без акаунта, яких тренер веде сам
alter table public.profiles add column if not exists avatar text;

create or replace function public.set_avatar(img text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if img is not null and (length(img) > 300000 or img not like 'data:image/%') then
    raise exception 'Фото завелике або не картинка';
  end if;
  update profiles set avatar = img where id = auth.uid();
end $$;
grant execute on function public.set_avatar(text) to authenticated;

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 80),
  avatar text check (avatar is null or (length(avatar) <= 300000 and avatar like 'data:image/%')),
  note text check (note is null or length(note) <= 2000),
  data jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists clients_coach_idx on public.clients (coach_id);
alter table public.clients enable row level security;
revoke all on public.clients from anon;
grant select, insert, update, delete on public.clients to authenticated;

drop policy if exists "clients: бачить свій тренер" on public.clients;
create policy "clients: бачить свій тренер" on public.clients for select to authenticated
  using (coach_id = auth.uid());
drop policy if exists "clients: додає тренер" on public.clients;
create policy "clients: додає тренер" on public.clients for insert to authenticated
  with check (coach_id = auth.uid() and exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_coach));
drop policy if exists "clients: змінює свій тренер" on public.clients;
create policy "clients: змінює свій тренер" on public.clients for update to authenticated
  using (coach_id = auth.uid()) with check (coach_id = auth.uid());
drop policy if exists "clients: видаляє свій тренер" on public.clients;
create policy "clients: видаляє свій тренер" on public.clients for delete to authenticated
  using (coach_id = auth.uid());
