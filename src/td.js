// =====================================================================
//  DOG PARK DEFENCE: a separate tower-defence mode (the Dog Park "DLC").
//  Critters march down the park path to raid the picnic. Place dogs beside the path, pop critters
//  layer by layer for cash, buy upgrades on three paths (one path can go to tier 4, a second to tier 2),
//  survive 40 rounds, then carry on in Freeplay. Unlocks when you reach the Dog Park arena.
//  The dogs are the game's own 3D dog models, rendered as 16-direction sprites (idle, wag, bite, run)
//  so they turn to face their targets; everything else is drawn on a plain 2D canvas.
// =====================================================================
const TD_W=360, TD_H=520, TD_PATHW=28, TD_SPD=43;
const TD_MAPS=[
 { id:'park', name:'The Dog Park', diff:'Long path', grass:'#7cc25a', grass2:'#74b953',
   path:[[-20,62],[300,62],[300,160],[60,160],[60,262],[300,262],[300,362],[120,362],[120,462],[300,462]],
   trees:[[30,20],[340,20],[180,112],[340,210],[20,210],[180,312],[30,412],[330,412],[210,505],[25,505]],
   pond:null },
 { id:'pond', name:'Duck Pond', diff:'Shorter path', grass:'#86c75f', grass2:'#7bbd55',
   path:[[-20,470],[70,470],[70,70],[290,70],[290,410],[160,410],[160,190],[215,190]],
   trees:[[20,20],[180,22],[340,25],[345,250],[20,300],[345,500],[240,500]],
   pond:[225,290,38] },
 { id:'allot', cash:250, name:'The Allotments', diff:'Expert · two paths at once · +250 start cash', grass:'#8cbf5a', grass2:'#80b450',
   paths:[[[-20,40],[250,40],[250,130],[90,130],[90,228],[300,228],[300,262]],
          [[-20,484],[250,484],[250,392],[90,392],[90,296],[300,296],[300,262]]],
   trees:[[25,90],[170,88],[330,60],[340,170],[340,350],[330,470],[170,440],[25,430],[175,262],[30,262]],
   pond:null },
];
const tdMapPaths=m=>m.paths||[m.path];
// critters: each layer you knock off pays $1; what's left inside carries on
const TD_CR={
 m:{n:'Mouse',     sp:1.0, size:7,  col:'#9aa0a8', ear:'#c7ccd3', next:[]},
 s:{n:'Squirrel',  sp:1.4, size:8,  col:'#b5651d', ear:'#d98a4a', next:['m'], tail:'bush'},
 r:{n:'Rabbit',    sp:1.8, size:9,  col:'#f2f2f2', ear:'#ffc8d8', next:['s'], ears:'long'},
 f:{n:'Fox',       sp:3.0, size:9,  col:'#ff8a1f', ear:'#fff',    next:['r'], tail:'bush'},
 o:{n:'Mole',      sp:1.3, size:10, col:'#5a4a5a', ear:'#ffb6c8', next:['r','r'], burrow:true},
 k:{n:'Raccoon',   sp:1.8, size:11, col:'#6b6b74', ear:'#2a2a30', next:['f','f'], mask:true, tail:'ring'},
 h:{n:'Hedgehog',  sp:1.5, size:11, col:'#8a6a4a', ear:'#d9b48a', next:['k','k'], spiky:true, immune:'blunt'},
 b:{n:'Badger',    sp:1.0, size:12, col:'#3a3a40', ear:'#fff',    next:['k','k'], stripe:true, immune:'sharp'},
 G:{n:'Giant Goose', sp:0.55, size:24, col:'#fbfbf6', ear:'#ff9a1f', next:['b','b','h','h'], hp:170, boss:true},
 M:{n:'Mega Goose',  sp:0.4,  size:34, col:'#ffe27a', ear:'#ff7a1f', next:['G','G'], hp:750, boss:true},
};
const tdRbe={}; (function rb(){ for(const k of 'msrfokhbGM'){ const c=TD_CR[k]; tdRbe[k]=(c.hp||1)+c.next.reduce((t,n)=>t+tdRbe[n],0); } })();
// rounds: "type count gap" groups. Prefixes: ~ sneaky (leaf costume: only some dogs can spot it), ! acorn helmet (every layer takes
// two hits), + regrows (heals back up a layer after 2.5s without being hit). o = mole (tunnels underground: only holes catch it there)
const TD_ROUNDS=['m24 .7','m34 .55','m24 .45,s10 .7','m28 .4,s20 .55','s32 .45,m14 .35','s20 .45,r9 .8','s26 .4,r14 .6','m14 .4,s32 .3,r16 .55','r32 .45','s100 .17',
 'm14 .3,s16 .3,r18 .45,f6 .9','r26 .4,f10 .8','s40 .2,r26 .4,~s12 .35','f20 .6,+r20 .4','f26 .45,s50 .16','k7 1.1,f16 .45','o6 1,r40 .25','f50 .28,~r14 .45','h6 1.2,k12 .8','k20 .6,h7 1.1,!r10 .6',
 'f40 .22,k16 .55,o8 .8','b5 1.5,!k12 .65','h14 .8,b7 1.2,+r16 .5','~f16 .45,k20 .45,o10 .7','~k12 .8,b8 1,!k10 .6','k36 .3,~f26 .3','h20 .45,b14 .7,o12 .6','~k20 .45,f80 .12','!b18 .55,h20 .4,+k26 .3','G1 1,k26 .4',
 '~h14 .55,b20 .5,o16 .5','+k70 .2,!h26 .32','~b10 .9,~k32 .3,o18 .45','!b32 .32,h32 .32','G2 3,~!k26 .3','~b18 .6,h50 .2,o20 .4','+k100 .12,!b26 .36','G3 2.5,~b20 .45','!b50 .2,~h40 .25,G2 3','M1 1,!b28 .4,~h24 .35'];
function tdRound(r){ if(r<=TD_ROUNDS.length) return TD_ROUNDS[r-1];
  const x=r-40; return `M${1+Math.floor(x/4)} 6,!G${2+Math.floor(x/2)} 3,~!b${20+x*3} .2,+h${20+x*3} .2,o${10+x*2} .3`; }
