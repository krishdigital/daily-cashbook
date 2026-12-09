// Sounds (generated in the browser, no audio files), animations and the "day saved" overlay.
const Sound={ctx:null,on:()=>Settings.s.sound!=='off',
 unlock(){try{this.ctx=this.ctx||new(window.AudioContext||window.webkitAudioContext)();if(this.ctx.state=='suspended')this.ctx.resume()}catch(e){}},
 tone(f,d,v,w=0,type='sine'){if(!this.on()||!this.ctx)return;const c=this.ctx,s=c.currentTime+w,o=c.createOscillator(),g=c.createGain();
  o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(v,s+.01);g.gain.exponentialRampToValueAtTime(.0001,s+d);
  o.connect(g);g.connect(c.destination);o.start(s);o.stop(s+d+.02)},
 tick(){this.tone(900,.05,.05)},
 success(){this.tone(660,.25,.08);this.tone(880,.35,.08,.12);this.tone(1175,.45,.06,.26)},
 error(){this.tone(220,.18,.07,0,'triangle');this.tone(185,.3,.07,.16,'triangle')}};
['pointerdown','keydown'].forEach(e=>document.addEventListener(e,()=>Sound.unlock(),{passive:true}));
const Overlay={
 done(r){Sound.success();const P=['🥐','🍰','🧁','🍩','🥖','🍪'],c=Notify.list();
  const rain=[...Array(18)].map((_,i)=>`<span class="pst" style="left:${Math.random()*94|0}%;animation-delay:${(Math.random()*1.4).toFixed(2)}s;font-size:${22+Math.random()*18|0}px">${P[i%6]}</span>`).join('');
  const o=document.createElement('div');o.id='ov';
  o.innerHTML=`${rain}<div class="ovcard"><svg class="chk" viewBox="0 0 52 52"><circle cx="26" cy="26" r="25"/><path d="M14 27l8 8 16-17"/></svg><h2>Day saved ✓</h2><p style="margin:4px 0">${esc(Auth.S.branch_name)} · C/F <b id="cfv">${fmt(r.cf_amount)}</b></p>
  ${c.length?`<p>Send the C/F Cash Report on WhatsApp (Short or Full):</p>${Notify.buttons(r,"document.getElementById('skip').textContent='Done ✓'")}`:'<p>No WhatsApp numbers are set up yet.</p>'}
  <button class="btn" id="skip" style="margin-top:10px;text-align:center" onclick="Overlay.skip()">Skip</button></div>`;
  document.body.appendChild(o);FX.count(document.getElementById('cfv'),Number(r.cf_amount))},
 skip(){const o=document.getElementById('ov');o&&o.remove();Auth.home()}};
(()=>{const s=document.createElement('style');s.textContent=`
@keyframes rise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes fall{0%{transform:translateY(-12vh) rotate(0);opacity:0}10%{opacity:1}100%{transform:translateY(110vh) rotate(360deg);opacity:1}}
@keyframes pop{0%{transform:scale(.3)}60%{transform:scale(1.2)}100%{transform:scale(1)}}
.app>*{animation:rise .28s ease both}.app>*:nth-child(2){animation-delay:.04s}.app>*:nth-child(3){animation-delay:.08s}.app>*:nth-child(4){animation-delay:.12s}
.btn,.tile,.amt,.dbtn,#padKeys button{transition:transform .08s,background .15s}.btn:active,.tile:active,.amt:active,.dbtn:active,#padKeys button:active{transform:scale(.96)}
#ov{position:fixed;inset:0;background:rgba(10,18,32,.78);z-index:50;display:flex;align-items:center;justify-content:center;padding:16px;overflow:hidden}
.pst{position:absolute;top:0;animation:fall 3.2s ease-in both;pointer-events:none}
.ovcard{position:relative;background:var(--card);color:var(--ink);border-radius:20px;padding:22px;max-width:420px;width:100%;text-align:center;animation:rise .35s ease both}
.ovcard .big{font-size:56px;animation:pop .6s ease both}.ovcard .grid{margin:10px 0}
@media(prefers-reduced-motion:reduce){.app>*,.pst,.ovcard,.ovcard .big{animation:none}.pst{display:none}}`;document.head.appendChild(s)})();

const FX={
 shake(el){if(!el)return;el.classList.remove('shake');void el.offsetWidth;el.classList.add('shake')},
 layer(html,ms){const o=document.createElement('div');o.className='fxl';o.innerHTML=html;document.body.appendChild(o);setTimeout(()=>{o.classList.add('out');setTimeout(()=>o.remove(),380)},ms);return o},
 welcome(name){Sound.tone(784,.25,.06);Sound.tone(1047,.4,.06,.14);this.layer(`<div class="fxcard"><div class="swing">🔔</div><div class="wave">🥐</div><h2>Welcome back</h2><p>${esc(name)}</p></div>`,1400)},
 adminOk(){Sound.tone(523,.15,.06);Sound.tone(784,.3,.06,.12);this.layer(`<div class="fxcard"><div class="ring"><span>🔓</span></div><h2>Admin unlocked</h2></div>`,1200)},
 toast(m){const o=document.createElement('div');o.className='toast';o.textContent=m;document.body.appendChild(o);setTimeout(()=>{o.classList.add('out');setTimeout(()=>o.remove(),320)},1800)},
 count(el,to){if(!el||!window.requestAnimationFrame)return;const t0=performance.now(),f=n=>{const p=Math.min(1,(n-t0)/800),e=1-Math.pow(1-p,3);el.textContent=fmt(Math.round(to*e*100)/100);if(p<1)requestAnimationFrame(f)};requestAnimationFrame(f)}};
