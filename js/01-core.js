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

/* ================= Cloud adapter (local-first, ff_ prefix) ================= */
/*
  Optional Supabase sync — honest boundary:
  Everything below works offline via localStorage. Supabase is a bonus layer.
  Table schema (run once in your Supabase SQL editor):

    create table fablefold_sync (
      nonce      text primary key,           -- this device's id
      payload    jsonb not null,             -- snapshot of all ff_* keys
      updated_at timestamptz default now()
    );
    alter table fablefold_sync enable row level security;
    create policy "own rows" on fablefold_sync
      for all using (nonce = current_setting('request.jwt.claims', true)::json->>'sub')
      with check (nonce = current_setting('request.jwt.claims', true)::json->>'sub');
    -- for a demo without auth, use: create policy "open" on fablefold_sync for all using (true) with check (true);
*/
const Cloud={
  k:k=>'ff_'+k,
  get(k,d){try{const v=localStorage.getItem(this.k(k));return v==null?d:JSON.parse(v)}catch(e){return d}},
  set(k,v){try{localStorage.setItem(this.k(k),JSON.stringify(v));return true}catch(e){toast('Local storage is full — free some space or export a backup','warn');return false}},
  del(k){localStorage.removeItem(this.k(k))},
  snapshot(){const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith('ff_'))o[k]=JSON.parse(localStorage.getItem(k))}return o},
  restore(snap){Object.entries(snap||{}).forEach(([k,v])=>{if(k.startsWith('ff_'))localStorage.setItem(k,JSON.stringify(v))});location.reload()},
  /* --- optional Supabase --- */
  sb:null, nonce:Cloud_getNonce(),
  async connect(url,key){
    if(!url||!key){toast('Supabase URL and anon key are both required','warn');return}
    try{
      const mod=await import('https://esm.sh/@supabase/supabase-js@2');
      const sb=mod.createClient(url,key);
      const {error}=await sb.from('fablefold_sync').select('nonce').limit(1);
      if(error){toast('Connected, but the fablefold_sync table is missing: '+error.message,'warn');return}
      this.sb=sb; PREFS.sbUrl=url; PREFS.sbKey=key; savePrefs();
      this.push();
      sb.channel('ff-sync-'+this.nonce).on('postgres_changes',{event:'*',schema:'public',table:'fablefold_sync'},p=>{const r=p.new;if(r&&r.nonce!==this.nonce){Cloud.restore(r.payload)}}).subscribe();
      toast('Supabase connected — this device syncs in real time','good','cloud');
      renderSyncUI&&renderSyncUI();
    }catch(e){toast('Could not load the Supabase SDK (offline?). Your work stays local.','warn','cloud-off')}
  },
  disconnect(){this.sb=null;delete PREFS.sbUrl;delete PREFS.sbKey;savePrefs();renderSyncUI&&renderSyncUI();toast('Supabase disconnected — still saving locally')},
  push(){if(!this.sb)return;this.sb.from('fablefold_sync').upsert({nonce:this.nonce,payload:this.snapshot(),updated_at:new Date().toISOString()}).then()}
}
function Cloud_getNonce(){let n=localStorage.getItem('ff_nonce');if(!n){n=uid();localStorage.setItem('ff_nonce',n)}return n}
/* ================= persistent state (in-memory caches) ================= */
let PREFS=Cloud.get('prefs',{fs:19,lh:1.85,theme:'paper',font:'serif',bionic:false,dys:false,wpm:240,wpmAuto:true,autoSpeed:.8,ttsRate:1,ttsVoice:'',ambVol:.6,muted:[],pen:'You'});
const savePrefs=()=>Cloud.set('prefs',PREFS);
let PROG=Cloud.get('prog',{});              // sid -> {ch:{p,done,ts}}
let UCMTS=Cloud.get('ucmts',{});            // 'sid:ch[:pi]' -> [{id,u,x,ts,likes,spoiler,re}]
let READLOG=Cloud.get('readlog',{});        // 'YYYY-MM-DD' -> minutes
let VOTES=Cloud.get('pollVotes',{});        // 'sid:ch:oi' -> user-side vote count
let MYPOLL=Cloud.get('myPoll',{});          // 'sid:ch' -> chosen option index
let LIB=Cloud.get('lib',{});                // sid -> ts added
let BETA=Cloud.get('beta',{});              // 'sid:ci' -> [{id,x,ts,res,pi}]
let UFINS=Cloud.get('ufins',{});            // sid -> chapters the user finished
/* FIX: US() used to re-parse localStorage on every call, so in renderStudioStory /
   renderStudioChapter / uploadCover / openHistory the mutated s or c was discarded and
   Cloud.set('userStories', US()) wrote the OLD array back. USER_STORIES is now cached in
   memory like PROG and UCMTS; every mutation site calls saveUS(). */
