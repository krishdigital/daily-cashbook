// Sounds (loaded from *.wav with Web Audio preloading + synth fallback), smooth animations and overlays.
const Sound={
 ctx:null,bufs:{},loading:{},
 files:{
  tick:'key-tick.wav',
  tap:'soft-tap.wav',
  welcome:'login-welcome.wav',
  adminUnlock:'admin-unlock.wav',
  success:'success.wav',
  syncDone:'sync-done.wav',
  error:'error.wav',
  warning:'warning.wav',
  lock:'lock-unlock.wav',
  clear:'delete-clear.wav'
 },
 on:()=>Settings.s.sound!=='off',
 unlock(){
  try{
   this.ctx=this.ctx||new(window.AudioContext||window.webkitAudioContext)();
   if(this.ctx.state=='suspended')this.ctx.resume();
   this.preload();
  }catch(e){}
 },
 preload(){
  if(!this.ctx)return;
  Object.keys(this.files).forEach(k=>{
   if(this.bufs[k]||this.loading[k])return;
   this.loading[k]=true;
   fetch(this.files[k]).then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(ab=>this.ctx.decodeAudioData(ab)).then(b=>{this.bufs[k]=b}).catch(()=>{});
  });
 },
 tone(f,d,v,w=0,type='sine'){
  if(!this.on()||!this.ctx)return;
  const c=this.ctx,s=c.currentTime+w,o=c.createOscillator(),g=c.createGain();
  o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(v,s+.01);g.gain.exponentialRampToValueAtTime(.0001,s+d);
  o.connect(g);g.connect(c.destination);o.start(s);o.stop(s+d+.02);
 },
 play(k,vol=0.75,fb){
  if(!this.on())return;
  this.unlock();
  if(this.ctx&&this.bufs[k]){
   try{
    const src=this.ctx.createBufferSource(),g=this.ctx.createGain();
    src.buffer=this.bufs[k];g.gain.value=vol;src.connect(g);g.connect(this.ctx.destination);src.start(0);return;
   }catch(e){}
  }
  const url=this.files[k];
  if(url){
   try{
    const a=new Audio(url);a.volume=Math.min(1,vol);
    const p=a.play();if(p&&p.catch)p.catch(()=>{fb&&fb()});return;
   }catch(e){}
  }
  fb&&fb();
 },
 tick(){this.play('tick',0.55,()=>this.tone(900,.05,.05))},
 tap(){this.play('tap',0.45,()=>this.tone(620,.04,.04))},
 welcome(){this.play('welcome',0.8,()=>[523,659,784].forEach((f,i)=>this.tone(f,.22,.07,i*.09)))},
 adminUnlock(){this.play('adminUnlock',0.85,()=>[587,880,1175,1319].forEach((f,i)=>this.tone(f,.25,.07,i*.09)))},
 success(){this.play('success',0.85,()=>{this.tone(660,.25,.08);this.tone(880,.35,.08,.12);this.tone(1175,.45,.06,.26)})},
 syncDone(){this.play('syncDone',0.75,()=>{this.tone(880,.18,.07);this.tone(1319,.26,.06,.09)})},
 error(){this.play('error',0.8,()=>{this.tone(220,.18,.07,0,'triangle');this.tone(185,.3,.07,.16,'triangle')})},
 warning(){this.play('warning',0.75,()=>{this.tone(523,.14,.07);this.tone(440,.22,.07,.14)})},
 lock(){this.play('lock',0.75,()=>{this.tone(900,.04,.06);this.tone(1046,.18,.06,.05)})},
 clear(){this.play('clear',0.65,()=>this.tone(420,.12,.06,0,'triangle'))}
};
['pointerdown','keydown'].forEach(e=>document.addEventListener(e,()=>Sound.unlock(),{passive:true}));
document.addEventListener('click',e=>{
 const el=e.target.closest('.btn,.tile,.amt,.dbtn,.sw,.seg button');
 if(!el||el.disabled||el.closest('#padKeys')||el.dataset.silent||['go','ago','sv','syncbtn'].includes(el.id))return;
 Sound.tap();
},{passive:true});

