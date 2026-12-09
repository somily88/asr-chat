import re
s=open('../original.html',encoding='utf8').read()
css=s[s.index('<style>')+7:s.index('</style>')]
# remove original :root block
css=re.sub(r':root \{.*?\n    \}\n','',css,count=1,flags=re.S)
css=re.sub(r'rgba\(\s*255,\s*255,\s*255,\s*([\d.]+)\)',r'rgba(var(--w), \1)',css)
css=re.sub(r'rgba\(\s*23,\s*26,\s*33,\s*([\d.]+)\)',r'rgba(var(--card-rgb), \1)',css)
css=re.sub(r'rgba\(\s*18,\s*21,\s*28,\s*([\d.]+)\)',r'rgba(var(--card-rgb), \1)',css)
css=re.sub(r'rgba\(\s*13,\s*15,\s*20,\s*([\d.]+)\)',r'rgba(var(--bg-rgb), \1)',css)
css=css.replace('#0D0F14','var(--bg-inset)').replace('#171A21','var(--bg-card)')
rep={'color: #fff;':'color: var(--text-main);','color: #FFFFFF;':'color: var(--text-main);',
 'color: var(--snap-yellow);':'color: var(--accent-text);','color: #FFFC00;':'color: var(--accent-text);',
 'color: #CBD5E1;':'color: var(--text-soft);','color: #E2E8F0;':'color: var(--text-soft2);','color: #94A3B8;':'color: var(--text-muted);',
 'color: #6EE7B7;':'color: var(--emerald-text);','color: #34D399;':'color: var(--emerald-text2);','color: #FDE047;':'color: var(--bronze-text);',
 'color: #E2E8F0':'color: var(--text-soft2)'}
for k,v in rep.items(): css=css.replace(k,v)
open('orig-css.css','w',encoding='utf8').write(css)
print(len(css))
