/* ================================================================
   FLASH BRAIN — engine.js
   Firebase · XP · Rangs · Profil · Salles · Narrateur · Succès
================================================================ */

/* ── CONFIG FIREBASE (à remplir avec tes infos) ─────────────── */
const FB_CFG = {
  apiKey:            "AIzaSyDDc-eOnEaF5U4pMqXJsXRSB17NyC9yNjw",
  authDomain:        "flashbrain-b2ec2.firebaseapp.com",
  databaseURL:       "https://flashbrain-b2ec2-default-rtdb.europe-west1.firebasedatabase.app",
  projectId:         "flashbrain-b2ec2",
  storageBucket:     "flashbrain-b2ec2.firebasestorage.app",
  messagingSenderId: "1061042756502",
  appId:             "1:1061042756502:web:39f87f9a1606fda21b9bb7",
};

let _db=null, _fbOk=false;

function _initFB(){
  if(_fbOk)return;
  try{
    if(typeof firebase==='undefined')return;
    if(!firebase.apps.length)firebase.initializeApp(FB_CFG);
    _db=firebase.database();_fbOk=true;
  }catch(e){console.warn('[FB]',e.message);}
}

/* ── FIREBASE LEADERBOARD ─────────────────────────────────── */
async function fbSetScore(pseudo,xp,rankId){
  if(!_db)return;
  try{await _db.ref('lb/'+pseudo).set({pseudo,xp,rank:rankId,ts:Date.now()});}catch{}
}
async function fbGetLB(n=30){
  if(!_db)return null;
  try{
    const s=await _db.ref('lb').orderByChild('xp').limitToLast(n).once('value');
    const d=s.val();if(!d)return[];
    return Object.values(d).sort((a,b)=>b.xp-a.xp);
  }catch{return null;}
}

/* ── FIREBASE ROOMS ──────────────────────────────────────── */
async function fbCreateRoom(code,host,mode){
  if(!_db)return false;
  try{
    await _db.ref('rooms/'+code).set({code,host,mode,status:'waiting',created:Date.now(),players:{[host]:{score:0,streak:0,status:'wait'}}});
    return true;
  }catch{return false;}
}
async function fbJoinRoom(code,pseudo){
  if(!_db)return false;
  try{await _db.ref('rooms/'+code+'/players/'+pseudo).set({score:0,streak:0,status:'wait'});return true;}catch{return false;}
}
function fbListenRoom(code,cb){
  if(!_db)return()=>{};
  const ref=_db.ref('rooms/'+code+'/players');
  ref.on('value',s=>cb(s.val()||{}));
  return()=>ref.off('value');
}
async function fbUpdatePlayer(code,pseudo,data){
  if(!_db)return;
  try{await _db.ref('rooms/'+code+'/players/'+pseudo).update(data);}catch{}
}
async function fbLeaveRoom(code,pseudo){
  if(!_db)return;
  try{await _db.ref('rooms/'+code+'/players/'+pseudo).remove();}catch{}
}
async function fbGetRooms(){
  if(!_db)return null;
  try{
    const s=await _db.ref('rooms').orderByChild('status').equalTo('waiting').limitToLast(20).once('value');
    const d=s.val();if(!d)return[];
    return Object.values(d).sort((a,b)=>b.created-a.created);
  }catch{return null;}
}

/* ── RANGS ────────────────────────────────────────────────── */
const RANKS=[
  {id:'recrue',  icon:'🪖',minXP:0,   css:'rank-recrue' },
  {id:'agent',   icon:'🔵',minXP:100, css:'rank-agent'  },
  {id:'expert',  icon:'💜',minXP:300, css:'rank-expert' },
  {id:'elite',   icon:'⭐',minXP:700, css:'rank-elite'  },
  {id:'legende', icon:'🔥',minXP:1500,css:'rank-legende'},
];
function getRank(xp){let r=RANKS[0];for(const k of RANKS){if(xp>=k.minXP)r=k;}return r;}
function getNextRank(xp){for(const k of RANKS){if(xp<k.minXP)return k;}return null;}
function getXPPct(xp){const r=getRank(xp),n=getNextRank(xp);if(!n)return 100;return Math.round(((xp-r.minXP)/(n.minXP-r.minXP))*100);}

