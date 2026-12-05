/* Closure families have individual silhouettes and a shared, geometry-only animation. */
(function(){'use strict';const B=window.B,TAU=Math.PI*2;
 B.drawClosure=(ctx,clasp,x,y,scale,angle=0,opening=0)=>{
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(scale,scale);ctx.lineCap='round';ctx.lineJoin='round';
  const color=clasp?.color||'#d7b15e',id=clasp?.id||'knot',gap=Math.max(0,opening)*.9;
  const metal=ctx.createLinearGradient(-.8,-.65,.5,.7);metal.addColorStop(0,'#fff7db');metal.addColorStop(.27,color);metal.addColorStop(.53,'#ffefc8');metal.addColorStop(.75,color);metal.addColorStop(1,'#92704c');
  const path=(pts,stroke,w=.14)=>{ctx.beginPath();pts.forEach(([x,y],i)=>ctx[i?'lineTo':'moveTo'](x,y));ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke();};
  const ellipse=(x,y,rx,ry,fill=null,stroke='#98754e',w=.12)=>{ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);if(fill){ctx.fillStyle=fill;ctx.fill();}ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke();};
  const ring=(x,y,rx=.29,ry=.19)=>{ellipse(x,y,rx,ry,null,'#92704b',.17);ellipse(x,y,rx,ry,null,color,.09);};
  if(['knot','slider','bow'].includes(id)){
    const cord=(pts,w=.23)=>{path(pts,'#916c7e',w+.06);path(pts,color,w);path(pts,'#fff4e3a0',w*.22);};
    if(id==='bow'){
      ctx.save();ctx.translate(-gap*.5,0);ctx.fillStyle=color;ctx.strokeStyle='#88729e';ctx.lineWidth=.11;ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(-1.25,-.95,-1.3,.72,0,.16);ctx.bezierCurveTo(1.3,.72,1.25,-.95,0,0);ctx.fill();ctx.stroke();ctx.restore();cord([[0,.12],[-.30,.5],[-.65,.84]]);cord([[0,.12],[.30,.5],[.65,.84]]);ellipse(0,0,.23,.25,color,'#88729e',.07);
    }else if(id==='slider'){
      cord([[-1.2-gap,.19],[.9+gap,.19]],.19);cord([[-.9-gap,-.18],[1.2+gap,-.18]],.19);
      for(let i=-2;i<=2;i++){const xx=i*.18;ellipse(xx,0,.12,.38,color,'#90677a',.075);path([[xx-.04,-.28],[xx-.04,.12]],'#fff0db9a',.045);}
    }else{
      cord([[-1.2-gap,.1],[-.3-gap,.1],[.32+gap,-.17],[.88+gap,.24]]);cord([[1.2+gap,-.12],[.24+gap,-.12],[-.35-gap,.21],[-.88-gap,-.24]]);ellipse(-.17-gap*.4,0,.38,.26,color,'#927782',.08);ellipse(.17+gap*.4,0,.38,.26,color,'#927782',.08);
    }
  }else{
    ring(-1.12-gap,0,.28,.2);ring(1.12+gap,0,.28,.2);
    if(id==='toggle'){
      ellipse(-.35-gap,0,.47,.48,null,'#946932',.24);ellipse(-.35-gap,0,.47,.48,null,metal,.14);
      ctx.save();ctx.translate(.38+gap,0);ctx.rotate(opening*.95);path([[0,-.58],[0,.58]],'#906735',.25);path([[0,-.58],[0,.58]],metal,.16);ellipse(0,-.58,.095,.095,color,'#9a773b',.05);ellipse(0,.58,.095,.095,color,'#9a773b',.05);ctx.restore();
    }else if(id==='magnet'){
      for(const sign of [-1,1]){let xx=sign*(.36+gap);ctx.fillStyle=metal;ctx.strokeStyle='#867e78';ctx.lineWidth=.10;ctx.beginPath();ctx.roundRect(xx-.31,-.35,.62,.7,.13);ctx.fill();ctx.stroke();path([[xx+sign*.20,-.25],[xx+sign*.20,.25]],'#fff9e0b0',.08);}
    }else if(id==='heart'){
      ctx.save();ctx.translate(-gap,0);ctx.fillStyle=metal;ctx.strokeStyle='#a87939';ctx.lineWidth=.1;ctx.beginPath();ctx.moveTo(0,.57);ctx.bezierCurveTo(-1,-.05,-.62,-.77,0,-.34);ctx.bezierCurveTo(.62,-.77,1,-.05,0,.57);ctx.fill();ctx.stroke();path([[-.35,-.26],[-.14,-.07]],'#fff8e5',.07);ctx.restore();ring(.75+gap,0,.24,.17);
    }else{
      // Lobster mechanism, shared by three metal colour variants.
      ctx.save();ctx.translate(-gap,0);ctx.fillStyle=metal;ctx.strokeStyle='#91652e';ctx.lineWidth=.1;ctx.beginPath();ctx.moveTo(-.83,0);ctx.bezierCurveTo(-.78,-.52,.09,-.61,.39,-.17);ctx.bezierCurveTo(.58,.18,.12,.53,-.30,.39);ctx.bezierCurveTo(-.62,.33,-.87,.16,-.83,0);ctx.fill();ctx.stroke();ellipse(.09,.02,.23,.18,'#775842','#a98550',.06);ctx.save();ctx.translate(.1,-.19);ctx.rotate(opening*.8);path([[-.02,0],[.29,.10],[.35,.28]],metal,.16);ctx.restore();path([[-.61,-.20],[-.27,-.32]],'#fff4d0',.085);ctx.restore();ring(.56+gap,0,.25,.19);
    }
  }ctx.restore();
 };
 B.closureIcon=clasp=>{const c=document.createElement('canvas');c.width=144;c.height=96;c.className='closure-icon';B.drawClosure(c.getContext('2d'),clasp,72,44,39);return c;};
})();