let USER_STORIES=null;
const US=()=>{if(USER_STORIES===null)USER_STORIES=Cloud.get('userStories',[]);return USER_STORIES};
const saveUS=()=>Cloud.set('userStories',USER_STORIES||[]);
const dayKey=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
function bumpRead(mins){if(mins<=0)return;const k=dayKey();READLOG[k]=(READLOG[k]||0)+mins;Cloud.set('readlog',READLOG);renderTright()}
function streakStats(){
  const days=Object.keys(READLOG).filter(k=>READLOG[k]>0).sort();
  let long=0,run=0,prev=null;
  days.forEach(k=>{run=prev&&Math.round((new Date(k)-new Date(prev))/864e5)===1?run+1:1;long=Math.max(long,run);prev=k});
  let cur=0;const t=new Date();if(!READLOG[dayKey(t)])t.setDate(t.getDate()-1);
  const c=t;while(READLOG[dayKey(c)]){cur++;c.setDate(c.getDate()-1)}
  const total=Object.values(READLOG).reduce((a,b)=>a+b,0);
  return{cur,long,total,days:days.length};
}
/* ================= badges ================= */
const BADGES=[
  {id:'first-light',n:'First Light',d:'Finish your first chapter',ic:'sunrise'},
  {id:'marathon',n:'Marathon Reader',d:'Finish 3 chapters in one day',ic:'zap'},
  {id:'night-owl',n:'Night Owl',d:'Read between midnight and 4am',ic:'moon'},
  {id:'archivist',n:'Archivist',d:'Keep 5 stories in your library',ic:'library'},
  {id:'quill',n:'Quill',d:'Publish your first chapter',ic:'pen-line'},
  {id:'sprinter',n:'Sprinter',d:'Win a word sprint',ic:'timer'},
  {id:'historian',n:'Historian',d:'Restore a chapter from its history',ic:'history'},
  {id:'worldsmith',n:'Worldsmith',d:'Add a Codex entry to your world',ic:'globe-2'},
  {id:'commentator',n:'Marginalia',d:'Leave 5 notes or comments',ic:'message-circle'},
  {id:'streak-7',n:'Kindled',d:'Read 7 days in a row',ic:'flame'},
  {id:'finisher',n:'The Long Walk',d:'Finish a completed story',ic:'flag'},
];
function myBadges(){return Cloud.get('badges',[])}
function award(id){const b=myBadges();if(b.includes(id))return;b.push(id);Cloud.set('badges',b);const d=BADGES.find(x=>x.id===id);toast(`Badge earned — ${d.n}: ${d.d}`,'good',d.ic);renderTright()}
function checkStreakBadge(){if(streakStats().cur>=7)award('streak-7')}
/* ================= word-level diff (LCS) ================= */
function wdiff(a,b){
  const A=String(a||'').split(/(\s+)/),B=String(b||'').split(/(\s+)/);
  const n=A.length,m=B.length;
  if(n*m>4e6){return '<p class="muted small">Diff too large — showing the old version only.</p><p>'+esc(a)+'</p>'}
  const dp=[];for(let i=0;i<=n;i++)dp.push(new Uint32Array(m+1));
  for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)dp[i][j]=A[i]===B[j]?dp[i+1][j+1]+1:Math.max(dp[i+1][j],dp[i][j+1]);
  let out='',i=0,j=0;
  const w=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  while(i<n&&j<m){
    if(A[i]===B[j]){out+=w(A[i]);i++;j++}
    else if(dp[i+1][j]>=dp[i][j+1]){if(A[i].trim())out+=`<del>${w(A[i])}</del>`;else out+=w(A[i]);i++}
    else{if(B[j].trim())out+=`<ins>${w(B[j])}</ins>`;else out+=w(B[j]);j++}
  }
  while(i<n){if(A[i].trim())out+=`<del>${w(A[i])}</del>`;else out+=w(A[i]);i++}
  while(j<m){if(B[j].trim())out+=`<ins>${w(B[j])}</ins>`;else out+=w(B[j]);j++}
  return out;
}

