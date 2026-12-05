/* Crafting-specific rules: open working paths, partial free designs, and safe edits.
   Saved material sequences remain compatible with the previous version. */
(function(){
'use strict';
const B=window.B,{G,C}=B,K=B.K={},TAU=Math.PI*2;
K.finishable=(d,state)=>G.valid(d,state,false)&&(d.style==='chain'?d.charms.length>0:d.strands.every(a=>a.some(id=>C.materials[id].shape!=='spacer')));
K.point=(l,p,a)=>({x:l.cx+p.r*Math.cos(a),y:l.cy+p.r*Math.sin(a),a});
K.end=(l,s)=>{let p=l.paths[s];return K.point(l,p,p.start+p.span);};
K.strandAt=(l,x,y)=>l.paths.reduce((best,p)=>Math.abs(Math.hypot(x-l.cx,y-l.cy)-p.r)<Math.abs(Math.hypot(x-l.cx,y-l.cy)-best.r)?p:best,l.paths[0]).s;
K.insertion=(d,l,x,y,s)=>{
 const p=l.paths[s];if(!p)return 0;
 let a=((Math.atan2(y-l.cy,x-l.cx)-p.start)%TAU+TAU)%TAU;
 if(a>p.span)a=(a-p.span<TAU-a)?p.span:0;
 let u=(a-p.offsetAngle)/p.step,sum=0;
 for(let i=0;i<d.strands[s].length;i++){let n=C.materials[d.strands[s][i]].units;if(u<sum+n/2)return i;sum+=n;}
 return d.strands[s].length;
};
K.insertionPoint=(d,l,s,i)=>{let p=l.paths[s],n=d.strands[s].slice(0,i).reduce((sum,id)=>sum+C.materials[id].units,0);return K.point(l,p,p.start+p.offsetAngle+n*p.step);};
K.remove=(d,s,i)=>{
 const prev=G.clone(d),attached=d.charms.filter(c=>c.strand===s&&c.at===i);
 if(!G.remove(d,s,i))return false;
 for(const c of attached){
  const candidates=Array.from({length:G.anchorCount(d,s)},(_,j)=>j).sort((a,b)=>Math.abs(a-i)-Math.abs(b-i));
  const target=candidates.find(j=>G.canCharm(d,s,j));
  if(target!==undefined)G.attach(d,s,c.id,target); // Otherwise return the reusable charm to the tray; Undo restores it.
 }
 if(!G.charmsValid(d)){const rest=d.charms.filter(c=>c.strand===s);d.charms=d.charms.filter(c=>c.strand!==s);for(const c of rest){const at=G.canCharm(d,s,c.at)?c.at:G.nextAnchor(d,s);if(at>=0)G.attach(d,s,c.id,at);}}return G.charmsValid(d);
};
K.moveCharm=(d,i,at,s)=>{let c=d.charms[i];if(!c||!G.canCharm(d,s,at,i))return false;c.at=at;c.strand=s;return true;};
K.reanchor=(d,strand,previous)=>{
 for(let c of previous){const count=G.anchorCount(d,strand),indices=Array.from({length:count},(_,i)=>i).sort((a,b)=>Math.abs(a-c.at)-Math.abs(b-c.at));let at=indices.find(i=>G.canCharm(d,strand,i));if(at===undefined||!G.attach(d,strand,c.id,at))return false;}return true;
};
// Preview pattern changes without modifying the original design.
K.pattern=(design,state,strand,kind)=>{
 if(design.style==='chain'||!design.strands[strand]||!['fill','mirror','repeat'].includes(kind))return null;
 const d=G.clone(design),a=d.strands[strand],cap=G.cap(d),before=[...a];
 if(kind==='fill'){
  const id=a.at(-1)||'a0';
  for(let guard=0;G.used(d,strand)<cap&&guard<cap;guard++)if(!G.insert(d,strand,id)&&!G.insert(d,strand,'sp00'))return null;
 }else{
  const attached=d.charms.filter(c=>c.strand===strand);d.charms=d.charms.filter(c=>c.strand!==strand);d.strands[strand]=[];
  if(kind==='mirror'){
   const half=cap/2,seq=[];let units=0;
   for(const id of before){if(units+C.materials[id].units>half)break;seq.push(id);units+=C.materials[id].units;}
   while(units<half){const id=half-units===1?'sp00':'a0';seq.push(id);units+=C.materials[id].units;}
   d.strands[strand]=seq.concat([...seq].reverse());
  }else{
   const pattern=before.length?before.slice(0,2):['a0','p9'];
   for(let guard=0;G.used(d,strand)<cap&&guard<cap;guard++)if(!G.insert(d,strand,pattern[guard%pattern.length])&&!G.insert(d,strand,'sp00'))return null;
  }
  if(!K.reanchor(d,strand,attached))return null;
 }
 return G.valid(d,state,false)?d:null;
};
})();