// the dogs. f(s) changes the dog's stats; paths are [name, cost, what it does, f]. spr = the card whose 3D model it uses
const TD_T={
 cavalier:{name:'Cavalier', cost:200, r:15, range:92, rate:0.95, proj:'bone', dmg:1, pierce:2, pspd:430, kind:'sharp', blurb:'Throws chew bones at the first critter it sees.',
  paths:[
   [['Sharp Teeth',140,'+1 pierce: each bone pops one more critter.',s=>{s.pierce+=1;}],
    ['Sharper Teeth',190,'+2 more pierce.',s=>{s.pierce+=2;}],
    ['Triple Bone',480,'Throws three bones at once.',s=>{s.spread=3;}],
    ['Bone Storm',3200,'Five bones at a time, twice as fast.',s=>{s.spread=5; s.rate*=0.5; s.pierce+=2;}]],
   [['Keen Nose',100,'+25% range.',s=>{s.range*=1.25;}],
    ['Sniff Out',220,'Can spot sneaky critters in leaf costumes.',s=>{s.camo=true;}],
    ['Squeaky Toy Cannon',700,'Fires big squeaky balls that plough through 18 critters.',s=>{s.proj='squeak'; s.pierce=18; s.kind='blunt'; s.rate*=1.2; s.pspd=330;}],
    ['Royal Squeaker',2600,'Giant squeaky balls: 3 damage, 40 pierce.',s=>{s.dmg=3; s.pierce=40;}]],
   [['Zoomies',120,'Throws 15% faster.',s=>{s.rate*=0.85;}],
    ['Mega Zoomies',220,'Throws another 25% faster.',s=>{s.rate*=0.75;}],
    ['Royal Lapdog',950,'Every dog in its range attacks 15% faster.',s=>{s.aura={rate:0.85};}],
    ['King Charles Crown',4200,'Royal aura: dogs in range +1 damage and 25% faster. Throws golden bones (3 damage).',s=>{s.aura={rate:0.75,dmg:1}; s.dmg=3; s.proj='gold';}]] ]},
 corgi:{name:'Corgi', spr:'corgis', cost:320, r:13, range:62, rate:1.5, proj:'bark', dmg:1, pierce:12, kind:'blunt', push:10, blurb:'NEW. Barks a shockwave that pops everything close by and shoves critters back down the path.',
  paths:[
   [['Loud Bark',180,'+15 range and the bark hits 15 critters.',s=>{s.range+=15; s.pierce=15;}],
    ['Echo Bark',380,'Barks 30% faster.',s=>{s.rate*=0.7;}],
    ['Sonic Woof',1300,'2 damage, pops hedgehogs, and stuns for half a second.',s=>{s.dmg=2; s.kind='blast'; s.stun=0.5;}],
    ['Thunder Woof',4400,'5 damage to 40 critters, a huge shove and a longer stun.',s=>{s.dmg=5; s.pierce=40; s.push=40; s.stun=0.8;}]],
   [['Herder',200,'Shoves critters twice as far.',s=>{s.push=20;}],
    ['Round-Up',450,'Shoves even further, and can spot sneaky critters.',s=>{s.push=30; s.camo=true;}],
    ['Sheepdog Trials',1500,'Every 9s, herds every critter in range 120 steps back up the path.',s=>{s.herd=[9,120];}],
    ['Grand Herd',4800,'Every 5s, herds them 180 steps back. Even geese get nudged.',s=>{s.herd=[5,180]; s.range+=20;}]],
   [['Puppy Patrol',300,'Every 5s a corgi pup charges back up the path from the picnic, bowling over 6 critters.',s=>{s.pups=[5,1,6,1];}],
    ['Corgi Squad',700,'Two pups every 3.5s, 10 critters each.',s=>{s.pups=[3.5,2,10,1];}],
    ['Squad Goals',1800,'Three pups every 2.5s, 18 critters each, 2 damage.',s=>{s.pups=[2.5,3,18,2];}],
    ['Royal Corgi Parade',5200,'Plus a Royal Corgi every 6s that flattens 150 critters (4 damage, pops anything).',s=>{s.pups=[2.5,3,18,2]; s.royal=[6,150,4];}]] ]},
 retriever:{name:'Golden Retriever', cost:350, r:16, range:110, rate:1.2, proj:'ball', dmg:1, pierce:1, bounce:3, pspd:380, kind:'blunt', blurb:'Fetches tennis balls that bounce from critter to critter.',
  paths:[
   [['Double Fetch',260,'Balls bounce to 2 more critters.',s=>{s.bounce+=2;}],
    ['Ball Launcher',480,'Fires 45% faster.',s=>{s.rate*=0.55;}],
    ['Ace Serve',1500,'Balls explode at every bounce (pops hedgehogs too).',s=>{s.splash=28; s.kind='blast'; s.bounce+=1;}],
    ['Grand Slam',4600,'3 damage per ball and 12 bounces.',s=>{s.dmg=3; s.bounce=12; s.splash=34;}]],
   [['Fetch Coins',300,'Digs up $40 at the end of every round.',s=>{s.income=40;}],
    ['Buried Treasure',650,'$110 every round.',s=>{s.income=110;}],
    ['Treat Stash',1600,'$260 every round.',s=>{s.income=260;}],
    ['Golden Fetch',4200,'$650 every round.',s=>{s.income=650;}]],
   [['Drool',160,'Balls slow critters by 30% for a moment.',s=>{s.slow=[0.7,1.5];}],
    ['Muddy Paws',320,'Slows by 50%, and it can spot sneaky critters.',s=>{s.slow=[0.5,1.8]; s.camo=true;}],
    ['Bath Time',1150,'Every 7s soaks every critter in range: they stop dead for 1.5s.',s=>{s.soak=[7,1.5];}],
    ['Hosepipe',3600,'Non-stop spray: everything in range slowed 60% and taking 2 damage twice a second.',s=>{s.soak=[7,1.5]; s.hose=true;}]] ]},
 jackpoo:{name:'Jackpoo', cost:420, r:14, range:72, rate:1.3, proj:'pom', dmg:1, pierce:1, ring:8, pspd:300, kind:'sharp', blurb:'EXCLUSIVE. Half Jack Russell, half Poodle: spins and flings pom-poms in every direction.',
  paths:[
   [['Hyper',210,'Spins 25% faster.',s=>{s.rate*=0.75;}],
    ['Ultra Hyper',420,'Spins 40% faster again.',s=>{s.rate*=0.6;}],
    ['Spin Cycle',1450,'Becomes a whirlwind: everything in range takes 1 damage every 0.35s.',s=>{s.whirl=[0.35,1]; s.ring=0;}],
    ['Tornado Pup',5600,'3 damage every 0.2s and +30 range.',s=>{s.whirl=[0.2,3]; s.range+=30;}]],
   [['More Pom-Poms',260,'10 pom-poms per spin.',s=>{s.ring=s.ring&&10;}],
    ['Maximum Fluff',480,'14 pom-poms, each pops one more critter.',s=>{s.ring=s.ring&&14; s.pierce+=1;}],
    ['Fluff Bombs',1350,'Pom-poms burst into little explosions.',s=>{s.splash=22; s.kind='blast';}],
    ['Perm Blast',4600,'Bursts do 3 damage and stun for half a second.',s=>{s.dmg=3; s.stun=0.5; s.splash=26;}]],
   [['Digger',200,'+15 range.',s=>{s.range+=15;}],
    ['Dog Holes',620,'Digs a hole on the path every 6s that catches 12 critters.',s=>{s.trap=[6,12,1];}],
    ['Tunnel Network',1700,'A hole every 3s that catches 30.',s=>{s.trap=[3,30,1];}],
    ['Grand Excavation',5200,'A hole every 1.5s that catches 70 (2 damage each).',s=>{s.trap=[1.5,70,2];}]] ]},
 spacedog:{name:'Space Dog', cost:550, r:15, range:999, rate:1.6, proj:'laser', dmg:2, pierce:1, kind:'laser', blurb:'Zaps any critter on the map with its laser collar. Lasers pop everything.',
  paths:[
   [['Laser Collar',420,'4 damage per zap.',s=>{s.dmg=4;}],
    ['Plasma Collar',1100,'7 damage per zap.',s=>{s.dmg=7;}],
    ['Cosmic Beam',3100,'18 damage, and the beam goes through 4 critters.',s=>{s.dmg=18; s.pierce=4;}],
    ['Moon Laser',9000,'45 damage through 8 critters, much faster.',s=>{s.dmg=45; s.pierce=8; s.rate*=0.6;}]],
   [['Rocket Boots',320,'Zaps 25% faster.',s=>{s.rate*=0.75;}],
    ['Turbo Thrusters',750,'Zaps 40% faster again.',s=>{s.rate*=0.6;}],
    ['Space Rockets',2500,'Fires rockets that blow up crowds (3 damage, big blast).',s=>{s.proj='rocket'; s.kind='blast'; s.dmg+=1; s.splash=42; s.pierce=24; s.pspd=420;}],
    ['Mothership Pup',7600,'Three rockets every shot.',s=>{s.spread=3; s.dmg+=2;}]],
   [['Night Vision Helmet',260,'Can spot sneaky critters.',s=>{s.camo=true;}],
    ['Goose Tracker',520,'Double damage to geese.',s=>{s.bossMul=2;}],
    ['Asteroid Call',1900,'Every 12s an asteroid lands on the toughest critter (40 damage, huge blast).',s=>{s.meteor=[12,40];}],
    ['Black Hole',6200,'Every 22s a black hole drags every critter back down the path and hits them for 15.',s=>{s.meteor=[9,40]; s.hole=22;}]] ]},
 greatdane:{name:'Great Dane', cost:800, r:19, range:125, rate:2.3, proj:'pounce', dmg:2, pierce:20, splash:34, kind:'blast', blurb:'NEW. A gentle giant who leaps onto the crowd and lands with a ground-shaking stomp.',
  paths:[
   [['Big Paws',300,'+1 damage and a wider stomp.',s=>{s.dmg+=1; s.splash=42;}],
    ['Shockwave Stomp',800,'Stomps stun critters for 0.4s.',s=>{s.stun=0.4;}],
    ['Earthshaker',2600,'7 damage to 40 critters in a huge stomp.',s=>{s.dmg=7; s.splash=55; s.pierce=40;}],
    ['Doggy Earthquake',7800,'16 damage, and every landing shakes everything in range for 3 more.',s=>{s.dmg=16; s.splash=70; s.pierce=60; s.quake=3;}]],
   [['Long Legs',250,'+30 range.',s=>{s.range+=30;}],
    ['Quick Pounce',600,'Pounces 35% more often.',s=>{s.rate*=0.65;}],
    ['Double Bounce',1900,'Bounces off its first landing onto a second crowd.',s=>{s.hops=2;}],
    ['Goose Wrestler',5600,'Four times the damage to geese, and pounces faster still.',s=>{s.bossMul=4; s.rate*=0.75;}]],
   [['Guard Dog',220,'Can spot sneaky critters.',s=>{s.camo=true;}],
    ['Scary Growl',650,'Critters in its range walk 25% slower.',s=>{s.growl=0.75;}],
    ['Alpha',1700,'Dogs in its range pop badgers and hedgehogs with anything.',s=>{s.aura={noImm:true};}],
    ['Pack Leader',5000,'Dogs in range also hit one more critter per shot and attack 20% faster.',s=>{s.aura={noImm:true,pierce:1,rate:0.8};}]] ]},
};
const TD_ORDER=['cavalier','corgi','retriever','jackpoo','spacedog','greatdane'];
const tdSprId=k=>TD_T[k].spr||k;
const TD_AB={
 cavalier:{n:'Royal Feast',i:'🍖',cd:45,d:'Every dog attacks twice as fast for 6s.',f:T=>{ T.feast=6; T.banner={s:'ROYAL FEAST!',sub:'🍖 Every dog, double speed',t:1.2}; }},
 corgi:{n:'Stampede',i:'🐑',cd:50,d:'Shoves every critter 200 steps back up the path.',f:T=>{ for(const o of T.cr) if(!o.dead) tdShove(o,200); T.fx.push({k:'hole',t:0.6,col:'255,220,120'}); T.banner={s:'STAMPEDE!',sub:'🐑 Back you go!',t:1.2}; }},
 retriever:{n:'Treasure Dig',i:'💰',cd:60,d:'Digs up $200 plus $15 per round.',f:T=>{ const n=200+15*T.round; T.cash+=n; T.fx.push({k:'cash',x:TD_W/2,y:TD_H/2,t:1.2,n}); }},
 jackpoo:{n:'Tornado',i:'🌪️',cd:45,d:'A tornado tears back up every path, 2 damage to 400 critters.',f:T=>{ T.paths.forEach((P,pi)=>T.run.push({d:P.L,pi,n:400,dmg:2,hit:new Set(),kind:'blast',v:120,tornado:true})); }},
 spacedog:{n:'Orbital Strike',i:'🛰️',cd:40,d:'800 damage to the toughest critter on the map.',f:T=>{ const tg=T.cr.filter(o=>!o.dead).sort((a,b)=>tdRbe[b.k]-tdRbe[a.k]||b.d-a.d)[0];
   if(tg){ T.fx.push({k:'beam',x:tg.x,y:-20,tx:tg.x,ty:tg.y,t:0.4,w:12}); tdHurt(tg,800,'laser'); T.shake=10; sfx('boom'); } }},
 greatdane:{n:'Quake',i:'🌋',cd:50,d:'20 damage to every critter on the map and a 1s stun.',f:T=>{ for(const o of T.cr) if(!o.dead){ tdPay(tdHurt(o,20,'blast')); if(!o.dead&&!TD_CR[o.k].boss) o.stunT=1; } T.shake=16; sfx('boom'); T.banner={s:'EARTHQUAKE!',sub:'',t:1}; }},
};
function tdAbils(){ const out=[]; for(const k of TD_ORDER) if(TD.towers.some(t=>t.type===k&&Math.max(...t.up)>=3)) out.push(k); return out; }
function tdUseAb(k){ const T=TD; if(!T||!T.running||(T.abCd[k]||0)>0) return; TD.cur=null; TD_AB[k].f(T); T.abCd[k]=TD_AB[k].cd; sfx('power'); tdHud(); }
const TD_DIFF=[{n:'Easy',lives:150,cost:0.9,spd:0.95,medal:'🥉'},{n:'Medium',lives:80,cost:1.0,spd:1.06,medal:'🥈'},{n:'Hard',lives:40,cost:1.15,spd:1.15,medal:'🥇'},{n:'Chaos',lives:1,cost:1.25,spd:1.25,medal:'💎'}];
let TD=null;

// ---------------------------------------------------------------- dog sprites: the real 3D models, 16 directions × 4 poses
const TD_DIRS=16, TD_SPR={}, TD_SPRQ=[];
let TDR=null;
function tdRen(){ if(TDR) return TDR; const c=document.createElement('canvas'); c.width=c.height=128;
  const r=new THREE.WebGLRenderer({canvas:c,antialias:true,alpha:true,preserveDrawingBuffer:true}); r.setPixelRatio(1); r.setSize(128,128,false); r.setClearColor(0x000000,0);
  const sc=new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff,0x6a7a5a,0.75)); const dl=new THREE.DirectionalLight(0xfff1dc,1.05); dl.position.set(-3,8,4); sc.add(dl); sc.add(new THREE.AmbientLight(0xffffff,0.3));
  TDR={c,r,sc,cam:new THREE.PerspectiveCamera(30,1,0.1,100),models:{},fit:{}}; return TDR; }
// pose: 0 idle, 1 idle with the tail the other way, 2 bite/lunge, 3 mid-stride
function tdPose(R,pose){ if(!R||R.type!=='q') return; const s=pose===3?0.6:0;
  R.legs.forEach((l,i)=>l.rotation.x=(i===0||i===3)?s:-s);
  R.tail.rotation.y=pose===1?0.5:pose===3?0.2:-0.5; R.jaw.rotation.x=pose===2?0.85:0.05;
  R.head.position.z=0.12+(pose===2?0.15:0); R.body.rotation.x=pose===2?0.18:pose===3?0.06:0; R.root.position.z=pose===2?0.18:0; }
function tdMakeSprite(id,dir,pose){ const P=tdRen(); let m=P.models[id];
  if(!m){ m=P.models[id]=getModel(CARDS[id].model,0); P.sc.add(m); m.visible=false;
    m.rotation.y=0; m.updateMatrixWorld(true); const box=new THREE.Box3().setFromObject(m), sz=box.getSize(new THREE.Vector3()), c=box.getCenter(new THREE.Vector3());
    P.fit[id]={r:Math.max(sz.x,sz.y,sz.z)*0.62, cy:c.y}; }
  for(const k in P.models) P.models[k].visible=k===id;
  const th=dir/TD_DIRS*Math.PI*2; m.rotation.y=Math.PI/2-th; tdPose(m.userData.rig,pose); m.updateMatrixWorld(true);
  const f=P.fit[id], el=0.95, d=f.r/Math.sin(15*Math.PI/180)*1.05;
  P.cam.position.set(0,f.cy+d*Math.sin(el),d*Math.cos(el)); P.cam.lookAt(0,f.cy,0); P.r.render(P.sc,P.cam);
  const out=document.createElement('canvas'); out.width=out.height=96; out.getContext('2d').drawImage(P.c,0,0,96,96); return out; }
function tdSprite(id,dir,pose){ const key=id+'|'+dir+'|'+pose; const s=TD_SPR[key]; if(s) return s; if(!TD_SPRQ.includes(key)) TD_SPRQ.push(key); return null; }
function tdPumpSprites(n){ while(n-->0&&TD_SPRQ.length){ const key=TD_SPRQ.shift(); const [id,d,p]=key.split('|'); try{ TD_SPR[key]=tdMakeSprite(id,+d,+p); }catch(e){ TD_SPR[key]=document.createElement('canvas'); } } }
const tdDir=a=>((Math.round(a/(Math.PI*2)*TD_DIRS)%TD_DIRS)+TD_DIRS)%TD_DIRS;

// ---------------------------------------------------------------- path maths
function tdPath(map){ const pts=map.path, seg=[]; let L=0;
  for(let i=0;i<pts.length-1;i++){ const [x1,y1]=pts[i],[x2,y2]=pts[i+1], l=Math.hypot(x2-x1,y2-y1); seg.push({x1,y1,x2,y2,l,d0:L}); L+=l; }
  return {seg,L}; }
function tdAt(d,pi){ const P=TD.paths[pi||0]; d=Math.max(0,Math.min(P.L,d)); let s=P.seg[P.seg.length-1];
  for(const q of P.seg) if(d<=q.d0+q.l){ s=q; break; }
  const t=(d-s.d0)/s.l; return [s.x1+(s.x2-s.x1)*t, s.y1+(s.y2-s.y1)*t, Math.atan2(s.y2-s.y1,s.x2-s.x1)]; }
function tdDistSeg(px,py,s){ const dx=s.x2-s.x1, dy=s.y2-s.y1, t=Math.max(0,Math.min(1,((px-s.x1)*dx+(py-s.y1)*dy)/(s.l*s.l))); return Math.hypot(px-(s.x1+dx*t),py-(s.y1+dy*t)); }
function tdCanPlace(type,x,y){ const r=TD_T[type].r;
  if(x<r||y<r||x>TD_W-r||y>TD_H-r) return false;
  for(const P of TD.paths) for(const s of P.seg) if(tdDistSeg(x,y,s)<TD_PATHW/2+r-2) return false;
  for(const t of TD.towers) if(Math.hypot(t.x-x,t.y-y)<t.r+r) return false;
  const pd=TD.map.pond; if(pd&&Math.hypot(x-pd[0],y-pd[1])<pd[2]+r-4) return false;
  for(const [tx,ty] of TD.map.trees) if(Math.hypot(tx-x,ty-y)<r+12) return false;
  return true; }

