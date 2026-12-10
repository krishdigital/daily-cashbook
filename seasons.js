// Seasons and festivals: chosen from the database "seasons" table by the (server) Colombo date.
const SEA_FX=[['none','Calm, no effect'],['fireworks','Fireworks'],['rays','Golden rays'],['ribbons','Bunting'],['crescent','Crescent & lantern'],['lamps','Oil lamps & sparkles'],['lanterns','Floating lanterns'],['poya','Poya moon & lamps'],['diya','Diya lamps'],['xmas','Christmas lights'],['lampglow','Lamp glow'],['hearts','Hearts'],['sparkle','Sparkle'],['rain','Monsoon rain'],['drizzle','Light showers']];
const Season={rows:[],key:null,
 async load(){try{this.rows=await DB.get('seasons?select=*&is_active=eq.true')}catch(e){this.rows=[]}this.key=null},
 hit(r,d){if(!r.yearly)return r.start_date<=d&&d<=r.end_date;const m=d.slice(5),s=r.start_date.slice(5),e=r.end_date.slice(5);return s<=e?(m>=s&&m<=e):(m>=s||m<=e)},
 len(r){if(!r.yearly)return(Date.parse(r.end_date)-Date.parse(r.start_date))/864e5+1;const D=x=>Date.UTC(2001,+x.slice(5,7)-1,+x.slice(8,10)),a=D(r.start_date),b=D(r.end_date);return(b>=a?(b-a)/864e5:(b-a)/864e5+365)+1},
 cur(){if((Settings.s.festivals||'on')==='off')return null;const d=Sky.dateStr(),hits=this.rows.filter(r=>this.hit(r,d)),fest=hits.filter(r=>r.effect!='rain'&&r.effect!='drizzle');
  return(fest.length?fest:hits).sort((a,b)=>this.len(a)-this.len(b)||b.id-a.id)[0]||null},
 draw(el){const c=this.cur(),key=c?c.id+c.effect+(c.calm?'c':''):'';if(key===this.key)return;this.key=key;const b=el.querySelector('.season');if(b)b.innerHTML=c?this.html(c.effect,c.calm):''},
 html(e,calm){const R=(i,k)=>((i*k*9301+49297)%233280)/233280,n=(c,f)=>[...Array(c)].map((_,i)=>f(i)).join(''),L=i=>(R(i,3)*92+2).toFixed(1);
  if(calm&&['fireworks','sparkle','hearts'].includes(e))return '';
  const lamps=c=>n(c,i=>`<em class="lamp" style="left:${(100/(c+1)*(i+1)).toFixed(1)}%;animation-delay:${(i*.37).toFixed(2)}s">🪔</em>`),
   spk=(c,tr)=>n(c,i=>`<em class="spk${tr?' tr':''}" style="left:${L(i)}%;top:${(R(i,7)*70+5).toFixed(0)}%;animation-delay:${(R(i,5)*2.5).toFixed(2)}s"></em>`),
   drops=c=>n(c,i=>`<em class="drop tr" style="left:${L(i)}%;animation-duration:${(.7+R(i,5)*.6).toFixed(2)}s;animation-delay:${(R(i,9)*1.2).toFixed(2)}s"></em>`);
  const col=['#ff4d4d','#3ddc84','#ffd24d','#5cb8ff'];
  switch(e){
   case 'xmas':return `<div class="lights">${n(14,i=>`<em style="left:${(3+i*7.1).toFixed(1)}%;top:${(4+Math.sin(i/13*Math.PI)*7).toFixed(0)}px;color:${col[i%4]};background:${col[i%4]};animation-delay:${(i*.21).toFixed(2)}s"></em>`)}</div>`+n(16,i=>`<em class="snow tr" style="left:${L(i)}%;animation-duration:${(7+R(i,5)*6).toFixed(1)}s;animation-delay:${(R(i,9)*6).toFixed(1)}s"></em>`);
   case 'fireworks':return n(5,i=>`<em class="fw tr" style="left:${(12+i*19).toFixed(0)}%;top:${(18+R(i,7)*34).toFixed(0)}%;animation-delay:${(i*.55).toFixed(2)}s"></em>`)+spk(8,false)+spk(10,true);
   case 'rays':return '<em class="rays"></em>'+spk(6,false);
   case 'ribbons':return `<div class="bunting">${n(16,i=>`<em class="pn" style="left:${(2+i*6.2).toFixed(1)}%;border-top-color:${['#8d2029','#ff9800','#00734f','#ffbe29'][i%4]};animation-delay:${(i*.2).toFixed(2)}s"></em>`)}</div>`;
   case 'crescent':return '<em class="emo" style="right:12%;top:10px">🌙</em><em class="emo sw" style="right:24%;top:0">🏮</em>';
   case 'lamps':return lamps(7)+spk(14,true);
   case 'lanterns':return n(7,i=>`<em class="ltn tr" style="left:${L(i)}%;background:${['#ff9eb5','#ffd36e','#9ed8ff','#b4f0a8'][i%4]};animation-duration:${14+i*2}s;animation-delay:${(i*1.3).toFixed(1)}s"></em>`)+lamps(3);
   case 'poya':return '<em class="halo"></em>'+lamps(3);
   case 'diya':return lamps(7);
   case 'lampglow':return lamps(3);
   case 'hearts':return n(7,i=>`<em class="hrt tr" style="left:${L(i)}%;animation-duration:${6+i%3}s;animation-delay:${(i*.9).toFixed(1)}s">❤</em>`)+n(3,i=>`<em class="hrt st" style="left:${(15+i*32)}%;top:${(30+i*14)}%">❤</em>`);
   case 'sparkle':return spk(10,false)+spk(8,true);
   case 'rain':return '<em class="tint"></em>'+drops(30);
   case 'drizzle':return '<em class="tint"></em>'+drops(14);
   default:return ''}}};
