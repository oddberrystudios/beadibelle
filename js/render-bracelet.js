(function () {
    'use strict';
    const B = window.B, C = B.C, G = B.G, R = B.R, TAU = Math.PI * 2;
    R.drawBracelet = (ctx, d, w, h, rotation = 0, opts = {}) => {
        let l = G.layout(d, w, h, rotation, opts), { cx, cy, outer } = l;
        const visual=opts.settle?B.K.settle(l,d,w,h,rotation,opts.settle):l;
        let string = C.strings.find(s => s.id === d.string) || C.strings[0];
        for (let p of l.paths) {
            ctx.beginPath();
            ctx.arc(cx, cy, p.r, p.start, p.start + p.span);
            ctx.strokeStyle = '#6a4d482b';
            ctx.lineWidth = Math.max(2, outer * .025);
            ctx.stroke();
            ctx.strokeStyle = string.color;
            ctx.lineWidth = d.style === 'chain' ? outer * .02 : Math.max(1.5, outer * .018);
            ctx.stroke();
            if(d.style!=='chain'){
                ctx.strokeStyle='#fff7e68c';ctx.lineWidth=Math.max(.55,outer*.006);ctx.stroke();
                if(['pink','lav','mint','satin','braid'].includes(d.string)){
                    ctx.save();ctx.setLineDash([Math.max(1,outer*.014),Math.max(1,outer*.017)]);ctx.strokeStyle='#6e4c6947';ctx.lineWidth=Math.max(.6,outer*.008);ctx.stroke();ctx.restore();
                }
            }
            if (d.style === 'chain') {
                for (let a of l.anchors) {
                    ctx.save();
                    ctx.translate(a.x, a.y);
                    ctx.rotate(a.a + Math.PI / 2);
                    ctx.lineWidth = outer * .026;
                    ctx.strokeStyle = '#9e773e';
                    ctx.beginPath();
                    ctx.ellipse(0, 0, outer * .106, outer * .052, 0, 0, TAU);
                    ctx.stroke();
                    ctx.strokeStyle = string.color;
                    ctx.lineWidth = outer * .016;
                    ctx.stroke();
                    ctx.strokeStyle='#fff4d2a0';ctx.lineWidth=outer*.005;ctx.stroke();
                    ctx.restore();
                }
            }
            if (d.style === 'adjustable') {
                for (let sign of [-1, 1]) {
                    let a = p.start + (sign === 1 ? p.span : 0);
                    ctx.beginPath();
                    ctx.moveTo(cx + p.r * Math.cos(a), cy + p.r * Math.sin(a));
                    const turn=(x,y)=>[cx+x*Math.cos(rotation)-y*Math.sin(rotation),cy+x*Math.sin(rotation)+y*Math.cos(rotation)];
                    const control=turn(sign*outer*.2,-outer*1.02),end=turn(sign*outer*.55,-outer*1.29);
                    ctx.quadraticCurveTo(...control,...end);
                    ctx.lineWidth = outer * .025;
                    ctx.strokeStyle = string.color;
                    ctx.stroke();
                    // Optional end beads: their positions rotate with the cord, separate from strand capacity.
                    const endId=G.endBeads(d)[sign===-1?0:1];
                    if(endId){const bead=turn(sign*outer*.49,-outer*1.23),angle=Math.atan2(end[1]-control[1],end[0]-control[0]);R.drawMaterial(ctx,C.materials[endId],bead[0],bead[1],outer*.058,angle);}
                    // Small decorative knots on the ends of the cord.
                    ctx.beginPath();ctx.arc(...end,Math.max(1.8,outer*.026),0,TAU);ctx.fillStyle=string.color;ctx.fill();ctx.strokeStyle='#886171';ctx.lineWidth=.6;ctx.stroke();
                }
            }
        }
        for (let b of visual.beads) {
            if(opts.hideBead?.s===b.s && opts.hideBead?.i===b.i)continue;
            let m = C.materials[b.id], r = b.rad;
            if(opts.pattern&&b.s===opts.pattern.s&&opts.pattern.previous.strands[b.s][b.i]!==b.id){const count=d.strands[b.s].length,u=Math.max(0,Math.min(1,(opts.pattern.progress-b.i/Math.max(1,count)*.60)/.40));ctx.save();ctx.globalAlpha=.25+.75*u;R.drawMaterial(ctx,m,b.x,b.y-(1-u)*9,r*(.72+.28*u),b.a+Math.PI/2,false);ctx.restore();}else R.drawMaterial(ctx, m, b.x, b.y, r, b.a + Math.PI / 2, false);
            if (opts.selection?.type === 'bead' && opts.selection.s === b.s && opts.selection.i === b.i) {
                ctx.strokeStyle = '#fff0a5';
                ctx.lineWidth = 2.4;
                ctx.setLineDash([]);
                ctx.beginPath();
                ctx.arc(b.x, b.y, r * 1.23, 0, TAU);
                ctx.stroke();
                ctx.setLineDash([]);
            }
        }
        for (let c of visual.charms) {
            if(opts.hideCharm===c.i)continue;
            ctx.strokeStyle = '#8d673d';
            ctx.lineWidth = Math.max(1, outer * .013);
            ctx.beginPath();
            ctx.moveTo(c.ax, c.ay);
            ctx.lineTo(c.x, c.y);
            ctx.stroke();
            let mx = c.ax + (c.x - c.ax) * .35, my = c.ay + (c.y - c.ay) * .35;
            ctx.beginPath();
            ctx.ellipse(mx, my, outer * .027, outer * .044, c.a - Math.PI / 2, 0, TAU);
            ctx.strokeStyle = '#9d743e';
            ctx.lineWidth = outer * .027;ctx.stroke();
            ctx.strokeStyle = '#eac780';ctx.lineWidth = outer * .014;ctx.stroke();
            R.drawMaterial(ctx, C.charms[c.id], c.x, c.y, c.rad, c.a - Math.PI / 2, true);
            if (opts.selection?.type === 'charm' && opts.selection.i === c.i) {
                ctx.strokeStyle = '#fff0a5';
                ctx.lineWidth = 2;
                ctx.setLineDash([]);
                ctx.beginPath();
                ctx.arc(c.x, c.y, c.rad * 1.25, 0, TAU);
                ctx.stroke();
                ctx.setLineDash([]);
            }
        }
        // An open strand has visible ends instead of a pre-attached clasp.
        const closure=C.clasps.find(c=>c.id===d.clasp),open=Math.max(0,Math.min(1,opts.opening||0));
        if(open>0 && d.style!=='adjustable' && opts.closing){
            const p=l.paths[0],a=p.start,mid=a-(open*.36/2);
            B.drawClosure(ctx,closure,cx+p.r*Math.cos(mid),cy+p.r*Math.sin(mid),outer*.066,mid+Math.PI/2,open*2.0);
        }else if(open>0 && d.style!=='adjustable'){
            for(const p of l.paths){
                for(const a of [p.start,p.start+p.span]){
                    let pt=B.K.point(l,p,a);ctx.beginPath();ctx.arc(pt.x,pt.y,Math.max(2.8,outer*.035),0,TAU);ctx.fillStyle='#e9bf6c';ctx.fill();ctx.lineWidth=1;ctx.strokeStyle='#92663d';ctx.stroke();
                }
            }
        }else if(d.style==='adjustable'){
            B.drawClosure(ctx,closure,cx+outer*1.04*Math.sin(rotation),cy-outer*1.04*Math.cos(rotation),outer*.065,rotation,open);
        }else{
            let p=l.paths[0],a=p.start;
            B.drawClosure(ctx,closure,cx+p.r*Math.cos(a),cy+p.r*Math.sin(a),outer*.066,a+Math.PI/2,0);
            if(d.style==='double'){
                const inner=l.paths[1];ctx.strokeStyle='#be9855';ctx.lineWidth=Math.max(2,outer*.02);ctx.beginPath();ctx.moveTo(cx+p.r*Math.cos(a),cy+p.r*Math.sin(a));ctx.lineTo(cx+inner.r*Math.cos(a),cy+inner.r*Math.sin(a));ctx.stroke();
            }
        }
        if (opts.guides) {
            let s = opts.strand || 0, p = l.paths[s];
            if (p && d.style !== 'chain' && G.used(d, s) < G.cap(d)) {
                let end=B.K.end(l,s);ctx.beginPath();ctx.arc(end.x,end.y,Math.max(6,outer*.055),0,TAU);ctx.strokeStyle='#fff5db';ctx.lineWidth=2;ctx.stroke();
            }
            if(opts.anchorMode){
                for(let a of l.anchors.filter(a=>a.s===s&&G.canCharm(d,s,a.at,opts.movingCharm??-1))){
                    ctx.fillStyle='#fff5df';ctx.strokeStyle='#bd9659';ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(a.x,a.y,Math.max(4,outer*.035),0,TAU);ctx.fill();ctx.stroke();
                }
            }
            if(opts.drop){let p=opts.drop;ctx.beginPath();ctx.arc(p.x,p.y,Math.max(9,outer*.063),0,TAU);ctx.lineWidth=2.5;ctx.strokeStyle='#fff8dc';ctx.stroke();ctx.beginPath();ctx.arc(p.x,p.y,Math.max(7,outer*.05),0,TAU);ctx.strokeStyle='#8e397a';ctx.stroke();}
        }
        return l;
    };
    R.preview = (d, w = 300, h = 230, opts={}) => {
        let c = document.createElement('canvas');
        c.width = w * 2;
        c.height = h * 2;
        let ctx = c.getContext('2d');
        ctx.scale(2, 2);
        R.drawBracelet(ctx, d, w, h, opts.rotation||0, opts);
        c.className = 'bracelet-preview';
        return c;
    };
    R.sample = (ids, style = 'classic', charm = 'c_heart') => {
        let fake = { owned: Object.keys(C.items) }, d = G.newDesign(fake, style, 'S');
        if (style === 'chain') {
            [0, 4, 8].forEach(i => G.attach(d, 0, charm, i));
            return d;
        }
        for (let s = 0; s < d.strands.length; s++) {
            let i = 0;
            while (G.used(d, s) < G.cap(d)) {
                let id = ids[i++ % ids.length];
                if (!G.insert(d, s, id))
                    G.insert(d, s, 'sp00');
            }
        }
        G.attach(d, 0, charm, G.nextAnchor(d, 0));
        return d;
    };
    R.canvasFit = (canvas, draw) => {
        let rect = canvas.getBoundingClientRect(), w = Math.max(1, rect.width), h = Math.max(1, rect.height), dpi = Math.min(devicePixelRatio || 1, 2);
        if(canvas.width!==Math.round(w*dpi))canvas.width=Math.round(w*dpi);
        if(canvas.height!==Math.round(h*dpi))canvas.height=Math.round(h*dpi);
        let ctx = canvas.getContext('2d');
        ctx.setTransform(dpi,0,0,dpi,0,0);
        ctx.clearRect(0,0,w,h);
        return draw(ctx, w, h);
    };
})();
