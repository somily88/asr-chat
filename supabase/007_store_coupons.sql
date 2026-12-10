-- 007: كوبونات المتاجر — جدول خاص بالمالك فقط + تحقق/استخدام عبر دوال SECURITY DEFINER
-- المشتري لا يستطيع قراءة الأكواد إطلاقاً؛ يرسل كوداً فيعود له الخصم أو رسالة خطأ فقط.

alter table public.stores add column if not exists coupons_enabled boolean not null default true;
grant insert (coupons_enabled), update (coupons_enabled) on public.stores to authenticated;

create table if not exists public.store_coupons (
  id text primary key default ('cp-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)),
  store_id text not null references public.stores(id) on delete cascade,
  code text not null check (char_length(code) between 3 and 20 and code = upper(code) and code !~ '\s'),
  kind text not null default 'percent' check (kind in ('percent', 'fixed')),
  value numeric(8,2) not null check (value > 0 and value <= 100000),
  min_order numeric(8,2) check (min_order >= 0),
  expires_at timestamptz,
  max_uses integer check (max_uses > 0),
  uses integer not null default 0 check (uses >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint store_coupons_pct_max check (kind <> 'percent' or value <= 90),
  constraint store_coupons_code_unique unique (store_id, code)
);
create index if not exists store_coupons_store_idx on public.store_coupons (store_id);
alter table public.store_coupons enable row level security;

revoke all on public.store_coupons from anon, authenticated;
grant select, delete on public.store_coupons to authenticated;
grant insert (id, store_id, code, kind, value, min_order, expires_at, max_uses, active),
      update (code, kind, value, min_order, expires_at, max_uses, active)
  on public.store_coupons to authenticated;

drop policy if exists store_coupons_owner_select on public.store_coupons;
drop policy if exists store_coupons_owner_insert on public.store_coupons;
drop policy if exists store_coupons_owner_update on public.store_coupons;
drop policy if exists store_coupons_owner_delete on public.store_coupons;
create policy store_coupons_owner_select on public.store_coupons for select to authenticated
  using (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())));
create policy store_coupons_owner_insert on public.store_coupons for insert to authenticated
  with check (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())));
create policy store_coupons_owner_update on public.store_coupons for update to authenticated
  using (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())));
create policy store_coupons_owner_delete on public.store_coupons for delete to authenticated
  using (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())));

-- التحقق: يعيد الخصم فقط (لا يكشف أي أكواد أخرى)
create or replace function public.validate_coupon(p_store_id text, p_code text, p_subtotal numeric)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  c public.store_coupons;
  en boolean;
  v_code text := upper(btrim(coalesce(p_code, '')));
  v_sub numeric := greatest(coalesce(p_subtotal, 0), 0);
  d numeric;
begin
  if char_length(v_code) < 3 or char_length(v_code) > 20 then
    return jsonb_build_object('ok', false, 'error', 'الكود غير صحيح لهذا المتجر');
  end if;
  select s.coupons_enabled into en from public.stores s where s.id = p_store_id;
  if not found then return jsonb_build_object('ok', false, 'error', 'المتجر غير موجود'); end if;
  select * into c from public.store_coupons sc where sc.store_id = p_store_id and sc.code = v_code;
  if not found then return jsonb_build_object('ok', false, 'error', 'الكود غير صحيح لهذا المتجر'); end if;
  if not en then return jsonb_build_object('ok', false, 'error', 'الكوبونات متوقفة لدى هذا المتجر حالياً'); end if;
  if not c.active then return jsonb_build_object('ok', false, 'error', 'هذا الكوبون متوقف حالياً'); end if;
  if c.expires_at is not null and c.expires_at < now() then return jsonb_build_object('ok', false, 'error', 'انتهت صلاحية هذا الكوبون'); end if;
  if c.max_uses is not null and c.uses >= c.max_uses then return jsonb_build_object('ok', false, 'error', 'نفدت مرات استخدام هذا الكوبون'); end if;
  if c.min_order is not null and v_sub < c.min_order then
    return jsonb_build_object('ok', false, 'error', 'الحد الأدنى للطلب ' || rtrim(rtrim(to_char(c.min_order, 'FM9999990.00'), '0'), '.') || ' ر.س لاستخدام هذا الكوبون');
  end if;
  d := case when c.kind = 'percent' then round(v_sub * c.value / 100, 2) else least(c.value, v_sub) end;
  return jsonb_build_object('ok', true, 'code', c.code, 'kind', c.kind, 'value', c.value, 'min_order', coalesce(c.min_order, 0), 'discount', d);
end $$;

-- الاستخدام: عند إرسال الطلب لواتساب — يزيد العداد ذرياً ويفرض الحد الأقصى
create or replace function public.redeem_coupon(p_store_id text, p_code text, p_subtotal numeric)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare r jsonb; n int;
begin
  r := public.validate_coupon(p_store_id, p_code, p_subtotal);
  if not coalesce((r->>'ok')::boolean, false) then return r; end if;
  update public.store_coupons sc set uses = sc.uses + 1
   where sc.store_id = p_store_id and sc.code = upper(btrim(p_code)) and sc.active
     and (sc.max_uses is null or sc.uses < sc.max_uses);
  get diagnostics n = row_count;
  if n = 0 then return jsonb_build_object('ok', false, 'error', 'نفدت مرات استخدام هذا الكوبون'); end if;
  return r || jsonb_build_object('redeemed', true);
end $$;

revoke all on function public.validate_coupon(text, text, numeric) from public;
revoke all on function public.redeem_coupon(text, text, numeric) from public;
grant execute on function public.validate_coupon(text, text, numeric) to anon, authenticated;
grant execute on function public.redeem_coupon(text, text, numeric) to anon, authenticated;

-- نقل الكوبونات القديمة (كانت مكشوفة في stores.coupons) ثم تفريغ العمود العام
insert into public.store_coupons (store_id, code, kind, value, active)
select s.id, upper(c->>'code'), 'percent',
       least(90, greatest(1, coalesce(nullif(c->>'discountPercent', '')::numeric, nullif(c->>'pct', '')::numeric, 10))),
       coalesce((c->>'active')::boolean, true)
from public.stores s, jsonb_array_elements(case when jsonb_typeof(s.coupons) = 'array' then s.coupons else '[]'::jsonb end) c
where char_length(coalesce(c->>'code', '')) between 3 and 20 and (c->>'code') !~ '\s'
on conflict (store_id, code) do nothing;
update public.stores set coupons = '[]'::jsonb where coupons is distinct from '[]'::jsonb;

-- كوبون تجريبي محدود الاستخدام للحساب التجريبي (لاختبار الحد الأقصى والحد الأدنى)
insert into public.store_coupons (store_id, code, kind, value, min_order, max_uses, active)
values ('fam-user-demo', 'REEM5', 'fixed', 5, 30, 100, true)
on conflict (store_id, code) do nothing;

-- يمنع إعادة نشر الأكواد في جدول المتاجر العام مستقبلاً
alter table public.stores drop constraint if exists stores_coupons_private;
alter table public.stores add constraint stores_coupons_private check (coupons = '[]'::jsonb);
