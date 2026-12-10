// يولّد جزء البيانات من 006 (خيارات المنتجات + دفعات القصص) من src/js2-data.js
const fs=require('fs'), vm=require('vm');
const src=fs.readFileSync('src/js2-data.js','utf8')+'\n;this.__fams=seedFamilies();this.__ss=STORY_SEED;this.__b=SEED_BATCH;this.__o=SEED_OPTIONS;this.__pp=SEED_PRODUCT_PATCH;';
const ctx={MIN:60000, Date, console, JSON}; vm.createContext(ctx); vm.runInContext(src,ctx);
const q=(s)=>s==null?'null':"'"+String(s).replace(/'/g,"''")+"'";
const j=(o)=>q(JSON.stringify(o))+'::jsonb';
const out=[];
for(const f of ctx.__fams){
  for(const p of f.products){
    const sets=[];
    if(ctx.__o[p.id]) sets.push(`options=${j(p.options)}`);
    if(ctx.__pp[p.id]){ const pp=ctx.__pp[p.id]; if(pp.name) sets.push(`name=${q(pp.name)}`); if(pp.desc) sets.push(`description=${q(pp.desc)}`); }
    if(sets.length) out.push(`update public.products set ${sets.join(', ')} where id=${q(p.id)} and store_id=${q(f.id)};`);
  }
  for(const s of f.stories){
    if(!ctx.__b[s.id]) continue;
    const {id,media,productId,ts,photo,qtyTotal,qtyLeft,showInTimeline,...ov}=s;
    out.push(`update public.stories set overlay=${j(ov)}, qty_total=${qtyTotal??'null'}, qty_left=${qtyLeft??'null'}, show_in_timeline=${showInTimeline!==false} where id=${q(id)} and is_demo;`);
  }
}
// منتجات الحساب التجريبي
out.push(`update public.products set options=${j([{id:'g-size',name:'الحجم',type:'single',priceMode:'set',enabled:true,required:true,items:[{id:'g-size-1',label:'صغير',price:25,enabled:true},{id:'g-size-2',label:'وسط',price:40,enabled:true},{id:'g-size-3',label:'كبير',price:60,enabled:false}]},{id:'g-ext',name:'الإضافات',type:'multi',priceMode:'add',enabled:true,required:false,items:[{id:'g-ext-1',label:'شمعة وعبارة',price:5,enabled:true},{id:'g-ext-2',label:'تغليف هدية',price:7,enabled:true}]}])} where id='demo-p1' and store_id='fam-user-demo';`);
process.stdout.write(out.join('\n')+'\n');
