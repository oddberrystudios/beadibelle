/* Local, original Web Audio score and material-specific sound design. */
(function(){'use strict';
const B=window.B,A=B.A={},scores=B.musicScores,positions=scores.map(()=>0),freq=n=>440*2**((n-69)/12);
let ac,master,music,duck,fx,bus,noise,timer,track=0,next=0,enabled=false,lastEffect=-Infinity,serial=0;
const voices=new Set(),retiring=new Set(),lastByType=new Map(),playedByType={};let requestSerial=0;const palette=B.soundPalette;
const presets={acrylic:[540,.075,2.2,.23,4],pearl:[750,.11,1.51,.12,4],crystal:[1260,.23,2.76,.19,4],glass:[950,.16,2.32,.17,4],metal:[1490,.25,2.81,.21,4],clay:[300,.065,1.45,.34,3],glitter:[880,.13,2.45,.15,3],marble:[460,.09,1.9,.22,3]};
const counts={bead:29,charm:4,charmMove:3,thread:3,remove:3,click:3,error:2,closure:9,wrap:6,win:3,buy:3};
function stopVoice(v,at){try{v.source.stop(at);}catch{}}
function clearBus(node,delay=.05){if(!node)return;const t=ac.currentTime;node.gain.cancelScheduledValues(t);node.gain.setTargetAtTime(0,t,.04);for(const v of voices)if(v.dest===node)stopVoice(v,t+delay);retiring.add(node);}
function prune(){for(const node of retiring)if(![...voices].some(v=>v.dest===node)){node.disconnect();retiring.delete(node);}}
function attach(source,g,dest,t,d){if(voices.size>=72||(dest===fx&&[...voices].filter(v=>v.dest===fx).length>=28)){source.disconnect();g.disconnect();return;}const v={source,dest};voices.add(v);source.connect(g);g.connect(dest);source.onended=()=>{voices.delete(v);try{source.disconnect();g.disconnect();}catch{}};source.start(t);source.stop(t+d+.015);}
function tone(f,t,d,v,type='sine',dest=fx,attack=.009){if(!ac||!dest||d<=0)return;const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,v),t+Math.min(attack,d*.4));g.gain.exponentialRampToValueAtTime(.0001,t+d);attach(o,g,dest,t,d);}
function rustle(t,d,v,center=1600,q=.8){if(!ac||!noise)return;const source=ac.createBufferSource(),filter=ac.createBiquadFilter(),g=ac.createGain();source.buffer=noise;filter.type='bandpass';filter.frequency.value=center;filter.Q.value=q;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,v),t+Math.min(.018,d*.3));g.gain.exponentialRampToValueAtTime(.0001,t+d);if(voices.size>=72||[...voices].filter(v=>v.dest===fx).length>=28)return;const rec={source,dest:fx};voices.add(rec);source.connect(filter);filter.connect(g);g.connect(fx);source.onended=()=>{voices.delete(rec);source.disconnect();filter.disconnect();g.disconnect();};source.start(t,(serial++%7)*.06);source.stop(t+d+.01);}
function newBus(){if(!ac)return;clearBus(bus,.25);bus=ac.createGain();bus.gain.value=.0001;bus.connect(music);bus.gain.setTargetAtTime(1,ac.currentTime,.10);next=ac.currentTime+.065;}
function note(n,t,d,v,voice){const f=freq(n);if(voice==='pad'){tone(f,t,d,v,'sine',bus,.18);tone(f*2.001,t,d*.77,v*.19,'sine',bus,.12);}else if(voice==='warm'){tone(f,t,d,v,'sine',bus,.04);tone(f*2,t,d*.65,v*.2,'triangle',bus,.03);}else{tone(f,t,d,v,'sine',bus);tone(f*(voice==='bell'?2.002:2),t,d*.55,v*.24,'sine',bus);tone(f*3.01,t,d*.24,v*.075,'sine',bus);if(voice==='pluck')tone(f*1.002,t+.006,d*.55,v*.10,'triangle',bus,.012);}}
function tick(){if(!ac)return;prune();if(ac.state!=='running'||!enabled||document.hidden||innerWidth<innerHeight)return;const m=scores[track],dur=30/m.bpm;if(next<ac.currentTime)next=ac.currentTime+.045;while(next<ac.currentTime+.15){const i=positions[track];for(const e of m.events[i])note(e.n,next+(e.offset||0),dur*e.d,e.v,e.voice);positions[track]=(i+1)%m.events.length;next+=dur;}}
A.init=()=>{try{if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();master=ac.createGain();music=ac.createGain();fx=ac.createGain();duck=ac.createGain();duck.gain.value=1;music.connect(duck);duck.connect(master);fx.connect(master);const c=ac.createDynamicsCompressor();c.threshold.value=-19;c.ratio.value=3;master.connect(c);c.connect(ac.destination);master.gain.value=.58;noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const x=noise.getChannelData(0);let r=0x82f231;for(let i=0;i<x.length;i++){r=(Math.imul(r,1664525)+1013904223)>>>0;x[i]=r/2147483648-1;}newBus();timer=setInterval(tick,75);}if(ac.state==='suspended'&&!document.hidden&&innerWidth>=innerHeight)ac.resume().catch(()=>{});A.settings();}catch{}};
A.settings=()=>{if(!ac)return;const s=B.state.settings,t=ac.currentTime;music.gain.setTargetAtTime(s.music?Math.max(0,Math.min(1,s.musicVolume))*.65:0,t,.05);fx.gain.setTargetAtTime(s.sound?Math.max(0,Math.min(1,s.soundVolume)):0,t,.035);const on=!!s.music&&s.musicVolume>0;if(on!==enabled){enabled=on;if(on)newBus();else clearBus(bus,.16);}if(!s.sound||s.soundVolume===0)for(const v of voices)if(v.dest===fx)stopVoice(v,t+.04);};
A.scene=n=>{const k=({home:0,craft:1,free:2,shop:3,orders:3,collection:5,result:5,pack:4,freeReveal:5,flow:2})[n]??track;if(k!==track){track=k;if(ac&&enabled)newBus();}};
A.sequence=()=>requestSerial;
A.play=(type='click',finish='acrylic')=>{requestSerial++;if(!ac||ac.state!=='running'||document.hidden||!B.state.settings.sound||!B.state.settings.soundVolume)return;const t=ac.currentTime;const limit=['bead','charm','remove','pickup','thread','move','charmMove'].includes(type)?.055:.085;if(t-(lastByType.get(type)??-Infinity)<limit)return;lastByType.set(type,t);playedByType[type]=(playedByType[type]||0)+1;
 if(['win','buy','rank','reveal'].includes(type)&&enabled){duck.gain.cancelScheduledValues(t);duck.gain.setTargetAtTime(.56,t,.055);duck.gain.setTargetAtTime(1,t+.46,.24);}
 if(palette[type]){let [f,d,h,n,count,shape]=palette[type],v=serial++%count;f*=.96+.027*v;const level=['pickup','select','click','category','colour','page','nav'].includes(type)?.037:.052;
 if(n)rustle(t,d*.84,n,shape==='air'?950+v*110:1800+v*95,.8);
 tone(f,t,d,level,shape==='air'?'triangle':'sine',fx,.005);
 if(shape==='up'||shape==='down')tone(f*(shape==='up'?1.5:.75),t+d*.36,d*.86,level*.64,'sine',fx,.008);
 else if(shape==='jingle'){tone(f*h,t+.018,d*.92,level*.43);tone(f*2.81,t+.034,d*.75,level*.16);}
 else tone(f*h,t+.004,d*.55,level*.24,'sine',fx,.004);
 return;}
let [f,d,h,n,count]=presets[finish]||presets.acrylic;const variant=serial++%(type==='wrap'?6:type==='charm'?4:type==='error'?2:type==='bead'?count:3);f*=.94+variant*.04;
 if(type==='bead'){rustle(t,.045,n*.08,1100+f);tone(f,t+.008,d,.085);tone(f*h,t+.012,d*.76,.028);tone(f*.998,t+.012,d*.61,.012);if(['glass','crystal','metal'].includes(finish))tone(f*3.61,t+.018,d*.8,.012);}
 else if(type==='charm'||type==='charmMove'){tone(1510+variant*50,t,.16,.085);tone(2230,t+.036,.24,.045);tone(3130,t+.07,.14,.018);}
 else if(type==='thread'){rustle(t,.14,.06,1100+variant*100);}
 else if(type==='closure'){const metal=!['knot','slider','bow'].includes(finish),pitch=({knot:360,slider:410,bow:315,lobster:1090,rose:1020,silver:1190,magnet:710,toggle:880,heart:1280})[finish]||1090;rustle(t,.10,metal?.035:.065,metal?2900:900);tone(pitch,t+.045,.10,.085);if(metal)tone(pitch*2.12,t+.06,.15,.045);}
 else if(type==='wrap'){rustle(t,.32,.10,1450+variant*90);rustle(t+.34,.22,.08,850+variant*40);tone(395+variant*9,t+.52,.10,.055);rustle(t+.60,.17,.045,2100+variant*65);}
 else if(type==='win'||type==='buy'){const seq=type==='buy'?[72,76,81,84]:[67,72,76,79,84];seq.forEach((n,i)=>{tone(freq(n),t+i*.075,.34,.09);tone(freq(n)*2,t+i*.075,.14,.014+variant*.004);});}
 else if(type==='remove'){rustle(t,.07,.055,780);tone(335+variant*20,t,.10,.055,'triangle');}
 else if(type==='error'){tone(390+variant*20,t,.11,.055);tone(330+variant*20,t+.08,.13,.035);}
 else{tone(560+variant*35,t,.058,.055);rustle(t,.035,.025,1900);}
};
A.pause=()=>{if(ac&&ac.state==='running')ac.suspend().catch(()=>{});};A.resume=()=>{if(ac&&!document.hidden&&innerWidth>=innerHeight)ac.resume().catch(()=>{});};
A.diagnostics=()=>({state:ac?.state||'uninitialized',track,position:positions[track],positions:[...positions],voices:voices.size,musicEnabled:enabled,scoreLengths:scores.map(s=>s.seconds),soundVariations:Object.entries(counts).filter(([k])=>!palette[k]).reduce((a,[k,v])=>a+v,0)+Object.values(palette).reduce((a,v)=>a+v[4],0),played:{...playedByType},requests:requestSerial,fxVoices:[...voices].filter(v=>v.dest===fx).length});
document.addEventListener('visibilitychange',()=>document.hidden?A.pause():A.resume());
})();
