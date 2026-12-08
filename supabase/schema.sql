-- «Підхід»: схема бази Supabase.
-- Запускати один раз у Supabase → SQL Editor. Повторний запуск безпечний.
--
-- Хто що бачить (Row Level Security):
--   • кожен бачить і змінює лише свої записи;
--   • тренер бачить записи, профіль, програму й коментарі лише своїх учнів;
--   • учень підключається до тренера кодом (функція join_coach), напряму зв'язок створити не можна.

-- ───────── Таблиці ─────────

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  display_name text not null default '',
  is_coach boolean not null default false,
  coach_code text unique,
  created_at timestamptz not null default now()
);

-- Усі записи учня одним документом (той самий формат, що й копія даних у застосунку)
create table if not exists public.athlete_data (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at bigint not null default 0
);

create table if not exists public.coach_links (
  coach_id uuid not null references auth.users (id) on delete cascade,
  athlete_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (coach_id, athlete_id),
  check (coach_id <> athlete_id)
);
-- в учня один тренер
create unique index if not exists coach_links_one_coach on public.coach_links (athlete_id);

-- Програма (дні тренувань), яку тренер склав учню
create table if not exists public.programs (
  athlete_id uuid primary key references auth.users (id) on delete cascade,
  coach_id uuid references auth.users (id) on delete set null,
  days jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references auth.users (id) on delete cascade,
  author_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  exercise_id text,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists comments_athlete_day on public.comments (athlete_id, day);

-- ───────── Допоміжні функції ─────────

-- Чи я тренер цього учня
create or replace function public.is_coach_of(athlete uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from coach_links where coach_id = auth.uid() and athlete_id = athlete);
$$;

-- Чи це мій тренер
create or replace function public.is_my_coach(coach uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from coach_links where athlete_id = auth.uid() and coach_id = coach);
$$;

-- Профіль створюється сам при реєстрації
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email, display_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'display_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Увімкнути режим тренера: повертає код для учнів
create or replace function public.become_coach() returns text
language plpgsql security definer set search_path = public as $$
declare
  c text;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  select coach_code into c from profiles where id = auth.uid();
  if c is null then
    loop
      c := upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
      exit when not exists (select 1 from profiles where coach_code = c);
    end loop;
  end if;
  update profiles set is_coach = true, coach_code = c where id = auth.uid();
  return c;
end;
$$;

-- Вимкнути режим тренера (учні відключаються)
create or replace function public.stop_coach() returns void
language plpgsql security definer set search_path = public as $$
begin
  update profiles set is_coach = false where id = auth.uid();
  delete from coach_links where coach_id = auth.uid();
end;
$$;

-- Учень підключається до тренера за кодом
create or replace function public.join_coach(code text) returns json
language plpgsql security definer set search_path = public as $$
declare
  p profiles;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  select * into p from profiles where is_coach and coach_code = upper(trim(code));
  if p.id is null then raise exception 'coach_not_found'; end if;
  if p.id = auth.uid() then raise exception 'coach_is_self'; end if;
  delete from coach_links where athlete_id = auth.uid();
  insert into coach_links (coach_id, athlete_id) values (p.id, auth.uid());
  return json_build_object('id', p.id, 'display_name', p.display_name, 'email', p.email);
end;
$$;

-- Ім'я змінюємо лише через цю функцію (решту полів профілю користувач напряму не змінює)
create or replace function public.set_display_name(name text) returns void
language sql security definer set search_path = public as $$
  update profiles set display_name = left(trim(name), 60) where id = auth.uid();
$$;

revoke execute on function public.become_coach(), public.stop_coach(), public.join_coach(text), public.set_display_name(text) from anon, public;
grant execute on function public.become_coach(), public.stop_coach(), public.join_coach(text), public.set_display_name(text) to authenticated;

-- ───────── Права доступу (RLS) ─────────

alter table public.profiles enable row level security;
alter table public.athlete_data enable row level security;
alter table public.coach_links enable row level security;
alter table public.programs enable row level security;
alter table public.comments enable row level security;

-- профілі змінюються лише функціями вище
revoke insert, update, delete on public.profiles from anon, authenticated;

drop policy if exists "profiles: свій, учнів, тренера" on public.profiles;
create policy "profiles: свій, учнів, тренера" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_coach_of(id) or public.is_my_coach(id));

drop policy if exists "data: читати свої або учня" on public.athlete_data;
create policy "data: читати свої або учня" on public.athlete_data for select to authenticated
  using (user_id = auth.uid() or public.is_coach_of(user_id));
