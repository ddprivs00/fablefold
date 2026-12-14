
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