// ---------------------------------------------------------------- game state
function tdNew(mapIdx,diffIdx){
  const map=TD_MAPS[mapIdx];
  const paths=tdMapPaths(map).map(pt=>tdPath({path:pt}));
  TD={map,mapIdx,diffIdx,D:TD_DIFF[diffIdx],paths,path:paths[0],cash:650+(map.cash||0),abCd:{},feast:0,spawnN:0,lives:TD_DIFF[diffIdx].lives,round:0,spawning:[],cr:[],pr:[],fx:[],pt:[],run:[],traps:[],towers:[],
    running:false,speed:1,auto:store.get('td_auto',false),place:null,sel:null,ghost:null,over:false,won:false,nid:1,t:0,paidWages:false,freeplay:false,shake:0,hurt:0,banner:null,
    bugs:[0,1,2].map(i=>({x:60+i*110,y:120+i*140,p:i*2}))};
  tdUI(); }
function tdPrice(c){ return Math.round(c*TD.D.cost/5)*5; }
function tdStats(t){ const B=TD_T[t.type], s={range:B.range,rate:B.rate,proj:B.proj,dmg:B.dmg,pierce:B.pierce,pspd:B.pspd,kind:B.kind,bounce:B.bounce||0,ring:B.ring||0,spread:1,camo:false,splash:B.splash,push:B.push};
  t.up.forEach((n,p)=>{ for(let i=0;i<n;i++) B.paths[p][i][3](s); }); t.s=s; }
// one path may reach tier 4; only one other path may be used at all, and only to tier 2
function tdCanUp(t,p){ const u=t.up; if(u[p]>=4) return false; const nu=u.slice(); nu[p]++;
  if(nu.filter(x=>x>0).length>2) return false; if(nu.filter(x=>x>2).length>1) return false; return true; }
function tdSpawnRound(){ TD.round++; TD.running=true; TD.spawning=[];
  let delay=0; for(const g of tdRound(TD.round).split(',')){ let [a,gap]=g.split(' '); const m={};
    while('~!+'.includes(a[0])){ m[{'~':'camo','!':'fort','+':'regrow'}[a[0]]]=true; a=a.slice(1); }
    const k=a[0], n=+a.slice(1); TD.spawning.push({k,n,gap:+gap,t:delay,camo:m.camo,fort:m.fort,regrow:m.regrow}); delay+=Math.min(n*(+gap)*0.55,8); }
  const boss=TD.spawning.find(g=>TD_CR[g.k].boss);
  TD.banner={s:'ROUND '+TD.round,sub:boss?`🪿 ${TD_CR[boss.k].n.toUpperCase()} INCOMING!`:TD.spawning.some(g=>g.k==='o')?'🕳️ Moles tunnel underground!':TD.spawning.some(g=>g.fort)?'🌰 Acorn helmets: two hits a layer':TD.spawning.some(g=>g.regrow)?'💗 Regrowing critters!':TD.spawning.some(g=>g.camo)?'🍃 Sneaky critters!':'',t:1.6}; }
function tdChain(k){ const ch=[k]; while(TD_CR[ch[ch.length-1]].next.length&&!TD_CR[ch[ch.length-1]].boss) ch.push(TD_CR[ch[ch.length-1]].next[0]); return ch; }
// src carries the modifiers (camo, fort, regrow), which path it walks (pi) and, for regrowers, the chain of layers it can grow back up
function tdMake(k,d,src,hit){ const c=TD_CR[k], hp=(c.hp||1)*(src.fort?2:1); const o={id:TD.nid++,k,d,hp,mhp:hp,camo:src.camo,fort:src.fort,regrow:src.regrow,chain:src.chain||(src.regrow?tdChain(k):null),pi:src.pi||0,hit:hit||new Set(),slowT:0,slowM:1,stunT:0,wob:Math.random()*6,flash:0}; TD.cr.push(o); return o; }
function tdBurst(x,y,col,n,spd){ if(TD.pt.length>500) return; for(let i=0;i<n;i++){ const a=Math.random()*Math.PI*2, v=(0.4+Math.random())*(spd||60); TD.pt.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-20,t:0.5+Math.random()*0.3,life:0.8,col,s:1.5+Math.random()*2}); } }
// pop: take dmg layers off; returns cash earned (or -1 when the hit bounced off armour)
function tdHurt(o,dmg,kind,noImm){ if(o.dead) return 0; const c=TD_CR[o.k];
  if(c.immune&&kind===c.immune&&!noImm){ TD.fx.push({k:'clink',x:o.x,y:o.y,t:0.35}); return -1; }
  let cash=0; o.hp-=dmg; o.flash=0.08; o.rgT=0;
  if(o.hp>0) return cash;
  o.dead=true; cash+=c.boss?20:1; let left=-o.hp;
  TD.fx.push({k:'pop',x:o.x,y:o.y,t:0.28,col:c.col,big:c.boss}); tdBurst(o.x,o.y,c.col,c.boss?26:4,c.boss?120:60);
  if(c.boss){ sfx('boom'); TD.shake=Math.max(TD.shake,c.size>30?10:6); TD.fx.push({k:'word',x:o.x,y:o.y-20,s:'HONK!',t:1}); } else if(Math.random()<0.35) sfx('pop');
  c.next.forEach((nk,i)=>{ const ch=tdMake(nk,o.d-i*4,o,new Set(o.hit)); [ch.x,ch.y,ch.a]=tdAt(ch.d,ch.pi);
    if(left>0) cash+=Math.max(0,tdHurt(ch,left,kind,noImm)); });
  return cash; }
function tdPay(n){ if(n>0){ TD.cash+=n; if(TD.cur) TD.cur.pops=(TD.cur.pops||0)+n; } }
function tdVisible(t,o){ return !o.under&&(!o.camo||t.s.camo); }
const tdUp=o=>!o.dead&&!o.under;   // above ground and still going
function tdShove(o,dist){ const c=TD_CR[o.k]; o.d=Math.max(0,o.d-(c.boss?dist*0.2:dist)); }

