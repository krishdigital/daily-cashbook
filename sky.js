// Sky engine: sunrise, daylight, sunset and moonlit night, driven by the SERVER clock (Colombo time).
const SKY_L=[[0,'#cfd3f0','#e8e6f7'],[4.5,'#cfd3f0','#e8e6f7'],[5.5,'#f8cfc8','#fde8c8'],[6.5,'#bfe3f7','#fff1c9'],[8,'#b5defa','#e8f6ff'],[12,'#a9d8fb','#eaf7ff'],[16,'#b9dcf7','#fff4d6'],[17.5,'#ffd9a8','#ffe7d1'],[18.25,'#f8b7a0','#ffd9c2'],[19,'#d7b6e0','#f3d6e6'],[19.75,'#cfd3f0','#e8e6f7'],[24,'#cfd3f0','#e8e6f7']];
const SKY_D=[[0,'#070b1a','#121a3a'],[4.5,'#070b1a','#121a3a'],[5.5,'#1b2347','#7a4a3a'],[6.5,'#2b3a6b','#b8702f'],[8,'#1b4663','#2b6c85'],[12,'#1a4a66','#2f7a94'],[16,'#1b4663','#2b6c85'],[17.5,'#3a3566','#b9783a'],[18.25,'#3a2a5c','#b9562b'],[19,'#1f1a45','#6a3070'],[19.75,'#0b1024','#16204a'],[24,'#070b1a','#121a3a']];
const skyMix=(a,b,t)=>{const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),x=p(a),y=p(b);return '#'+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,'0')).join('')};
const Sky={off:0,pv:null,el:null,
 fx(){const f=Settings.s.fx||'soft';return f=='show'&&window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches?'soft':f},
 dark(){const m=Settings.s.mode;return m=='dark'||(m=='system'&&!!window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches)},
 now(){return new Date(Date.now()+this.off)},
 hour(){if(this.pv!=null)return this.pv;const p={};new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Colombo',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(this.now()).forEach(x=>p[x.type]=x.value);return +p.hour+ +p.minute/60},
 phase(h){return h>=5&&h<7.5?'Sunrise':h>=7.5&&h<16.5?'Daylight':h>=16.5&&h<19.25?'Sunset':'Night'},
 greet(){const sn=Season.cur();if(sn&&sn.greeting)return esc(sn.greeting);const h=this.hour();return h>=5&&h<12?'Good morning':h>=12&&h<17?'Good afternoon':h>=17&&h<21?'Good evening':'Good night'},
 grad(pal,h){let i=0;while(i<pal.length-2&&h>=pal[i+1][0])i++;const a=pal[i],b=pal[i+1],t=Math.min(1,Math.max(0,(h-a[0])/(b[0]-a[0])));return[skyMix(a[1],b[1],t),skyMix(a[2],b[2],t)]},
 moonPhase(d){const S=29.530588853,days=(d.getTime()-Date.UTC(2000,0,6,18,14))/864e5;return(((days%S)+S)%S)/S},
 moonSvg(p,gold,dark){const th=2*Math.PI*(p<.5?p:1-p),c=Math.cos(th),rx=(50*Math.abs(c)).toFixed(1),fill=gold?'#ffe08a':'#f6f1d8';
  return `<svg viewBox="0 0 100 100" style="${p>=.5?'transform:scaleX(-1)':''}"><circle cx="50" cy="50" r="49" fill="rgba(255,255,255,${dark?.12:.35})" stroke="rgba(120,120,170,.35)" stroke-width="2"/><path d="M50 0A50 50 0 0 1 50 100A${rx} 50 0 0 ${c>0?0:1} 50 0Z" fill="${fill}"/></svg>`},
 arc(t){return{x:Math.max(-6,Math.min(106,t*100)),y:88-58*Math.sin(Math.PI*Math.min(1,Math.max(0,t)))}},
 fade(t){return Math.max(0,Math.min(1,(t+.08)/.08,(1.08-t)/.08))},
 night(h){return h>=19.3||h<=4.9?1:h<=5.8?(5.8-h)/.9:h>=18.4?(h-18.4)/.9:0},
 calc(){const h=this.hour(),dark=this.dark(),[a,b]=this.grad(dark?SKY_D:SKY_L,h),sT=(h-6.17)/12,mT=((h-18.17+24)%24)/12,n=this.night(h),alt=Math.sin(Math.PI*Math.min(1,Math.max(0,sT))),
  sc=alt<.5?skyMix('#ff8a3d','#ffc94d',alt/.5):skyMix('#ffc94d','#fff3b0',(alt-.5)/.5),sea=Season.cur(),poya=!!(sea&&sea.effect=='poya'),mp=poya?.5:this.moonPhase(this.now());
  return{h,dark,a,b,n,sun:{...this.arc(sT),o:this.fade(sT)*(dark?.9:1),c:sc},moon:{...this.arc(mT),o:mT>=0&&mT<=1?this.fade(mT)*.95:0,svg:this.moonSvg(mp,poya,dark),poya},stars:n*(dark?1:.25),clouds:(1-n)*(dark?.25:.8)}},
 render(){if(!this.el)return;const f=this.fx();this.el.className=(f=='off'?'off':'')+(f=='show'?' show':'')+(this.home?'':' dim')+(this.el.className.includes('live')?' live':'');if(f=='off')return;
  const s=this.calc();this.el.style.cssText=`--sa:${s.a};--sb:${s.b}`;const q=x=>this.el.querySelector(x);
  const sun=q('.sun'),moon=q('.moon');sun.style.cssText=`left:${s.sun.x}%;top:${s.sun.y}%;opacity:${s.sun.o};--c:${s.sun.c};--g:${s.sun.c}73`;
  moon.style.cssText=`left:${s.moon.x}%;top:${s.moon.y}%;opacity:${s.moon.o};width:${s.moon.poya?62:46}px;height:${s.moon.poya?62:46}px`;moon.innerHTML=s.moon.svg;
  Season.draw(this.el);q('.stars').style.opacity=s.stars;this.el.querySelectorAll('.cloud').forEach(c=>c.style.opacity=f=='show'?s.clouds:0);
  const l=document.getElementById('pvl');l&&(l.textContent=`Preview time ${String(Math.floor(s.h)).padStart(2,'0')}:${String(Math.round((s.h%1)*60)%60).padStart(2,'0')} - ${this.phase(s.h)} - ${s.dark?'Dark':'Light'} mode`);const sv=document.getElementById('pvs');sv&&(sv.textContent='Season: '+((Season.cur()||{}).name||'none'))},
 dateStr(){if(this.pd)return this.pd;const p={};new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Colombo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(this.now()).forEach(x=>p[x.type]=x.value);return `${p.year}-${p.month}-${p.day}`},
 async sync(){try{const x=await DB.rpc('server_now',{}),ms=Date.parse(x);if(!isNaN(ms))this.off=ms-Date.now()}catch(e){}},
 pulse(){if(this.fx()!='show'||!this.el)return;this.el.classList.add('live');clearTimeout(this.lt);this.lt=setTimeout(()=>this.el.classList.remove('live'),8000)},
 sweep(){if(!this.el||this.fx()=='off')return;const s=document.createElement('div');s.className='sweep';const n=this.night(this.hour());
  s.style.cssText='--sw:'+(n>.5?'rgba(170,190,255,.35)':this.phase(this.hour())=='Sunset'?'rgba(255,170,110,.5)':'rgba(255,255,255,.6)');this.el.appendChild(s);setTimeout(()=>s.remove&&s.remove(),1700)},
 screen(){const app=document.querySelector('#app');this.home=!!(app.querySelector&&app.querySelector('.hometop'));this.render();if(this.home)this.pulse()},
 preview(h){this.pv=h;this.render()},
 setMode(m){Settings.s.mode=m;localStorage.setItem('cb_set',JSON.stringify(Settings.s));Settings.apply();Admin.preview()},
 start(){if(this.el)return;const el=document.createElement('div');el.id='sky';
  el.innerHTML='<div class="stars">'+[...Array(32)].map((_,i)=>{const r=k=>((i*k*9301+49297)%233280)/233280;return `<i style="left:${(r(3)*100).toFixed(1)}%;top:${(r(7)*62).toFixed(1)}%;width:${(1+(i%3)*.7).toFixed(1)}px;height:${(1+(i%3)*.7).toFixed(1)}px;animation-delay:${(i%7)*.45}s"></i>`}).join('')+'</div><b class="cloud c1"></b><b class="cloud c2"></b><b class="cloud c3"></b><div class="season"></div><div class="sun"></div><div class="moon"></div>';
  document.body.appendChild(el);this.el=el;this.render();this.sync().then(()=>this.render());Season.load().then(()=>this.render());
  setInterval(()=>this.render(),60000);setInterval(()=>{this.sync();Season.load()},600000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){this.sync().then(()=>this.render())}});
  if(window.matchMedia)try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>this.render())}catch(e){}
  if(window.MutationObserver)new MutationObserver(()=>this.screen()).observe(document.querySelector('#app'),{childList:true})}};
