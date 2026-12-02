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
 done(r){Sound.success();const P=['🥐','🍰','🧁','🍩','🥖','🍪'],c=Notify.list(),msg=Notify.msg(r);
  const rain=[...Array(18)].map((_,i)=>`<span class="pst" style="left:${Math.random()*94|0}%;animation-delay:${(Math.random()*1.4).toFixed(2)}s;font-size:${22+Math.random()*18|0}px">${P[i%6]}</span>`).join('');
  const o=document.createElement('div');o.id='ov';
  o.innerHTML=`${rain}<div class="ovcard"><div class="big">🥐</div><h2>Day saved ✓</h2><p style="margin:4px 0">${esc(Auth.S.branch_name)} · C/F <b>${fmt(r.cf_amount)}</b></p>
  ${c.length?`<p>Please send the C/F Cash Report on WhatsApp:</p><div class="grid">${c.map(x=>`<a class="btn" style="display:flex;align-items:center;text-decoration:none" target="_blank" rel="noopener" onclick="document.getElementById('skip').textContent='Done ✓'" href="https://wa.me/${x.whatsapp}?text=${encodeURIComponent(msg)}">📲 ${esc(x.name)}</a>`).join('')}</div>`:'<p>No WhatsApp numbers are set up yet.</p>'}
  <button class="btn" id="skip" style="margin-top:10px;text-align:center" onclick="Overlay.skip()">Skip</button></div>`;
  document.body.appendChild(o)},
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