/* ================= procedural SVG covers ================= */
const MOTIFS={
  compass:(c,o)=>`<circle cx="300" cy="430" r="150" fill="none" stroke="${c}" stroke-width="3" opacity="${o}"/>
    <circle cx="300" cy="430" r="118" fill="none" stroke="${c}" stroke-width="1.5" opacity="${o*.7}"/>
    <path d="M300 300 L332 430 L300 560 L268 430 Z" fill="${c}" opacity="${o*.85}"/>
    <path d="M180 430 H240 M360 430 H420 M300 310 V360 M300 500 V550" stroke="${c}" stroke-width="2" opacity="${o*.8}"/>`,
  orbit:(c,o)=>`<circle cx="300" cy="430" r="34" fill="${c}" opacity="${o*.9}"/>
    <ellipse cx="300" cy="430" rx="130" ry="76" fill="none" stroke="${c}" stroke-width="2" opacity="${o}" transform="rotate(-18 300 430)"/>
    <ellipse cx="300" cy="430" rx="190" ry="110" fill="none" stroke="${c}" stroke-width="1.5" opacity="${o*.75}" transform="rotate(14 300 430)"/>
    <circle cx="196" cy="368" r="12" fill="${c}" opacity="${o*.9}"/><circle cx="412" cy="500" r="8" fill="${c}" opacity="${o*.7}"/>`,
  sunwave:(c,o)=>`<path d="M210 430 A90 90 0 0 1 390 430 Z" fill="${c}" opacity="${o*.85}"/>
    <path d="M120 470 Q160 450 200 470 T280 470 T360 470 T440 470" fill="none" stroke="${c}" stroke-width="3" opacity="${o}"/>
    <path d="M140 505 Q180 485 220 505 T300 505 T380 505" fill="none" stroke="${c}" stroke-width="2" opacity="${o*.6}"/>
    <line x1="130" y1="430" x2="110" y2="430" stroke="${c}" stroke-width="3" opacity="${o}"/><line x1="470" y1="430" x2="490" y2="430" stroke="${c}" stroke-width="3" opacity="${o}"/>`,
  calendar:(c,o)=>`<rect x="205" y="330" width="190" height="210" rx="18" fill="none" stroke="${c}" stroke-width="3" opacity="${o}"/>
    <line x1="205" y1="385" x2="395" y2="385" stroke="${c}" stroke-width="2.5" opacity="${o}"/>
    <circle cx="245" cy="305" r="7" fill="${c}" opacity="${o}"/><circle cx="355" cy="305" r="7" fill="${c}" opacity="${o}"/>
    ${[0,1,2].map(r=>[0,1,2,3].map(col=>`<circle cx="${238+col*40}" cy="${418+r*40}" r="6" fill="${c}" opacity="${(r===1&&col===2)?.95:o*.55}"/>`).join('')).join('')}`,
  fadedots:(c,o)=>[0,1,2,3,4,5].map(r=>[0,1,2,3,4,5].map(col=>`<circle cx="${170+col*62}" cy="${330+r*48}" r="${7-r*.4}" fill="${c}" opacity="${o*(1-(r*0.62+col*0.5)/6)}"/>`).join('')).join(''),
  moonbone:(c,o)=>`<path d="M352 318 A118 118 0 1 0 352 542 A95 95 0 1 1 352 318 Z" fill="${c}" opacity="${o*.85}"/>
    <line x1="330" y1="430" x2="410" y2="430" stroke="${c}" stroke-width="4" opacity="${o*.6}"/>
    <circle cx="205" cy="330" r="4" fill="${c}" opacity="${o*.8}"/><circle cx="180" cy="500" r="5" fill="${c}" opacity="${o*.7}"/><circle cx="230" cy="560" r="3" fill="${c}" opacity="${o*.6}"/>`,
  band:(c,o)=>[0,1,2,3,4].map(i=>`<path d="M130 ${370+i*32} C 210 ${340+i*32}, 250 ${404+i*32}, 330 ${370+i*32} S 470 ${340+i*32}, 470 ${370+i*32}" fill="none" stroke="${c}" stroke-width="${3.5-i*.5}" opacity="${o*(1-i*.16)}"/>`).join(''),
  beam:(c,o)=>`<path d="M300 320 L200 560 L400 560 Z" fill="none" stroke="${c}" stroke-width="3" opacity="${o}"/>
    <path d="M300 350 L120 260 L128 250 L302 340 Z" fill="${c}" opacity="${o*.4}"/>
    <path d="M300 350 L480 260 L472 250 L298 340 Z" fill="${c}" opacity="${o*.4}"/>
    <circle cx="300" cy="318" r="20" fill="${c}" opacity="${o*.85}"/>
    <line x1="180" y1="560" x2="420" y2="560" stroke="${c}" stroke-width="3" opacity="${o*.8}"/>`,
  teeth:(c,o)=>[0,1,2].map(i=>`<path d="M150 ${380+i*52} L190 ${352+i*52} L230 ${380+i*52} L270 ${352+i*52} L310 ${380+i*52} L350 ${352+i*52} L390 ${380+i*52} L430 ${352+i*52}" fill="none" stroke="${c}" stroke-width="3.5" opacity="${o*(1-i*.22)}"/>`).join('')+
    `<line x1="140" y1="545" x2="460" y2="545" stroke="${c}" stroke-width="3" opacity="${o*.7}"/>`
};
const COV_PALETTES=['#1E4B38','#211B12','#3E2F4F','#5A2E24','#2C3A52','#4A3A1E','#1F3A3E','#46243C'];
const GENRE_MOTIF={Fantasy:'compass','Sci-Fi':'orbit',Horror:'teeth',Mystery:'beam',Romance:'sunwave',Literary:'calendar',Historical:'band','Slice of Life':'fadedots',Poetry:'moonbone'};
/* userCover returns a cover OBJECT (bg + motif) so `s.cover || userCover(...)` always yields .bg */
function userCover(title,genre){
  const h=[...(title||'untitled')].reduce((a,c)=>a*31+c.charCodeAt(0)>>>0,7);
  return {bg:COV_PALETTES[h%COV_PALETTES.length],motif:GENRE_MOTIF[genre]||Object.keys(MOTIFS)[h%9]};
}
function wrapTitle(t){const words=String(t).split(/\s+/),lines=[];let cur='';
  words.forEach(w=>{if((cur+' '+w).trim().length>16){if(cur)lines.push(cur);cur=w}else cur=(cur+' '+w).trim()});
  if(cur)lines.push(cur);return lines.slice(0,4)}
