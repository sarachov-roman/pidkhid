-- Перевірка для нових людей: реєстрація, доступ лише до своїх даних, тренер і учні.
-- Усе відбувається в одному блоці й наприкінці скасовується (raise exception), у базі нічого не лишається.
do $$
declare
  a uuid := '11111111-1111-4111-8111-111111111111'; -- новий учень
  b uuid := '22222222-2222-4222-8222-222222222222'; -- новий тренер
  c uuid := '33333333-3333-4333-8333-333333333333'; -- учень, якого тренер завів сам, а потім той зареєструвався
  out text := '';
  n int;
  s text;
  code_b text;
  inv text;
  r json;
  rj jsonb;
begin
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  values
    ('00000000-0000-0000-0000-000000000000', a, 'authenticated', 'authenticated', 't-athlete@forma.test', '', now(), '{}', '{"display_name":"Тест Учень","role":"athlete"}', now(), now()),
    ('00000000-0000-0000-0000-000000000000', b, 'authenticated', 'authenticated', 't-coach@forma.test', '', now(), '{}', '{"display_name":"Тест Тренер","role":"coach"}', now(), now()),
    ('00000000-0000-0000-0000-000000000000', c, 'authenticated', 'authenticated', 't-new@forma.test', '', now(), '{}', '{"display_name":"Тест Новий"}', now(), now());

  select count(*), string_agg(display_name || ' coach=' || is_coach || ' code=' || coalesce(coach_code, '-'), '; ') into n, s from public.profiles where id in (a, b, c);
  out := out || format(E'\n01 %s профілі створились сами: %s', case when n = 3 then 'OK ' else 'FAIL' end, s);
  select coach_code into code_b from public.profiles where id = b;
  out := out || format(E'\n02 %s тренер одразу має код: %s', case when code_b is not null then 'OK ' else 'FAIL' end, coalesce(code_b, 'нема'));
  if code_b is null then
    -- якщо код не дали при реєстрації, тренер отримує його кнопкою
    perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
    set local role authenticated;
    code_b := public.become_coach();
    reset role;
    out := out || format(E'\n02b    код після become_coach: %s', code_b);
  end if;

  -- === учень A ===
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin
    insert into public.athlete_data (user_id, data, updated_at) values (a, '{"sessions":[]}', 1);
    out := out || E'\n03 OK  учень записує свої дані';
  exception when others then out := out || E'\n03 FAIL учень не може записати свої: ' || sqlerrm; end;
  begin
    insert into public.athlete_data (user_id, data, updated_at) values (b, '{}', 1);
    out := out || E'\n04 FAIL учень записав у чужі дані!';
  exception when others then out := out || E'\n04 OK  чужі дані записати не можна'; end;
  select count(*) into n from public.athlete_data;
  out := out || format(E'\n05 %s учень бачить лише свої записи (%s)', case when n = 1 then 'OK ' else 'FAIL' end, n);
  select count(*) into n from public.profiles;
  out := out || format(E'\n06 %s учень бачить лише свій профіль (%s)', case when n = 1 then 'OK ' else 'FAIL' end, n);
  select count(*) into n from public.clients;
  out := out || format(E'\n07 %s учень не бачить чужих учнів (%s)', case when n = 0 then 'OK ' else 'FAIL' end, n);
  begin
    perform public.set_avatar('data:image/jpeg;base64,AAAA');
    perform public.set_display_name('Тест Учень 2');
    out := out || E'\n08 OK  фото й ім''я змінюються';
  exception when others then out := out || E'\n08 FAIL фото/ім''я: ' || sqlerrm; end;
  reset role;

  -- === тренер B ===
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.athlete_data where user_id = a;
  out := out || format(E'\n09 %s тренер не бачить чужого учня до підключення (%s)', case when n = 0 then 'OK ' else 'FAIL' end, n);
  begin
    insert into public.clients (coach_id, name, data) values (b, 'Тест Клієнт', '{"sessions":[{"id":"s1","exerciseId":"bench","date":"2026-11-20","sets":[{"weight":60,"reps":8}]}],"workouts":[{"date":"2026-11-20","typeId":"d1"}],"updatedAt":5}');
    out := out || E'\n10 OK  тренер додає учня';
  exception when others then out := out || E'\n10 FAIL тренер не може додати учня: ' || sqlerrm; end;
  select invite_code into inv from public.clients where coach_id = b limit 1;
  if inv is null then
    begin inv := public.gen_client_code(); update public.clients set invite_code = inv where coach_id = b; exception when others then null; end;
  end if;
  out := out || format(E'\n11 %s в учня є код підключення: %s', case when inv is not null then 'OK ' else 'FAIL' end, coalesce(inv, 'нема'));
  reset role;

  -- === учень A підключається до тренера за кодом ===
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin
    r := public.join_coach(code_b);
    out := out || E'\n12 OK  учень підключився до тренера: ' || r::text;
  exception when others then out := out || E'\n12 FAIL підключення до тренера: ' || sqlerrm; end;
  reset role;

  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.athlete_data where user_id = a;
  out := out || format(E'\n13 %s тренер бачить записи підключеного учня (%s)', case when n = 1 then 'OK ' else 'FAIL' end, n);
  begin
    insert into public.programs (athlete_id, coach_id, days) values (a, b, '[]');
    out := out || E'\n14 OK  тренер складає програму учню';
  exception when others then out := out || E'\n14 FAIL програма: ' || sqlerrm; end;
  begin
    insert into public.comments (athlete_id, author_id, day, body) values (a, b, '2026-11-20', 'Молодець');
    out := out || E'\n15 OK  тренер пише коментар';
  exception when others then out := out || E'\n15 FAIL коментар: ' || sqlerrm; end;
  reset role;

  -- === C реєструється і забирає записи, які вів тренер ===
  perform set_config('request.jwt.claims', json_build_object('sub', c, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin
    rj := public.claim_client(inv);
    out := out || format(E'\n16 %s новий учень забрав свої записи від тренера (%s сесій)', case when rj is not null then 'OK ' else 'FAIL' end, coalesce(jsonb_array_length(rj -> 'data' -> 'sessions'), jsonb_array_length(rj -> 'sessions'), -1));
  exception when others then out := out || E'\n16 FAIL claim_client: ' || sqlerrm; end;
  select count(*) into n from public.coach_links where athlete_id = c and coach_id = b;
  out := out || format(E'\n17 %s після цього він підключений до тренера (%s)', case when n = 1 then 'OK ' else 'FAIL' end, n);
  select count(*) into n from public.athlete_data where user_id = b;
  out := out || format(E'\n18 %s учень не бачить даних тренера (%s)', case when n = 0 then 'OK ' else 'FAIL' end, n);
  reset role;

  -- === без входу ===
  set local role anon;
  begin
    s := public.ping();
    out := out || E'\n19 OK  ping для збереження бази працює: ' || s;
  exception when others then out := out || E'\n19 FAIL ping: ' || sqlerrm; end;
  begin
    select count(*) into n from public.athlete_data;
    out := out || format(E'\n20 %s без входу записів не видно (%s)', case when n = 0 then 'OK ' else 'FAIL' end, n);
  exception when others then out := out || E'\n20 OK  без входу таблиця закрита: ' || sqlerrm; end;
  reset role;

  raise exception 'ТЕСТ (усе скасовано, в базі нічого не змінилось):%', out;
end $$;
