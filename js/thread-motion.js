/* Short, interruptible canvas animation: tray -> open end -> along the string. */
(function(){
'use strict';
const B=window.B,{K,R,C}=B;
const ease=t=>1-(1-t)**2;
K.settle=(l,d,w,h,rotation,m)=>{
 const old=B.G.layout(m.previous,w,h,rotation,{opening:1}),t=ease(m.progress),lerp=(a,b)=>a+(b-a)*t;
 const beads=l.beads.map(b=>{if(b.s!==m.s||(!m.remove&&b.i===m.i))return b;const prev=m.reorder?(b.i===m.to?m.from:m.from<m.to&&b.i>=m.from&&b.i<m.to?b.i+1:m.from>m.to&&b.i>m.to&&b.i<=m.from?b.i-1:b.i):m.remove?(b.i>=m.i?b.i+1:b.i):m.replace?b.i:(b.i>m.i?b.i-1:b.i);const o=old.beads.find(o=>o.s===b.s&&o.i===prev);if(!o)return b;let a=lerp(o.a,b.a),p=K.point(l,l.paths[b.s],a);return {...b,...p};});
 const charms=l.charms.map(c=>{const o=m.remove?old.charms.filter(x=>x.id===c.id&&x.strand===c.strand).sort((a,b)=>Math.abs(a.at-c.at)-Math.abs(b.at-c.at))[0]:old.charms[c.i];if(!o||c.strand!==m.s)return c;let a=lerp(o.a,c.a),p=K.point(l,l.paths[c.strand],a),r=Math.hypot(c.x-l.cx,c.y-l.cy);return {...c,a,ax:p.x,ay:p.y,x:l.cx+r*Math.cos(a),y:l.cy+r*Math.sin(a)};});
 return {...l,beads,charms};
};
K.motion=(ctx,l,m,rect,now)=>{
 const t=Math.min(1,(now-m.start)/m.duration),p=l.paths[m.s];if(!p)return false;
 const target=m.charm?l.charms.find(c=>c.i===m.i):l.beads.find(b=>b.s===m.s&&b.i===m.i);
 if(!target)return false;
 let x=target.x,y=target.y,angle=target.a+(m.charm?-Math.PI/2:Math.PI/2),r=target.rad;
 const from={x:m.origin.x-rect.left,y:m.origin.y-rect.top};
 if(m.thread){
  const end=K.end(l,m.s);
  if(t<.28){let u=ease(t/.28);x=from.x+(end.x-from.x)*u;y=from.y+(end.y-from.y)*u-Math.sin(u*Math.PI)*12;angle=end.a+Math.PI/2;}
  else{let u=ease((t-.28)/.72),a=end.a+(target.a-end.a)*u;let q=K.point(l,p,a);x=q.x;y=q.y;angle=a+Math.PI/2;}
 }else{let u=ease(m.charm?Math.min(1,t/.55):t);x=from.x+(x-from.x)*u;y=from.y+(y-from.y)*u-Math.sin(u*Math.PI)*12;}
 if(m.charm && t>.55){
  // Swing about the real attachment anchor, not about the charm centre.
  const u=(t-.55)/.45, swing=Math.sin(u*Math.PI*3)*Math.pow(1-u,2)*.28;
  const dx=target.x-target.ax,dy=target.y-target.ay;
  x=target.ax+dx*Math.cos(swing)-dy*Math.sin(swing);y=target.ay+dx*Math.sin(swing)+dy*Math.cos(swing);angle=target.a-Math.PI/2+swing;
  ctx.save();ctx.strokeStyle='#b98c4b';ctx.lineWidth=Math.max(1,l.outer*.016);ctx.beginPath();ctx.moveTo(target.ax,target.ay);ctx.lineTo(x,y);ctx.stroke();ctx.restore();
 }
 R.drawMaterial(ctx,m.charm?C.charms[m.id]:C.materials[m.id],x,y,r,angle,m.charm);
 return t<1;
};
})();
