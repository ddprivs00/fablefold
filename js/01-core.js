
/* ================= core utilities ================= */
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4);
const ago=ts=>{const d=(Date.now()-ts)/1e3;if(d<60)return'just now';if(d<3600)return Math.floor(d/60)+'m ago';if(d<86400)return Math.floor(d/86400)+'d ago';return new Date(ts).toLocaleDateString()};
const words=s=>(String(s||'').trim().match(/\S+/g)||[]).length;
const readMin=(w,wpm)=>Math.max(1,Math.round(w/(wpm||240)));
const initials=n=>String(n||'You').split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase();
function refreshIcons(){try{window.lucide&&lucide.createIcons()}catch(e){}}
const icon=(n,cls='')=>`<i data-lucide="${n}" class="${cls}"></i>`;
/* toast */
function toast(msg,kind='info',ic){const t=document.createElement('div');t.className='toast '+(kind==='warn'?'warn':kind==='good'?'good':'');t.innerHTML=icon(ic||(kind==='warn'?'alert-triangle':kind==='good'?'check-circle-2':'sparkles'))+`<span>${esc(msg)}</span>`;$('#toasts').appendChild(t);refreshIcons();setTimeout(()=>{t.style.opacity='0';t.style.transition='.3s';setTimeout(()=>t.remove(),320)},3400)}
/* arm — two-step destructive confirm */
function arm(btn,fn,label='Are you sure?'){if(btn.dataset.armed){btn.dataset.armed='';btn.classList.remove('armed');fn();return}btn.dataset.armed='1';const old=btn.innerHTML;btn.classList.add('armed');btn.textContent=label;setTimeout(()=>{if(btn.isConnected){btn.dataset.armed='';btn.classList.remove('armed');btn.innerHTML=old;refreshIcons()}},2600)}
/* ||spoiler|| comment black bars */
function fmtC(x){return esc(x).replace(/\|\|(.+?)\|\|/g,(m,q)=>`<span class="spoil" onclick="this.classList.add('rev')">${q.trim()}</span>`)}
/* bionic reading — bold the first ~40% of each word */
function bio(t){return t.replace(/[A-Za-zÀ-ɏ'’]+/g,w=>{const n=Math.min(4,Math.max(1,Math.ceil(w.length*.42)));return `<b>${w.slice(0,n)}</b>${w.slice(n)}`})}