// ---------------------------------------------------------------- simulation
function tdStep(dt){ const T=TD; T.t+=dt;
  // spawn
  for(const g of T.spawning){ if(g.n<=0) continue; g.t-=dt; while(g.t<=0&&g.n>0){ const pi=(T.spawnN++)%T.paths.length; const o=tdMake(g.k,0,{camo:g.camo,fort:g.fort,regrow:g.regrow,pi}); [o.x,o.y,o.a]=tdAt(0,pi); g.n--; g.t+=g.gap; if(TD_CR[g.k].boss) T.shake=Math.max(T.shake,4); } }
  for(const k in T.abCd) if(T.abCd[k]>0) T.abCd[k]-=dt; if(T.feast>0) T.feast-=dt;
  // auras: royal dogs and pack leaders
  for(const t of T.towers){ t.aRate=T.feast>0?0.5:1; t.aDmg=0; t.aPierce=0; t.aNoImm=false; }
  for(const a of T.towers) if(a.s.aura) for(const t of T.towers) if(t!==a&&Math.hypot(t.x-a.x,t.y-a.y)<=a.s.range){ const A=a.s.aura;
    if(A.rate) t.aRate=Math.min(t.aRate,A.rate*(T.feast>0?0.5:1)); if(A.dmg) t.aDmg=Math.max(t.aDmg,A.dmg); if(A.pierce) t.aPierce=Math.max(t.aPierce,A.pierce); if(A.noImm) t.aNoImm=true; }
  const growls=T.towers.filter(t=>t.s.growl);
  // critters move
  for(const o of T.cr){ if(o.dead) continue; const c=TD_CR[o.k]; if(o.flash>0) o.flash-=dt;
    if(o.stunT>0){ o.stunT-=dt; } else { let m=1; if(o.slowT>0){ o.slowT-=dt; m=o.slowM; }
      for(const g of growls) if(Math.hypot(o.x-g.x,o.y-g.y)<=g.s.range){ m*=g.s.growl; break; }
      const step=c.sp*TD_SPD*T.D.spd*m*dt*(1+Math.max(0,T.round-60)*0.02); o.d+=step; o.walk=(o.walk||0)+step*0.35; }
    const p=tdAt(o.d,o.pi); o.x=p[0]; o.y=p[1]; o.a=p[2];
    if(c.burrow){ o.bt=(o.bt??Math.random()*2)+dt; const was=o.under; o.under=(o.bt%3.6)<2.2; if(was!==o.under) tdBurst(o.x,o.y,'#7a5a3a',5,40); }
    if(o.regrow&&o.chain){ o.rgT=(o.rgT||0)+dt; const i=o.chain.indexOf(o.k); if(o.rgT>3&&i>0){ o.k=o.chain[i-1]; o.hp=o.mhp=(TD_CR[o.k].hp||1)*(o.fort?2:1); o.rgT=0; T.fx.push({k:'word',x:o.x,y:o.y-12,s:'💗',t:0.6,small:true}); } }
    if(c.boss){ o.hk=(o.hk||0)+dt; if(o.hk>(c.size>30?5:7)){ o.hk=0; let n=0; for(const t of T.towers) if(Math.hypot(t.x-o.x,t.y-o.y)<90){ t.stun=1.6; n++; }
      T.fx.push({k:'ring',x:o.x,y:o.y,r:90,t:0.5,col:'#ffffff'}); T.fx.push({k:'word',x:o.x,y:o.y-30,s:'HONK!!',t:1,col:'#ffd34d'}); if(n) sfx('kick'); } }
    if(o.d>=T.paths[o.pi].L){ o.dead=true; o.leaked=true; const lost=tdRbe[o.k]*(o.fort?2:1)-(o.mhp-o.hp); T.lives-=lost; T.hurt=0.5;  sfx('hit'); T.fx.push({k:'word',x:p[0]-10,y:p[1]-18,s:'-'+Math.ceil(lost)+' ❤️',t:1,col:'#ff6b6b'}); } }
  // dogs attack
  for(const t of T.towers){ const s=t.s; TD.cur=t; if(t.kick>0) t.kick-=dt; if(t.born<0.5) t.born+=dt; if(t.glow>0) t.glow-=dt;
    if(t.stun>0){ t.stun-=dt; continue; } t.cd-=dt;
    // turn smoothly toward what we're aiming at
    if(t.face!=null&&!t.jump){ let da=t.face-t.ang; while(da>Math.PI) da-=Math.PI*2; while(da<-Math.PI) da+=Math.PI*2; t.ang+=Math.max(-10*dt,Math.min(10*dt,da)); }
    if(s.whirl) t.ang+=dt*18;
    if(s.hose||s.soak){ t.soakCd=(t.soakCd??s.soak[0])-dt; }
    if(s.whirl){ t.wcd=(t.wcd||0)-dt; if(t.wcd<=0){ let hit=false; for(const o of T.cr) if(tdUp(o)&&Math.hypot(o.x-t.x,o.y-t.y)<=s.range){ tdPay(tdHurt(o,s.whirl[1]+t.aDmg,'blast')); hit=true; } if(hit){ t.wcd=s.whirl[0]*t.aRate; T.fx.push({k:'ring',x:t.x,y:t.y,r:s.range,t:0.25,col:'#ffffff'}); } else t.wcd=0.05; } }
    if(s.hose){ t.hcd=(t.hcd||0)-dt; if(t.hcd<=0){ t.hcd=0.5; for(const o of T.cr) if(tdUp(o)&&Math.hypot(o.x-t.x,o.y-t.y)<=s.range){ tdPay(tdHurt(o,2,'blast')); o.slowT=0.6; o.slowM=0.4; }
        for(let i=0;i<4;i++){ const a=Math.random()*Math.PI*2, rr=Math.random()*s.range; T.pt.push({x:t.x+Math.cos(a)*rr,y:t.y+Math.sin(a)*rr,vx:0,vy:-30,t:0.4,life:0.4,col:'#7dd3fc',s:2}); } } }
    if(s.soak&&t.soakCd<=0){ let any=false; for(const o of T.cr) if(tdUp(o)&&Math.hypot(o.x-t.x,o.y-t.y)<=s.range){ o.stunT=TD_CR[o.k].boss?0.5:s.soak[1]; any=true; }
      if(any){ t.soakCd=s.soak[0]; t.kick=0.25; T.fx.push({k:'ring',x:t.x,y:t.y,r:s.range,t:0.5,col:'#7dd3fc'}); sfx('freeze'); } else t.soakCd=0.2; }
    if(s.meteor){ t.mcd=(t.mcd??s.meteor[0])-dt; if(t.mcd<=0){ const tg=T.cr.filter(o=>!o.dead).sort((a,b)=>tdRbe[b.k]-tdRbe[a.k]||b.d-a.d)[0];
      if(tg){ t.mcd=s.meteor[0]; T.pr.push({k:'meteor',x:tg.x,y:tg.y-160,tx:tg.x,ty:tg.y,v:560,t:0,dmg:s.meteor[1],splash:60,pierce:60,kind:'blast',hit:new Set(),src:t}); } else t.mcd=0.3; } }
    if(s.hole){ t.hcd2=(t.hcd2??s.hole)-dt; if(t.hcd2<=0&&T.cr.some(o=>!o.dead)){ t.hcd2=s.hole; sfx('power'); T.fx.push({k:'hole',t:1.2}); T.shake=8;
      for(const o of T.cr) if(!o.dead){ if(!TD_CR[o.k].boss) o.d=Math.max(0,o.d-260); tdPay(tdHurt(o,15,'laser')); } } }
    if(s.trap){ t.tcd=(t.tcd??1)-dt; if(t.tcd<=0){ t.tcd=s.trap[0]*t.aRate;
      const opts=[]; T.paths.forEach((P,pi)=>{ for(let d=0;d<P.L;d+=8){ const p=tdAt(d,pi); if(Math.hypot(p[0]-t.x,p[1]-t.y)<=s.range) opts.push(p); } });
      if(opts.length&&T.traps.filter(q=>q.src===t).length<4){ const p=opts[Math.floor(Math.random()*opts.length)]; T.traps.push({x:p[0],y:p[1],n:s.trap[1],dmg:s.trap[2],src:t,hit:new Set(),life:40,age:0}); tdBurst(p[0],p[1],'#8a6a3a',8,50); t.kick=0.2; } } }
    if(s.herd){ t.hdc=(t.hdc??s.herd[0])-dt; if(t.hdc<=0){ const inR=T.cr.filter(o=>tdUp(o)&&Math.hypot(o.x-t.x,o.y-t.y)<=s.range);
      if(inR.length){ t.hdc=s.herd[0]; inR.forEach(o=>tdShove(o,s.herd[1])); T.fx.push({k:'ring',x:t.x,y:t.y,r:s.range,t:0.6,col:'#ffd34d'}); T.fx.push({k:'word',x:t.x,y:t.y-26,s:'AWAY! 🐑',t:1}); sfx('kick'); t.kick=0.3; } else t.hdc=0.3; } }
    if(s.pups){ t.pcd=(t.pcd??1)-dt; if(t.pcd<=0&&T.running){ t.pcd=s.pups[0]*t.aRate; for(let i=0;i<s.pups[1];i++){ const pi=(t.pupN=(t.pupN||0)+1)%T.paths.length; T.run.push({pi,src:t,d:T.paths[pi].L+i*16,n:s.pups[2]+t.aPierce,dmg:s.pups[3]+t.aDmg,hit:new Set(),spr:'corgis',kind:'sharp',noImm:t.aNoImm,v:85,big:false}); } } }
    if(s.royal){ t.rcd=(t.rcd??3)-dt; if(t.rcd<=0&&T.running){ t.rcd=s.royal[0]; T.paths.forEach((P,pi)=>T.run.push({pi,src:t,d:P.L,n:s.royal[1],dmg:s.royal[2],hit:new Set(),spr:'corgi2',kind:'laser',v:60,big:true})); T.fx.push({k:'word',x:TD_W/2,y:40,s:'👑 ROYAL CORGI!',t:1.2,col:'#ffd34d'}); } }
    // the Great Dane mid-leap: fly out, land with a stomp, maybe bounce again, then hop home
    if(t.jump){ const J=t.jump; J.t+=dt;
      if(J.ph==='out'&&J.t>=J.dur){ tdStomp(t,J.tx,J.ty); J.hops--; const nx=J.hops>0&&T.cr.filter(o=>tdVisible(t,o)&&Math.hypot(o.x-J.tx,o.y-J.ty)<90&&Math.hypot(o.x-J.tx,o.y-J.ty)>12).sort((a,b)=>b.d-a.d)[0];
        if(nx){ Object.assign(J,{fx:J.tx,fy:J.ty,tx:nx.x,ty:nx.y,t:0,dur:0.32}); } else Object.assign(J,{ph:'back',fx:J.tx,fy:J.ty,tx:t.x,ty:t.y,t:0,dur:0.38}); }
      else if(J.ph==='back'&&J.t>=J.dur){ t.jump=null; t.born=0.35; }
      continue; }
    if(t.cd>0||s.whirl&&!s.ring) continue;
    if(s.ring){ if(T.cr.some(o=>tdUp(o)&&Math.hypot(o.x-t.x,o.y-t.y)<=s.range+4&&tdVisible(t,o))){ t.cd=s.rate*t.aRate; t.spin=0.25;
        for(let i=0;i<s.ring;i++){ const a=i/s.ring*Math.PI*2; tdShoot(t,a,s.range); } t.kick=0.18; } continue; }
    // pick a target
    const vis=T.cr.filter(o=>!o.dead&&tdVisible(t,o)&&Math.hypot(o.x-t.x,o.y-t.y)<=s.range+TD_CR[o.k].size);
    if(!vis.length) continue;
    const pr=t.prio||'first'; vis.sort(pr==='first'?(a,b)=>b.d-a.d:pr==='last'?(a,b)=>a.d-b.d:pr==='strong'?(a,b)=>tdRbe[b.k]-tdRbe[a.k]||b.d-a.d:(a,b)=>Math.hypot(a.x-t.x,a.y-t.y)-Math.hypot(b.x-t.x,b.y-t.y));
    const tg=vis[0]; t.cd=s.rate*t.aRate; t.face=Math.atan2(tg.y-t.y,tg.x-t.x); t.kick=0.18;
    if(s.proj==='bark'){ // shockwave: everything nearby, front-most first
      let n=s.pierce+t.aPierce; const inR=T.cr.filter(o=>tdUp(o)&&Math.hypot(o.x-t.x,o.y-t.y)<=s.range+TD_CR[o.k].size).sort((a,b)=>b.d-a.d);
      for(const o of inR){ if(n--<=0) break; const r=tdHurt(o,s.dmg+t.aDmg,s.kind,t.aNoImm); if(r>=0){ tdPay(r); if(!o.dead){ tdShove(o,s.push||0); if(s.stun&&!TD_CR[o.k].boss) o.stunT=s.stun; } } }
      T.fx.push({k:'bark',x:t.x,y:t.y,r:s.range,t:0.35}); T.fx.push({k:'word',x:t.x+Math.cos(t.face)*14,y:t.y-20,s:s.dmg>=5?'WOOOF!':'WOOF!',t:0.5,small:true}); sfx('kick'); continue; }
    if(s.proj==='pounce'){ t.jump={ph:'out',t:0,dur:0.42,fx:t.x,fy:t.y,tx:tg.x,ty:tg.y,hops:s.hops||1}; sfx('deploy'); continue; }
    if(s.proj==='laser'){ let n=s.pierce+t.aPierce; const hitList=[tg].concat(vis.slice(1).filter(o=>Math.abs(Math.atan2(o.y-t.y,o.x-t.x)-t.face)<0.06));
      for(const o of hitList){ if(n--<=0) break; tdPay(tdHurt(o,(s.dmg+t.aDmg)*(TD_CR[o.k].boss?(s.bossMul||1):1),'laser')); }
      T.fx.push({k:'beam',x:t.x,y:t.y-10,tx:tg.x,ty:tg.y,t:0.14,w:s.pierce>1?5:3}); tdBurst(tg.x,tg.y,'#9af4ff',3,40); sfx('zap'); continue; }
    const lead=Math.min(0.35,Math.hypot(tg.x-t.x,tg.y-t.y)/(s.pspd||400)); const fut=tdAt(tg.d+TD_CR[tg.k].sp*TD_SPD*lead*(tg.stunT>0?0:1),tg.pi);
    const base=Math.atan2(fut[1]-t.y,fut[0]-t.x);
    for(let i=0;i<s.spread;i++){ const a=base+(i-(s.spread-1)/2)*0.2; tdShoot(t,a,s.proj==='rocket'?Math.hypot(fut[0]-t.x,fut[1]-t.y):s.range*1.5,tg); }
    sfx('arrow'); }
  // corgi pups charging back up the path
  for(const u of T.run){ TD.cur=u.src||null; u.d-=u.v*dt; u.walk=(u.walk||0)+dt; const p=tdAt(u.d,u.pi); u.x=p[0]; u.y=p[1]; u.a=p[2]+Math.PI;
    for(const o of T.cr){ if(u.n<=0) break; if(!tdUp(o)||o.pi!==(u.pi||0)||u.hit.has(o.id)) continue; if(Math.hypot(o.x-u.x,o.y-u.y)<TD_CR[o.k].size+(u.big?14:8)){ u.hit.add(o.id); const r=tdHurt(o,u.dmg,u.kind,u.noImm); if(r>=0) tdPay(r); if(u.tornado&&!o.dead&&!TD_CR[o.k].boss) tdShove(o,30); u.n--; } }
    if(Math.random()<dt*8) T.pt.push({x:u.x,y:u.y+4,vx:0,vy:-8,t:0.35,life:0.35,col:'rgba(160,120,70,.6)',s:3}); }
  T.run=T.run.filter(u=>u.n>0&&u.d>0);
  // projectiles
  for(const p of T.pr){ if(p.dead) continue; p.t+=dt; TD.cur=p.src||null;
    if(p.k==='meteor'){ p.y+=p.v*dt; if(Math.random()<0.6) T.pt.push({x:p.x+(Math.random()-0.5)*8,y:p.y-10,vx:0,vy:-20,t:0.4,life:0.4,col:'#ff9a3a',s:4}); if(p.y>=p.ty){ p.dead=true; tdBlast(p,p.tx,p.ty); T.shake=Math.max(T.shake,7); sfx('boom'); } continue; }
    if(p.k==='ball'&&p.tgt){ if(p.tgt.dead){ p.tgt=tdNextBall(p); if(!p.tgt){ p.dead=true; continue; } }
      const a=Math.atan2(p.tgt.y-p.y,p.tgt.x-p.x); p.vx=Math.cos(a)*p.v; p.vy=Math.sin(a)*p.v; }
    if(p.k==='rocket'&&Math.random()<0.7) T.pt.push({x:p.x,y:p.y,vx:0,vy:-6,t:0.35,life:0.35,col:'rgba(200,200,200,.7)',s:3});
    p.x+=p.vx*dt; p.y+=p.vy*dt; p.left-=p.v*dt; p.rot=(p.rot||0)+dt*14;
    if(p.left<=0||p.x<-30||p.y<-30||p.x>TD_W+30||p.y>TD_H+30){ if(p.k==='rocket') tdBlast(p,p.x,p.y); p.dead=true; continue; }
    const rad=p.k==='squeak'?11:p.k==='rocket'?8:6;
    for(const o of T.cr){ if(!tdUp(o)||p.hit.has(o.id)||o.hit.has(p.id)) continue; const c=TD_CR[o.k];
      if(Math.hypot(o.x-p.x,o.y-p.y)>c.size+rad) continue;
      if(p.k==='rocket'){ tdBlast(p,p.x,p.y); p.dead=true; break; }
      p.hit.add(o.id); o.hit.add(p.id);
      if(p.splash){ tdBlast(p,o.x,o.y); }
      else { const r=tdHurt(o,p.dmg,p.kind,p.noImm); if(r<0){ p.dead=true; break; } tdPay(r); if(p.slow&&!o.dead){ o.slowT=p.slow[1]; o.slowM=p.slow[0]; } }
      if(p.k==='ball'){ p.bounce--; if(p.bounce<0){ p.dead=true; break; } p.tgt=tdNextBall(p); if(!p.tgt){ p.dead=true; break; } continue; }
      if(--p.pierce<=0){ p.dead=true; break; } } }
  // traps on the path
  for(const q of T.traps){ TD.cur=q.src; q.life-=dt; q.age+=dt; for(const o of T.cr){ if(q.n<=0) break; if(o.dead||q.hit.has(o.id)) continue; if(Math.hypot(o.x-q.x,o.y-q.y)<12+TD_CR[o.k].size*0.5){ q.hit.add(o.id); const r=tdHurt(o,q.dmg,'blast'); if(r>=0){ tdPay(r); q.n--; } } } }
  T.traps=T.traps.filter(q=>q.n>0&&q.life>0); TD.cur=null;
  for(const f of T.fx) f.t-=dt; T.fx=T.fx.filter(f=>f.t>0);
  for(const q of T.pt){ q.t-=dt; q.x+=q.vx*dt; q.y+=q.vy*dt; q.vy+=90*dt; q.vx*=0.96; } T.pt=T.pt.filter(q=>q.t>0);
  if(T.shake>0) T.shake=Math.max(0,T.shake-dt*20); if(T.hurt>0) T.hurt-=dt; if(T.banner) T.banner.t-=dt;
  for(const b of T.bugs){ b.p+=dt; b.x+=Math.cos(b.p*0.7)*12*dt; b.y+=Math.sin(b.p*1.1)*9*dt; }
  T.cr=T.cr.filter(o=>!o.dead); T.pr=T.pr.filter(p=>!p.dead);
  // round over?
  if(T.lives<=0&&!T.over){ T.lives=0; T.over=true; T.running=false; tdEnd(false); return; }
  if(T.running&&!T.cr.length&&T.spawning.every(g=>g.n<=0)){ T.running=false; T.run=[];
    let bonus=120+T.round; for(const t of T.towers) if(t.s.income){ bonus+=t.s.income; T.fx.push({k:'cash',x:t.x,y:t.y-20,t:1.2,n:t.s.income}); t.kick=0.4; }
    T.cash+=bonus; T.msg={s:`Round ${T.round} cleared! +$${bonus}`,t:2}; sfx('power');
    const key='td_best_'+T.map.id+'_'+T.diffIdx; if(T.round>store.get(key,0)) store.set(key,T.round);
    if(T.round===40&&!T.won){ T.won=true; store.set('td_medal_'+T.map.id+'_'+T.diffIdx,1); tdEnd(true); return; }
    if(T.auto) setTimeout(()=>{ if(TD===T&&!T.running&&!T.over&&!T.paused) tdSpawnRound(); },700); }
}
function tdStomp(t,x,y){ const s=t.s; tdBlast({dmg:s.dmg+t.aDmg,splash:s.splash,pierce:s.pierce+t.aPierce,stun:s.stun,src:t},x,y);
  if(s.quake) for(const o of TD.cr) if(tdUp(o)&&Math.hypot(o.x-t.x,o.y-t.y)<=s.range) tdPay(tdHurt(o,s.quake,'blast'));
  TD.shake=Math.max(TD.shake,s.quake?8:4); tdBurst(x,y,'#b08a5a',10,90); TD.fx.push({k:'word',x,y:y-22,s:'STOMP!',t:0.6,small:true}); sfx('boom'); }
