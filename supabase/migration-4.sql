-- Фото прогресу окремо від записів: щоб звичайна синхронізація не тягала картинки щоразу.
create table if not exists public.photos (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  uri text not null,
  created_at timestamptz not null default now()
);
create index if not exists photos_user_idx on public.photos (user_id, day);
alter table public.photos enable row level security;

drop policy if exists "photos: свої або учня" on public.photos;
create policy "photos: свої або учня" on public.photos for select using (user_id = auth.uid() or public.is_coach_of(user_id));
drop policy if exists "photos: додавати свої" on public.photos;
create policy "photos: додавати свої" on public.photos for insert with check (user_id = auth.uid() and length(uri) < 1500000);
drop policy if exists "photos: видаляти свої" on public.photos;
create policy "photos: видаляти свої" on public.photos for delete using (user_id = auth.uid());

grant select, insert, delete on public.photos to authenticated;
