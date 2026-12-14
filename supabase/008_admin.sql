-- أسر شات — لوحة الإدارة: دور المدير (في قاعدة البيانات) + إيقاف المتاجر + إخفاء المنتجات
-- المدير يُخزّن في مخطط private غير المكشوف؛ لا يستطيع أي مستخدم منح نفسه الصلاحية.

create table if not exists private.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  granted_at timestamptz not null default now(),
  note text not null default ''
);
-- أرقام تنتظر التسجيل: تُمنح الصلاحية تلقائياً عند إنشاء الحساب بهذا الرقم
create table if not exists private.admin_pending_phones (
  phone text primary key check (phone ~ '^9665[0-9]{8}$' and phone <> '966500000000'),
  created_at timestamptz not null default now()
);
revoke all on private.admins, private.admin_pending_phones from public, anon, authenticated;

alter table public.stores add column if not exists suspended boolean not null default false;
alter table public.stores add column if not exists suspended_at timestamptz;
alter table public.products add column if not exists hidden boolean not null default false;
-- لا صلاحيات أعمدة جديدة لـ authenticated: التاجر لا يستطيع تعديل suspended/hidden

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.admins a where a.user_id = (select auth.uid()));
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ===== سياسات القراءة: المتجر الموقوف ومنتجاته وقصصه مخفية عن المشترين =====
drop policy if exists stores_public_read on public.stores;
create policy stores_public_read on public.stores for select to anon, authenticated
  using (not suspended or owner_id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists products_public_read on public.products;
create policy products_public_read on public.products for select to anon, authenticated
  using ((not hidden and exists (select 1 from public.stores s where s.id = store_id and not s.suspended))
         or exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid()))
         or (select public.is_admin()));

drop policy if exists stories_read on public.stories;
create policy stories_read on public.stories for select to anon, authenticated
  using ((status = 'published' and expires_at > now() and exists (select 1 from public.stores s where s.id = store_id and not s.suspended))
         or exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid()))
         or (select public.is_admin()));

drop policy if exists profiles_admin_read on public.profiles;
create policy profiles_admin_read on public.profiles for select to authenticated using ((select public.is_admin()));
drop policy if exists store_coupons_admin_read on public.store_coupons;
create policy store_coupons_admin_read on public.store_coupons for select to authenticated using ((select public.is_admin()));

create index if not exists stores_suspended_idx on public.stores(id) where suspended;

-- ===== دوال الإدارة (تتحقق من is_admin داخلياً) =====
create or replace function private.assert_admin() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from private.admins a where a.user_id = (select auth.uid())) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
end $$;

create or replace function public.admin_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.assert_admin();
  return jsonb_build_object(
    'users', (select count(*) from auth.users),
    'users_7d', (select count(*) from auth.users where created_at > now() - interval '7 days'),
    'buyers', (select count(*) from public.profiles where role = 'buyer'),
    'merchants', (select count(*) from public.profiles where role = 'merchant'),
    'stores', (select count(*) from public.stores),
    'stores_suspended', (select count(*) from public.stores where suspended),
    'stores_demo', (select count(*) from public.stores where is_demo),
    'products', (select count(*) from public.products),
    'products_hidden', (select count(*) from public.products where hidden),
    'stories', (select count(*) from public.stories),
    'stories_active', (select count(*) from public.stories where status = 'published' and expires_at > now()),
    'story_views', (select coalesce(sum(views_count), 0) from public.stories),
    'follows', (select count(*) from public.follows),
    'conversations', (select count(*) from public.conversations),
    'messages', (select count(*) from public.messages),
    'coupons', (select count(*) from public.store_coupons),
    'coupon_uses', (select coalesce(sum(uses), 0) from public.store_coupons),
    'admins', (select count(*) from private.admins)
  );
end $$;

create or replace function public.admin_recent_activity(p_limit int default 30)
returns table (kind text, at timestamptz, title text, ref text)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.assert_admin();
  return query
  select * from (
    (select 'user'::text, u.created_at, coalesce(nullif(p.name, ''), 'مستخدم') || ' سجّل (' || coalesce(p.role, 'buyer') || ')', u.id::text
       from auth.users u left join public.profiles p on p.id = u.id order by u.created_at desc limit p_limit)
    union all
    (select 'store', s.created_at, 'متجر جديد: ' || s.name, s.id from public.stores s order by s.created_at desc limit p_limit)
    union all
    (select 'product', pr.created_at, 'منتج: ' || pr.name || ' — ' || s.name, pr.id
       from public.products pr join public.stores s on s.id = pr.store_id order by pr.created_at desc limit p_limit)
    union all
    (select 'story', st.created_at, 'قصة من ' || s.name, st.id
       from public.stories st join public.stores s on s.id = st.store_id order by st.created_at desc limit p_limit)
    union all
    (select 'conversation', c.created_at, 'محادثة جديدة مع ' || s.name, c.store_id
       from public.conversations c join public.stores s on s.id = c.store_id order by c.created_at desc limit p_limit)
  ) x order by 2 desc limit least(greatest(p_limit, 1), 100);
