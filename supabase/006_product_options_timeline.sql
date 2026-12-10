-- 006: خيارات المنتجات (مع تفعيل/تعطيل لكل خيار ولكل مجموعة) + حقول «جدول اليوم» للقصص
-- الكتابة تبقى للمالك فقط عبر سياسات RLS الموجودة؛ نضيف صلاحيات الأعمدة الجديدة فقط.

-- ===== 1) التحقق من بنية الخيارات =====
create or replace function public.asr_valid_options(o jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
declare g jsonb; it jsonb;
begin
  if o is null or jsonb_typeof(o) <> 'array' or jsonb_array_length(o) > 8 then return false; end if;
  for g in select value from jsonb_array_elements(o) loop
    if jsonb_typeof(g) is distinct from 'object' then return false; end if;
    if jsonb_typeof(g->'name') is distinct from 'string' or char_length(g->>'name') not between 1 and 30 then return false; end if;
    if coalesce(g->>'type', 'single') not in ('single', 'multi') then return false; end if;
    if coalesce(g->>'priceMode', 'add') not in ('set', 'add') then return false; end if;
    if g ? 'enabled' and jsonb_typeof(g->'enabled') is distinct from 'boolean' then return false; end if;
    if g ? 'required' and jsonb_typeof(g->'required') is distinct from 'boolean' then return false; end if;
    if jsonb_typeof(g->'items') is distinct from 'array' or jsonb_array_length(g->'items') not between 1 and 12 then return false; end if;
    for it in select value from jsonb_array_elements(g->'items') loop
      if jsonb_typeof(it) is distinct from 'object' then return false; end if;
      if jsonb_typeof(it->'label') is distinct from 'string' or char_length(it->>'label') not between 1 and 30 then return false; end if;
      if jsonb_typeof(it->'price') is distinct from 'number' or (it->>'price')::numeric not between 0 and 100000 then return false; end if;
      if it ? 'enabled' and jsonb_typeof(it->'enabled') is distinct from 'boolean' then return false; end if;
    end loop;
  end loop;
  return pg_column_size(o) < 8000;
end $$;

alter table public.products
  add column if not exists options jsonb not null default '[]'::jsonb;
alter table public.products drop constraint if exists products_options_valid;
alter table public.products add constraint products_options_valid check (public.asr_valid_options(options));
grant insert (options), update (options) on public.products to authenticated;

-- ===== 2) حقول الدفعة في القصص =====
alter table public.stories
  add column if not exists ready_at timestamptz,
  add column if not exists qty_total integer check (qty_total between 0 and 9999),
  add column if not exists qty_left integer check (qty_left between 0 and 9999),
  add column if not exists show_in_timeline boolean not null default true,
  add column if not exists status text not null default 'published' check (status in ('published', 'draft'));
alter table public.stories drop constraint if exists stories_qty_left_le_total;
alter table public.stories add constraint stories_qty_left_le_total check (qty_left is null or qty_total is null or qty_left <= qty_total);
alter table public.stories drop constraint if exists stories_duration_max;
alter table public.stories add constraint stories_duration_max check (is_demo or expires_at <= created_at + interval '49 hours');

grant insert (ready_at, qty_total, qty_left, show_in_timeline, status, expires_at) on public.stories to authenticated;
grant update (media_url, media_type, overlay, product_id, ready_at, qty_total, qty_left, show_in_timeline, status, expires_at) on public.stories to authenticated;

-- المسودات لا تظهر إلا لصاحب المتجر
drop policy if exists stories_read on public.stories;
create policy stories_read on public.stories for select to anon, authenticated
  using ((status = 'published' and expires_at > now())
         or exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())));
drop policy if exists stories_owner_update on public.stories;
create policy stories_owner_update on public.stories for update to authenticated
  using (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())));

