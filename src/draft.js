// =====================================================================
//  DRAFT: a battle mode with no deck building. Every card in the game is in the draw (locked ones and
//  chest legendaries too). Each side makes 8 picks from three cards at a time: 4 for its own deck and
//  4 for the other side's. So your deck = the 4 you chose + the 4 your opponent chose for you.
//  Works against the AI and online with a friend (both draft at once; the host swaps the picks over).
//  Both sides play at equal levels.
// =====================================================================
// the order of your 8 picks: alternately for your deck and for theirs. Each half is 3 characters + 1 spell (or any card).
const DRAFT_PICKS=[['me','char'],['foe','char'],['me','char'],['foe','char'],['me','spell'],['foe','spell'],['me','any'],['foe','any']];
const RAR_RANK={common:0,rare:1,epic:2,legendary:3,champion:4};
let DRAFT=null;
const DRAFT_CSS=`#draft{position:fixed;inset:0;z-index:35;background:radial-gradient(circle at 50% 30%,#2a3f7a,#14213d 70%);display:flex;flex-direction:column;align-items:center;gap:9px;padding:14px 12px calc(14px + env(safe-area-inset-bottom));box-sizing:border-box;overflow:auto;font-family:var(--display);color:#fff}
#draft[hidden]{display:none}
#draft>*{flex-shrink:0}
#draft h1{margin:0;font-size:30px;color:#ffd34d;text-shadow:0 3px 0 #14161c;text-align:center;line-height:1}
#draft .dsub{font-family:system-ui,sans-serif;font-size:13px;opacity:.92;text-align:center;max-width:420px}
#draft .dFor{font-size:19px;padding:5px 16px;border-radius:12px;border:3px solid #14161c;text-shadow:0 2px 0 #14161c}
#draft .dFor.me{background:linear-gradient(#4aa3ff,#2a6fd6)}#draft .dFor.foe{background:linear-gradient(#ff6b5e,#c8352c)}
.dPair{display:flex;gap:10px;justify-content:center;align-items:center;margin:2px 0}
.dPair .cardtile{width:104px;transform-origin:50% 60%;animation:dIn .35s ease-out both}
.dPair .cardtile:nth-child(2){animation-delay:.06s}.dPair .cardtile:nth-child(3){animation-delay:.12s}
.dPair .cardtile.took{animation:dTake .35s ease-in forwards}.dPair .cardtile.gave{animation:dGive .35s ease-in forwards}.dPair .cardtile.skip{animation:dSkip .3s ease-in forwards}
@keyframes dIn{from{transform:scale(.4) rotate(-8deg);opacity:0}to{transform:none;opacity:1}}
@keyframes dTake{to{transform:translateY(170px) scale(.5);opacity:0}}
@keyframes dGive{to{transform:translateY(240px) scale(.5);opacity:0}}
@keyframes dSkip{to{transform:scale(.6);opacity:0}}
.dRow{width:100%;max-width:460px}.dRow h2{margin:0 0 4px;font-size:15px;text-shadow:0 2px 0 #14161c}
.dRow .grid{grid-template-columns:repeat(8,1fr);gap:4px}.dRow .cardtile{min-width:0}
.dSlot{aspect-ratio:88/110;border:2px dashed rgba(255,255,255,.25);border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:18px;opacity:.7}
.dSlot.q{border-color:rgba(255,120,110,.5)}
#draftInfo{min-height:40px;font-family:system-ui,sans-serif;font-size:12px;text-align:center;max-width:440px;opacity:.95}`;
// every card in the game: all arenas, locked or not, chest legendaries included
function draftPool(){ const s=new Set(); for(const th of THEMES) for(const k of th.pool) if(CARDS[k]&&!CARDS[k].hidden) s.add(k); return [...s]; }
const draftChar=k=>!isSpell(k);
function draftOffer(kind,used,deck){ const hasChamp=deck.some(k=>CARDS[k].champ);
  let pool=draftPool().filter(k=>!used.has(k)&&!deck.includes(k)&&!(hasChamp&&CARDS[k].champ));
  if(kind==='spell') pool=pool.filter(isSpell); else if(kind==='char') pool=pool.filter(draftChar);
  return pool.sort(()=>Math.random()-0.5).slice(0,3); }