Object.assign(Admin,{preview(){Lang.redraw=null;const h=Sky.pv??Sky.hour(),d=Sky.dark(),b=(l,v)=>`<button class="btn" style="text-align:center" onclick="Sky.preview(${v})">${l}</button>`;Sky.pv=h;
 view(`<div class="top hometop"><h1>Preview looks</h1><button class="btn" style="width:auto" onclick="Sky.preview(null);Sky.pd=null;Admin.screen()">${t('back')}</button></div>
 <p id="pvl" style="margin-top:130px;font-weight:600"></p><input type="range" min="0" max="23.75" step="0.25" value="${h}" oninput="Sky.preview(+this.value)">
 <label>Preview date (seasons and festivals)</label><input type="date" value="${Sky.pd||Sky.dateStr()}" onchange="Sky.pd=this.value||null;Sky.render()"><p id="pvs" style="font-weight:600"></p>
 <div class="grid" style="grid-template-columns:1fr 1fr">${b('🌅 Sunrise',6.25)}${b('☀️ Daylight',12)}${b('🌇 Sunset',18.25)}${b('🌙 Night',22)}</div>
 <h2>Appearance</h2><div class="seg"><button class="${d?'':'on'}" onclick="Sky.setMode('light')">Light</button><button class="${d?'on':''}" onclick="Sky.setMode('dark')">Dark</button></div>
 <p style="color:var(--mute)">Preview only. The real app follows the server clock. Turn the sky off or change its level in Settings, Light effects.</p>`);Sky.screen()}});