/* ── PROFIL ───────────────────────────────────────────────── */
const DP={pseudo:'',xp:0,gamesPlayed:0,wins:0,bestStreak:0,totalCorrect:0,firstTime:true,achievements:[],createdAt:null,dailyCount:0,onlineWins:0,lastDaily:null,perfectGames:0,fastAnswers:0};
function loadProfile(){try{const r=localStorage.getItem('fb_profile');return r?{...DP,...JSON.parse(r)}:{...DP};}catch{return{...DP};}}
function saveProfile(p){try{localStorage.setItem('fb_profile',JSON.stringify(p));}catch{}}
function addXP(n){
  const p=loadProfile(),old=getRank(p.xp);
  p.xp+=n;const nw=getRank(p.xp);
  saveProfile(p);fbSetScore(p.pseudo,p.xp,nw.id);
  if(old.id!==nw.id){showToast('🎉 '+t('rank_'+nw.id)+' !','flash',3500);Audio?.SFX?.levelup?.();vibrate([100,50,200,50,300]);}
  return p;
}

/* ── PREFS ────────────────────────────────────────────────── */
const DP2={lang:'fr',sfxEnabled:true,musicEnabled:true,musicVol:0.32,sfxVol:0.72,narratorEnabled:true,vibrateEnabled:true};
function loadPrefs(){try{const r=localStorage.getItem('fb_prefs');return r?{...DP2,...JSON.parse(r)}:{...DP2};}catch{return{...DP2};}}
function savePrefs(p){try{localStorage.setItem('fb_prefs',JSON.stringify(p));}catch{}}
function applyPrefs(){
  const p=loadPrefs();
  if(typeof Audio!=='undefined'){Audio.setSFX(p.sfxEnabled);Audio.setMusic(p.musicEnabled);Audio.setMVol(p.musicVol??0.32);Audio.setSVol(p.sfxVol??0.72);}
  _nar=p.narratorEnabled!==false;_vib=p.vibrateEnabled!==false;
}

/* ── ACHIEVEMENTS ─────────────────────────────────────────── */
const ACHIEVEMENTS=[
  {id:'first_game',   icon:'🎮',check:p=>p.gamesPlayed>=1   },
  {id:'first_win',    icon:'🏆',check:p=>p.wins>=1          },
  {id:'streak_3',     icon:'🔥',check:p=>p.bestStreak>=3    },
  {id:'streak_5',     icon:'💥',check:p=>p.bestStreak>=5    },
  {id:'streak_10',    icon:'⚡',check:p=>p.bestStreak>=10   },
  {id:'games_10',     icon:'🎯',check:p=>p.gamesPlayed>=10  },
  {id:'games_50',     icon:'🎖️',check:p=>p.gamesPlayed>=50  },
  {id:'games_100',    icon:'💎',check:p=>p.gamesPlayed>=100 },
  {id:'correct_50',   icon:'🧠',check:p=>p.totalCorrect>=50 },
  {id:'correct_200',  icon:'🔬',check:p=>p.totalCorrect>=200},
  {id:'correct_1000', icon:'🌟',check:p=>p.totalCorrect>=1000},
  {id:'rank_agent',   icon:'🔵',check:p=>p.xp>=100         },
  {id:'rank_expert',  icon:'💜',check:p=>p.xp>=300         },
  {id:'rank_elite',   icon:'⭐',check:p=>p.xp>=700         },
  {id:'rank_legende', icon:'👑',check:p=>p.xp>=1500        },
  {id:'daily_3',      icon:'📅',check:p=>(p.dailyCount||0)>=3},
  {id:'daily_7',      icon:'📆',check:p=>(p.dailyCount||0)>=7},
  {id:'online_win',   icon:'🌍',check:p=>(p.onlineWins||0)>=1},
  {id:'no_miss',      icon:'💯',check:p=>(p.perfectGames||0)>=1},
  {id:'speed_5',      icon:'⚡',check:p=>(p.fastAnswers||0)>=5},
];
function checkAchievements(profile){
  const news=[];
  for(const a of ACHIEVEMENTS){if(!profile.achievements.includes(a.id)&&a.check(profile)){profile.achievements.push(a.id);news.push(a);}}
  if(news.length){saveProfile(profile);news.forEach((a,i)=>setTimeout(()=>{showToast(a.icon+' '+t('ach_'+a.id),'warn',3000);Audio?.SFX?.achieve?.();},i*1500));}
}

