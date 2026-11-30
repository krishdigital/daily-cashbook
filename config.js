const DB={
 h:()=>{const h={apikey:CFG.ANON_KEY,'Content-Type':'application/json'};
  if(CFG.ANON_KEY.startsWith('eyJ'))h.Authorization='Bearer '+CFG.ANON_KEY;return h},
 async rpc(fn,args){const r=await fetch(`${CFG.SUPABASE_URL}/rest/v1/rpc/${fn}`,{method:'POST',headers:DB.h(),body:JSON.stringify(args)});
  if(!r.ok)throw new Error((await r.json().catch(()=>({}))).message||'Request failed');const t=await r.text();return t?JSON.parse(t):null},
 async get(path){const r=await fetch(`${CFG.SUPABASE_URL}/rest/v1/${path}`,{headers:DB.h()});if(!r.ok)throw new Error('Load failed');return r.json()},
 branches:()=>DB.get('branches?select=*&order=branch_name'),
 categories:(all)=>DB.get('expense_categories?select=*&order=sort_order'+(all?'':'&is_active=eq.true'))
};
