// =====================================================================
//  DRAFT: a battle mode with no deck building. Eight picks: each time two cards appear, you keep one
//  and the AI gets the other. Pick 1 is a pair of Champions, picks 2–6 characters, picks 7–8 spells.
//  Cards come from every arena you've reached (unlocked cards only). Both sides play at your usual level.
// =====================================================================
const DRAFT_PICKS=['champ','char','char','char','char','char','spell','spell'];
let DRAFT=null;
const DRAFT_CSS=`#draft{position:fixed;inset:0;z-index:35;background:radial-gradient(circle at 50% 30%,#2a3f7a,#14213d 70%);display:flex;flex-direction:column;align-items:center;gap:10px;padding:14px 12px calc(14px + env(safe-area-inset-bottom));box-sizing:border-box;overflow:auto;font-family:var(--display);color:#fff}
#draft[hidden]{display:none}
#draft h1{margin:0;font-size:30px;color:#ffd34d;text-shadow:0 3px 0 #14161c;text-align:center;line-height:1}
#draft .dsub{font-family:system-ui,sans-serif;font-size:13px;opacity:.9;text-align:center;max-width:420px}
.dPair{display:flex;gap:18px;justify-content:center;align-items:center;margin:4px 0}
.dPair .cardtile{width:118px;transform-origin:50% 60%;animation:dIn .35s ease-out both}
.dPair .cardtile:nth-child(3){animation-delay:.08s}
.dPair .vs{font-size:22px;opacity:.8}
.dPair .cardtile.took{animation:dTake .35s ease-in forwards}.dPair .cardtile.gave{animation:dGive .35s ease-in forwards}
@keyframes dIn{from{transform:scale(.4) rotate(-8deg);opacity:0}to{transform:none;opacity:1}}
@keyframes dTake{to{transform:translateY(160px) scale(.5);opacity:0}}
@keyframes dGive{to{transform:translateY(-160px) scale(.5);opacity:0}}
.dRow{width:100%;max-width:460px}.dRow h2{margin:0 0 4px;font-size:15px;text-shadow:0 2px 0 #14161c}
.dRow .grid{grid-template-columns:repeat(8,1fr);gap:4px}.dRow .cardtile{min-width:0}
.dSlot{aspect-ratio:88/110;border:2px dashed rgba(255,255,255,.25);border-radius:8px}
#draftInfo{min-height:40px;font-family:system-ui,sans-serif;font-size:12px;text-align:center;max-width:440px;opacity:.95}`;
function draftPool(){ const th=THEMES[topArena()];
  return th.pool.filter(k=>CARDS[k]&&!CARDS[k].hidden&&unlocked(k)); }
function draftPair(kind,used){ const pool=draftPool().filter(k=>!used.has(k));
  const champ=k=>CARDS[k].champ, sp=isSpell;
  let opts=kind==='spell'?pool.filter(sp):kind==='champ'?pool.filter(k=>champ(k)):pool.filter(k=>!sp(k)&&!champ(k));
  if(opts.length<2&&kind==='champ') opts=pool.filter(k=>!sp(k)&&!champ(k));
  opts=opts.sort(()=>Math.random()-0.5);
  // keep pairs close in cost so it's a real choice
  const a=opts[0]; const b=opts.slice(1).sort((x,y)=>Math.abs(CARDS[x].cost-CARDS[a].cost)-Math.abs(CARDS[y].cost-CARDS[a].cost))[Math.floor(Math.random()*Math.min(3,opts.length-1))];
  return [a,b].filter(Boolean); }
function openDraft(){
  if(!$('#draft')){ const st=document.createElement('style'); st.textContent=DRAFT_CSS; document.head.appendChild(st);
    const d=document.createElement('div'); d.id='draft'; d.hidden=true; document.body.appendChild(d); }
  $('#menu').hidden=true; $('#end').hidden=true;
  DRAFT={me:[],ai:[],i:0,used:new Set(),pair:null,busy:false};
  draftNext(); $('#draft').hidden=false; }
function draftNext(){ const D=DRAFT;
  if(D.i>=DRAFT_PICKS.length){ draftDone(); return; }
  D.pair=draftPair(DRAFT_PICKS[D.i],D.used); D.pair.forEach(k=>{ D.used.add(k); requestPortrait(k); });
  if(D.pair.length<2){ // not enough cards left (tiny pools): hand out whatever is left
    if(D.pair[0]) D.me.push(D.pair[0]); D.i++; draftNext(); return; }
  draftRender(); }
function draftRender(){ const D=DRAFT, el=$('#draft'), kind=DRAFT_PICKS[D.i];
  const lbl=kind==='champ'?'👑 Pick your Champion':kind==='spell'?'✨ Pick a spell':'⚔️ Pick a character';
  el.innerHTML=`<h1>🎴 DRAFT</h1><div class="dsub">Pick ${D.i+1} of 8 · ${lbl}<br>The one you don't take goes to your opponent. Hold a card to flip it.</div>
    <div class="dPair"></div><div id="draftInfo">Tap a card to read it, tap it again to keep it.</div>
    <div class="dRow"><h2>🔵 YOUR DECK</h2><div class="grid" id="dMe"></div></div>
    <div class="dRow"><h2>🔴 OPPONENT</h2><div class="grid" id="dAi"></div></div>
    <button class="btn blue sm" id="draftQuit">◀ MENU</button>`;
  const pr=el.querySelector('.dPair'); let picked=null;
  D.pair.forEach((k,i)=>{ if(i===1) pr.insertAdjacentHTML('beforeend','<span class="vs">or</span>');
    const t=cardTile(k,id=>{ if(D.busy) return; if(picked!==id){ picked=id; pr.querySelectorAll('.cardtile').forEach(x=>x.classList.toggle('pick',x===t)); return; } draftTake(id); },'draft');
    pr.appendChild(t); });
  INFO_EL=$('#draftInfo');
  for(const [id,list] of [['#dMe',D.me],['#dAi',D.ai]]){ const g=el.querySelector(id);
    for(let i=0;i<8;i++){ const k=list[i]; if(k){ const t=cardTile(k,null,'dk'); g.appendChild(t); } else { const e=document.createElement('div'); e.className='dSlot'; g.appendChild(e); } } }
  $('#draftQuit').onclick=()=>{ DRAFT=null; $('#draft').hidden=true; INFO_EL=null; showMenu(); }; }
function draftTake(id){ const D=DRAFT; D.busy=true; const other=D.pair.find(k=>k!==id);
  document.querySelectorAll('.dPair .cardtile').forEach(t=>t.classList.add(t.dataset.card===id?'took':'gave')); sfx('pop');
  setTimeout(()=>{ D.me.push(id); if(other) D.ai.push(other); D.i++; D.busy=false; draftNext(); },330); }
function draftDone(){ const D=DRAFT;
  const L=clamp(Math.round(avgLevel(loadDeck(THEMES[arenaIdx]))),1,MAX_LV), lv=deck=>{ const o={_:L}; for(const k of deck) o[k]=L; return o; };
  const me=D.me.slice(), ai=D.ai.slice();
  $('#draft').innerHTML=`<h1>🎴 DECKS READY!</h1><div class="dsub">Both sides at level ${L}. Good luck!</div>`; sfx('crown');
  setTimeout(()=>{ $('#draft').hidden=true; INFO_EL=null; DRAFT=null; startBattle({me,ai,lvl:[lv(me),lv(ai)]}); },900); }
