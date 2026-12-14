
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