/* ── TOAST ────────────────────────────────────────────────── */
let _tt=null;
function showToast(msg,type='neutral',dur=1800){
  let el=document.getElementById('fb-toast');
  if(!el){el=document.createElement('div');el.id='fb-toast';el.style.cssText='position:fixed;bottom:90px;left:50%;transform:translateX(-50%) translateY(20px);padding:12px 22px;border-radius:14px;font-weight:700;font-size:0.92rem;pointer-events:none;opacity:0;transition:opacity 0.2s,transform 0.2s;z-index:9999;backdrop-filter:blur(12px);font-family:Inter,sans-serif;max-width:90vw;text-align:center;word-break:break-word;';document.body.appendChild(el);}
  clearTimeout(_tt);el.textContent=msg;
  const bg={success:'rgba(6,214,160,0.2)',danger:'rgba(239,71,111,0.2)',flash:'rgba(255,75,0,0.2)',warn:'rgba(255,209,102,0.2)',neutral:'rgba(255,255,255,0.08)',info:'rgba(0,229,255,0.12)'};
  const bc={success:'#06d6a0',danger:'#ef476f',flash:'#ff4b00',warn:'#ffd166',neutral:'rgba(0,229,255,0.2)',info:'#00e5ff'};
  const co={success:'#06d6a0',danger:'#ef476f',flash:'#ff4b00',warn:'#ffd166',neutral:'#dde8ff',info:'#00e5ff'};
  el.style.background=bg[type]||bg.neutral;el.style.border='1px solid '+(bc[type]||bc.neutral);el.style.color=co[type]||co.neutral;
  el.style.opacity='1';el.style.transform='translateX(-50%) translateY(0)';
  _tt=setTimeout(()=>{el.style.opacity='0';el.style.transform='translateX(-50%) translateY(10px)';},dur);
}

/* ── VIBRATION ────────────────────────────────────────────── */
let _vib=true;
function vibrate(p){if(_vib&&'vibrate' in navigator)navigator.vibrate(p);}

