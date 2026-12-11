// Public values only. Never put passcodes or Sheet IDs here.
const CFG={SUPABASE_URL:'https://qcdjdrnwwcujdsphebkx.supabase.co',ANON_KEY:'sb_publishable_-Xhu7CUaSVe9-WErKbS11w_orIjSmZH',SCRIPT_URL:'https://script.google.com/macros/s/AKfycbxPikMIhZPW8nbrvrAbFpkg5oyD-230GIQ9M4ARgu8ErcvSvKv03lUvTx8Nio-y9HIKcw/exec'};
const $=(s,r=document)=>r.querySelector(s);
const fmt=n=>'Rs. '+Number(n||0).toLocaleString('en-LK');
const today=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const view=(html,wide)=>{const a=$('#app');a.className='app'+(wide?' wide':'');a.innerHTML=html};