function tdShoot(t,a,dist,tgt){ const s=t.s, v=s.pspd||400;
  const p={id:TD.nid++,k:s.proj,x:t.x+Math.cos(a)*10,y:t.y+Math.sin(a)*10-6,vx:Math.cos(a)*v,vy:Math.sin(a)*v,v,left:dist,dmg:s.dmg+t.aDmg,pierce:s.pierce+t.aPierce,kind:s.kind,splash:s.splash,slow:s.slow,stun:s.stun,noImm:t.aNoImm,hit:new Set(),src:t};
  if(s.proj==='ball'){ p.tgt=tgt; p.bounce=s.bounce; p.left=9999; } TD.pr.push(p); }
function tdNextBall(p){ let best=null, bd=90; for(const o of TD.cr){ if(!tdUp(o)||p.hit.has(o.id)) continue; if(o.camo&&!p.src.s.camo) continue; const d=Math.hypot(o.x-p.x,o.y-p.y); if(d<bd){ bd=d; best=o; } } return best; }
function tdBlast(p,x,y){ let n=p.pierce||40; TD.fx.push({k:'boom',x,y,r:p.splash||30,t:0.3});
  for(const o of TD.cr){ if(n<=0) break; if(!tdUp(o)||Math.hypot(o.x-x,o.y-y)>(p.splash||30)+TD_CR[o.k].size*0.5) continue;
    const r=tdHurt(o,p.dmg*(TD_CR[o.k].boss&&p.src&&p.src.s.bossMul?p.src.s.bossMul:1),'blast'); if(r>=0){ tdPay(r); n--; if(p.stun&&!o.dead&&!TD_CR[o.k].boss) o.stunT=p.stun; } } }

