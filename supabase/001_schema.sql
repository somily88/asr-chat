-- أسر شات — المخطط الأساسي (RLS مفعّل على كل الجداول)
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- ===== profiles =====
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '' check (char_length(name) <= 40),
  phone text unique check (phone ~ '^9665[0-9]{8}$'),
  role text not null default 'buyer' check (role in ('buyer','merchant')),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

-- ===== stores =====
create table public.stores (
  id text primary key default ('fam-' || substr(replace(gen_random_uuid()::text,'-',''),1,10)),
  owner_id uuid references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 60),
  category text not null default 'food' check (category in ('food','sweets','crafts')),
  subtitle text not null default '' check (char_length(subtitle) <= 80),
  bio text not null default '' check (char_length(bio) <= 400),
  avatar_url text not null default '' check (char_length(avatar_url) <= 600),
  district text not null default '' check (char_length(district) <= 60),
  lat double precision not null default 24.8406 check (lat between -90 and 90),
  lng double precision not null default 46.6406 check (lng between -180 and 180),
  offers_delivery boolean not null default true,
  delivery_fee numeric(8,2) not null default 8 check (delivery_fee between 0 and 500),
  free_from numeric(8,2) not null default 100 check (free_from >= 0),
  min_order numeric(8,2) not null default 20 check (min_order >= 0),
  prep text not null default '' check (char_length(prep) <= 40),
  coupons jsonb not null default '[]'::jsonb check (jsonb_typeof(coupons) = 'array' and pg_column_size(coupons) < 4000),
  whatsapp text not null default '' check (whatsapp = '' or whatsapp ~ '^9665[0-9]{8}$'),
  hours jsonb not null default '{"open":"09:00","close":"22:00"}'::jsonb check (jsonb_typeof(hours) = 'object'),
  paused boolean not null default false,
  tier text not null default 'free' check (tier in ('free','premium','bronze')),
  pdf_file_name text not null default '' check (char_length(pdf_file_name) <= 120),
  verified boolean not null default false,          -- يُمنح من الإدارة فقط (لا صلاحية تعديل للمستخدم)
  is_demo boolean not null default false,           -- متاجر العرض التجريبي المزروعة
  followers_count integer not null default 0,       -- تحدّثه الدالة المحفّزة فقط
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index stores_owner_id_idx on public.stores(owner_id);
alter table public.stores enable row level security;

-- ===== products =====
create table public.products (
  id text primary key default ('p-' || substr(replace(gen_random_uuid()::text,'-',''),1,12)),
  store_id text not null references public.stores(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  price numeric(8,2) not null check (price >= 0 and price <= 100000),
  image_url text not null default '' check (char_length(image_url) <= 600),
  description text not null default '' check (char_length(description) <= 400),
  emoji text not null default '' check (char_length(emoji) <= 8),
  available boolean not null default true,
  pinned boolean not null default false,
  sort integer not null default 0,
  created_at timestamptz not null default now()
);
create index products_store_id_idx on public.products(store_id);
alter table public.products enable row level security;

-- ===== stories (تنتهي بعد 24 ساعة) =====
create table public.stories (
  id text primary key default ('st-' || substr(replace(gen_random_uuid()::text,'-',''),1,12)),
  store_id text not null references public.stores(id) on delete cascade,
  media_url text not null default '' check (char_length(media_url) <= 600),
  media_type text not null default 'image' check (media_type in ('image','video','none')),
  overlay jsonb not null default '{}'::jsonb check (jsonb_typeof(overlay) = 'object' and pg_column_size(overlay) < 6000),
  product_id text references public.products(id) on delete set null,
  views_count integer not null default 0,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours')
);
create index stories_store_expires_idx on public.stories(store_id, expires_at desc);
create index stories_product_id_idx on public.stories(product_id);
alter table public.stories enable row level security;

-- ===== story_views =====
create table public.story_views (
  story_id text not null references public.stories(id) on delete cascade,
  viewer_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  primary key (story_id, viewer_id)
);
create index story_views_viewer_idx on public.story_views(viewer_id);
alter table public.story_views enable row level security;

-- ===== follows =====
create table public.follows (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  store_id text not null references public.stores(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, store_id)
);
create index follows_store_idx on public.follows(store_id);
alter table public.follows enable row level security;

-- ===== conversations =====
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  store_id text not null references public.stores(id) on delete cascade,
  buyer_name text not null default '' check (char_length(buyer_name) <= 40),
  created_at timestamptz not null default now(),
  last_message_at timestamptz not null default now(),
  unique (buyer_id, store_id)
);
create index conversations_store_idx on public.conversations(store_id, last_message_at desc);
alter table public.conversations enable row level security;