Object.assign(Admin,{
 async seasons(){Lang.redraw=null;const rows=await DB.get('seasons?select=*&order=start_date'),fx=k=>(SEA_FX.find(x=>x[0]==k)||[0,k])[1];
  view(this.bar('Seasons & festivals')+`<button class="btn pri" onclick="Admin.seasonEdit(null)">+ Add season or festival</button><p style="color:var(--mute)">The shortest matching event wins. Monsoon rain only shows when no festival applies.</p>`
   +rows.map(r=>`<div class="row" style="align-items:flex-start"><span><b>${esc(r.name)}</b>${r.is_active?'':' <small>(off)</small>'}<br><small style="color:var(--mute)">${r.yearly?'every year ':''}${r.start_date.slice(r.yearly?5:0)}${r.end_date!=r.start_date?' to '+r.end_date.slice(r.yearly?5:0):''} · ${fx(r.effect)}${r.calm?' · calm':''}</small></span><span style="display:flex;flex-direction:column;gap:6px"><button class="btn" style="width:100px;min-height:42px;text-align:center" onclick="Admin.seasonEdit(${r.id})">Edit</button><button class="btn" style="width:100px;min-height:42px;text-align:center;padding:6px" onclick="Admin.seasonToggle(${r.id})">${r.is_active?'Turn off':'Turn on'}</button></span></div>`).join(''),true)},
 async seasonEdit(id){const rows=id?await DB.get('seasons?select=*&id=eq.'+id):[],r=rows[0]||{name:'',effect:'sparkle',start_date:Auth.date,end_date:Auth.date,yearly:false,calm:false,greeting:'',is_active:true},ck=v=>v?'checked':'';
  view(this.bar(id?'Edit season':'New season','Admin.seasons()')+`<label>Name</label><input id="sn" value="${esc(r.name)}"><label>Look</label><select id="sf">${SEA_FX.map(x=>`<option value="${x[0]}" ${x[0]==r.effect?'selected':''}>${x[1]}</option>`).join('')}</select>
  <label>Start date</label><input type="date" id="ss" value="${r.start_date}"><label>End date</label><input type="date" id="se" value="${r.end_date}">
  <label>Greeting on the home screen (optional)</label><input id="sg" value="${esc(r.greeting||'')}">
  <label><input type="checkbox" id="sy" style="width:auto;min-height:0" ${ck(r.yearly)}> Repeats every year (same dates)</label>
  <label><input type="checkbox" id="sc" style="width:auto;min-height:0" ${ck(r.calm)}> Calm day (no fireworks, sparkles or hearts)</label>
  <label><input type="checkbox" id="sa" style="width:auto;min-height:0" ${ck(r.is_active)}> Active</label>
  <p class="err" id="err"></p><button class="btn pri" onclick="Admin.seasonSave(${id||'null'})">Save</button>`)},
 async seasonToggle(id){try{const r=(await DB.get('seasons?select=*&id=eq.'+id))[0];await DB.rpc('admin_season',{p_pass:this.apass,p_id:id,p_name:r.name,p_effect:r.effect,p_start:r.start_date,p_end:r.end_date,p_yearly:r.yearly,p_calm:r.calm,p_greeting:r.greeting||'',p_active:!r.is_active});await Season.load();Sky.render();FX.toast(r.is_active?'Turned off':'Turned on');this.seasons()}catch(e){alert(e.message)}},
 async seasonSave(id){try{await DB.rpc('admin_season',{p_pass:this.apass,p_id:id,p_name:$('#sn').value,p_effect:$('#sf').value,p_start:$('#ss').value,p_end:$('#se').value,p_yearly:$('#sy').checked,p_calm:$('#sc').checked,p_greeting:$('#sg').value,p_active:$('#sa').checked});
   await Season.load();Sky.render();FX.toast('Saved ✓');this.seasons()}catch(e){$('#err').textContent=e.message}}});