// ---------------------------------------------------------------- drawing
function tdDraw(){ const T=TD, c=T.cv, x=c.getContext('2d'), sc=T.sc*T.dpr;
  tdPumpSprites(6);
  const sh=T.shake, ox=sh?(Math.random()-0.5)*sh:0, oy=sh?(Math.random()-0.5)*sh:0;
  x.setTransform(sc,0,0,sc,ox*sc,oy*sc);
  const M=T.map;
  // lawn with mowing stripes and tufts
  x.fillStyle=M.grass; x.fillRect(-10,-10,TD_W+20,TD_H+20); x.fillStyle=M.grass2; for(let i=0;i<TD_W;i+=40) x.fillRect(i,-10,20,TD_H+20);
  if(!T.tufts){ T.tufts=[]; for(let i=0;i<70;i++) T.tufts.push([Math.random()*TD_W,Math.random()*TD_H,Math.random()<0.15]); }
  for(const [tx,ty,fl] of T.tufts){ if(fl){ x.fillStyle=['#fff','#ffd34d','#ff9ad0'][Math.floor(tx)%3]; x.beginPath(); x.arc(tx,ty,1.8,0,7); x.fill(); } else { x.strokeStyle='rgba(40,90,30,.35)'; x.lineWidth=1; x.beginPath(); x.moveTo(tx,ty); x.lineTo(tx-1.5,ty-4); x.moveTo(tx,ty); x.lineTo(tx+1.5,ty-4); x.stroke(); } }
  if(M.pond){ const [px,py,pr]=M.pond; x.fillStyle='#3d8fc9'; x.beginPath(); x.ellipse(px,py,pr+3,pr*0.8+3,0,0,7); x.fill(); x.fillStyle='#4aa3df'; x.beginPath(); x.ellipse(px,py,pr,pr*0.8,0,0,7); x.fill();
    for(let i=0;i<2;i++){ const ph=(T.t*0.5+i*0.5)%1; x.strokeStyle=`rgba(255,255,255,${0.5*(1-ph)})`; x.lineWidth=1; x.beginPath(); x.ellipse(px+12,py+8,4+ph*14,(4+ph*14)*0.6,0,0,7); x.stroke(); }
    const dx=px-10+Math.sin(T.t*0.6)*14, dy=py-6+Math.cos(T.t*0.4)*5; x.fillStyle='#fff'; x.beginPath(); x.ellipse(dx,dy,6,4,0,0,7); x.fill(); x.beginPath(); x.arc(dx+5,dy-3,2.6,0,7); x.fill(); x.fillStyle='#ffb000'; x.fillRect(dx+7,dy-3.5,3,1.6); }
  // the path
  x.lineCap='round'; x.lineJoin='round';
  for(const pts of tdMapPaths(M)){ const stroke=(w,col)=>{ x.strokeStyle=col; x.lineWidth=w; x.beginPath(); pts.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b)); x.stroke(); };
    stroke(TD_PATHW+6,'#8a6a3a'); stroke(TD_PATHW,'#d9b77a'); x.setLineDash([2,10]); stroke(2,'#c49a5a'); x.setLineDash([]); }
  // the picnic at the end of the path: sandwiches vanish as lives go
  const mp=tdMapPaths(M)[0], e=mp[mp.length-1]; x.save(); x.translate(e[0],e[1]); x.fillStyle='#fff'; x.fillRect(-22,-16,44,32);
  x.fillStyle='#e5302a'; for(let i=0;i<4;i++) for(let j=0;j<3;j++) if((i+j)%2===0) x.fillRect(-22+i*11,-16+j*11,11,11);
  const left=Math.ceil(4*Math.max(0,T.lives)/T.D.lives); x.font='11px sans-serif'; x.textAlign='center'; x.textBaseline='middle';
  for(let i=0;i<4;i++) x.fillText(i<left?'🥪':'',-12+(i%2)*24,-6+Math.floor(i/2)*13); if(!left) x.fillText('💔',0,0); x.restore();
  // trees, swaying
  for(const [tx,ty] of M.trees){ const sw=Math.sin(T.t*1.3+tx)*1.2; x.fillStyle='rgba(0,0,0,.18)'; x.beginPath(); x.ellipse(tx+4,ty+7,16,10,0,0,7); x.fill(); x.fillStyle='#6a4a2a'; x.fillRect(tx-2,ty,4,7);
    x.fillStyle='#3f8a3a'; x.beginPath(); x.arc(tx+sw,ty-2,14,0,7); x.fill(); x.fillStyle='#55a84b'; x.beginPath(); x.arc(tx-4+sw*1.3,ty-6,8,0,7); x.fill(); x.fillStyle='#6cc25e'; x.beginPath(); x.arc(tx-6+sw*1.4,ty-8,3,0,7); x.fill(); }
  // traps (freshly dug holes pop up out of the ground)
  for(const q of T.traps){ const k=Math.min(1,q.age*4); x.fillStyle='#5a3a1a'; x.beginPath(); x.ellipse(q.x,q.y,11*k,7*k,0,0,7); x.fill(); x.fillStyle='#2a1a0a'; x.beginPath(); x.ellipse(q.x,q.y,7*k,4*k,0,0,7); x.fill(); }
  // range circles
  const showR=(t,xx,yy,ok)=>{ const r=Math.min(t.s?t.s.range:TD_T[t.type].range,600); x.fillStyle=ok?'rgba(255,255,255,.16)':'rgba(255,60,60,.22)'; x.strokeStyle=ok?'rgba(255,255,255,.6)':'rgba(255,60,60,.7)'; x.lineWidth=1.5; x.beginPath(); x.arc(xx,yy,r,0,7); x.fill(); x.stroke(); };
  if(T.sel) showR(T.sel,T.sel.x,T.sel.y,true);
  if(T.place&&T.ghost) showR({type:T.place},T.ghost[0],T.ghost[1],T.ghost[2]);
  // critters, then pups, then dogs (dogs further down the screen drawn on top)
  for(const o of T.cr) tdDrawCritter(x,o);
  for(const u of T.run){ if(u.tornado){ x.save(); x.translate(u.x,u.y); for(let i=0;i<5;i++){ x.strokeStyle=`rgba(220,230,240,${0.8-i*0.12})`; x.lineWidth=3; x.beginPath(); x.ellipse(Math.sin(u.walk*9+i)*3,-i*7,8+i*4,3+i*1.4,0,u.walk*12+i,u.walk*12+i+4.5); x.stroke(); } x.restore(); continue; }
    x.fillStyle='rgba(0,0,0,.2)'; x.beginPath(); x.ellipse(u.x,u.y+4,u.big?13:8,u.big?6:4,0,0,7); x.fill();
    const sz=u.big?44:28, hop=Math.abs(Math.sin(u.walk*14))*3; const sp=tdSprite(u.spr,tdDir(u.a),Math.floor(u.walk*9)%2?3:0);
    if(sp) x.drawImage(sp,u.x-sz/2,u.y-sz*0.72-hop,sz,sz); }
  const dogs=T.towers.slice().sort((a,b)=>a.y-b.y);
  for(const t of dogs) tdDrawDog(x,t.type,t.x,t.y,t);
  if(T.place&&T.ghost){ x.globalAlpha=0.65; tdDrawDog(x,T.place,T.ghost[0],T.ghost[1],null); x.globalAlpha=1; }
  // projectiles
  for(const p of T.pr){ x.save(); x.translate(p.x,p.y);
    if(p.k!=='meteor'&&p.k!=='laser'){ x.fillStyle='rgba(0,0,0,.15)'; x.beginPath(); x.ellipse(2,8,4,2,0,0,7); x.fill(); }
    if(p.k==='bone'||p.k==='gold'){ x.rotate(p.rot); x.fillStyle=p.k==='gold'?'#ffd34d':'#fffbea'; x.strokeStyle='#8a7a5a'; x.lineWidth=1; x.fillRect(-6,-1.6,12,3.2); x.strokeRect(-6,-1.6,12,3.2); for(const sx of [-6,6]) for(const sy of [-2,2]){ x.beginPath(); x.arc(sx,sy,2.2,0,7); x.fill(); } }
    else if(p.k==='ball'){ const hb=Math.abs(Math.sin(p.t*10))*4; x.translate(0,-hb); x.fillStyle='#d7f04a'; x.beginPath(); x.arc(0,0,4.5,0,7); x.fill(); x.strokeStyle='#fff'; x.lineWidth=1; x.beginPath(); x.arc(-2,0,4,-1,1); x.stroke(); }
    else if(p.k==='squeak'){ x.rotate(p.rot*0.5); x.fillStyle='#ff6bb5'; x.beginPath(); x.arc(0,0,9,0,7); x.fill(); x.fillStyle='#ffd34d'; x.beginPath(); x.arc(3,-3,3,0,7); x.fill(); }
    else if(p.k==='pom'){ x.fillStyle=p.splash?'#ff9af0':'#ffd6ef'; for(let i=0;i<5;i++){ x.beginPath(); x.arc(Math.cos(i*1.26+p.rot)*2.4,Math.sin(i*1.26+p.rot)*2.4,2.6,0,7); x.fill(); } }
    else if(p.k==='rocket'){ x.rotate(Math.atan2(p.vy,p.vx)); x.fillStyle='#e5443f'; x.fillRect(-7,-2.5,12,5); x.fillStyle='#fff'; x.beginPath(); x.moveTo(5,-2.5); x.lineTo(9,0); x.lineTo(5,2.5); x.fill(); x.fillStyle='#ffd34d'; x.beginPath(); x.moveTo(-7,-2); x.lineTo(-13-Math.random()*4,0); x.lineTo(-7,2); x.fill(); }
    else if(p.k==='meteor'){ x.fillStyle='#7a5a3a'; x.beginPath(); x.arc(0,0,10,0,7); x.fill(); x.fillStyle='rgba(255,140,40,.7)'; x.beginPath(); x.moveTo(-8,-6); x.lineTo(0,-34); x.lineTo(8,-6); x.fill();
      x.restore(); x.save(); x.strokeStyle='rgba(255,60,60,.6)'; x.lineWidth=2; x.beginPath(); x.arc(p.tx,p.ty,60*(1-(p.ty-p.y)/200),0,7); x.stroke(); }
    x.restore(); }
  // particles
  for(const q of T.pt){ x.globalAlpha=Math.min(1,q.t/q.life*1.5); x.fillStyle=q.col; x.beginPath(); x.arc(q.x,q.y,q.s,0,7); x.fill(); } x.globalAlpha=1;
  // effects
  for(const f of T.fx){
    if(f.k==='pop'){ const r=(f.big?34:12)*(1-f.t/0.28)+4; x.strokeStyle=f.col; x.lineWidth=2; for(let i=0;i<6;i++){ const a=i*1.05; x.beginPath(); x.moveTo(f.x+Math.cos(a)*r*0.5,f.y+Math.sin(a)*r*0.5); x.lineTo(f.x+Math.cos(a)*r,f.y+Math.sin(a)*r); x.stroke(); } }
    else if(f.k==='beam'){ x.strokeStyle='rgba(120,240,255,'+(f.t/0.14)+')'; x.lineWidth=f.w+2*f.t/0.14; x.beginPath(); x.moveTo(f.x,f.y); x.lineTo(f.tx,f.ty); x.stroke(); x.strokeStyle='#fff'; x.lineWidth=1; x.stroke(); x.fillStyle='rgba(180,250,255,.8)'; x.beginPath(); x.arc(f.tx,f.ty,5*f.t/0.14,0,7); x.fill(); }
    else if(f.k==='boom'){ const k=1-f.t/0.3; x.fillStyle='rgba(255,170,40,'+(0.6*(1-k))+')'; x.beginPath(); x.arc(f.x,f.y,f.r*(0.6+k*0.6),0,7); x.fill(); x.strokeStyle='rgba(255,255,255,'+(0.8*(1-k))+')'; x.lineWidth=2; x.stroke(); }
    else if(f.k==='ring'){ x.strokeStyle=f.col; x.globalAlpha=Math.min(1,f.t*2); x.lineWidth=3; x.beginPath(); x.arc(f.x,f.y,f.r*(1-f.t),0,7); x.stroke(); x.globalAlpha=1; }
    else if(f.k==='bark'){ const k=1-f.t/0.35; for(let i=0;i<3;i++){ const rr=f.r*Math.min(1,k*1.3-i*0.15); if(rr<=0) continue; x.strokeStyle=`rgba(255,240,200,${0.7*(1-k)})`; x.lineWidth=3-i; x.beginPath(); x.arc(f.x,f.y-4,rr,0,7); x.stroke(); } }
    else if(f.k==='clink'){ x.fillStyle='#fff'; x.font='bold 10px sans-serif'; x.textAlign='center'; x.fillText('CLINK',f.x,f.y-12-(0.35-f.t)*30); }
    else if(f.k==='word'){ const up=(1-f.t)*18; x.font=`${f.small?11:15}px ${FONT}`; x.textAlign='center'; x.lineWidth=3; x.strokeStyle='#14161c'; x.globalAlpha=Math.min(1,f.t*2); x.strokeText(f.s,f.x,f.y-up); x.fillStyle=f.col||'#fff'; x.fillText(f.s,f.x,f.y-up); x.globalAlpha=1; }
    else if(f.k==='cash'){ x.fillStyle='#ffd34d'; x.strokeStyle='#14161c'; x.lineWidth=3; x.font='bold 13px sans-serif'; x.textAlign='center'; x.strokeText('+$'+f.n,f.x,f.y-(1.2-f.t)*20); x.fillText('+$'+f.n,f.x,f.y-(1.2-f.t)*20); }
    else if(f.k==='spark'){ for(let i=0;i<8;i++){ const a=i/8*Math.PI*2+f.t*3, rr=10+(0.7-f.t)*40; x.fillStyle=['#ffd34d','#fff','#7dd3fc'][i%3]; x.font='10px sans-serif'; x.textAlign='center'; x.globalAlpha=Math.min(1,f.t*2); x.fillText('✦',f.x+Math.cos(a)*rr,f.y-10+Math.sin(a)*rr); } x.globalAlpha=1; }
    else if(f.k==='dust'){ const k=1-f.t/0.4; x.strokeStyle=`rgba(200,170,120,${0.7*(1-k)})`; x.lineWidth=3; x.beginPath(); x.ellipse(f.x,f.y+8,10+k*16,4+k*6,0,0,7); x.stroke(); }
    else if(f.k==='hole'){ x.fillStyle='rgba('+(f.col||'40,0,80')+','+(f.t/1.2*0.5)+')'; x.fillRect(-10,-10,TD_W+20,TD_H+20); } }
  // butterflies
  for(const b of T.bugs){ const fl=Math.abs(Math.sin(T.t*14+b.p))*3+1; x.fillStyle='#ffd0f0'; x.beginPath(); x.ellipse(b.x-fl/2,b.y,fl,2.4,0,0,7); x.ellipse(b.x+fl/2,b.y,fl,2.4,0,0,7); x.fill(); }
  x.setTransform(sc,0,0,sc,0,0);
  if(T.feast>0){ x.strokeStyle=`rgba(255,160,60,${0.4+Math.sin(T.t*10)*0.2})`; x.lineWidth=6; x.strokeRect(3,3,TD_W-6,TD_H-6); }
  if(T.hurt>0){ const g=x.createRadialGradient(TD_W/2,TD_H/2,TD_H*0.35,TD_W/2,TD_H/2,TD_H*0.7); g.addColorStop(0,'rgba(255,0,0,0)'); g.addColorStop(1,`rgba(255,40,40,${T.hurt*0.7})`); x.fillStyle=g; x.fillRect(0,0,TD_W,TD_H); }
  if(T.banner&&T.banner.t>0){ const b=T.banner, k=Math.min(1,(1.6-b.t)*6), a=Math.min(1,b.t*2); x.save(); x.globalAlpha=a; x.translate(TD_W/2,TD_H*0.42); x.scale(0.6+0.4*k,0.6+0.4*k);
    x.font=`34px ${FONT}`; x.textAlign='center'; x.lineWidth=7; x.strokeStyle='#14161c'; x.strokeText(b.s,0,0); x.fillStyle='#fff'; x.fillText(b.s,0,0);
    if(b.sub){ x.font=`16px ${FONT}`; x.lineWidth=5; x.strokeText(b.sub,0,26); x.fillStyle='#ffd34d'; x.fillText(b.sub,0,26); } x.restore(); }
  if(T.msg&&T.msg.t>0){ x.font=`20px ${FONT}`; x.textAlign='center'; x.lineWidth=5; x.strokeStyle='#14161c'; x.strokeText(T.msg.s,TD_W/2,TD_H/2+40); x.fillStyle='#ffd34d'; x.fillText(T.msg.s,TD_W/2,TD_H/2+40); }
}
function tdDrawCritter(x,o){ const c=TD_CR[o.k], s=c.size, w=o.walk||0;
  if(o.under){ // a molehill on the move
    x.save(); x.translate(o.x,o.y); x.fillStyle='#7a5a3a'; x.beginPath(); x.ellipse(0,2,s*0.9,s*0.5+Math.abs(Math.sin(w*2))*1.5,0,Math.PI,0); x.fill();
    x.fillStyle='#5a4028'; for(let i=0;i<3;i++){ x.beginPath(); x.arc(-s*0.5+i*s*0.5,1-Math.abs(Math.sin(w*3+i))*2,1.6,0,7); x.fill(); } x.restore(); return; }
  x.save(); x.translate(o.x,o.y+(c.boss?0:-Math.abs(Math.sin(w))*1.5));
  x.fillStyle='rgba(0,0,0,.2)'; x.beginPath(); x.ellipse(2,4+(c.boss?0:Math.abs(Math.sin(w))*1.5),s,s*0.6,0,0,7); x.fill();
  x.rotate(o.a||0);
  if(c.boss){ // a goose from above, wings flapping
    const fl=Math.sin(TD.t*6+o.wob);
    x.fillStyle='#e8e8e0'; x.strokeStyle='#14161c'; x.lineWidth=1.5;
    for(const sd of [-1,1]){ x.save(); x.rotate(sd*(0.25+fl*0.25)); x.beginPath(); x.ellipse(-s*0.15,sd*s*0.55,s*0.75,s*0.26,0,0,7); x.fill(); x.stroke(); x.restore(); }
    x.fillStyle=c.col; x.beginPath(); x.ellipse(0,0,s,s*0.62,0,0,7); x.fill(); x.stroke();
    const nk=Math.sin(TD.t*3+o.wob)*0.15; x.save(); x.rotate(nk); x.fillStyle=c.col; x.beginPath(); x.ellipse(s*0.75,0,s*0.35,s*0.16,0,0,7); x.fill(); x.beginPath(); x.arc(s*1.05,0,s*0.3,0,7); x.fill(); x.stroke();
    x.fillStyle=c.ear; x.beginPath(); x.moveTo(s*1.28,-s*0.12); x.lineTo(s*1.68,0); x.lineTo(s*1.28,s*0.12); x.fill();
    x.fillStyle='#14161c'; x.beginPath(); x.arc(s*1.1,-s*0.14,1.8,0,7); x.arc(s*1.1,s*0.14,1.8,0,7); x.fill(); x.restore();
    if(o.flash>0){ x.fillStyle='rgba(255,255,255,.6)'; x.beginPath(); x.ellipse(0,0,s,s*0.62,0,0,7); x.fill(); }
    x.rotate(-(o.a||0)); const bw=s*1.8; x.fillStyle='#14161c'; x.fillRect(-bw/2,-s-8,bw,5); x.fillStyle=o.hp/o.mhp>0.35?(o.fort?'#c08040':'#4ade80'):'#ff6b6b'; x.fillRect(-bw/2+1,-s-7,(bw-2)*Math.max(0,o.hp)/o.mhp,3); x.restore(); return; }
  // four little legs, scurrying
  x.fillStyle='#3a2a20'; for(let i=0;i<4;i++){ const fx=(i<2?0.45:-0.45)*s, sd=i%2?1:-1, sw=Math.sin(w+(i===0||i===3?0:Math.PI))*s*0.3; x.beginPath(); x.ellipse(fx+sw,sd*s*0.62,s*0.2,s*0.12,0,0,7); x.fill(); }
  if(c.tail){ const tw=Math.sin(TD.t*10+o.wob)*2; x.fillStyle=c.col; x.beginPath(); x.ellipse(-s*1.2,tw,s*0.7,s*0.35,0,0,7); x.fill();
    if(o.k==='f'){ x.fillStyle='#fff'; x.beginPath(); x.arc(-s*1.7,tw,s*0.22,0,7); x.fill(); }
    if(c.tail==='ring'){ x.fillStyle='#2a2a30'; for(const q of [-1.0,-1.35,-1.7]) x.fillRect(s*q,tw-s*0.3,s*0.12,s*0.6); } }
  x.fillStyle=c.col; x.beginPath(); x.ellipse(0,0,s,s*0.7,0,0,7); x.fill(); x.strokeStyle='rgba(20,22,28,.7)'; x.lineWidth=1; x.stroke();
  if(c.stripe){ x.fillStyle='#fff'; x.fillRect(-s*0.2,-1.5,s*1.3,3); }
  if(c.spiky){ x.fillStyle='#4a3420'; for(let i=0;i<9;i++){ const a=Math.PI*0.5+i/8*Math.PI; x.beginPath(); x.moveTo(Math.cos(a)*s*0.9,Math.sin(a)*s*0.6); x.lineTo(Math.cos(a)*s*1.45,Math.sin(a)*s*1.0); x.lineTo(Math.cos(a+0.2)*s*0.9,Math.sin(a+0.2)*s*0.6); x.fill(); } }
  // head, ears twitching
  x.fillStyle=c.col; x.beginPath(); x.arc(s*0.8,0,s*0.5,0,7); x.fill(); x.stroke();
  const tw=Math.sin(TD.t*7+o.wob*3)>0.85?0.25:0;
  x.fillStyle=c.ear; if(c.ears==='long'){ x.beginPath(); x.ellipse(s*0.5,-s*0.55,s*0.6,s*0.18,-0.5-tw,0,7); x.ellipse(s*0.5,s*0.55,s*0.6,s*0.18,0.5+tw,0,7); x.fill(); }
  else { x.beginPath(); x.arc(s*0.65,-s*(0.45+tw*0.3),s*0.22,0,7); x.arc(s*0.65,s*0.45,s*0.22,0,7); x.fill(); }
  if(c.mask){ x.fillStyle='#22222a'; x.fillRect(s*0.75,-s*0.35,s*0.25,s*0.7); }
  x.fillStyle='#14161c'; x.beginPath(); x.arc(s*0.95,-s*0.18,1.4,0,7); x.arc(s*0.95,s*0.18,1.4,0,7); x.arc(s*1.28,0,1.3,0,7); x.fill();
  if(c.burrow){ x.fillStyle='#ffb6c8'; for(const sd of [-1,1]){ x.beginPath(); x.ellipse(s*0.2,sd*s*0.75,s*0.3,s*0.16,0,0,7); x.fill(); } x.beginPath(); x.arc(s*1.3,0,s*0.18,0,7); x.fill(); }
  if(o.fort){ x.fillStyle='#8a5a2a'; x.beginPath(); x.arc(s*0.75,0,s*0.55,Math.PI*0.55,Math.PI*1.45); x.fill(); x.strokeStyle='#5a3a1a'; x.lineWidth=1; x.stroke(); x.fillStyle='#c08040'; x.fillRect(s*0.3,-1,s*0.25,2); }
  if(o.regrow){ x.fillStyle='#ff6bb5'; x.beginPath(); x.arc(-s*0.3,0,s*0.22,0,7); x.fill(); }
  if(o.camo){ x.fillStyle='rgba(60,140,50,.85)'; for(let i=0;i<5;i++){ x.beginPath(); x.ellipse(-s*0.6+i*s*0.35,(i%2?-1:1)*s*0.3,s*0.32,s*0.16,i,0,7); x.fill(); } }
  if(o.flash>0){ x.fillStyle='rgba(255,255,255,.75)'; x.beginPath(); x.ellipse(0,0,s,s*0.7,0,0,7); x.arc(s*0.8,0,s*0.5,0,7); x.fill(); }
  x.rotate(-(o.a||0));
  if(o.stunT>0){ x.font='10px sans-serif'; x.textAlign='center'; x.fillText(o.stunT>0.6?'💦':'💫',0,-s-4); }
  else if(o.slowT>0){ x.fillStyle='rgba(120,180,255,.5)'; x.beginPath(); x.arc(0,s*0.2,s*0.9,0,7); x.fill(); }
  x.restore(); }