-- ===== messages =====
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid default auth.uid() references auth.users(id) on delete set null,
  sender_role text not null check (sender_role in ('buyer','store')),
  kind text not null default 'text' check (kind in ('text','product','story')),
  body text not null default '' check (char_length(body) <= 1000),
  product_id text references public.products(id) on delete set null,
  story_id text references public.stories(id) on delete set null,
  meta jsonb not null default '{}'::jsonb check (jsonb_typeof(meta) = 'object' and pg_column_size(meta) < 3000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index messages_convo_created_idx on public.messages(conversation_id, created_at);
create index messages_sender_idx on public.messages(sender_id);
create index messages_product_idx on public.messages(product_id);
create index messages_story_idx on public.messages(story_id);
alter table public.messages enable row level security;

-- ===== notifications =====
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null default 'system' check (kind in ('system','story','promo','message')),
  title text not null default '' check (char_length(title) <= 120),
  body text not null default '' check (char_length(body) <= 400),
  store_id text references public.stores(id) on delete cascade,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index notifications_user_idx on public.notifications(user_id, created_at desc);
create index notifications_store_idx on public.notifications(store_id);
alter table public.notifications enable row level security;

-- ================= الصلاحيات (أقل صلاحية) =================
revoke all on public.profiles, public.stores, public.products, public.stories, public.story_views,
  public.follows, public.conversations, public.messages, public.notifications from anon, authenticated;

grant select on public.stores, public.products, public.stories to anon, authenticated;
grant select, update (name) on public.profiles to authenticated;
grant insert (id, name, category, subtitle, bio, avatar_url, district, lat, lng, offers_delivery, delivery_fee, free_from, min_order, prep, coupons, whatsapp, hours, paused, tier, pdf_file_name, owner_id)
  on public.stores to authenticated;
grant update (name, category, subtitle, bio, avatar_url, district, lat, lng, offers_delivery, delivery_fee, free_from, min_order, prep, coupons, whatsapp, hours, paused, tier, pdf_file_name, updated_at)
  on public.stores to authenticated;
grant delete on public.stores to authenticated;
grant insert (id, store_id, name, price, image_url, description, emoji, available, pinned, sort),
      update (name, price, image_url, description, emoji, available, pinned, sort),
      delete on public.products to authenticated;
grant insert (id, store_id, media_url, media_type, overlay, product_id), delete on public.stories to authenticated;
grant select, insert (story_id, viewer_id) on public.story_views to authenticated;
grant select, insert (user_id, store_id), delete on public.follows to authenticated;
grant select, insert (id, buyer_id, store_id, buyer_name), update (buyer_name) on public.conversations to authenticated;
grant select, insert (id, conversation_id, sender_id, sender_role, kind, body, product_id, story_id, meta), update (read_at) on public.messages to authenticated;
grant select, update (read_at) on public.notifications to authenticated;

-- ================= سياسات RLS =================
-- profiles: كل مستخدم يرى ويعدّل ملفه فقط
create policy profiles_select_own on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy profiles_update_own on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- stores: قراءة عامة، والكتابة للمالك فقط
create policy stores_public_read on public.stores for select to anon, authenticated using (true);
create policy stores_owner_insert on public.stores for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy stores_owner_update on public.stores for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy stores_owner_delete on public.stores for delete to authenticated using ((select auth.uid()) = owner_id);

-- products
create policy products_public_read on public.products for select to anon, authenticated using (true);
create policy products_owner_insert on public.products for insert to authenticated
  with check (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())));
create policy products_owner_update on public.products for update to authenticated
  using (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())));
create policy products_owner_delete on public.products for delete to authenticated
  using (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())));

-- stories: القصص النشطة للعامة + المالك يرى قصصه كلها
create policy stories_read on public.stories for select to anon, authenticated
  using (expires_at > now() or exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())));
create policy stories_owner_insert on public.stories for insert to authenticated
  with check (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())));
create policy stories_owner_delete on public.stories for delete to authenticated
  using (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())));

-- story_views: المشاهد يسجّل مشاهدته، ويراها هو أو مالك المتجر
create policy story_views_insert_own on public.story_views for insert to authenticated with check ((select auth.uid()) = viewer_id);
create policy story_views_read on public.story_views for select to authenticated
  using ((select auth.uid()) = viewer_id or exists (select 1 from public.stories st join public.stores s on s.id = st.store_id where st.id = story_id and s.owner_id = (select auth.uid())));

-- follows: المستخدم يدير متابعاته فقط
create policy follows_read_own on public.follows for select to authenticated using ((select auth.uid()) = user_id);
create policy follows_insert_own on public.follows for insert to authenticated with check ((select auth.uid()) = user_id);
create policy follows_delete_own on public.follows for delete to authenticated using ((select auth.uid()) = user_id);

-- conversations: الطرفان فقط (المشتري ومالك المتجر)
create policy conversations_read_parties on public.conversations for select to authenticated
  using ((select auth.uid()) = buyer_id or exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())));
create policy conversations_buyer_insert on public.conversations for insert to authenticated
  with check ((select auth.uid()) = buyer_id
    and not exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())));
create policy conversations_buyer_update on public.conversations for update to authenticated
  using ((select auth.uid()) = buyer_id) with check ((select auth.uid()) = buyer_id);

-- messages: الطرفان فقط؛ المرسل يجب أن يكون المستخدم نفسه وبالدور الصحيح
create policy messages_read_parties on public.messages for select to authenticated
  using (exists (select 1 from public.conversations c left join public.stores s on s.id = c.store_id
                 where c.id = conversation_id and (c.buyer_id = (select auth.uid()) or s.owner_id = (select auth.uid()))));
create policy messages_insert_party on public.messages for insert to authenticated
  with check (sender_id = (select auth.uid()) and exists (
    select 1 from public.conversations c left join public.stores s on s.id = c.store_id
    where c.id = conversation_id and (
      (sender_role = 'buyer' and c.buyer_id = (select auth.uid())) or
      (sender_role = 'store' and s.owner_id = (select auth.uid())))));
-- تحديث read_at فقط (صلاحية العمود) ولرسائل الطرف الآخر فقط
create policy messages_mark_read on public.messages for update to authenticated
  using (sender_id is distinct from (select auth.uid()) and exists (
    select 1 from public.conversations c left join public.stores s on s.id = c.store_id
    where c.id = conversation_id and (c.buyer_id = (select auth.uid()) or s.owner_id = (select auth.uid()))))
  with check (sender_id is distinct from (select auth.uid()));

-- notifications: صاحبها فقط
create policy notifications_read_own on public.notifications for select to authenticated using ((select auth.uid()) = user_id);
create policy notifications_update_own on public.notifications for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