// the AI keeps strong cards for itself and hands out weak ones (with a bit of randomness)
function draftAiPick(opts,forSelf){ if(Math.random()<0.25) return opts[Math.random()*opts.length|0];
  const score=k=>(RAR_RANK[CARDS[k].rar]||0)*2+(CARDS[k].champ?3:0)-Math.abs(CARDS[k].cost-3.5)*0.3;
  return opts.slice().sort((a,b)=>forSelf?score(b)-score(a):score(a)-score(b))[0]; }
function draftAiPicks(){ const own=[], give=[], used=new Set();
  for(const [who,kind] of DRAFT_PICKS){ const list=who==='me'?own:give; const o=draftOffer(kind,used,list); if(!o.length) continue; const k=draftAiPick(o,who==='me'); list.push(k); used.add(k); }
  return {own,give}; }
// own picks + the other side's gifts -> a legal 8-card deck (6 characters + 2 spells, at most one Champion, no repeats)
function draftDeck(own,given){ const d=[];
  for(const k of (own||[]).concat(given||[])){ if(!CARDS[k]||d.includes(k)||(CARDS[k].champ&&d.some(q=>CARDS[q].champ))) continue; d.push(k); }
  let ch=d.filter(draftChar), sp=d.filter(isSpell);
  while(sp.length>DECK_SPELLS) d.splice(d.indexOf(sp.pop()),1);
  while(ch.length>DECK_CHARS) d.splice(d.indexOf(ch.pop()),1);
  for(const k of draftPool().sort(()=>Math.random()-0.5)){ ch=d.filter(draftChar); sp=d.filter(isSpell); if(ch.length>=DECK_CHARS&&sp.length>=DECK_SPELLS) break;
    if(d.includes(k)||CARDS[k].champ) continue; if(isSpell(k)?sp.length<DECK_SPELLS:ch.length<DECK_CHARS) d.push(k); }
  return d; }
function draftSetup(){
  if(!$('#draft')){ const st=document.createElement('style'); st.textContent=DRAFT_CSS; document.head.appendChild(st);
    const d=document.createElement('div'); d.id='draft'; d.hidden=true; document.body.appendChild(d); } }
// opts.online: drafting against a friend; opts.done(own,give) is called when your 8 picks are in
function openDraft(opts={}){
  draftSetup(); self.DRAFT_ALL=true;
  $('#menu').hidden=true; $('#end').hidden=true;
  DRAFT={own:[],give:[],i:0,used:new Set(),offer:null,busy:false,online:!!opts.online,done:opts.done,foe:opts.foe||'the AI'};
  draftNext(); $('#draft').hidden=false; }
function draftClose(){ DRAFT=null; self.DRAFT_ALL=false; INFO_EL=null; if($('#draft')) $('#draft').hidden=true; }
function draftNext(){ const D=DRAFT;
  if(D.i>=DRAFT_PICKS.length){ draftFinish(); return; }
  const [who,kind]=DRAFT_PICKS[D.i];
  D.offer=draftOffer(kind,D.used,who==='me'?D.own:D.give); D.offer.forEach(requestPortrait);
  if(!D.offer.length){ D.i++; draftNext(); return; }
  draftRender(); }
