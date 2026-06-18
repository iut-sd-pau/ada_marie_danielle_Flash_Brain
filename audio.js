/* ================================================================
   FLASH BRAIN — audio.js   Moteur audio génératif
================================================================ */
const Audio=(()=>{
  let ctx=null,mG=null,sG=null,_sf=true,_mu=true,_mv=0.32,_sv=0.72,_stop=null;
  function _i(){if(ctx)return;try{ctx=new(window.AudioContext||window.webkitAudioContext)();mG=ctx.createGain();sG=ctx.createGain();mG.connect(ctx.destination);sG.connect(ctx.destination);mG.gain.value=_mv;sG.gain.value=_sv;}catch{}_ap();}
  function _ap(){try{const p=JSON.parse(localStorage.getItem('fb_prefs')||'{}');_sf=p.sfxEnabled!==false;_mu=p.musicEnabled!==false;_mv=p.musicVol??0.32;_sv=p.sfxVol??0.72;if(mG)mG.gain.value=_mu?_mv:0;if(sG)sG.gain.value=_sf?_sv:0;}catch{}}
  function _res(){if(ctx&&ctx.state==='suspended')ctx.resume();}
  function beep({f=440,t='sine',d=0.14,v=0.26,dl=0,a=0.01}){if(!ctx||!_sf)return;_res();const tm=ctx.currentTime+dl,o=ctx.createOscillator(),g=ctx.createGain();o.connect(g);g.connect(sG);o.type=t;o.frequency.value=f;g.gain.setValueAtTime(0,tm);g.gain.linearRampToValueAtTime(v,tm+a);g.gain.setValueAtTime(v,tm+d*0.55);g.gain.exponentialRampToValueAtTime(0.0001,tm+d);o.start(tm);o.stop(tm+d+0.05);}
  function noise(d=0.1,v=0.14,dl=0,lo=400,hi=1800){if(!ctx||!_sf)return;_res();const buf=ctx.createBuffer(1,ctx.sampleRate*d,ctx.sampleRate),dat=buf.getChannelData(0);for(let i=0;i<dat.length;i++)dat[i]=Math.random()*2-1;const src=ctx.createBufferSource(),g=ctx.createGain(),fl=ctx.createBiquadFilter();fl.type='bandpass';fl.frequency.value=(lo+hi)/2;fl.Q.value=0.7;src.buffer=buf;src.connect(fl);fl.connect(g);g.connect(sG);const tm=ctx.currentTime+dl;g.gain.setValueAtTime(v,tm);g.gain.exponentialRampToValueAtTime(0.0001,tm+d);src.start(tm);src.stop(tm+d+0.05);}
  const SFX={
    tick(){beep({f:1100,t:'square',d:0.06,v:0.14});},
    tickWarn(){beep({f:1400,t:'square',d:0.05,v:0.2});beep({f:700,t:'square',d:0.05,v:0.12,dl:0.06});},
    correct(){beep({f:523,d:0.09,v:0.25,a:0.005});beep({f:659,d:0.09,v:0.25,a:0.005,dl:0.08});beep({f:784,d:0.18,v:0.3,a:0.005,dl:0.16});},
    wrong(){beep({f:280,t:'sawtooth',d:0.12,v:0.28});beep({f:200,t:'sawtooth',d:0.2,v:0.2,dl:0.1});noise(0.12,0.1,0.05);},
    flash(){noise(0.04,0.22);beep({f:1800,t:'square',d:0.04,v:0.18,dl:0.02});beep({f:2200,t:'square',d:0.08,v:0.22,dl:0.06});},
    go(){[0,0.07,0.14,0.22].forEach((d,i)=>beep({f:523+i*130,t:'square',d:0.06,v:0.28,dl:d}));noise(0.06,0.1,0.22);},
    countdown(){beep({f:440,t:'square',d:0.1,v:0.22,a:0.004});},
    levelup(){[0,0.11,0.23,0.37,0.53].forEach((d,i)=>beep({f:440+i*120,d:0.2,v:0.26,dl:d}));},
    win(){[0,0.13,0.27,0.43,0.61,0.81].forEach((d,i)=>beep({f:392+i*130,d:0.22,v:0.28,dl:d}));noise(0.06,0.08,0.55);},
    lose(){beep({f:350,t:'sawtooth',d:0.14,v:0.24});beep({f:220,t:'sawtooth',d:0.28,v:0.2,dl:0.12});},
    navigate(){beep({f:700,d:0.07,v:0.11,a:0.003});},
    select(){beep({f:880,d:0.06,v:0.13,a:0.003});},
    achieve(){[0,0.08,0.17,0.28,0.41].forEach((d,i)=>beep({f:500+i*120,d:0.2,v:0.24,dl:d}));noise(0.05,0.08,0.45);},
    streak(){noise(0.04,0.12);beep({f:1046,d:0.12,v:0.26,dl:0.03});beep({f:1318,d:0.15,v:0.28,dl:0.12});},
    copy(){beep({f:800,d:0.06,v:0.14});beep({f:1000,d:0.06,v:0.14,dl:0.07});},
    typing(){beep({f:600+Math.random()*200,t:'square',d:0.04,v:0.07});},
    openModal(){beep({f:660,d:0.09,v:0.13});beep({f:440,d:0.09,v:0.11,dl:0.07});},
  };
  function _stopM(){if(_stop){try{_stop();}catch{}_stop=null;}}
  function playMenu(){
    if(!ctx||!_mu)return;_stopM();_res();let run=true;
    const N=[130.81,146.83,164.81,174.61,195.99,220,246.94,261.63];let s=0;
    function note(){if(!run||!ctx)return;const f=N[s%N.length],tm=ctx.currentTime;const o=ctx.createOscillator(),g=ctx.createGain();o.connect(g);g.connect(mG);o.type=s%3===0?'sine':'triangle';o.frequency.value=f;g.gain.setValueAtTime(0,tm);g.gain.linearRampToValueAtTime(0.13,tm+0.4);g.gain.setValueAtTime(0.1,tm+1.2);g.gain.exponentialRampToValueAtTime(0.0001,tm+2.8);o.start(tm);o.stop(tm+3);const o2=ctx.createOscillator(),g2=ctx.createGain();o2.connect(g2);g2.connect(mG);o2.type='sine';o2.frequency.value=f*2.01;g2.gain.setValueAtTime(0,tm);g2.gain.linearRampToValueAtTime(0.04,tm+0.5);g2.gain.exponentialRampToValueAtTime(0.0001,tm+2.4);o2.start(tm);o2.stop(tm+2.6);s++;if(run)setTimeout(note,1500+Math.random()*700);}
    function pad(){if(!run||!ctx)return;[65.4,98,130.81].forEach(f=>{const o=ctx.createOscillator(),g=ctx.createGain();o.connect(g);g.connect(mG);o.type='sine';o.frequency.value=f;o.detune.value=Math.random()*4-2;g.gain.setValueAtTime(0,ctx.currentTime);g.gain.linearRampToValueAtTime(0.03,ctx.currentTime+1.5);g.gain.setValueAtTime(0.03,ctx.currentTime+5);g.gain.exponentialRampToValueAtTime(0.0001,ctx.currentTime+8);o.start(ctx.currentTime);o.stop(ctx.currentTime+8.5);});if(run)setTimeout(pad,7000);}
    note();pad();_stop=()=>{run=false;};}
  function playGame(){
    if(!ctx||!_mu)return;_stopM();_res();let run=true,beat=0;
    const ivl=60000/126/2,BP=[98,0,98,0,110,0,98,0],ARP=[261.63,329.63,392,523.25,392,329.63];let arp=0;
    function bass(f,tm){const o=ctx.createOscillator(),g=ctx.createGain();o.connect(g);g.connect(mG);o.type='sawtooth';o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(f*0.5,tm+0.08);g.gain.setValueAtTime(0.15,tm);g.gain.exponentialRampToValueAtTime(0.0001,tm+0.22);o.start(tm);o.stop(tm+0.28);}
    function hat(tm,v=0.07){noise(0.04,v,tm-ctx.currentTime);}
    function arpN(tm){const f=ARP[arp%ARP.length];const o=ctx.createOscillator(),g=ctx.createGain();o.connect(g);g.connect(mG);o.type='square';o.frequency.value=f;g.gain.setValueAtTime(0.05,tm);g.gain.exponentialRampToValueAtTime(0.0001,tm+0.11);o.start(tm);o.stop(tm+0.14);arp++;}
    function tick(){if(!run||!ctx)return;const tm=ctx.currentTime+0.02,b=beat%8;if(BP[b])bass(BP[b],tm);hat(tm,beat%2===0?0.09:0.04);if(b%2===0)arpN(tm+0.01);beat++;if(run)setTimeout(tick,ivl);}
    tick();_stop=()=>{run=false;};}
  function playResults(win=true){
    if(!ctx||!_mu)return;_stopM();_res();let run=true;
    const CH=win?[[261.63,329.63,392,523.25],[293.66,369.99,440],[349.23,440,523.25]]:[[220,261.63,311.13],[196,246.94,293.66]];let ci=0;
    function chord(){if(!run||!ctx)return;const c=CH[ci%CH.length],tm=ctx.currentTime;c.forEach((f,i)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.connect(g);g.connect(mG);o.type=win?'sine':'triangle';o.frequency.value=f;g.gain.setValueAtTime(0,tm+i*0.05);g.gain.linearRampToValueAtTime(0.11,tm+0.3);g.gain.setValueAtTime(0.09,tm+1.5);g.gain.exponentialRampToValueAtTime(0.0001,tm+3);o.start(tm+i*0.05);o.stop(tm+3.5);});ci++;if(run)setTimeout(chord,2200);}
    chord();_stop=()=>{run=false;};}
  function playOnboarding(){
    if(!ctx||!_mu)return;_stopM();_res();let run=true;
    const M=[261.63,293.66,329.63,349.23,392,349.23,329.63,293.66];let mi=0;
    function note(){if(!run||!ctx)return;const f=M[mi%M.length],tm=ctx.currentTime;const o=ctx.createOscillator(),g=ctx.createGain();o.connect(g);g.connect(mG);o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(0,tm);g.gain.linearRampToValueAtTime(0.11,tm+0.14);g.gain.setValueAtTime(0.09,tm+0.3);g.gain.exponentialRampToValueAtTime(0.0001,tm+0.68);o.start(tm);o.stop(tm+0.75);mi++;if(run)setTimeout(note,390+Math.random()*80);}
    note();_stop=()=>{run=false;};}
  function stopMusic(){_stopM();}
  function setSFX(v){_sf=v;if(sG)sG.gain.value=v?_sv:0;}
  function setMusic(v){_mu=v;if(mG)mG.gain.value=v?_mv:0;if(!v)_stopM();}
  function setMVol(v){_mv=v;if(mG&&_mu)mG.gain.value=v;}
  function setSVol(v){_sv=v;if(sG&&_sf)sG.gain.value=v;}
  const ul=()=>{_i();_res();};
  document.addEventListener('click',ul,{once:false});document.addEventListener('touchstart',ul,{once:false});
  return{init:_i,stopMusic,playMenu,playGame,playResults,playOnboarding,SFX,setSFX,setMusic,setMVol,setSVol,get sfxEnabled(){return _sf;},get musicEnabled(){return _mu;},get musicVol(){return _mv;},get sfxVol(){return _sv;}};
})();
const SFX=Audio.SFX;