drop policy if exists "data: писати лише свої" on public.athlete_data;
create policy "data: писати лише свої" on public.athlete_data for insert to authenticated
  with check (user_id = auth.uid());
drop policy if exists "data: змінювати лише свої" on public.athlete_data;
create policy "data: змінювати лише свої" on public.athlete_data for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "data: видаляти лише свої" on public.athlete_data;
create policy "data: видаляти лише свої" on public.athlete_data for delete to authenticated
  using (user_id = auth.uid());

drop policy if exists "links: бачать обидва" on public.coach_links;
create policy "links: бачать обидва" on public.coach_links for select to authenticated
  using (coach_id = auth.uid() or athlete_id = auth.uid());
drop policy if exists "links: розірвати може кожен" on public.coach_links;
create policy "links: розірвати може кожен" on public.coach_links for delete to authenticated
  using (coach_id = auth.uid() or athlete_id = auth.uid());

drop policy if exists "programs: бачать учень і тренер" on public.programs;
create policy "programs: бачать учень і тренер" on public.programs for select to authenticated
  using (athlete_id = auth.uid() or public.is_coach_of(athlete_id));
drop policy if exists "programs: складає тренер" on public.programs;
create policy "programs: складає тренер" on public.programs for insert to authenticated
  with check (coach_id = auth.uid() and public.is_coach_of(athlete_id));
drop policy if exists "programs: змінює тренер" on public.programs;
create policy "programs: змінює тренер" on public.programs for update to authenticated
  using (public.is_coach_of(athlete_id)) with check (coach_id = auth.uid() and public.is_coach_of(athlete_id));
drop policy if exists "programs: прибирає тренер" on public.programs;
create policy "programs: прибирає тренер" on public.programs for delete to authenticated
  using (public.is_coach_of(athlete_id));

drop policy if exists "comments: бачать учень і тренер" on public.comments;
create policy "comments: бачать учень і тренер" on public.comments for select to authenticated
  using (athlete_id = auth.uid() or public.is_coach_of(athlete_id));
drop policy if exists "comments: пишуть учень і тренер" on public.comments;
create policy "comments: пишуть учень і тренер" on public.comments for insert to authenticated
  with check (author_id = auth.uid() and (athlete_id = auth.uid() or public.is_coach_of(athlete_id)));
drop policy if exists "comments: видаляє автор" on public.comments;
create policy "comments: видаляє автор" on public.comments for delete to authenticated
  using (author_id = auth.uid());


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


-- Forma: код для учня, якого тренер вів сам, і роль тренера при реєстрації

alter table public.clients add column if not exists invite_code text;
alter table public.clients add column if not exists claimed_by uuid references auth.users(id) on delete set null;
create unique index if not exists clients_invite_code on public.clients (invite_code);
create or replace function public.gen_client_code() returns text
language plpgsql security definer set search_path = public as $$
declare c text;
begin
  loop
    c := 'U' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 5));
    exit when not exists (select 1 from clients where invite_code = c) and not exists (select 1 from profiles where coach_code = c);
  end loop;
  return c;
end $$;
alter table public.clients alter column invite_code set default public.gen_client_code();
update public.clients set invite_code = public.gen_client_code() where invite_code is null;
create or replace function public.claim_client(code text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare cl clients;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  select * into cl from clients where invite_code = upper(trim(code)) and claimed_by is null;
  if not found then return null; end if;
  if cl.coach_id = auth.uid() then raise exception 'coach_is_self'; end if;
  delete from coach_links where athlete_id = auth.uid();
  insert into coach_links (coach_id, athlete_id) values (cl.coach_id, auth.uid());
  update clients set claimed_by = auth.uid(), updated_at = now() where id = cl.id;
  return jsonb_build_object('name', cl.name, 'data', cl.data);
end $$;
revoke execute on function public.claim_client(text), public.gen_client_code() from anon, public;
grant execute on function public.claim_client(text), public.gen_client_code() to authenticated;
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare c text;
begin
  insert into profiles (id, email, display_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'display_name', ''))
  on conflict (id) do nothing;
  if new.raw_user_meta_data ->> 'role' = 'coach' then
    loop
      c := upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
      exit when not exists (select 1 from profiles where coach_code = c);
    end loop;
    update profiles set is_coach = true, coach_code = c where id = new.id;
  end if;
  return new;
end $$;