function draftRender(){ const D=DRAFT, el=$('#draft'), [who,kind]=DRAFT_PICKS[D.i], foe=D.foe;
  const what=kind==='spell'?'a spell':kind==='char'?'a character':'any card';
  el.innerHTML=`<h1>🎴 DRAFT</h1><div class="dsub">Pick ${D.i+1} of 8 · choose ${what}</div>
    <div class="dFor ${who}">${who==='me'?'🔵 FOR YOUR DECK':`🔴 FOR ${foe.toUpperCase()}’S DECK`}</div>
    <div class="dsub">${who==='me'?'Keep the best one for yourself.':`This card goes into ${foe}’s deck. Give them your least favourite!`}</div>
    <div class="dPair"></div><div id="draftInfo">Tap a card to read it, tap it again to choose it. Hold a card to flip it.</div>
    <div class="dRow"><h2>🔵 YOUR DECK <span class="dim" style="font-size:12px">· ❓ = picked for you by ${foe}</span></h2><div class="grid" id="dMe"></div></div>
    <div class="dRow"><h2>🔴 ${foe.toUpperCase()}’S DECK <span class="dim" style="font-size:12px">· your gifts</span></h2><div class="grid" id="dAi"></div></div>
    <button class="btn blue sm" id="draftQuit">◀ ${D.online?'LEAVE':'MENU'}</button>`;
  const pr=el.querySelector('.dPair'); let picked=null;
  D.offer.forEach(k=>{ const t=cardTile(k,id=>{ if(D.busy) return; if(picked!==id){ picked=id; pr.querySelectorAll('.cardtile').forEach(x=>x.classList.toggle('pick',x===t)); return; } draftTake(id); },'draft'); pr.appendChild(t); });
  INFO_EL=$('#draftInfo');
  for(const [id,list] of [['#dMe',D.own],['#dAi',D.give]]){ const g=el.querySelector(id);
    for(let i=0;i<8;i++){ const k=list[i]; if(i<4&&k){ g.appendChild(cardTile(k,null,'dk')); } else { const e=document.createElement('div'); e.className='dSlot'+(i>=4?' q':''); if(i>=4) e.textContent='❓'; g.appendChild(e); } } }
  $('#draftQuit').onclick=()=>{ const on=D.online; draftClose(); if(on&&typeof netLeave==='function'){ netLeave(); return; } showMenu(); }; }
function draftTake(id){ const D=DRAFT, [who]=DRAFT_PICKS[D.i]; D.busy=true;
  document.querySelectorAll('.dPair .cardtile').forEach(t=>t.classList.add(t.dataset.card===id?(who==='me'?'took':'gave'):'skip')); sfx('pop');
  setTimeout(()=>{ if(DRAFT!==D) return; (who==='me'?D.own:D.give).push(id); D.used.add(id); D.i++; D.busy=false; draftNext(); },330); }
function draftFinish(){ const D=DRAFT;
  if(D.online){ $('#draft').innerHTML=`<h1>🎴 PICKS IN!</h1><div class="dsub">Waiting for ${D.foe} to finish their picks…</div>
    <button class="btn blue sm" id="draftQuit">◀ LEAVE</button>`; $('#draftQuit').onclick=()=>{ draftClose(); netLeave(); };
    if(D.done) D.done(D.own.slice(),D.give.slice()); return; }
  const ai=draftAiPicks(), me=draftDeck(D.own,ai.give), foe=draftDeck(ai.own,D.give);
  const L=clamp(Math.round(avgLevel(loadDeck(THEMES[arenaIdx]))),1,MAX_LV), lv=deck=>{ const o={_:L}; for(const k of deck) o[k]=L; return o; };
  draftReveal(me,foe,'the AI',`Both sides at level ${L}. Good luck!`);
  setTimeout(()=>{ if(DRAFT!==D) return; draftClose(); startBattle({me,ai:foe,lvl:[lv(me),lv(foe)]}); },3200); }
// both finished decks, face up, for a few seconds before the battle
function draftReveal(me,foe,name,sub){ draftSetup(); const el=$('#draft'); el.hidden=false; self.DRAFT_ALL=true;
  el.innerHTML=`<h1>🎴 DECKS READY!</h1><div class="dsub">${sub}</div>
    <div class="dRow"><h2>🔵 YOUR DECK</h2><div class="grid" id="dMe"></div></div>
    <div class="dRow"><h2>🔴 ${name.toUpperCase()}’S DECK</h2><div class="grid" id="dAi"></div></div>`;
  for(const [id,list] of [['#dMe',me],['#dAi',foe]]){ const g=el.querySelector(id); for(const k of list){ requestPortrait(k); g.appendChild(cardTile(k,null,'dk')); } }
  sfx('crown'); }