/* ── NARRATEUR ────────────────────────────────────────────── */
let _nar=true;
const NAR={
  fr:{welcome:["Bienvenue, Agent !","FLASH BRAIN en ligne."],go:["GO ! MAINTENANT !","C'est parti !","En route !"],
      correct:["Excellent !","Bien joué !","Parfait !","Neurones en feu !","Bravo !"],
      wrong:["Raté !","Trop lent !","Erreur critique !"],flash:["FLASH ! Vite !","FLASH ! Maintenant !"],
      streak3:["3 de suite !"],streak5:["5 consécutives ! Machine !"],streak10:["10 !! LÉGENDAIRE !!"],
      levelup:["Rang supérieur !"],win:["Mission accomplie !","Tu es le meilleur !"],
      lose:["Recommence.","Prochaine fois !"],countdown3:["3"],countdown2:["2"],countdown1:["1"]},
  en:{welcome:["Welcome, Agent!","FLASH BRAIN online."],go:["GO! NOW!","Let's go, Agent!"],
      correct:["Excellent!","Well played!","Perfect!","Neurons on fire!"],
      wrong:["Missed!","Too slow!","Critical error!"],flash:["FLASH! Answer fast!","FLASH! Now!"],
      streak3:["3 in a row!"],streak5:["5 consecutive! Machine!"],streak10:["10!! LEGENDARY!!"],
      levelup:["New rank!"],win:["Mission complete!","You're the best!"],
      lose:["Try again.","Next time!"],countdown3:["3"],countdown2:["2"],countdown1:["1"]}
};
function narrate(key){
  if(!_nar||!('speechSynthesis' in window))return;
  const lang=getLang(),lines=(NAR[lang]||NAR.fr)[key];if(!lines?.length)return;
  const txt=lines[Math.floor(Math.random()*lines.length)];
  window.speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(txt);
  u.lang=lang==='en'?'en-US':'fr-FR';u.rate=1.1;u.pitch=1.1;u.volume=0.85;
  window.speechSynthesis.speak(u);
}

/* ── ROOM ENGINE ──────────────────────────────────────────── */
const RoomEngine={
  code:null,me:null,players:{},bots:[],_unsub:null,onUpdate:null,
  async join(code,pseudo,mode){
    this.code=code;this.me=pseudo;this.players={};this.bots=[];
    this.players[pseudo]={score:0,streak:0,status:'wait',isMe:true};
    if(_fbOk){
      const ok=await fbJoinRoom(code,pseudo);
      if(ok){
        this._unsub=fbListenRoom(code,players=>{
          this.players=players||{};
          if(this.players[pseudo])this.players[pseudo].isMe=true;
          if(this.onUpdate)this.onUpdate(this.players);
        });
        return;
      }
    }
    this._addBots();
  },
  _addBots(){
    const N=['NeuronX','FlashQueen','BrainStorm','EliteZero','MindBot','CortexV'];
    const n=1+Math.floor(Math.random()*2);
    for(let i=0;i<n;i++){const nm=N[i];if(!this.players[nm]){this.players[nm]={score:0,streak:0,status:'wait',isBot:true};this.bots.push(nm);}}
    if(this.onUpdate)this.onUpdate(this.players);
  },
  async broadcast(data){
    if(this.players[this.me])Object.assign(this.players[this.me],data);
    if(_fbOk&&this.code)await fbUpdatePlayer(this.code,this.me,data);
    else if(this.onUpdate)this.onUpdate(this.players);
  },
  simulateBots(){
    this.bots.forEach(bot=>{
      if(!this.players[bot])return;
      this.players[bot].status='typing';if(this.onUpdate)this.onUpdate(this.players);
      setTimeout(()=>{
        if(!this.players[bot])return;
        const ok=Math.random()>0.35;
        this.players[bot].status=ok?'correct':'wrong';
        if(ok){this.players[bot].score++;this.players[bot].streak=(this.players[bot].streak||0)+1;}else this.players[bot].streak=0;
        if(this.onUpdate)this.onUpdate(this.players);
        setTimeout(()=>{if(this.players[bot]){this.players[bot].status='wait';if(this.onUpdate)this.onUpdate(this.players);}},700);
      },1100+Math.random()*2800);
    });
  },
  async leave(){
    if(this._unsub)this._unsub();
    if(_fbOk&&this.code)await fbLeaveRoom(this.code,this.me);
  }
};

/* ── UTILS ────────────────────────────────────────────────── */
function pickRandom(arr){return arr[Math.floor(Math.random()*arr.length)];}
function setActiveNav(id){document.querySelectorAll('.nav-item').forEach(n=>n.classList.toggle('active',n.dataset.nav===id));}
function goTo(page){Audio?.SFX?.navigate?.();window.location.href=page;}

/* ── INIT ─────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded',()=>{_initFB();applyPrefs();});