const Anim={
 shake(wrapSel,inputSel,errSel){
  try{navigator.vibrate&&navigator.vibrate([35,40,55])}catch(e){}
  const w=wrapSel?$(wrapSel):null,inp=inputSel?$(inputSel):null,er=errSel?$(errSel):null;
  if(w){w.classList.remove('cb-shake');void w.offsetWidth;w.classList.add('cb-shake');setTimeout(()=>w.classList.remove('cb-shake'),520)}
  if(inp){inp.classList.remove('cb-err-ring');void inp.offsetWidth;inp.classList.add('cb-err-ring');setTimeout(()=>inp.classList.remove('cb-err-ring'),950);inp.focus();inp.select&&inp.select()}
  if(er){er.classList.remove('cb-err-pop');void er.offsetWidth;er.classList.add('cb-err-pop')}
 },
 spin(label){return `<span class="cb-spin-sm"></span>${esc(label)}`}
};

const Overlay={
 welcome(branchName){
  Sound.welcome();
  try{navigator.vibrate&&navigator.vibrate([25,35,45])}catch(e){}
  return new Promise(resolve=>{
   const old=document.getElementById('ov-wel');old&&old.remove();
   const o=document.createElement('div');o.id='ov-wel';o.className='ov-layer';
   o.innerHTML=`<div class="ov-splash">
    <div class="ov-ring-wrap"><span class="ov-pulse"></span>
     <svg class="ov-svg" viewBox="0 0 64 64"><circle class="ov-circ" cx="32" cy="32" r="28"/><path class="ov-chk" d="M20 33.5 L28.5 42 L45 23.5"/></svg>
    </div>
    <div class="ov-tag">Welcome back</div>
    <h2>${esc(branchName)}</h2>
    <p class="ov-sub">Opening your cashbook…</p>
   </div>`;
   document.body.appendChild(o);
   setTimeout(()=>{o.classList.add('out');setTimeout(()=>{o.remove();resolve()},280)},950);
  });
 },
 adminWelcome(){
  Sound.adminUnlock();
  try{navigator.vibrate&&navigator.vibrate([20,30,20,40,50])}catch(e){}
  return new Promise(resolve=>{
   const old=document.getElementById('ov-adm');old&&old.remove();
   const o=document.createElement('div');o.id='ov-adm';o.className='ov-layer ov-admin-bg';
   o.innerHTML=`<div class="ov-splash ov-admin-card">
    <div class="ov-ring-wrap"><span class="ov-pulse ov-pulse-gold"></span>
     <svg class="ov-svg ov-shield" viewBox="0 0 64 64"><path class="ov-circ" d="M32 6 L54 14 V31 C54 45 44.5 54.5 32 59 C19.5 54.5 10 45 10 31 V14 Z"/><path class="ov-chk" d="M22 33 L29 40 L43 24"/></svg>
    </div>
    <div class="ov-tag ov-tag-gold">ADMIN ACCESS GRANTED</div>
    <h2>Admin Panel Unlocked</h2>
    <p class="ov-sub">Full management controls ready</p>
   </div>`;
   document.body.appendChild(o);
   setTimeout(()=>{o.classList.add('out');setTimeout(()=>{o.remove();resolve()},300)},1100);
  });
 },
 syncing(msg='Saving & syncing…'){
  const old=document.getElementById('ov-sync');if(old){this.updateSync(msg);return}
  const o=document.createElement('div');o.id='ov-sync';o.className='ov-layer';
  o.innerHTML=`<div class="ov-splash ov-sync-card">
   <div class="ov-loader"><div class="ov-orbit"></div><div class="ov-orbit2"></div><span class="ov-sync-ic">☁️</span></div>
   <h2 id="ov-sync-msg">${esc(msg)}</h2>
   <p class="ov-sub">Please wait a moment…</p>
  </div>`;
  document.body.appendChild(o);
 },
 updateSync(msg){const m=document.getElementById('ov-sync-msg');if(m)m.textContent=msg},
 hideSync(){
  return new Promise(resolve=>{
   const o=document.getElementById('ov-sync');if(!o)return resolve();
   o.classList.add('out');setTimeout(()=>{o.remove();resolve()},220);
  });
 },
 done(r){
  Sound.success();
  try{navigator.vibrate&&navigator.vibrate([30,45,70])}catch(e){}
  const P=['🥐','🍰','🧁','🍩','🥖','🍪','✨'],c=Notify.list(),msg=Notify.msg(r);
  const rain=[...Array(22)].map((_,i)=>`<span class="pst" style="left:${(Math.random()*94)|0}%;animation-delay:${(Math.random()*1.35).toFixed(2)}s;animation-duration:${(2.6+Math.random()*1.1).toFixed(2)}s;font-size:${20+Math.random()*18|0}px">${P[i%P.length]}</span>`).join('');
  const old=document.getElementById('ov');old&&old.remove();
  const o=document.createElement('div');o.id='ov';
  o.innerHTML=`${rain}<div class="ovcard">
   <div class="ov-done-badge">
    <svg class="ov-svg ov-svg-sm" viewBox="0 0 64 64"><circle class="ov-circ" cx="32" cy="32" r="28"/><path class="ov-chk" d="M20 33.5 L28.5 42 L45 23.5"/></svg>
    <span class="big">🥐</span>
   </div>
   <h2>Day saved &amp; synced</h2>
   <div class="ov-cf-pill">${esc(Auth.S.branch_name)} · C/F <b>${fmt(r.cf_amount)}</b></div>
   ${c.length?`<p style="margin:10px 0 6px;color:var(--mute);font-size:.92rem">Send the C/F Cash Report on WhatsApp:</p><div class="grid">${c.map(x=>`<a class="btn" style="display:flex;align-items:center;text-decoration:none" target="_blank" rel="noopener" onclick="document.getElementById('skip').textContent='Done ✓'" href="https://wa.me/${x.whatsapp}?text=${encodeURIComponent(msg)}">📲 ${esc(x.name)}</a>`).join('')}</div>`:'<p style="color:var(--mute)">No WhatsApp numbers are set up yet.</p>'}
   <button class="btn pri" id="skip" style="margin-top:12px;text-align:center" onclick="Overlay.skip()">Done</button></div>`;
  document.body.appendChild(o);
 },
 skip(){
  const o=document.getElementById('ov');
  if(o){o.classList.add('out');setTimeout(()=>{o.remove();Auth.home()},220)}
  else Auth.home();
 },
 toast(msg,isErr=false){
  const old=document.getElementById('cb-toast');old&&old.remove();
  const t=document.createElement('div');t.id='cb-toast';t.className='cb-toast'+(isErr?' err-t':'');t.textContent=msg;
  document.body.appendChild(t);
  setTimeout(()=>{t.classList.add('out');setTimeout(()=>t.remove(),260)},2600);
 }
};

