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
