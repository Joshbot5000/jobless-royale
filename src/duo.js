// =====================================================================
//  2 PLAYERS, ONE PHONE: Blue plays from the bottom of the screen, Red from the top (Red's hand panel is
//  drawn upside down so the phone can lie flat between you). Both can touch the screen at the same time:
//  every finger is tracked on its own (see touchTeam / PS in ui.js). No AI, no trophies.
// =====================================================================
const DUO={red:store.get('duo_red','random'),redDeck:null};
const DUO_CSS=`#duo{position:fixed;inset:0;z-index:35;background:radial-gradient(circle at 50% 30%,#3a2a6a,#14213d 70%);display:flex;flex-direction:column;align-items:center;gap:10px;padding:16px 14px calc(16px + env(safe-area-inset-bottom));box-sizing:border-box;overflow:auto;font-family:var(--display);color:#fff}
#duo[hidden]{display:none}
#duo>*{flex-shrink:0}
#duo h1{margin:0;font-size:30px;color:#ffd34d;text-shadow:0 3px 0 #14161c;text-align:center;line-height:1.05}
#duo .dsub{font-family:system-ui,sans-serif;font-size:13px;opacity:.92;text-align:center;max-width:420px;line-height:1.4}
#duo .duoPic{display:flex;flex-direction:column;width:150px;border:3px solid #14161c;border-radius:14px;overflow:hidden;font-size:13px;text-align:center}
#duo .duoPic div{padding:8px 0}#duo .duoPic .r{background:#c8352c;transform:rotate(180deg)}#duo .duoPic .m{background:#6a8a4a;padding:18px 0;font-size:20px}#duo .duoPic .b{background:#2a6fd6}
#duo h2{margin:4px 0 0;font-size:16px;text-shadow:0 2px 0 #14161c}
#duo .seg{max-width:400px}`;
function duoOpen(){
  if(!$('#duo')){ const st=document.createElement('style'); st.textContent=DUO_CSS; document.head.appendChild(st);
    const d=document.createElement('div'); d.id='duo'; d.hidden=true; document.body.appendChild(d); }
  $('#menu').hidden=true; const el=$('#duo'), th=THEMES[arenaIdx], mk=duoMode();
  const render=()=>{ el.innerHTML=`<h1>📱 2 PLAYERS<br>ONE PHONE</h1>
    <div class="dsub">Lay the phone flat on the table between you. <b style="color:#8cc2ff">Blue</b> plays from the bottom, <b style="color:#ff8a85">Red</b> from the top. Play your cards at the same time, no turns!</div>
    <div class="duoPic"><div class="r">🔴 RED's cards</div><div class="m">⚔️</div><div class="b">🔵 BLUE's cards</div></div>
    <div class="dsub">${th.emoji} ${th.name} · ${MODES[mk].icon} ${MODES[mk].name} · equal levels</div>
    <h2>🔵 Blue's deck</h2><div class="dsub">Your current ${th.name} deck.</div>
    <h2>🔴 Red's deck</h2>
    <div class="seg" id="duoRed">${[['random','🎲 Random'],['copy','📋 Same as Blue'],['starter','🏟️ Starter']].map(([k,n])=>`<button type="button" data-k="${k}" aria-pressed="${DUO.red===k}">${n}</button>`).join('')}</div>
    <button class="btn" id="duoGo">⚔️ BATTLE</button>
    <button class="btn blue sm" id="duoBack">◀ MENU</button>`;
    el.querySelectorAll('#duoRed button').forEach(b=>b.onclick=()=>{ DUO.red=b.dataset.k; store.set('duo_red',DUO.red); render(); });
    $('#duoGo').onclick=()=>{ el.hidden=true; DUO.redDeck=null; duoStart(); };
    $('#duoBack').onclick=()=>{ el.hidden=true; showMenu(); }; };
  render(); el.hidden=false; }
// Draft needs both players picking in turn, so same-phone battles play it as Classic
const duoMode=()=>modeKey==='draft'||!MODES[modeKey]?'classic':modeKey;
function duoRedDeck(th,blue){
  if(DUO.red==='copy') return blue.slice();
  if(DUO.red==='starter') return th.cards.slice();
  return randomDeck(th.pool.filter(k=>CARDS[k]&&!CARDS[k].hidden))||th.cards.slice(); }
function duoStart(){
  initAudio(); const th=THEMES[arenaIdx], blue=loadDeck(th);
  if(!DUO.redDeck) DUO.redDeck=duoRedDeck(th,blue);   // a rematch keeps the same decks
  const red=DUO.redDeck;
  $('#menu').hidden=true; $('#end').hidden=true; menuPreview=null; infoCard=null;
  readyDeck(blue); readyDeck(red);
  newGame(arenaIdx,diffIdx,duoMode(),blue,red);
  G.local2=true; G.aiTimer=1e9; G.foe='Red'; G.myDeck=blue.slice();
  const L=clamp(Math.round(avgLevel(blue)),1,MAX_LV), lv=d=>{ const o={_:L}; for(const k of d) o[k]=L; return o; }; G.lvl=[lv(blue),lv(red)];
  layout(); ensureZone(); hideGhost(); emoteOpen=false; fitCamera(W,H,TOPH,PANH);
  G.hands[0].concat(G.queues[0],G.hands[1],G.queues[1]).forEach(requestPortrait);
  showBanner('FIGHT!','🔵 Blue at the bottom · 🔴 Red at the top',2,'#ffd34d');
  last=performance.now(); Music.stop(); Music.kick(); }
function duoEnd(){ const w=G.winner;
  $('#endPacket').hidden=true; $('#endUnlock').hidden=true; $('#nextBtn').hidden=true; $('#againBtn').hidden=false; $('#againBtn').textContent='REMATCH'; $('#menuBtn').textContent='MENU';
  $('#endTitle').textContent=w===0?'🔵 BLUE WINS!':w===1?'🔴 RED WINS!':'DRAW'; $('#endTitle').style.color=w===0?'#8cc2ff':w===1?'#ff8a85':'#e8e8e8';
  $('#cBlue').textContent='👑'.repeat(G.crowns[0])||'–'; $('#cRed').textContent='👑'.repeat(G.crowns[1])||'–'; $('#endFoe').textContent='Red'; $('#endMe').textContent='Blue';
  $('#endTro').textContent='📱 Same-phone match (no trophies)';
  $('#endSub').textContent=w===-1?'Even crowns and even towers.':`${w===0?'Blue':'Red'} wins ${Math.max(...G.crowns)}–${Math.min(...G.crowns)}. Rematch with the same decks?`;
  $('#end').hidden=false; sfx('crown'); }
$('#duoBtn').onclick=()=>{ initAudio(); duoOpen(); };