function tdDrawDog(x,type,px,py,t){ const B=TD_T[type], r=B.r, id=tdSprId(type);
  // landing bounce when placed / after a leap
  const bn=t?Math.min(1,(t.born??0.5)/0.35):1, drop=t&&bn<1?-(1-bn)*(1-bn)*60+Math.sin(bn*Math.PI)*-4:0;
  let jx=px, jy=py, air=0;
  if(t&&t.jump){ const J=t.jump, k=Math.min(1,J.t/J.dur); jx=J.fx+(J.tx-J.fx)*k; jy=J.fy+(J.ty-J.fy)*k; air=Math.sin(k*Math.PI)*(J.ph==='out'?42:30); }
  // base mat stays home; the dog itself can leap off it
  x.save(); x.translate(px,py);
  const tier=t?Math.max(...t.up):0, rim=tier>=4?`hsl(${(TD.t*120)%360},90%,60%)`:['#c9b48a','#c9b48a','#d9dde3','#ffd34d'][tier];
  x.fillStyle='rgba(0,0,0,.22)'; x.beginPath(); x.ellipse(2,r*0.55,r*1.1,r*0.5,0,0,7); x.fill();
  x.fillStyle=t&&TD.sel===t?'#ffe680':'#f4ead8'; x.strokeStyle=rim; x.lineWidth=tier>=3?3:2; x.beginPath(); x.ellipse(0,r*0.45,r,r*0.45,0,0,7); x.fill(); x.stroke();
  x.restore();
  x.save(); x.translate(jx,jy);
  if(air){ x.fillStyle='rgba(0,0,0,.18)'; x.beginPath(); x.ellipse(0,r*0.5,r*(1-air/90),r*0.4*(1-air/90),0,0,7); x.fill(); }
  x.translate(0,drop-air);
  const kick=t&&t.kick>0?Math.min(1,t.kick/0.18):0;
  const ang=t?(t.ang??Math.PI/2):Math.PI/2, dir=t&&t.spin>0?Math.floor(TD.t*60)%TD_DIRS:tdDir(ang); if(t&&t.spin>0) t.spin-=0.016;
  const pose=t&&(t.jump||kick>0.3)?2:(t&&Math.floor(TD.t*2.5+(t.x*0.07))%2)?1:0;
  const sz=r*3.3, breathe=1+Math.sin(TD.t*3+(t?t.x:0))*0.02;
  const sx=(1+kick*0.1)*breathe, sy=(1-kick*0.12)/breathe;
  const sp=tdSprite(id,dir,pose)||tdSprite(id,dir,0);
  x.scale(sx,sy);
  if(sp) x.drawImage(sp,-sz/2,-sz*0.78,sz,sz);
  else { const pc=portraitCache[id]; if(pc){ const h=r*3.1, w=h*0.8; x.drawImage(pc,-w/2,-h*0.78,w,h); } else { requestPortrait(id); x.font=`${r*1.6}px sans-serif`; x.textAlign='center'; x.textBaseline='middle'; x.fillText('🐶',0,-r*0.3); } }
  x.restore();
  if(t){ if(t.glow>0){ x.fillStyle=`rgba(255,230,120,${t.glow})`; x.beginPath(); x.arc(px,py-r*0.4,r*1.5,0,7); x.fill(); }
    x.save(); x.translate(px,py+r*0.98); for(let p=0;p<3;p++) for(let i=0;i<4;i++){ if(i<t.up[p]){ x.fillStyle=['#ff8a1f','#4ade80','#7dd3fc'][p]; x.fillRect(-11+i*6,p*3-1,5,2.4); } } x.restore();
    if(t.stun>0){ x.font='14px sans-serif'; x.textAlign='center'; x.fillText('💫',px+Math.sin(TD.t*8)*4,py-r*2.6); }
    if(t.s.aura||t.s.growl){ x.strokeStyle=t.s.growl&&!t.s.aura?'rgba(255,120,120,.35)':'rgba(255,211,77,.35)'; x.lineWidth=1; x.setLineDash([3,4]); x.beginPath(); x.arc(px,py,t.s.range,0,7); x.stroke(); x.setLineDash([]); } } }
// ---------------------------------------------------------------- screens
const TD_CSS=`#td{position:fixed;inset:0;z-index:40;background:#1d3a1a;display:flex;flex-direction:column;align-items:center;font-family:var(--display);color:#fff;user-select:none;-webkit-user-select:none;touch-action:none}
#td[hidden],#tdBar[hidden],#tdUp[hidden],#tdStart[hidden]{display:none}
#tdTop{width:100%;max-width:560px;display:flex;gap:6px;align-items:center;justify-content:space-between;padding:6px 10px;box-sizing:border-box;font-size:17px;text-shadow:0 2px 0 #14161c}
#tdTop .btn{font-size:14px;padding:4px 10px 6px}
#tdStage{flex:1;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;position:relative}
#tdCv{border:3px solid #14161c;border-radius:10px;touch-action:none;display:block}
#tdBar{width:100%;max-width:560px;box-sizing:border-box;padding:6px 8px calc(8px + env(safe-area-inset-bottom));display:flex;gap:6px;align-items:stretch}
.tdShop{flex:1;display:grid;grid-template-columns:repeat(6,1fr);gap:4px}
.tdT{position:relative;background:linear-gradient(#3f6fb0,#28487a);border:2px solid #14161c;border-radius:10px;color:#fff;font-family:var(--display);padding:2px 1px 3px;cursor:pointer;display:flex;flex-direction:column;align-items:center;font-size:10.5px;line-height:1.05;min-width:0}
.tdT canvas{width:40px;height:45px}.tdT.on{outline:3px solid #ffd34d}.tdT.poor{filter:grayscale(.8) brightness(.7)}
.tdT .ex{position:absolute;top:-6px;right:-4px;background:#e5302a;border:2px solid #14161c;border-radius:6px;font-size:9px;padding:0 3px}
#tdAb{width:100%;max-width:560px;display:flex;gap:5px;padding:0 8px;box-sizing:border-box;justify-content:center;min-height:0}
#tdAb button{flex:1 1 0;min-width:0;max-width:96px;font-family:var(--display);font-size:11px;line-height:1.1;overflow-wrap:anywhere;color:#fff;background:linear-gradient(#ff9a3a,#e5602a);border:2px solid #14161c;border-radius:10px;padding:3px 3px;cursor:pointer;position:relative;overflow:hidden}
#tdAb button.cool{background:#445;opacity:.75}
#tdAb button .cd{position:absolute;left:0;bottom:0;height:3px;background:#ffd34d}
#tdGo{min-width:58px;font-size:26px;padding:0 8px;border-radius:12px}
#tdUp{width:100%;max-width:560px;box-sizing:border-box;padding:6px 8px calc(8px + env(safe-area-inset-bottom));background:rgba(0,0,0,.35)}
#tdUp .head{display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:16px;margin-bottom:5px}
#tdUp .paths{display:grid;grid-template-columns:repeat(3,1fr);gap:5px}
.tdP{background:#28487a;border:2px solid #14161c;border-radius:10px;padding:5px;font-family:system-ui,sans-serif;font-size:11px;color:#fff;text-align:left;cursor:pointer;min-height:86px}
.tdP b{font-family:var(--display);font-size:14px;font-weight:400;display:block}.tdP .pips{letter-spacing:2px;font-size:10px}.tdP .cost{font-family:var(--display);font-size:15px;color:#ffd34d}
.tdP.no{opacity:.45;cursor:default}.tdP.poor .cost{color:#ff8a85}
#tdUp .btn{font-size:13px;padding:3px 9px 5px}
#tdStart{position:absolute;inset:0;overflow:auto;background:rgba(10,20,10,.88);display:flex;flex-direction:column;align-items:center;gap:10px;padding:18px 14px;box-sizing:border-box}
#tdStart>*{flex-shrink:0}
#tdStart h1{margin:0;font-size:32px;color:#ffd34d;text-shadow:0 3px 0 #14161c;text-align:center;line-height:1}
#tdStart p{margin:0;font-family:system-ui,sans-serif;font-size:13px;max-width:420px;text-align:center;opacity:.9}
.tdMaps{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;width:100%;max-width:420px}
.tdMap{border:3px solid #14161c;border-radius:12px;background:#4f8f3a;color:#fff;font-family:var(--display);font-size:16px;padding:8px;cursor:pointer;text-align:left}
.tdMap.on{outline:4px solid #ffd34d}.tdMap small{display:block;font-family:system-ui,sans-serif;font-size:11px;opacity:.85}
.tdDogs{display:grid;grid-template-columns:1fr 1fr;gap:6px;width:100%;max-width:420px;font-family:system-ui,sans-serif;font-size:11px}
.tdDogs div{background:rgba(255,255,255,.08);border-radius:8px;padding:5px}.tdDogs b{font-family:var(--display);font-weight:400;font-size:14px}`;
function tdInit(){ if($('#td')) return;
  const st=document.createElement('style'); st.textContent=TD_CSS; document.head.appendChild(st);
  const d=document.createElement('div'); d.id='td'; d.hidden=true;
  d.innerHTML=`<div id="tdTop"><button class="btn blue" id="tdMenu">◀ MENU</button><span id="tdLives">❤️ 100</span><span id="tdCash">💰 650</span><span id="tdRound">Round 0/40</span></div>
   <div id="tdStage"><canvas id="tdCv"></canvas><div id="tdStart" hidden></div></div>
   <div id="tdAb"></div>
   <div id="tdBar"><div class="tdShop" id="tdShop"></div><button class="btn" id="tdGo">▶</button></div>
   <div id="tdUp" hidden></div>`;
  document.body.appendChild(d);
  $('#tdMenu').onclick=()=>{ if(TD&&TD.round>0&&!TD.over&&!confirm('Leave this game? Your park defence will be lost.')) return; tdClose(); };
  $('#tdGo').onclick=()=>{ if(!TD||TD.over) return; initAudio();
    if(!TD.running){ tdSpawnRound(); TD.sel=null; tdUI(); return; }
    TD.speed=TD.speed===1?2:TD.speed===2?3:1; tdUI(); };
  const cv=$('#tdCv');
  const pos=e=>{ const r=cv.getBoundingClientRect(); return [(e.clientX-r.left)/r.width*TD_W,(e.clientY-r.top)/r.height*TD_H]; };
  cv.addEventListener('pointermove',e=>{ if(!TD||!TD.place) return; const [x,y]=pos(e); TD.ghost=[x,y,tdCanPlace(TD.place,x,y)]; });
  cv.addEventListener('pointerdown',e=>{ if(!TD) return; const [x,y]=pos(e);
    if(TD.place){ TD.ghost=[x,y,tdCanPlace(TD.place,x,y)]; TD.down=true; return; }
    const t=TD.towers.find(t=>Math.hypot(t.x-x,t.y-y+6)<t.r+8); TD.sel=t||null; tdUI(); });
  cv.addEventListener('pointerup',e=>{ if(!TD||!TD.place) return; const [x,y]=pos(e); const ok=tdCanPlace(TD.place,x,y); TD.ghost=[x,y,ok];
    // the dog follows your finger while it's down and is placed where you let go (if the spot is free)
    if(ok&&(e.pointerType==='mouse'||TD.down)) tdBuy(TD.place,x,y); TD.down=false; });
  window.addEventListener('keydown',e=>{ if(!TD||$('#td').hidden||!$('#tdStart').hidden) return; if(e.key===' '){ e.preventDefault(); $('#tdGo').click(); } if(e.key==='Escape'){ TD.place=null; TD.sel=null; tdUI(); } const ai=+e.key-1; if(ai>=0&&ai<9){ const k=tdAbils()[ai]; if(k) tdUseAb(k); } });
  window.addEventListener('resize',()=>{ if(TD&&!$('#td').hidden) tdFit(); });
}
function tdFit(){ const st=$('#tdStage'), cv=$('#tdCv'); const W0=st.clientWidth-8, H0=st.clientHeight-8; const sc=Math.max(0.4,Math.min(W0/TD_W,H0/TD_H));
  TD.sc=sc; TD.dpr=Math.min(2,window.devicePixelRatio||1); cv.style.width=TD_W*sc+'px'; cv.style.height=TD_H*sc+'px'; cv.width=Math.round(TD_W*sc*TD.dpr); cv.height=Math.round(TD_H*sc*TD.dpr); TD.cv=cv; }
