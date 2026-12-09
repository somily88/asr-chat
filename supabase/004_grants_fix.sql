-- upsert للمنتجات يحتاج صلاحية تحديث id و store_id (RLS يتحقق من الملكية في الحالتين)
grant update (id, store_id) on public.products to authenticated;
