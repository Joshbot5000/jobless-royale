// =====================================================================
//  THE TIERS (owner's Dec 11 2026 list "Jobless Royale cards to keep").
//  The game is now 13 arenas climbed in order, like a trophy ladder: reach an arena's trophy
//  gate to play there and to unlock its cards (they then work in every arena you've reached).
//  Legendaries marked ⭐ (chest:true) only drop from Pay Packets once you've reached their arena.
//  Every arena not on the list is gone; its cards are hidden. Loaded last of the data files.
// =====================================================================
const TIERS=[
 // id, trophy gate, own cards (owner's list first, then extras that fit), starter deck (6 characters + 2 spells), legendary chest card
 ['law',      0,   ['judge','usher','prosecutor','barrister','eagle','notary','summons','orderincourt','tellallhut','police'],
   ['judge','usher','prosecutor','barrister','eagle','notary','summons','orderincourt'],'kingscounsel'],
 ['finance',  200, ['hedge','crypto','loanshark','bull','ipo','crash','producer'],
   ['hedge','crypto','loanshark','bull','producer','eagle','ipo','crash'],'blimp'],
 ['dog',      450, ['spacedog','cavalier','rottweiler','corgis','greyhound','dachshund','huskies','squirrel','bellyrubs','crittershower'],
   ['cavalier','spacedog','rottweiler','corgis','greyhound','dachshund','squirrel','bellyrubs'],'wolfhound'],
 ['fbi',      700, ['hacker','sniper','k9','teargas','seccam','forensics','undercover','cameraop','nightwatch'],
   ['hacker','sniper','k9','forensics','undercover','seccam','teargas','summons'],'superspy'],
 ['hospital', 1000,['chiefmed','surgeon','gurney','chopper','quarantine','morphine','survivalexpert'],
   ['chiefmed','surgeon','gurney','chopper','survivalexpert','k9','quarantine','morphine'],'mri'],
 ['kitchen',  1300,['headchef','pizza','linecooks','rollingpin','orderup','trialchef','bugeater'],
   ['headchef','pizza','linecooks','trialchef','bugeater','surgeon','rollingpin','orderup'],'ironchef'],
 ['build',    1600,['crane','towercrane','scaffolders','collapse','concrete','jetpack','vineswinger'],
   ['crane','towercrane','scaffolders','jetpack','vineswinger','pizza','collapse','concrete'],'borer'],
 ['sports',   2000,['striker','sumo','tennis','referee','goalie','icebucket','foulball','pitcher','pitchmachine','rugbystar','downpour'],
   ['striker','tennis','referee','goalie','rugbystar','pitcher','icebucket','foulball'],'goat'],
 ['art',      2400,['grandmaster','graffiti','origami','livingstatue','paintbomb','wetpaint','soapstar','gunge'],
   ['grandmaster','graffiti','origami','livingstatue','soapstar','referee','paintbomb','wetpaint'],'portrait'],
 ['foodhall', 2800,['meatball','minidonut','ceo','burgerstand','foodfight','vendor','burgerboss','icecream','hotdogseller'],
   ['ceo','meatball','minidonut','burgerstand','vendor','icecream','foodfight','gunge'],null],
 ['zoo',      3200,['retriever','elephant','penguins','lion','bananapeel','camprats','snakehandler'],
   ['retriever','elephant','penguins','lion','camprats','snakehandler','bananapeel','foodfight'],'junglemonarch'],
 ['palace',   3600,['bodyguard','motorcade','supreme','parade','propaganda','rocketsci','candidate','palaceguard','yesmen','spindoctor','paradetank','rigged','scandal','thevote'],
   ['supreme','bodyguard','motorcade','parade','propaganda','palaceguard','rigged','thevote'],'eternal'],
 ['pub',      4000,['poolshark','drunkard','bouncer','darts','pubquiz','bellyman','buzzball','popstar','showhost'],
   ['bellyman','poolshark','drunkard','bouncer','darts','popstar','pubquiz','buzzball'],'pubghost'],
];