function tdBuy(type,x,y){ const c=tdPrice(TD_T[type].cost); if(TD.cash<c) return;
  TD.cash-=c; const t={type,x,y,r:TD_T[type].r,up:[0,0,0],spent:c,cd:0,prio:'first',ang:Math.PI/2,born:0}; tdStats(t); TD.towers.push(t); sfx('deploy');
  setTimeout(()=>{ if(TD){ TD.fx.push({k:'dust',x,y,t:0.4}); tdBurst(x,y+6,'#c9a870',6,40); } },300);
  for(let d=0;d<TD_DIRS;d+=2) tdSprite(tdSprId(type),d,0);
  TD.place=null; TD.ghost=null; TD.sel=t; tdUI(); }
function tdUI(){ const T=TD; if(!T) return;
  $('#tdLives').textContent='❤️ '+Math.max(0,Math.ceil(T.lives)); $('#tdCash').textContent='💰 '+Math.floor(T.cash); $('#tdRound').textContent=`Round ${T.round}${T.round<=40?'/40':''}`;
  $('#tdGo').textContent=T.running?['','▶','⏩','⏭'][T.speed]:'▶ GO'; $('#tdGo').style.fontSize=T.running?'26px':'18px';
  const shop=$('#tdShop'); shop.innerHTML='';
  for(const k of TD_ORDER){ const B=TD_T[k], c=tdPrice(B.cost); const b=document.createElement('button'); b.type='button'; b.className='tdT'+(T.place===k?' on':'')+(T.cash<c?' poor':'');
    const cv=document.createElement('canvas'); cv.width=92; cv.height=104; const pc=portraitCache[tdSprId(k)]; if(pc){ cv.getContext('2d').drawImage(pc,0,0,92,115); b.dataset.pic=1; } else requestPortrait(tdSprId(k));
    b.appendChild(cv); b.insertAdjacentHTML('beforeend',`<span>${B.name.replace('Golden ','')}</span><span style="color:#ffd34d">$${c}</span>`+(k==='jackpoo'?'<span class="ex">ONLY HERE</span>':k==='corgi'||k==='greatdane'?'<span class="ex" style="background:#2f80ed">NEW</span>':''));
    b.onclick=()=>{ initAudio(); if(T.cash<c){ T.msg={s:'Not enough cash!',t:1}; return; } T.place=T.place===k?null:k; T.sel=null; T.ghost=null; tdUI();
      if(T.place){ T.msg={s:'Tap the grass to place '+B.name,t:1.4}; } };
    shop.appendChild(b); }
  const up=$('#tdUp'), bar=$('#tdBar');
  if(T.sel&&!T.over){ const t=T.sel, B=TD_T[t.type]; bar.hidden=true; up.hidden=false;
    const sell=Math.floor(t.spent*0.7);
    up.innerHTML=`<div class="head"><span>${B.name} <small style="opacity:.75">💥 ${t.pops||0}</small></span><span><button class="btn blue" id="tdPrio">🎯 ${({first:'First',last:'Last',strong:'Strong',close:'Close'})[t.prio]}</button> <button class="btn blue" id="tdSell">SELL $${sell}</button> <button class="btn blue" id="tdX">✕</button></span></div><div class="paths"></div>`;
    const ps=up.querySelector('.paths');
    B.paths.forEach((path,p)=>{ const n=t.up[p], nx=path[n], ok=nx&&tdCanUp(t,p), c=nx?tdPrice(nx[1]):0; const el=document.createElement('button'); el.type='button';
      el.className='tdP'+(ok?'':' no')+(ok&&T.cash<c?' poor':''); if(ok) el.dataset.c=c;
      el.innerHTML=`<span class="pips">${'●'.repeat(n)}${'○'.repeat(4-n)}</span>`+(nx?`<b>${nx[0]}</b>${nx[2]}<div class="cost">${ok?'$'+c:'🔒 Locked'}</div>`:`<b>MAXED</b>${path[3][0]}`);
      el.onclick=()=>{ if(!ok||T.cash<c) return; T.cash-=c; t.spent+=c; t.up[p]++; tdStats(t); sfx('power'); t.glow=0.6; t.kick=0.3; T.fx.push({k:'spark',x:t.x,y:t.y,t:0.7}); T.fx.push({k:'word',x:t.x,y:t.y-30,s:nx[0]+'!',t:1.1,small:true,col:'#ffd34d'}); tdUI(); };
      ps.appendChild(el); });
    $('#tdX').onclick=()=>{ T.sel=null; tdUI(); };
    $('#tdSell').onclick=()=>{ T.cash+=sell; tdBurst(t.x,t.y,'#ffd34d',10,70); T.towers=T.towers.filter(x=>x!==t); T.traps=T.traps.filter(q=>q.src!==t); T.sel=null; sfx('pop'); tdUI(); };
    $('#tdPrio').onclick=()=>{ const o=['first','last','strong','close']; t.prio=o[(o.indexOf(t.prio)+1)%4]; tdUI(); };
  } else { up.hidden=true; bar.hidden=false; } }
// cheap refresh a few times a second: numbers, the GO button and which buttons you can afford (no rebuilding, so taps never get lost)
function tdHud(){ const T=TD; if(!T) return;
  $('#tdLives').textContent='❤️ '+Math.max(0,Math.ceil(T.lives)); $('#tdCash').textContent='💰 '+Math.floor(T.cash); $('#tdRound').textContent=`Round ${T.round}${T.round<=40?'/40':''}`;
  const g=T.running?['','▶','⏩','⏭'][T.speed]:'▶ GO'; if($('#tdGo').textContent!==g){ $('#tdGo').textContent=g; $('#tdGo').style.fontSize=T.running?'26px':'18px'; }
  let missing=false; document.querySelectorAll('#tdShop .tdT').forEach((b,i)=>{ const k=TD_ORDER[i]; b.classList.toggle('poor',T.cash<tdPrice(TD_T[k].cost)); if(!b.dataset.pic&&portraitCache[tdSprId(k)]) missing=true; });
  document.querySelectorAll('#tdUp .tdP').forEach(b=>{ if(b.dataset.c) b.classList.toggle('poor',T.cash<+b.dataset.c); });
  // power buttons from tier-3 dogs
  const ab=$('#tdAb'), have=tdAbils(), key=have.join(',');
  if(ab.dataset.k!==key){ ab.dataset.k=key; ab.innerHTML=''; have.forEach((k,i)=>{ const b=document.createElement('button'); b.type='button'; b.dataset.ab=k; b.title=TD_AB[k].d;
      b.innerHTML=`${TD_AB[k].i} ${TD_AB[k].n} <small>[${i+1}]</small><span class="cd"></span>`; b.onclick=()=>{ initAudio(); tdUseAb(k); }; ab.appendChild(b); }); }
  ab.querySelectorAll('button').forEach(b=>{ const k=b.dataset.ab, c=Math.max(0,T.abCd[k]||0); b.classList.toggle('cool',c>0||!T.running); b.querySelector('.cd').style.width=(c>0?100*(1-c/TD_AB[k].cd):100)+'%'; });
  if(missing&&!T.sel) tdUI(); }
function tdStartScreen(){ const s=$('#tdStart'); s.hidden=false; let mi=store.get('td_map',0), di=store.get('td_diff',1);
  const render=()=>{ s.innerHTML=`<h1>🐕 DOG PARK<br>DEFENCE</h1><p>The critters are coming for the picnic! Put dogs beside the path. Every layer you knock off a critter pays $1, and big ones split into smaller ones. Survive 40 rounds. Tougher than before: critters are quicker and come in bigger crowds.</p>
    <div class="tdMaps">${TD_MAPS.map((m,i)=>`<button type="button" class="tdMap${i===mi?' on':''}" data-m="${i}">${m.name}<small>${m.diff} · Best: round ${Math.max(...TD_DIFF.map((_,d)=>store.get('td_best_'+m.id+'_'+d,0)))}<br>${TD_DIFF.map((d,j)=>store.get('td_medal_'+m.id+'_'+j,0)?d.medal:'·').join(' ')}</small></button>`).join('')}</div>
    <div class="seg" id="tdDiff">${TD_DIFF.map((d,i)=>`<button type="button" data-d="${i}" aria-pressed="${i===di}">${d.n}</button>`).join('')}</div>
    <div class="tdDogs">${TD_ORDER.map(k=>`<div><b>${TD_T[k].name}</b> · $${TD_T[k].cost}<br>${TD_T[k].blurb}</div>`).join('')}</div>
    <p>🍃 Sneaky critters need a dog that can spot them. 🦔 Hedgehogs shrug off tennis balls, 🦡 badgers shrug off bones and pom-poms. 🕳️ Moles tunnel underground, where only dug holes can catch them. 🌰 Acorn helmets take two hits a layer. 💗 Some critters regrow if you leave them alone. 🪿 Geese HONK and stun dogs nearby.</p>
    <p>⚡ Get any dog to a tier-3 upgrade to unlock its power button (keys 1–6). Win on each difficulty for 🥉🥈🥇💎 medals.</p>
    <label style="font-family:system-ui;font-size:13px"><input type="checkbox" id="tdAuto" ${store.get('td_auto',false)?'checked':''}> Start the next round automatically</label>
    <button class="btn" id="tdPlay">PLAY</button>`;
    s.querySelectorAll('.tdMap').forEach(b=>b.onclick=()=>{ mi=+b.dataset.m; store.set('td_map',mi); render(); });
    s.querySelectorAll('#tdDiff button').forEach(b=>b.onclick=()=>{ di=+b.dataset.d; store.set('td_diff',di); render(); });
    $('#tdAuto').onchange=e=>store.set('td_auto',e.target.checked);
    $('#tdPlay').onclick=()=>{ initAudio(); s.hidden=true; tdNew(mi,di); TD.auto=store.get('td_auto',false); tdFit(); }; };
  render(); }
function tdEnd(won){ const T=TD, s=$('#tdStart'); T.sel=null; tdUI();
  const wages=Math.min(400,T.round*(won?10:5)); if(!T.paidWages){ T.paidWages=true; collLoad(); WAGES+=wages; collSave(); }
  s.hidden=false; s.innerHTML=`<h1>${won?'🏆 PICNIC SAVED!':'💔 THE PICNIC IS GONE'}</h1><p>${won?'You held the park for 40 rounds.':`The critters got through on round ${T.round}.`} Best on ${T.map.name} (${T.D.n}): round ${store.get('td_best_'+T.map.id+'_'+T.diffIdx,0)}.</p><p>💰 +${wages} Wages for your main-game career.</p>
    ${won?'<button class="btn" id="tdFree">KEEP GOING (FREEPLAY)</button>':''}<button class="btn blue" id="tdAgain">NEW GAME</button>`;
  if(won){ sfx('crown'); $('#tdFree').onclick=()=>{ s.hidden=true; T.freeplay=true; tdUI(); }; }
  $('#tdAgain').onclick=()=>tdStartScreen(); }
function tdLoop(now){ if(!TD||$('#td').hidden){ tdRAF=0; return; }
  const dt=Math.min(0.05,(now-(TD.last||now))/1000); TD.last=now;
  if(TD.msg) TD.msg.t-=dt;
  if(!TD.over&&!(TD.won&&!TD.freeplay&&!TD.running)){ const n=TD.speed; for(let i=0;i<n;i++) tdStep(dt); }
  if(TD.cv) tdDraw();
  TD.uiT=(TD.uiT||0)-dt; if(TD.uiT<=0){ TD.uiT=0.2; tdHud(); }
  tdRAF=requestAnimationFrame(tdLoop); }
let tdRAF=0;
function tdOpen(){ tdInit(); if(!arenaOpen(THEMES.findIndex(t=>t.id==='dog'))){ const dg=THEMES.find(t=>t.id==='dog'); $('#info').innerHTML=`<b>🐕 Dog Park Defence</b><br>🔒 Reach the ${dg.emoji} ${dg.name} (🏆 ${dg.trophies}) to unlock this game mode.`; return; }
  TD_ORDER.forEach(k=>{ requestPortrait(tdSprId(k)); tdSprite(tdSprId(k),TD_DIRS/4,0); }); $('#menu').hidden=true; menuPreview=null; $('#td').hidden=false;
  if(!TD) tdNew(store.get('td_map',0),store.get('td_diff',1)); tdFit(); tdUI(); if(TD.round===0&&!TD.running) tdStartScreen();
  if(!tdRAF) tdRAF=requestAnimationFrame(tdLoop); }
function tdClose(){ $('#td').hidden=true; TD=null; showMenu(); }
$('#tdBtn').onclick=()=>{ initAudio(); tdOpen(); };