end $$;

create or replace function public.admin_list_users()
returns table (id uuid, phone text, name text, role text, created_at timestamptz, last_sign_in_at timestamptz, is_admin boolean, store_id text, store_name text)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.assert_admin();
  return query
  select u.id,
         coalesce(p.phone, case when u.email ~ '^9665[0-9]{8}@phone\.asrchat\.app$' then split_part(u.email, '@', 1) end),
         coalesce(p.name, ''), coalesce(p.role, 'buyer'), u.created_at, u.last_sign_in_at,
         exists (select 1 from private.admins a where a.user_id = u.id),
         s.id, s.name
  from auth.users u
  left join public.profiles p on p.id = u.id
  left join lateral (select s2.id, s2.name from public.stores s2 where s2.owner_id = u.id order by s2.created_at limit 1) s on true
  order by u.created_at desc;
end $$;

create or replace function public.admin_set_store_suspended(p_store_id text, p_suspended boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_admin();
  update public.stores set suspended = p_suspended, suspended_at = case when p_suspended then now() else null end where id = p_store_id;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
end $$;

create or replace function public.admin_set_product_hidden(p_product_id text, p_hidden boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_admin();
  update public.products set hidden = p_hidden where id = p_product_id;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
end $$;

create or replace function public.admin_delete_product(p_product_id text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_admin();
  delete from public.products where id = p_product_id;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
end $$;

create or replace function public.admin_delete_story(p_story_id text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_admin();
  delete from public.stories where id = p_story_id;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
end $$;

revoke all on function public.admin_stats(), public.admin_recent_activity(int), public.admin_list_users(),
  public.admin_set_store_suspended(text, boolean), public.admin_set_product_hidden(text, boolean),
  public.admin_delete_product(text), public.admin_delete_story(text) from public, anon;
grant execute on function public.admin_stats(), public.admin_recent_activity(int), public.admin_list_users(),
  public.admin_set_store_suspended(text, boolean), public.admin_set_product_hidden(text, boolean),
  public.admin_delete_product(text), public.admin_delete_story(text) to authenticated;

-- ===== منح/سحب صلاحية المدير بالجوال (من محرر SQL فقط — غير مكشوفة للواجهة) =====
create or replace function private.norm_phone(p text) returns text
language sql immutable set search_path = '' as $$
  select case
    when d ~ '^05[0-9]{8}$' then '966' || substr(d, 2)
    when d ~ '^5[0-9]{8}$' then '966' || d
    when d ~ '^009665[0-9]{8}$' then substr(d, 3)
    else d end
  from (select regexp_replace(coalesce(p, ''), '[^0-9]', '', 'g') as d) x;
$$;

create or replace function private.grant_admin_by_phone(p_phone text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_phone text := private.norm_phone(p_phone); v_uid uuid;
begin
  if v_phone !~ '^9665[0-9]{8}$' then raise exception 'invalid_phone'; end if;
  if v_phone = '966500000000' then raise exception 'demo_account_cannot_be_admin'; end if;
  select u.id into v_uid from auth.users u where u.email = v_phone || '@phone.asrchat.app';
  if v_uid is null then
    insert into private.admin_pending_phones (phone) values (v_phone) on conflict do nothing;
    return 'pending: ' || v_phone || ' (يُمنح تلقائياً عند التسجيل)';
  end if;
  insert into private.admins (user_id, note) values (v_uid, v_phone) on conflict (user_id) do nothing;
  return 'granted: ' || v_phone || ' ' || v_uid;
end $$;

create or replace function private.revoke_admin_by_phone(p_phone text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_phone text := private.norm_phone(p_phone); n int;
begin
  delete from private.admin_pending_phones where phone = v_phone;
  delete from private.admins a using auth.users u where u.id = a.user_id and u.email = v_phone || '@phone.asrchat.app';
  get diagnostics n = row_count;
  return 'revoked: ' || v_phone || ' (' || n || ')';
end $$;

create or replace function private.admin_from_pending() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.phone is not null and new.phone <> '966500000000'
     and exists (select 1 from private.admin_pending_phones where phone = new.phone) then
    insert into private.admins (user_id, note) values (new.id, new.phone) on conflict do nothing;
    delete from private.admin_pending_phones where phone = new.phone;
  end if;
  return null;
end $$;
drop trigger if exists profiles_admin_pending_trg on public.profiles;
create trigger profiles_admin_pending_trg after insert on public.profiles
  for each row execute function private.admin_from_pending();

-- حماية إضافية: لا يمكن أبداً أن يكون الحساب التجريبي العام مديراً
create or replace function private.block_demo_admin() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from auth.users u where u.id = new.user_id and u.email = '966500000000@phone.asrchat.app') then
    raise exception 'demo_account_cannot_be_admin';
  end if;
  return new;
end $$;
drop trigger if exists admins_block_demo_trg on private.admins;
create trigger admins_block_demo_trg before insert or update on private.admins
  for each row execute function private.block_demo_admin();

revoke all on all functions in schema private from public, anon, authenticated;