(()=>{const s=document.createElement('style');s.textContent=`
@property --sa{syntax:'<color>';inherits:false;initial-value:#cfd3f0}@property --sb{syntax:'<color>';inherits:false;initial-value:#e8e6f7}
html{background:var(--bg)}body{background:transparent}
#sky{position:fixed;left:0;right:0;top:0;height:270px;z-index:-1;pointer-events:none;overflow:hidden;background:linear-gradient(var(--sa),var(--sb));transition:--sa 1.5s,--sb 1.5s,opacity .6s,height .6s;-webkit-mask-image:linear-gradient(#000 60%,transparent);mask-image:linear-gradient(#000 60%,transparent)}
#sky.dim{opacity:.4;height:190px}#sky.off{display:none}
@media(min-width:768px){#sky{height:100%;-webkit-mask-image:none;mask-image:none}#sky.dim{height:100%;opacity:.75}}
#sky .sun,#sky .moon{position:absolute;transform:translate(-50%,-50%);transition:opacity .8s}
#sky .sun{width:54px;height:54px;border-radius:50%;background:radial-gradient(circle,#fff 0,var(--c,#ffc94d) 62%);box-shadow:0 0 38px 16px var(--g,rgba(255,200,80,.45))}
#sky .moon{width:46px;height:46px;filter:drop-shadow(0 0 12px rgba(255,246,205,.75))}#sky .moon svg{width:100%;height:100%;display:block}
#sky .stars{position:absolute;inset:0;opacity:0;transition:opacity 1s}#sky .stars i{position:absolute;border-radius:50%;background:#fff}
#sky .cloud{position:absolute;border-radius:50%;background:#fff;filter:blur(7px);opacity:0;left:-220px;transition:opacity 1s}
#sky .c1{top:28%;width:150px;height:34px;animation:drift 80s linear infinite}#sky .c2{top:46%;width:200px;height:40px;animation:drift 110s linear 20s infinite}#sky .c3{top:16%;width:120px;height:28px;animation:drift 95s linear 50s infinite}
#sky.show .stars i{animation:twk 3s ease-in-out infinite}
@keyframes twk{0%,100%{opacity:.35}50%{opacity:1}}@keyframes drift{to{transform:translateX(calc(100vw + 260px))}}
#sky i,#sky .cloud{animation-play-state:paused}#sky.live i,#sky.live .cloud{animation-play-state:running}
.sweep{position:absolute;top:0;bottom:0;left:-45%;width:40%;background:linear-gradient(100deg,transparent,var(--sw,rgba(255,255,255,.55)),transparent);animation:skysweep 1.6s ease-out forwards}
@keyframes skysweep{to{transform:translateX(420%)}}
@media(prefers-reduced-motion:reduce){#sky *{animation:none!important}}`;document.head.appendChild(s)})();
