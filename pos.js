Object.assign(DB,{salesCats:all=>DB.get('sales_categories?select=*&order=sort_order'+(all?'':'&is_active=eq.true'))});
const KINDS={restaurant:'Restaurant',bakery:'Bakery'};
const Pos={
 async open(){const L=!!Auth.day.is_locked;let cats=[];try{cats=await DB.salesCats()}catch(e){alert('Could not load categories: '+e.message);return}
  const b=Auth.all.find(x=>x.branch_code==Auth.S.branch_code)||{},types=b.sale_type=='both'?['restaurant','bakery']:[b.sale_type||'restaurant'];
  this.L=L;this.v={...Sales.pos};this.base={...Sales.pos};this.ok={};this.flat=[];const known=new Set();
  this.groups=types.map(k=>({title:KINDS[k],rows:cats.filter(c=>c.kind==k).map(c=>{const key=KINDS[k]+': '+c.name;known.add(key);return{key,name:c.name}})}));
  const ex=Object.keys(this.v).filter(k=>!known.has(k));if(ex.length)this.groups.push({title:'Other',rows:ex.map(k=>({key:k,name:k}))});
  const o=document.createElement('div');o.id='posp';o.className='pos-sheet';o.style.cssText='position:fixed;inset:0;background:var(--bg);z-index:8;overflow-y:auto;padding:16px';
  o.innerHTML=`<div style="max-width:500px;margin:auto"><div class="top"><h1 style="margin:0">POS Sales</h1><small>${dlabel(Auth.date)}</small></div>
  ${this.groups.map(g=>`${types.length>1||g.title=='Other'?`<h2>${g.title}</h2>`:''}${g.rows.map(r=>{const i=this.flat.push(r.key)-1;return `<div class="row"><span>${esc(r.name)}</span><button class="amt" id="pb${i}" onclick="Pos.tap(${i})"></button></div>`}).join('')}`).join('')}
  <div class="sum"><div class="row" style="font-weight:700"><span>Total POS Sales</span><span id="ptot"></span></div></div>
  <div class="grid">${L?'':'<button class="btn pri" style="text-align:center" onclick="Pos.done()">Done</button>'}<button class="btn" style="text-align:center" onclick="Pos.close()">${L?'Close':'Cancel'}</button></div><div style="height:400px"></div></div>`;
  document.body.appendChild(o);this.flat.forEach((_,i)=>this.upd(i));this.tot()},
 upd(i){$('#pb'+i).textContent=fmt(this.v[this.flat[i]]||0)},
 sum(){return Object.values(this.v).reduce((a,b)=>a+Number(b||0),0)},
 tot(){$('#ptot').textContent=fmt(this.sum())},
 tap(i){const k=this.flat[i];if(this.L)return;
  if(this.base[k]>0&&!this.ok[k]){if(!confirm('Do you want to change the current value?'))return;this.ok[k]=true}
  Keypad.open(k.replace(/^\w+: /,''),this.v[k]||'',v=>{this.v[k]=v;this.upd(i);this.tot()})},
 close(){$('#pad').classList.remove('open');Keypad.cb=null;const o=document.getElementById('posp');if(o){o.classList.add('closing');setTimeout(()=>o.remove(),190)}},
 done(){const out={};Object.keys(this.v).forEach(k=>{if(this.v[k]>0)out[k]=this.v[k]});Sales.pos=out;Sales.c=Object.values(out).reduce((a,b)=>a+b,0);this.close();Sales.draw()}};
Object.assign(Admin,{
 async scats(){Lang.redraw=()=>Admin.scats();const all=await DB.salesCats(true);
  view(this.bar('Sales categories')+['restaurant','bakery'].map(k=>`<h2>${KINDS[k]}</h2>${all.filter(c=>c.kind==k).map(c=>`<div class="row"><input id="s${c.id}" value="${esc(c.name)}"><button class="btn" style="width:100px;text-align:center" onclick="Admin.scSave(${c.id},'${k}',${!c.is_active})">${c.is_active?'Hide':'Show'}</button><button class="btn pri" style="width:90px" onclick="Admin.scSave(${c.id},'${k}',${c.is_active})">Save</button></div>`).join('')}
  <div class="row"><input id="sn_${k}" placeholder="New ${KINDS[k]} category"><button class="btn pri" style="width:100px" onclick="Admin.scAdd('${k}')">Add</button></div>`).join(''))},
 async scSave(id,k,act){await DB.rpc('admin_sales_category',{p_pass:this.apass,p_id:id,p_kind:k,p_name:$('#s'+id).value,p_active:act});this.scats()},
 async scAdd(k){const n=$('#sn_'+k).value.trim();if(!n)return;await DB.rpc('admin_sales_category',{p_pass:this.apass,p_id:null,p_kind:k,p_name:n,p_active:true});this.scats()}});