(()=>{const s=document.createElement('style');s.textContent=`
#sky .season{position:absolute;inset:0}#sky .season *{position:absolute;display:block;font-style:normal;text-decoration:none;animation-play-state:paused}
#sky.live .season *{animation-play-state:running}#sky .season .tr{transition:opacity 1.2s}#sky:not(.live) .season .tr{opacity:0!important}
.season .lights{left:0;right:0;top:0;height:30px}.season .lights em{width:9px;height:9px;border-radius:50%;box-shadow:0 0 10px 3px currentColor;animation:bulb 1.6s ease-in-out infinite alternate}
@keyframes bulb{from{opacity:.55}to{opacity:1}}
.season .snow{top:-6px;width:4px;height:4px;border-radius:50%;background:#fff;animation:snowf linear infinite}@keyframes snowf{to{transform:translateY(290px) translateX(14px)}}
.season .fw{width:4px;height:4px;border-radius:50%;animation:burst 2s ease-out infinite;box-shadow:0 -18px 0 #ffd24d,13px -13px 0 #ff8a5c,18px 0 0 #ff5c8a,13px 13px 0 #ffd24d,0 18px 0 #6ad1ff,-13px 13px 0 #ff8a5c,-18px 0 0 #ffd24d,-13px -13px 0 #ff5c8a}
@keyframes burst{0%{transform:scale(.2);opacity:1}100%{transform:scale(2.4);opacity:0}}
.season .spk{width:3px;height:3px;border-radius:50%;background:#ffe9a8;box-shadow:0 0 6px 2px rgba(255,220,120,.8);animation:twk 2.4s ease-in-out infinite}
.season .rays{left:50%;top:75%;width:520px;height:520px;margin:-260px 0 0 -260px;border-radius:50%;background:repeating-conic-gradient(rgba(255,214,102,.3) 0 7deg,transparent 7deg 22deg);animation:spinr 70s linear infinite;-webkit-mask-image:radial-gradient(circle,#000,transparent 70%);mask-image:radial-gradient(circle,#000,transparent 70%)}
@keyframes spinr{to{transform:rotate(360deg)}}
.season .bunting{left:0;right:0;top:0;height:30px}.season .bunting:before{content:'';position:absolute;left:0;right:0;top:0;border-top:2px solid rgba(0,0,0,.25)}
.season .pn{width:0;height:0;border-left:9px solid transparent;border-right:9px solid transparent;border-top:18px solid;transform-origin:50% 0;animation:sway 3s ease-in-out infinite alternate}
@keyframes sway{from{transform:rotate(-6deg)}to{transform:rotate(6deg)}}
.season .emo{font-size:26px;line-height:1}.season .sw{transform-origin:50% 0;animation:sway 3.5s ease-in-out infinite alternate}
.season .lamp{bottom:6px;font-size:18px;transform:translateX(-50%);animation:flick 1.8s ease-in-out infinite alternate;text-shadow:0 0 12px rgba(255,170,60,.9)}
@keyframes flick{from{filter:brightness(.85)}to{filter:brightness(1.25)}}
.season .ltn{bottom:-30px;width:16px;height:22px;border-radius:6px 6px 4px 4px;box-shadow:0 0 14px 4px rgba(255,210,120,.65);opacity:.9;animation:ltnrise linear infinite}
@keyframes ltnrise{to{transform:translateY(-300px) translateX(14px)}}
.season .halo{inset:0;background:radial-gradient(circle at 50% 100%,rgba(255,214,120,.28),transparent 65%)}
.season .hrt{color:#ff5c8a;font-size:16px}.season .hrt.tr{bottom:-12px;animation:rise2 linear infinite}.season .hrt.st{opacity:.6}@keyframes rise2{to{transform:translateY(-260px) rotate(12deg)}}
.season .tint{inset:0;background:rgba(70,90,120,.2)}.season .drop{top:-14px;width:1.5px;height:14px;background:linear-gradient(transparent,rgba(190,215,255,.9));animation:rainf linear infinite}@keyframes rainf{to{transform:translateY(300px)}}
@media(prefers-reduced-motion:reduce){#sky .season *{animation:none!important}}`;document.head.appendChild(s)})();