-- إشعار المتابعين: لا شيء للمسودات، وعند نشر مسودة لاحقاً
create or replace function private.notify_followers_story() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.is_demo or new.status <> 'published' then return null; end if;
  if tg_op = 'UPDATE' and old.status = 'published' then return null; end if;
  insert into public.notifications (user_id, kind, title, body, store_id)
  select f.user_id, 'story', s.name || ' نشرت قصة جديدة ✨', left(coalesce(new.overlay->>'caption', new.overlay->>'text', ''), 200), s.id
  from public.follows f join public.stores s on s.id = f.store_id
  where f.store_id = new.store_id and f.user_id is distinct from s.owner_id;
  return null;
end $$;
drop trigger if exists stories_publish_notify_trg on public.stories;
create trigger stories_publish_notify_trg after update of status on public.stories
  for each row when (old.status = 'draft' and new.status = 'published') execute function private.notify_followers_story();
revoke all on function private.notify_followers_story() from public, anon, authenticated;

-- ===== 3) بذور العرض (مولّدة بـ supabase/gen_006.js) =====
update public.products set options='[{"id":"g-meal","name":"حجم الوجبة","type":"single","priceMode":"set","enabled":true,"required":true,"items":[{"id":"g-meal-1","label":"نفر","price":18,"enabled":true},{"id":"g-meal-2","label":"نفرين","price":34,"enabled":true}]}]'::jsonb where id='pb-1' and store_id='fam-bait';
update public.products set options='[{"id":"g-meal","name":"حجم الوجبة","type":"single","priceMode":"set","enabled":true,"required":true,"items":[{"id":"g-meal-1","label":"نفر","price":12,"enabled":true},{"id":"g-meal-2","label":"نفرين","price":23,"enabled":true},{"id":"g-meal-3","label":"4 أنفار","price":44,"enabled":true}]}]'::jsonb where id='pb-3' and store_id='fam-bait';
update public.stories set overlay='{"minsAgo":6,"emoji":"🍲","caption":"أطباق الغداء المنزلية الساخنة جاهزة الآن 🔥 اطلب قبل نفاد الكمية","text":"غداء اليوم 🍽️","textColor":"#FFFFFF","textBg":true,"textY":15,"tag":{"x":64,"y":58},"views":512,"reacts":{"😋":60,"🔥":33},"qtyUnit":"طبق"}'::jsonb, qty_total=20, qty_left=12, show_in_timeline=true where id='sb-1' and is_demo;
update public.stories set overlay='{"minsAgo":600,"emoji":"🌿","bg":["#14532d","#84cc16"],"caption":"ورق عنب بدبس الرمان — احجز لبكرة الظهر","text":"احجز طلبك","textColor":"#FFFFFF","textBg":true,"textY":18,"tag":{"x":30,"y":62},"views":190,"reacts":{"😍":11},"readyClock":"13:00","readyDay":1,"qtyUnit":"علب"}'::jsonb, qty_total=10, qty_left=10, show_in_timeline=true where id='sb-4' and is_demo;
update public.products set options='[{"id":"g-meal","name":"حجم الوجبة","type":"single","priceMode":"set","enabled":true,"required":true,"items":[{"id":"g-meal-1","label":"نفر","price":38,"enabled":true},{"id":"g-meal-2","label":"نفرين","price":72,"enabled":true},{"id":"g-meal-3","label":"4 أنفار","price":138,"enabled":true},{"id":"g-meal-4","label":"6 أنفار","price":200,"enabled":true}]},{"id":"g-ext","name":"الإضافات","type":"multi","priceMode":"add","enabled":true,"required":false,"items":[{"id":"g-ext-1","label":"رز إضافي","price":8,"enabled":true},{"id":"g-ext-2","label":"دقوس إضافي","price":3,"enabled":true},{"id":"g-ext-3","label":"لبن","price":4,"enabled":true}]}]'::jsonb, name='مندي لحم على الفحم', description='لحم حاشي طري مع رز بسمتي مدخّن، يُقدَّم مع صلصة الدقوس.' where id='pm-1' and store_id='fam-mandi';
update public.products set options='[{"id":"g-meal","name":"حجم الوجبة","type":"single","priceMode":"set","enabled":true,"required":true,"items":[{"id":"g-meal-1","label":"نفر","price":28,"enabled":true},{"id":"g-meal-2","label":"نفرين","price":54,"enabled":true},{"id":"g-meal-3","label":"4 أنفار","price":105,"enabled":true}]}]'::jsonb, name='مضغوط دجاج' where id='pm-2' and store_id='fam-mandi';
update public.products set options='[{"id":"g-meal","name":"حجم الوجبة","type":"single","priceMode":"set","enabled":true,"required":true,"items":[{"id":"g-meal-1","label":"يكفي 3","price":60,"enabled":true},{"id":"g-meal-2","label":"يكفي 5","price":95,"enabled":true}]}]'::jsonb where id='pm-3' and store_id='fam-mandi';
update public.stories set overlay='{"minsAgo":35,"emoji":"🍖","bg":["#7f1d1d","#ea580c"],"caption":"قصتان من سفرة أم فهد","text":"طلع المندي 🔥","textColor":"#FFFC00","textY":16,"stickers":[{"e":"🔥","x":20,"y":36},{"e":"🔥","x":84,"y":42}],"tag":{"x":50,"y":64},"views":298,"reacts":{"🔥":40,"😋":25},"qtyUnit":"أنفار"}'::jsonb, qty_total=15, qty_left=7, show_in_timeline=true where id='sm-1' and is_demo;
update public.products set options='[{"id":"g-size","name":"الحجم","type":"single","priceMode":"set","enabled":true,"required":true,"items":[{"id":"g-size-1","label":"صغير","price":25,"enabled":true},{"id":"g-size-2","label":"وسط","price":40,"enabled":true},{"id":"g-size-3","label":"كبير","price":60,"enabled":true}]}]'::jsonb where id='pj-1' and store_id='fam-jouri';
update public.products set options='[{"id":"g-count","name":"العدد","type":"single","priceMode":"set","enabled":true,"required":true,"items":[{"id":"g-count-1","label":"علبة 6","price":15,"enabled":true},{"id":"g-count-2","label":"علبة 12","price":28,"enabled":true}]},{"id":"g-ext","name":"الإضافات","type":"multi","priceMode":"add","enabled":true,"required":false,"items":[{"id":"g-ext-1","label":"صوص جبن إضافي","price":3,"enabled":true},{"id":"g-ext-2","label":"رشة مكسرات","price":4,"enabled":true}]}]'::jsonb, description='سينابون طري بصوص الجبن الكريمي، ساخن من الفرن.' where id='pj-2' and store_id='fam-jouri';
update public.products set options='[{"id":"g-size","name":"الحجم","type":"single","priceMode":"set","enabled":true,"required":true,"def":"g-size-2","items":[{"id":"g-size-1","label":"علبة صغيرة","price":12,"enabled":true},{"id":"g-size-2","label":"علبة وسط","price":20,"enabled":true},{"id":"g-size-3","label":"علبة كبيرة","price":35,"enabled":true}]}]'::jsonb, name='بسبوسة بالقشطة' where id='pj-4' and store_id='fam-jouri';
update public.products set options='[{"id":"g-count","name":"العدد","type":"single","priceMode":"set","enabled":true,"required":true,"items":[{"id":"g-count-1","label":"علبة 6","price":24,"enabled":true},{"id":"g-count-2","label":"علبة 12","price":45,"enabled":true}]}]'::jsonb where id='pj-5' and store_id='fam-jouri';
update public.stories set overlay='{"minsAgo":70,"emoji":"🍯","caption":"كيكة العسل الروسية الطازجة من الفرن 🍯","text":"طازجة الآن","textColor":"#FFFFFF","textBg":true,"textY":15,"tag":{"x":36,"y":60},"views":640,"reacts":{"😍":88,"🤤":51},"qtyUnit":"كيكات"}'::jsonb, qty_total=8, qty_left=3, show_in_timeline=true where id='sj-1' and is_demo;
update public.stories set overlay='{"minsAgo":6,"emoji":"🥐","bg":["#78350f","#f59e0b"],"caption":"علبة 6 حبات · ساخنة من الفرن","text":"سينابون ساخن من الفرن 🔥","textColor":"#FFFFFF","textY":18,"stickers":[{"e":"☀️","x":82,"y":28},{"e":"🤤","x":18,"y":44}],"tag":{"x":56,"y":66},"views":455,"reacts":{"🤤":39},"qtyUnit":"علب","textBg":"saffron"}'::jsonb, qty_total=16, qty_left=6, show_in_timeline=true where id='sj-2' and is_demo;
update public.products set options='[{"id":"g-weight","name":"الوزن","type":"single","priceMode":"set","enabled":true,"required":true,"items":[{"id":"g-weight-1","label":"ربع كيلو","price":40,"enabled":true},{"id":"g-weight-2","label":"نصف كيلو","price":75,"enabled":true},{"id":"g-weight-3","label":"كيلو","price":140,"enabled":true}]}]'::jsonb where id='pq-2' and store_id='fam-qahwa';
update public.products set options='[{"id":"g-weight","name":"الوزن","type":"single","priceMode":"set","enabled":true,"required":true,"def":"g-weight-2","items":[{"id":"g-weight-1","label":"نصف كيلو","price":19,"enabled":true},{"id":"g-weight-2","label":"كيلو","price":35,"enabled":true}]}]'::jsonb where id='pq-3' and store_id='fam-qahwa';
update public.products set options='[{"id":"g-count","name":"العدد","type":"single","priceMode":"set","enabled":true,"required":true,"def":"g-count-2","items":[{"id":"g-count-1","label":"علبة 6","price":15,"enabled":true},{"id":"g-count-2","label":"علبة 12","price":28,"enabled":true}]}]'::jsonb where id='pq-4' and store_id='fam-qahwa';
update public.products set options='[{"id":"g-meal","name":"حجم الوجبة","type":"single","priceMode":"set","enabled":true,"required":true,"items":[{"id":"g-meal-1","label":"4 أنفار","price":45,"enabled":true},{"id":"g-meal-2","label":"6 أنفار","price":65,"enabled":true}]}]'::jsonb, name='مطازيز باللحم' where id='pk-3' and store_id='fam-kabsa';
update public.stories set overlay='{"minsAgo":20,"emoji":"🥣","bg":["#1c1917","#78716c"],"caption":"مطازيز باللحم والبصل المكرمل — يكفي 4","text":"طبق الشتاء","textColor":"#FFFFFF","textBg":true,"textY":22,"tag":{"x":44,"y":64},"views":90,"reacts":{"😋":5},"readyClock":"17:15","qtyUnit":"أطباق"}'::jsonb, qty_total=6, qty_left=6, show_in_timeline=true where id='sk-3' and is_demo;
update public.products set options='[{"id":"g-size","name":"الحجم","type":"single","priceMode":"set","enabled":true,"required":true,"items":[{"id":"g-size-1","label":"صغير","price":25,"enabled":true},{"id":"g-size-2","label":"وسط","price":40,"enabled":true},{"id":"g-size-3","label":"كبير","price":60,"enabled":false}]},{"id":"g-ext","name":"الإضافات","type":"multi","priceMode":"add","enabled":true,"required":false,"items":[{"id":"g-ext-1","label":"شمعة وعبارة","price":5,"enabled":true},{"id":"g-ext-2","label":"تغليف هدية","price":7,"enabled":true}]}]'::jsonb where id='demo-p1' and store_id='fam-user-demo';
