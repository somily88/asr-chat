-- دوال محفّزة (في مخطط private غير المكشوف، search_path فارغ)

-- 1) إنشاء profile عند إنشاء مستخدم. الجوال يُشتق من البريد الاصطناعي (لا من بيانات يحررها المستخدم)
create or replace function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_phone text;
begin
  v_phone := case when new.email ~ '^9665[0-9]{8}@phone\.asrchat\.app$' then split_part(new.email, '@', 1) else null end;
  insert into public.profiles (id, name, phone, role)
  values (new.id,
          left(coalesce(new.raw_user_meta_data->>'name', ''), 40),
          v_phone,
          case when new.raw_user_meta_data->>'role' = 'merchant' then 'merchant' else 'buyer' end)
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

-- 2) عدّاد المتابعين
create or replace function private.bump_followers() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    update public.stores set followers_count = followers_count + 1 where id = new.store_id;
  elsif tg_op = 'DELETE' then
    update public.stores set followers_count = greatest(followers_count - 1, 0) where id = old.store_id;
  end if;
  return null;
end $$;
create trigger follows_count_trg after insert or delete on public.follows
  for each row execute function private.bump_followers();

-- 3) عدّاد مشاهدات القصة
create or replace function private.bump_story_views() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.stories set views_count = views_count + 1 where id = new.story_id;
  return null;
end $$;
create trigger story_views_count_trg after insert on public.story_views
  for each row execute function private.bump_story_views();

-- 4) updated_at للمتجر
create or replace function private.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
create trigger stores_touch_trg before update on public.stores
  for each row execute function private.touch_updated_at();

-- 5) بعد كل رسالة: تحديث last_message_at + رد آلي للمتاجر التجريبية فقط (DEMO ONLY)
create or replace function private.after_message() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_store public.stores%rowtype; v_reply text; t text;
begin
  update public.conversations set last_message_at = new.created_at where id = new.conversation_id;
  if new.sender_role <> 'buyer' then return null; end if;
  select s.* into v_store from public.conversations c join public.stores s on s.id = c.store_id where c.id = new.conversation_id;
  -- DEMO ONLY: متاجر العرض التجريبي بلا مالك حقيقي ترد آلياً. المتاجر الحقيقية لا ترد آلياً أبداً.
  if v_store.id is null or not v_store.is_demo or v_store.owner_id is not null then return null; end if;
  t := coalesce(new.body, '');
  if new.kind = 'story' then v_reply := 'شكراً لتفاعلك مع قصتنا 💛 تقدر تضيف المنتج للسلة وترسل الطلب عبر واتساب 🌷';
  elsif new.kind = 'product' then v_reply := 'اختيار موفق! 😍 متوفر، أضفه للسلة وأرسل الطلب عبر واتساب.';
  elsif t ~ '(توصيل|توصل|يوصل)' then
    v_reply := case when v_store.offers_delivery then 'نعم نوصّل 🛵 رسوم التوصيل ' || v_store.delivery_fee::int || ' ر.س ومجاني فوق ' || v_store.free_from::int || ' ر.س.'
                    else 'حالياً الاستلام من البيت فقط 🏠 نرسل لك الموقع عند الطلب.' end;
  elsif t ~ '(مدة|مده|تجهيز|متى|وقت)' then v_reply := 'مدة التجهيز ' || coalesce(nullif(v_store.prep, ''), 'قصيرة') || ' تقريباً ⏱';
  elsif t ~ '(متوفر|متوفرة|متاح|موجود)' then v_reply := 'أهلاً! نعم متوفر 🌸';
  elsif t ~ '(سعر|كم)' then v_reply := 'الأسعار موضحة على كل منتج في المتجر، وأي استفسار أنا حاضرة 😊';
  elsif t ~ '(شكر|تسلم|يعطيك)' then v_reply := 'العفو، بالهناء والعافية مقدماً 🌷';
  else v_reply := 'أهلاً وسهلاً! وصلتنا رسالتك وبنرد عليك بالتفصيل قريباً 🌷 (رد تجريبي)';
  end if;
  insert into public.messages (conversation_id, sender_id, sender_role, kind, body, meta, created_at)
  values (new.conversation_id, null, 'store', 'text', v_reply, '{"demo":true}'::jsonb, new.created_at + interval '1.5 seconds');
  update public.messages set read_at = now() where id = new.id;
  return null;
end $$;
create trigger messages_after_insert_trg after insert on public.messages
  for each row execute function private.after_message();

-- 6) إشعار المتابعين عند نشر قصة جديدة (غير تجريبية)
create or replace function private.notify_followers_story() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.is_demo then return null; end if;
  insert into public.notifications (user_id, kind, title, body, store_id)
  select f.user_id, 'story', s.name || ' نشرت قصة جديدة ✨', left(coalesce(new.overlay->>'caption', new.overlay->>'text', ''), 200), s.id
  from public.follows f join public.stores s on s.id = f.store_id
  where f.store_id = new.store_id and f.user_id is distinct from s.owner_id;
  return null;
end $$;
create trigger stories_notify_trg after insert on public.stories
  for each row execute function private.notify_followers_story();

revoke all on all functions in schema private from public, anon, authenticated;

-- Realtime
alter publication supabase_realtime add table public.messages, public.conversations, public.notifications, public.stories, public.products, public.stores;

-- ===== Storage: صور القصص والمنتجات =====
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 3145728, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy media_owner_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy media_owner_select on storage.objects for select to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy media_owner_update on storage.objects for update to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy media_owner_delete on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text);
