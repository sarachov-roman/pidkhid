-- Видалення власного акаунта з програми: зникає все (записи, фото, профіль, учні тренера, зв'язки, коментарі).
-- Усі таблиці посилаються на auth.users з on delete cascade, тож достатньо видалити користувача.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not_signed_in';
  end if;
  delete from auth.users where id = me;
end $$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