function coverSVG(s,cls=''){
  const cov=s.cover||userCover(s.title,s.genre);
  if(cov.image)return `<img class="${cls}" src="${cov.image}" alt="${esc(s.title)} cover" loading="lazy">`;
  const lines=wrapTitle(s.title),ink=cov.fg||'#F5EFE1';
  return `<svg class="${cls}" viewBox="0 0 600 900" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(s.title)} cover">
  <rect width="600" height="900" fill="${cov.bg}"/>
  <rect x="18" y="18" width="564" height="864" fill="none" stroke="${ink}" stroke-opacity=".35" stroke-width="2"/>
  <rect x="28" y="28" width="544" height="844" fill="none" stroke="${ink}" stroke-opacity=".18" stroke-width="1"/>
  <text x="300" y="86" text-anchor="middle" font-family="Instrument Sans,sans-serif" font-size="21" letter-spacing="8" fill="${ink}" fill-opacity=".65">FABLEFOLD</text>
  <g transform="translate(0,40)">${(MOTIFS[cov.motif]||MOTIFS.compass)(ink,.5)}</g>
  ${lines.map((L,i)=>`<text x="300" y="${600+i*62}" text-anchor="middle" font-family="Fraunces,serif" font-style="italic" font-size="${lines.length>2?44:52}" fill="${ink}">${esc(L)}</text>`).join('')}
  <text x="300" y="812" text-anchor="middle" font-family="Instrument Sans,sans-serif" font-size="22" letter-spacing="4" fill="${ink}" fill-opacity=".8">${esc(String(s.author||'').toUpperCase())}</text>
</svg>`}
/* motif thumbnail for the studio picker */
function motifThumb(m,bg){return `<svg viewBox="0 0 600 900" xmlns="http://www.w3.org/2000/svg"><rect width="600" height="900" fill="${bg}"/>${MOTIFS[m]('#F5EFE1',.8)}</svg>`}
/* ================= lookups & visibility ================= */
const getStory=id=>STORIES.find(s=>s.id===id)||US().find(s=>s.id===id);
const finRate=s=>{const fins=(s.fins||0)+(UFINS[s.id]||0);return s.reads?Math.round(100*fins/s.reads):0};
/* smart discovery score: completion rate weighted with popularity + freshness */
function score(s){const pop=Math.log10(10+(s.reads||0))/Math.log10(10+130000);const fresh=Math.max(0,1-((Date.now()-(s.born||Date.now()-(864e5*90)))/864e5)/120);return .55*(finRate(s)/100)+.3*pop+.15*fresh}
/* tag blacklist — hides stories whose tags intersect PREFS.muted */
const vis=s=>!(s.tags||[]).some(t=>PREFS.muted.includes(String(t).toLowerCase()))&&!PREFS.muted.includes(String(s.genre||'').toLowerCase());
function muteTag(t){t=String(t).toLowerCase();if(!PREFS.muted.includes(t)){PREFS.muted.push(t);savePrefs();toast(`Tag “${t}” muted — stories carrying it are now hidden`,'info','eye-off');route()}}
function unmuteTag(t){PREFS.muted=PREFS.muted.filter(x=>x!==t);savePrefs();route()}
/* scheduled chapters sweep — flips due chapters live and awards the quill badge */
function sweepScheduled(){let n=0;US().forEach(s=>s.chapters.forEach(c=>{if(c.status==='scheduled'&&c.publishAt&&new Date(c.publishAt)<=new Date()){c.status='pub';n++}}));if(n){saveUS();toast(n+' scheduled chapter'+(n>1?'s':'')+' just went live','good','radio');award('quill')}}
