const fs=require('fs'), vm=require('vm');
const src=fs.readFileSync('src/js2-data.js','utf8')+'\n;this.__fams=seedFamilies();this.__ss=STORY_SEED;';
const ctx={MIN:60000, Date, console}; vm.createContext(ctx); vm.runInContext(src,ctx);
const fams=ctx.__fams;
const q=(s)=>s==null?'null':"'"+String(s).replace(/'/g,"''")+"'";
const j=(o)=>q(JSON.stringify(o))+'::jsonb';
const LAT0=24.8406, LNG0=46.6406, K=111; // px per km على خريطة التطبيق
let out=['-- بذور أسر شات (مولّدة من src/js2-data.js)'];
const owner="(select id from auth.users where email='966500000000@phone.asrchat.app')";
for(const f of fams){
  const lat=LAT0 - (f.worldY/K)/111.32, lng=LNG0 + (f.worldX/K)/(111.32*Math.cos(LAT0*Math.PI/180));
  const coupons=(f.coupons||[]).map(c=>({code:c.code,pct:c.pct}));
  out.push(`insert into public.stores (id,name,category,subtitle,bio,avatar_url,district,lat,lng,offers_delivery,delivery_fee,free_from,min_order,prep,coupons,whatsapp,hours,verified,is_demo,followers_count) values (${q(f.id)},${q(f.name)},${q(f.category)},${q(f.subtitle)},${q(f.bio)},${q(f.avatar)},${q(f.district)},${lat.toFixed(6)},${lng.toFixed(6)},${f.offersDelivery!==false},${f.deliveryFee||0},${f.freeFrom||0},${f.minOrder||0},${q(f.prep||'')},${j(coupons)},${q(f.phone||'')},${j(f.hours)},${!!f.verified},true,${f.followers||0}) on conflict (id) do nothing;`);
  f.products.forEach((p,i)=>out.push(`insert into public.products (id,store_id,name,price,image_url,description,emoji,available,sort) values (${q(p.id)},${q(f.id)},${q(p.name)},${p.price},${q(p.image)},${q(p.desc||'')},${q(p.emoji||'')},true,${i}) on conflict (id) do nothing;`));
  f.stories.forEach(s=>{
    const {id,media,productId,ts,photo,...ov}=s;
    out.push(`insert into public.stories (id,store_id,media_url,media_type,overlay,product_id,is_demo,created_at,expires_at) values (${q(id)},${q(f.id)},${q(media)},'image',${j(ov)},${q(productId)},true,now(),'2099-01-01') on conflict (id) do nothing;`);
  });
}
// متجر الحساب التجريبي
const dlat=LAT0-(-62/K)/111.32, dlng=LNG0+(-48/K)/(111.32*Math.cos(LAT0*Math.PI/180));
out.push(`insert into public.stores (id,owner_id,name,category,subtitle,bio,avatar_url,district,lat,lng,offers_delivery,delivery_fee,free_from,min_order,prep,coupons,whatsapp,hours,verified,is_demo,pdf_file_name) values ('fam-user-demo',${owner},'حلويات أم ريم (تجريبي)','sweets','حلويات وقهوة • الرياض - الياسمين','حلويات بيتية طازجة يومياً من مطبخ أم ريم.','images/cat-sweets.jpg','الرياض - الياسمين',${dlat.toFixed(6)},${dlng.toFixed(6)},true,10,100,20,'من 30 إلى 45 دقيقة','[{"id":"cpn-demo","code":"REEM10","discountPercent":10,"active":true}]'::jsonb,'966500000000','{"open":"09:00","close":"22:00"}'::jsonb,true,true,'وثيقة-تجريبية.pdf') on conflict (id) do nothing;`);
[['demo-p1','كيكة العسل الروسية',25,'images/pj-1.jpg','كيكة عسل طازجة بطبقات الكريمة.',true],['demo-p2','بسبوسة بالقشطة',30,'images/pj-4.jpg','صينية بسبوسة بالقشطة والفستق.',false],['demo-p3','معمول تمر (علبة)',45,'images/pq-4.jpg','معمول بالتمر والسمن البري، 24 حبة.',false]].forEach((p,i)=>
  out.push(`insert into public.products (id,store_id,name,price,image_url,description,pinned,sort) values ('${p[0]}','fam-user-demo','${p[1]}',${p[2]},'${p[3]}','${p[4]}',${p[5]},${i}) on conflict (id) do nothing;`));
// محادثات العملاء التجريبيين مع الحساب التجريبي
out.push(`do $$ declare noura uuid; sara uuid; c1 uuid; c2 uuid; begin
 select id into noura from auth.users where email='966500000101@phone.asrchat.app';
 select id into sara from auth.users where email='966500000102@phone.asrchat.app';
 insert into public.conversations (buyer_id,store_id,buyer_name,created_at) values (noura,'fam-user-demo','نورة العتيبي',now()-interval '25 minutes') on conflict do nothing returning id into c1;
 insert into public.conversations (buyer_id,store_id,buyer_name,created_at) values (sara,'fam-user-demo','سارة الغامدي',now()-interval '190 minutes') on conflict do nothing returning id into c2;
 if c1 is not null then
  insert into public.messages (conversation_id,sender_id,sender_role,body,created_at) values (c1,noura,'buyer','مرحباً، أبي صينية بسبوسة بالقشطة لبكرة الساعة 5، ممكن؟',now()-interval '25 minutes');
 end if;
 if c2 is not null then
  insert into public.messages (conversation_id,sender_id,sender_role,kind,product_id,meta,created_at,read_at) values (c2,sara,'buyer','product','demo-p1','{"product":{"name":"كيكة العسل الروسية","price":25,"image":"images/pj-1.jpg"}}'::jsonb,now()-interval '190 minutes',now()-interval '180 minutes');
  insert into public.messages (conversation_id,sender_id,sender_role,body,created_at,read_at) values (c2,sara,'buyer','هل تقدرون تكتبون عليها اسم؟',now()-interval '189 minutes',now()-interval '180 minutes');
  insert into public.messages (conversation_id,sender_id,sender_role,body,created_at,read_at) values (c2,(select id from auth.users where email='966500000000@phone.asrchat.app'),'store','أكيد! اكتبي الاسم المطلوب 🌸',now()-interval '180 minutes',now()-interval '170 minutes');
 end if;
end $$;`);
fs.writeFileSync('supabase/003_seed.sql',out.join('\n')+'\n');
console.log(out.length,'stmts', fs.statSync('supabase/003_seed.sql').size,'bytes');