(()=>{const s=document.createElement('style');s.textContent=`
@keyframes rise{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
@keyframes fadeIn{from{opacity:0}to{opacity:1}}
@keyframes fall{0%{transform:translateY(-12vh) rotate(0);opacity:0}12%{opacity:1}88%{opacity:1}100%{transform:translateY(110vh) rotate(360deg);opacity:0}}
@keyframes pop{0%{transform:scale(.35);opacity:0}65%{transform:scale(1.14);opacity:1}100%{transform:scale(1);opacity:1}}
@keyframes cardIn{0%{opacity:0;transform:translateY(22px) scale(.94)}100%{opacity:1;transform:none}}
@keyframes cbShake{0%,100%{transform:translateX(0)}14%{transform:translateX(-11px)}28%{transform:translateX(10px)}42%{transform:translateX(-8px)}56%{transform:translateX(7px)}72%{transform:translateX(-4px)}86%{transform:translateX(3px)}}
@keyframes errPop{0%{opacity:0;transform:translateY(-4px) scale(.96)}100%{opacity:1;transform:none}}
@keyframes drawCirc{from{stroke-dashoffset:190}to{stroke-dashoffset:0}}
@keyframes drawChk{from{stroke-dashoffset:60}to{stroke-dashoffset:0}}
@keyframes pulseRing{0%{transform:scale(.82);opacity:.7}100%{transform:scale(1.55);opacity:0}}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes spinRev{to{transform:rotate(-360deg)}}
@keyframes floatIc{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
@keyframes slideUp{from{opacity:0;transform:translateY(28px)}to{opacity:1;transform:none}}
@keyframes slideDown{from{opacity:1;transform:none}to{opacity:0;transform:translateY(24px)}}
@keyframes toastIn{from{opacity:0;transform:translate(-50%,16px) scale(.95)}to{opacity:1;transform:translate(-50%,0) scale(1)}}

.app>*{animation:rise .34s cubic-bezier(.22,1,.36,1) both}
.app>*:nth-child(2){animation-delay:.04s}
.app>*:nth-child(3){animation-delay:.08s}
.app>*:nth-child(4){animation-delay:.12s}
.app>*:nth-child(5){animation-delay:.16s}
.app>*:nth-child(6){animation-delay:.20s}
.admin-tools>*{animation:rise .34s cubic-bezier(.22,1,.36,1) both}
.admin-tools>*:nth-child(2){animation-delay:.05s}
.admin-tools>*:nth-child(3){animation-delay:.1s}
.admin-tools>*:nth-child(4){animation-delay:.15s}
.admin-tools>*:nth-child(5){animation-delay:.2s}
.admin-tools>*:nth-child(6){animation-delay:.25s}
.admin-tools>*:nth-child(7){animation-delay:.3s}

.btn:active,.tile:active,.amt:active,.dbtn:active,#padKeys button:active{transform:scale(.965)}
.dbtn{transition:transform .14s cubic-bezier(.22,1,.36,1),background .2s ease,border-color .2s ease,color .2s ease}

.cb-shake{animation:cbShake .48s cubic-bezier(.36,.07,.19,.97) both}
.cb-err-ring{border-color:#e74c3c!important;box-shadow:0 0 0 3.5px rgba(231,76,60,.28)!important}
.cb-err-pop{animation:errPop .26s cubic-bezier(.22,1,.36,1) both}

.cb-spin-sm{display:inline-block;width:16px;height:16px;border:2.5px solid rgba(255,255,255,.35);border-top-color:#fff;border-radius:50%;animation:spin .7s linear infinite;vertical-align:-3px;margin-right:8px}

.ov-layer,#ov{position:fixed;inset:0;background:rgba(10,18,32,.72);backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px);z-index:60;display:flex;align-items:center;justify-content:center;padding:18px;overflow:hidden;animation:fadeIn .22s ease both;transition:opacity .26s ease,transform .26s ease}
.ov-layer.out,#ov.out{opacity:0;pointer-events:none}
.ov-layer.out .ov-splash,#ov.out .ovcard{transform:scale(.95) translateY(8px);opacity:0;transition:transform .24s ease,opacity .24s ease}

.ov-splash{position:relative;background:var(--card);color:var(--ink);border-radius:24px;padding:28px 24px;max-width:360px;width:100%;text-align:center;box-shadow:0 24px 60px rgba(0,0,0,.35);border:1px solid var(--line);animation:cardIn .38s cubic-bezier(.22,1,.36,1) both}
.ov-splash h2{margin:8px 0 4px;font-size:1.35rem}
.ov-sub{margin:0;color:var(--mute);font-size:.92rem}
.ov-tag{display:inline-block;font-size:.75rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--good);background:rgba(13,122,85,.12);padding:4px 12px;border-radius:99px;margin-top:12px}

.ov-admin-bg{background:rgba(8,14,28,.82)}
.ov-admin-card{border:1px solid rgba(212,163,60,.45);box-shadow:0 24px 64px rgba(0,0,0,.48),0 0 40px rgba(212,163,60,.18)}
.ov-tag-gold{color:#c98a10;background:rgba(212,163,60,.16)}

.ov-ring-wrap{position:relative;width:78px;height:78px;margin:0 auto;display:flex;align-items:center;justify-content:center}
.ov-pulse{position:absolute;inset:0;border-radius:50%;border:2.5px solid var(--good);animation:pulseRing 1.05s cubic-bezier(.22,1,.36,1) infinite}
.ov-pulse-gold{border-color:#d4a33c}
.ov-svg{width:68px;height:68px;fill:none;stroke-width:3.5;stroke-linecap:round;stroke-linejoin:round}
.ov-svg .ov-circ{stroke:var(--good);stroke-dasharray:190;stroke-dashoffset:190;animation:drawCirc .52s cubic-bezier(.22,1,.36,1) .05s forwards}
.ov-svg .ov-chk{stroke:var(--good);stroke-dasharray:60;stroke-dashoffset:60;animation:drawChk .35s cubic-bezier(.22,1,.36,1) .36s forwards}
.ov-shield .ov-circ{stroke:#d4a33c}
.ov-shield .ov-chk{stroke:#d4a33c}

.ov-loader{position:relative;width:74px;height:74px;margin:0 auto 12px;display:flex;align-items:center;justify-content:center}
.ov-orbit{position:absolute;inset:0;border-radius:50%;border:3.5px solid var(--line);border-top-color:var(--accent);animation:spin .85s linear infinite}
.ov-orbit2{position:absolute;inset:8px;border-radius:50%;border:2.5px solid transparent;border-bottom-color:var(--good);animation:spinRev 1.2s linear infinite}
.ov-sync-ic{font-size:26px;animation:floatIc 1.4s ease-in-out infinite}

.pst{position:absolute;top:0;animation:fall 3s ease-in both;pointer-events:none}
.ovcard{position:relative;background:var(--card);color:var(--ink);border-radius:24px;padding:24px 22px;max-width:420px;width:100%;text-align:center;box-shadow:0 24px 64px rgba(0,0,0,.38);border:1px solid var(--line);animation:cardIn .4s cubic-bezier(.22,1,.36,1) both}
.ov-done-badge{position:relative;width:82px;height:82px;margin:0 auto 6px;display:flex;align-items:center;justify-content:center}
.ov-done-badge .ov-svg-sm{position:absolute;inset:0;width:82px;height:82px;opacity:.35}
.ovcard .big{font-size:44px;animation:pop .55s cubic-bezier(.22,1,.36,1) .12s both}
.ov-cf-pill{display:inline-block;background:var(--bg);border:1px solid var(--line);border-radius:99px;padding:6px 14px;margin:6px 0 4px;font-size:.95rem}
.ovcard .grid{margin:10px 0}

.cb-toast{position:fixed;left:50%;bottom:26px;transform:translateX(-50%);background:var(--ink);color:var(--card);padding:11px 20px;border-radius:99px;font-weight:600;font-size:.92rem;z-index:70;box-shadow:0 10px 28px rgba(0,0,0,.28);animation:toastIn .3s cubic-bezier(.22,1,.36,1) both;transition:opacity .25s ease,transform .25s ease;white-space:nowrap}
.cb-toast.err-t{background:#c0392b;color:#fff}
.cb-toast.out{opacity:0;transform:translate(-50%,10px)}

.pos-sheet{animation:slideUp .3s cubic-bezier(.22,1,.36,1) both}
.pos-sheet.closing{animation:slideDown .2s ease forwards}

@media(prefers-reduced-motion:reduce){.app>*,.admin-tools>*,.pst,.ovcard,.ovcard .big,.ov-splash,.ov-pulse,.ov-orbit,.ov-orbit2,.ov-sync-ic,.cb-shake,.cb-err-pop,.pos-sheet,.cb-toast{animation:none!important}.pst{display:none}}`;document.head.appendChild(s)})();