// The Food Hall: a brand-new arena for the street-food cards that used to live in the kitchen and on Wall Street.
THEMES.push({ id:'foodhall', name:'Food Hall', job:'Street Food Traders', emoji:'🍔',
  ground:['#f6e4b8','#ead29a'], path:'#c0392b', pad:'#e8a21c', border:'#7a2a1a', borderTop:'#ffd34d', outer:'#2a140c', sky:['#1a0a05','#a0401a'], hemi:['#fff2dd','#6a3a1a'],
  river:{kind:'soup', a:'#f49ac2', b:'#fff0f6'}, bridge:'#c0392b', stone:'#f4ead8', trim:'#ffd34d',
  deco:['neonSign','pot','bench','neonSign','cheese','bench'], spotlights:true,
  king:{k:'h',skin:'#c68b5e',hair:['short','#2a1a10'],hat:['chefShort','#e5443f'],outfit:['apron','#e5443f','#fff'],face:['mustache'],prop:'pan'},
  archer:{k:'h',skin:'#ffd9b8',hair:['bun','#5a3418'],hat:['chefShort','#ffd34d'],outfit:['apron','#ffd34d','T'],prop:'knife'},
  towerProj:'burgerP', foes:['Big Tony of Stall 9','Queen of the Queue','The Late-Night Fryer'],
  emotes:['Extra cheese! 🧀','Next please! 🍔','Sold out! 😎','😭'],
  towerFx:{splash:0.8}, towerTxt:'Tower burgers splat on nearby troops.',
  pool:[], cards:[] });

// Arena 12 mixes The Palace with Election Night: dictating politicians.
{ const pa=THEMES.find(t=>t.id==='palace'), po=THEMES.find(t=>t.id==='politics');
  Object.assign(pa,{ name:'The Palace Election', job:'Dictating Politicians', emoji:'🗳️', added:null, news:null,
    deco:['redBanner','podium','statueGold','voteSign','redBanner','flagpole'],
    foes:['Supreme Leader Supremo','Senator Spinwell','His Excellency the Magnificent'],
    emotes:['All hail me! 🎖️','Vote for me! 🗳️','I won 99.9% 📈','😤'] });
  if(po&&!pa.towerFx&&po.towerFx){ pa.towerFx=po.towerFx; pa.towerTxt=po.towerTxt; } }

{ const keep=new Set(), byId={}; THEMES.forEach(t=>byId[t.id]=t);
  const order=[], seen=[];
  for(const [id,gate,own,starter,leg] of TIERS){ const th=byId[id];
    th.trophies=gate; th.own=own.concat(leg?[leg]:[]); th.cards=starter.slice(); th.added=null; th.news=null;
    for(const k of th.own){ const c=CARDS[k]; c.hidden=false; c.unlock=gate; c.theme=id; c.arena=order.length; c.chest=k===leg; keep.add(k); }
    seen.push(...th.own); th.pool=seen.slice(); order.push(th); }
  // champions' spawn helpers and other cards the kept ones summon stay as they are (they're hidden helpers, never in a deck)
  for(const k in CARDS) if(!keep.has(k)) CARDS[k].hidden=true;
  THEMES.length=0; THEMES.push(...order);
  UNLOCK_STEPS.length=0; UNLOCK_STEPS.push(...TIERS.map(t=>t[1])); }

// Jackpoo: a Jack Russell × Poodle who only exists in the Dog Park Defence mode (src/td.js). Hidden from decks.
CARDS.jackpoo={id:'jackpoo',theme:'dog',name:'Jackpoo',short:'Jackpoo',cost:3,rar:'epic',unlock:0,hidden:true,role:'mini',type:'troop',hp:500,dmg:80,hs:0.8,range:0.5,speed:1.6,radius:0.33,targets:'ground',
  atk:{k:'melee'},anim:'bite',
  model:DOG({coat:'#f7f3ec',coat2:'#c08040',patches:true,poodle:true,ears:'floppy',earColor:'#c08040',tail:'plume',snout:0.18,size:0.75,len:0.95,fluffy:true,bow:'#7dd3fc'}),
  desc:'Half Jack Russell, half Poodle, all bounce. Only in Dog Park Defence.'};