(()=>{const s=document.createElement('style');s.textContent=`
html{scroll-behavior:smooth}body{transition:background .35s,color .35s}button,a{touch-action:manipulation}
:focus-visible{outline:3px solid var(--accent);outline-offset:2px;border-radius:10px}
.tile{transition:transform .15s,box-shadow .2s}.tile:hover{transform:translateY(-2px);box-shadow:0 6px 18px rgba(0,0,0,.12)}
@keyframes fadein{from{opacity:0}to{opacity:1}}
@keyframes sheet{from{transform:translateY(36px);opacity:0}to{transform:none;opacity:1}}
@keyframes shake{10%,90%{transform:translateX(-2px)}20%,80%{transform:translateX(4px)}30%,50%,70%{transform:translateX(-8px)}40%,60%{transform:translateX(8px)}}
.shake{animation:shake .5s cubic-bezier(.36,.07,.19,.97) both;border-color:#c0392b!important;box-shadow:0 0 0 3px rgba(192,57,43,.25)}
#posp{animation:sheet .28s cubic-bezier(.2,.8,.2,1) both}#ov2{animation:fadein .2s both}#pad{transition:transform .3s cubic-bezier(.2,.8,.2,1)}
.fxl{position:fixed;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;background:rgba(10,18,32,.55);backdrop-filter:blur(3px);pointer-events:none;animation:fadein .2s both;transition:opacity .35s}.fxl.out{opacity:0}
.fxcard{background:var(--card);color:var(--ink);border-radius:22px;padding:22px 34px;text-align:center;animation:pop .5s cubic-bezier(.2,1.4,.4,1) both;box-shadow:0 14px 40px rgba(0,0,0,.3)}
.fxcard h2{margin:6px 0 2px}.fxcard p{margin:0;color:var(--mute)}
@keyframes swing{0%,100%{transform:rotate(0)}20%{transform:rotate(18deg)}40%{transform:rotate(-14deg)}60%{transform:rotate(9deg)}80%{transform:rotate(-5deg)}}
.swing{display:inline-block;font-size:34px;transform-origin:50% 0;animation:swing 1s ease .15s both}.wave{font-size:46px;animation:pop .6s ease .1s both}
@keyframes ringp{0%{box-shadow:0 0 0 0 rgba(13,122,85,.5)}100%{box-shadow:0 0 0 26px rgba(13,122,85,0)}}
.ring{width:84px;height:84px;margin:0 auto;border-radius:50%;background:var(--bg);display:flex;align-items:center;justify-content:center;font-size:38px;animation:ringp .9s ease-out 2}.ring span{animation:pop .5s ease both}
@keyframes toastin{from{opacity:0;transform:translate(-50%,24px)}to{opacity:1;transform:translate(-50%,0)}}
.toast{position:fixed;left:50%;bottom:max(24px,env(safe-area-inset-bottom));transform:translateX(-50%);background:var(--ink);color:var(--card);padding:11px 20px;border-radius:99px;z-index:60;font-size:.95rem;box-shadow:0 8px 24px rgba(0,0,0,.25);animation:toastin .35s cubic-bezier(.2,.9,.3,1.2) both;transition:opacity .3s,transform .3s}.toast.out{opacity:0;transform:translate(-50%,10px)}
@keyframes spin{to{transform:rotate(360deg)}}
.spinner{display:inline-block;width:14px;height:14px;border:2px solid var(--line);border-top-color:var(--accent);border-radius:50%;animation:spin .7s linear infinite;vertical-align:-2px;margin-right:8px}
.btn.busy::before{content:'';display:inline-block;width:14px;height:14px;border:2px solid rgba(255,255,255,.4);border-top-color:#fff;border-radius:50%;animation:spin .7s linear infinite;vertical-align:-2px;margin-right:8px}
@keyframes draw{to{stroke-dashoffset:0}}
.chk{width:64px;height:64px}.chk circle{stroke:var(--good);stroke-width:3;fill:none;stroke-dasharray:166;stroke-dashoffset:166;animation:draw .6s ease .1s forwards}.chk path{stroke:var(--good);stroke-width:4;fill:none;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:48;stroke-dashoffset:48;animation:draw .4s ease .55s forwards}
.app>*:nth-child(5){animation-delay:.16s}.app>*:nth-child(6){animation-delay:.2s}
@media(prefers-reduced-motion:reduce){*{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}`;document.head.appendChild(s)})();
