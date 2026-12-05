/* Workshop controller: shared between commissions and Free Design. */
(function () {
    'use strict';
    const B = window.B, C = B.C, G = B.G, K = B.K, O = B.O, R = B.R, U = B.U, V = B.V, W = B.W = {};
    const el = U.el, btn = U.btn, add = U.add;
    let nodes = {}, drag = null, raf = 0, observer = null, motion = null, motionRAF = 0;
    const reduced=()=>s().settings.reduced||matchMedia('(prefers-reduced-motion: reduce)').matches;
    const s = () => B.state, w = () => B.work;
    const d = () => w().mode === 'free' ? s().free : s().active.designs[s().active.index];
    const current = () => w().mode === 'free' ? 0 : s().active.index;
    const snapshot = () => w().mode === 'free' ? G.clone(s().free) : {designs:G.clone(s().active.designs),index:s().active.index,strand:w().strand};
    const restore = x => {
        if (w().mode === 'free')
            s().free = x;
        else
            {s().active.designs=x.designs;s().active.index=x.index;w().strand=x.strand;}
    };
    const sessions={};
    W.resetSession=mode=>{if(mode)delete sessions[mode];else{delete sessions.free;delete sessions.craft;}if(!mode||B.work?.mode===mode)B.work=null;};
    function ensure(mode) {
        if (mode === 'free' && !s().free)
            s().free = G.newDesign(s());
        if(!sessions[mode]||mode==='craft'&&sessions[mode].orderId!==s().active?.order.id)
            sessions[mode] = { mode, orderId: s().active?.order.id || '', strand: 0, rotation: 0, selection: null, tab: mode==='craft'?'Order':'Beads', filter: mode==='craft'?'Order':'starter', page: 0, undo: [], redo: [], moveMode: false, replaceMode: false };
        B.work=sessions[mode];
        if(w().mode==='craft'){w().tab='Order';w().filter='Order';}
        else if (d().style === 'chain') w().tab = 'Charms';
        if (w().strand >= d().strands.length)
            w().strand = 0;
    }
    const guideOn=()=>s().settings.guide!==false||w().manualHint;
    const reference=()=>s().active.order.refs[current()];
    function strandDifference(strand=w().strand){return O.difference(reference(),d(),strand);}
    function guidance(){return w().mode==='craft'?strandDifference():null;}
    function advanceStrand(){
        if(w().mode!=='craft'||d().style!=='double'||s().settings.guide===false||w().selection||w().manualStrand)return;
        if(!strandDifference()){const next=d().strands.findIndex((_,i)=>!!strandDifference(i));if(next>=0)w().strand=next;}
    }
    function mutate(fn, sound = 'bead', finish) {
        stopMotion(true);
        nodes.pendingReady=null;
        let before = snapshot(), ok = fn();
        if (!ok || !G.valid(d(), s(), false)) {
            restore(before);
            U.toast('That change does not fit. Move or remove an attached charm if needed.', true);
            return false;
        }
        w().hintId=null;w().manualHint=false;w().hintMessage=null;
        if(w().mode==='free'){s().freeFinished=false;s().freeSaved=false;}
        w().undo.push(before);
        if (w().undo.length > 80)
            w().undo.shift();
        w().redo = [];
        U.save();
        if(sound)B.A.play(sound, finish);
        update();
        // Celebrate a genuinely matched strand, not just its capacity. Animated
        // placement consumes this cue at contact; immediate edits play it now.
        if(w().mode==='craft'&&d().style==='double'&&!nodes.pendingReady&&d().strands.some((_,i)=>O.difference(reference(),before.designs[before.index],i)&&!strandDifference(i)))nodes.pendingReady='strand';
        if(sound&&nodes.pendingReady){B.A.play(nodes.pendingReady);nodes.pendingReady=null;}
        return true;
    }
    function undo(redo = false) {
        stopMotion(true);
        let from = redo ? w().redo : w().undo, to = redo ? w().undo : w().redo;
        if (!from.length)
            return;
        to.push(snapshot());
        restore(from.pop());
        if(w().mode==='free'){s().freeSaved=false;s().freeFinished=false;}
        w().selection = null;w().hintId=null;w().manualHint=false;w().hintMessage=null;w().manualStrand=true;
        w().replaceMode = w().moveMode = false;
        U.save();
        if (w().strand >= d().strands.length)
            w().strand = 0;
        if(w().mode==='craft'){w().tab='Order';w().filter='Order';}
        else if (d().style === 'chain') w().tab = 'Charms';
        B.A.play(redo?'redo':'undo');
        render(w().mode);
    }
    function remove() {
        let a = w().selection;
        if (!a)
            return;
        const priorCharms=d().charms.length,previous=G.clone(d()),attached=a.type==='bead'&&d().charms.some(c=>c.strand===a.s&&c.at===a.i),pt=a.type==='charm'?nodes.layout?.charms.find(x=>x.i===a.i):nodes.layout?.beads.find(x=>x.s===a.s&&x.i===a.i),id=a.type==='charm'?d().charms[a.i]?.id:d().strands[a.s]?.[a.i];const rect=nodes.canvas?.getBoundingClientRect(),tray=nodes.grid?.getBoundingClientRect();
        const ok=mutate(() => {
            if (a.type === 'charm') {
                d().charms.splice(a.i, 1);
                return true;
            }
            return K.remove(d(), a.s, a.i);
        }, a.type==='charm'?'charmRemove':'remove');
        if(ok&&pt&&rect&&tray)flyPiece(id,a.type==='charm',{x:rect.left+pt.x,y:rect.top+pt.y},{x:tray.left+tray.width/2,y:tray.top+tray.height/2});
        if(ok&&a.type==='bead'&&d().charms.length<priorCharms)U.toast('Bead removed. A charm is back in the tray. Undo restores both.');else if(ok&&attached)U.toast('Bead removed. Its charm moved to a nearby bead. Undo restores both.');
        w().selection = null;w().replaceMode=false;w().moveMode=false;if(ok)w().manualStrand=false;
        if(ok&&a.type==='bead'&&nodes.canvas&&!reduced())animateMotion({remove:true,i:a.i,s:a.s,previous,duration:230});
        update();
    }
    function contact(m){if(!m||m.sounded||!m.sound)return;m.sounded=true;B.A.play(m.sound,m.finish);if(m.readyCue)B.A.play(m.readyCue);}
    function flyPiece(id,charm,from,to){
        if(reduced()||!from||!to||!id)return;const token=R.materialCanvas(id,charm),size=charm?46:40;
        token.className='return-piece';Object.assign(token.style,{position:'fixed',pointerEvents:'none',zIndex:80,width:size+'px',height:size+'px',left:from.x-size/2+'px',top:from.y-size/2+'px'});document.body.append(token);
        const a=token.animate([{transform:'translate(0,0) scale(1)',opacity:1},{transform:`translate(${to.x-from.x}px,${to.y-from.y}px) scale(.72)`,opacity:0}],{duration:220,easing:'cubic-bezier(.2,.7,.3,1)',fill:'both'});a.onfinish=()=>token.remove();a.oncancel=()=>token.remove();setTimeout(()=>token.remove(),350);
    }
    function moveBead(strand,from,to){const previous=G.clone(d());const ok=mutate(()=>G.move(d(),strand,from,to),'move');if(ok&&!reduced()){animateMotion({reorder:true,s:strand,from,to,previous,duration:230});update();}return ok;}
    function stopMotion(flush=false){if(flush&&motion)contact(motion);motion=null;cancelAnimationFrame(motionRAF);}
    function animateMotion(details){
        motion={...details,start:performance.now(),sounded:false};const session=w(),canvas=nodes.canvas;
        function frame(now){if(w()!==session||nodes.canvas!==canvas||!canvas.isConnected){stopMotion();return;}if(!motion)return;
            const t=Math.min(1,(now-motion.start)/motion.duration);
            if(motion.thread&&!motion.slid&&t>=.28){motion.slid=true;B.A.play('thread');}
            if(motion.pattern){const step=Math.floor(t*4);if(step>0&&step!==motion.step){motion.step=step;B.A.play('bead',motion.finish);}}
            if(t>=(motion.charm?.55:motion.pattern?.96:.94))contact(motion);
            if(t>=1){stopMotion(true);draw();return;}draw(now);motionRAF=requestAnimationFrame(frame);}
        motionRAF=requestAnimationFrame(frame);
    }
    function place(id, isCharm, at = null, strand = w().strand, origin = null) {
        if(B.closingOrder)return false;
        let sel = w().selection, success, target, thread=false;
        const oldDesign=G.clone(d()), animated=!!(origin&&nodes.canvas&&!reduced());
        const replacing=at===null&&w().replaceMode;
        if(replacing&&sel&&((sel.type==='charm')!==isCharm)){U.toast('Choose a matching material type to replace this piece.');return false;}
        if (isCharm) {
            let preferred;
            if(w().mode==='craft'&&at===null&&!replacing){const target=s().active.order.refs[current()].charms.find(c=>c.id===id&&c.strand===strand&&!d().charms.some(x=>x.id===c.id&&x.at===c.at&&x.strand===c.strand));if(!target){U.toast('This charm is not needed on this strand.');return false;}if(!G.canCharm(d(),strand,target.at)){const msg=d().style!=='chain'&&target.at>=d().strands[strand].length?`Add ${target.at+1-d().strands[strand].length} more beads before attaching ${C.charms[id].name}.`:'A nearby charm blocks this spot. Move or remove it first.';w().hintMessage=msg;update();U.toast(msg);return false;}preferred=target.at;}
            let anchor = at ?? preferred ?? (sel?.type === 'bead' && sel.s === strand && G.canCharm(d(),strand,sel.i) ? sel.i : G.nextAnchor(d(), strand));
            if (sel?.type === 'charm' && replacing) {
                target=sel.i;strand=d().charms[target].strand;
                success = mutate(() => {d().charms[target].id = id;return true;}, animated?null:'charm', 'metal');
            } else {
                target=d().charms.length;
                if(anchor<0){U.toast(d().style==='chain'?'Choose an unoccupied link.':'Thread some beads before attaching a charm.');return false;}
                success = mutate(() => G.attach(d(), strand, id, anchor), animated?null:'charm', 'metal');
            }
        } else {
            let m = C.materials[id];if(!m)return false;
            if(!replacing&&G.used(d(),strand)+m.units>G.cap(d())){U.toast('This strand is full. Remove a bead or use a smaller one.',true);return false;}
            if (sel?.type === 'bead' && replacing) {
                strand=sel.s;target=sel.i;
                success = mutate(() => G.replace(d(), strand, target, id), animated?null:'bead', m.finish);
            } else {
                target=at??d().strands[strand].length;thread=at===null;
                success = mutate(() => G.insert(d(), strand, id, target), animated?null:'bead', m.finish);
            }
        }
        if (success) {
            document.getElementById('toast').classList.remove('show');
            s().recentMaterials = [id, ...(s().recentMaterials || []).filter(x => x !== id)].slice(0, 24);
            U.save(); w().strand=strand;w().selection = null;w().replaceMode = w().moveMode = false;w().manualStrand=false;
            if(animated){
                if(replacing)B.A.play('replace');else B.A.play('pickup');
                animateMotion({sound:isCharm?'charm':'bead',finish:isCharm?'metal':C.materials[id].finish,readyCue:nodes.pendingReady,id,charm:isCharm,i:target,s:strand,origin,thread,duration:isCharm?540:thread?340:220,previous:oldDesign,insert:!isCharm&&!(sel?.type==='bead'&&replacing),replace:!isCharm&&sel?.type==='bead'&&replacing});
            } else if(nodes.pendingReady)B.A.play(nodes.pendingReady);
            nodes.pendingReady=null;
            update();
        }
        return success;
    }
    function selectedHit(x, y) {
        let l = nodes.layout;
        if (!l)
            return null;
        let choices = [...l.charms.map(c => ({ type: 'charm', i: c.i, s: c.strand, x: c.x, y: c.y, r: c.rad })), ...l.beads.map(b => ({ type: 'bead', i: b.i, s: b.s, x: b.x, y: b.y, r: b.rad }))];
        let hit = choices.map(c => ({ ...c, dist: Math.hypot(c.x - x, c.y - y) })).filter(c => c.dist <= Math.max(c.r * 1.45, 13)).sort((a, b) => a.dist - b.dist)[0];
        return hit ? { type: hit.type, i: hit.i, s: hit.s } : null;
    }
    function nearestAnchor(x, y, strand, valid = true) {
        let l = nodes.layout;
        return l?.anchors.filter(a => a.s === strand && (!valid || G.canCharm(d(), strand, a.at))).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
    }
    function insertion(x,y,strand){return K.insertion(d(),nodes.layout,x,y,strand);}
    function dropTarget(p,q){
        if(!p.inside||!nodes.layout)return null;
        const l=nodes.layout,strand=q.existing?.type==='bead'?q.existing.s:K.strandAt(l,p.x,p.y),path=l.paths[strand];
        if(Math.abs(Math.hypot(p.x-l.cx,p.y-l.cy)-path.r)>Math.max(24,l.outer*.25))return null;
        if(q.charm){let a=l.anchors.filter(a=>a.s===strand&&G.canCharm(d(),strand,a.at,q.existing?.i??-1)).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];return a?{...a,strand,index:a.at}:null;}
        if(!q.existing&&G.used(d(),strand)+C.materials[q.id].units>G.cap(d()))return null;
        let index=insertion(p.x,p.y,strand);return {...K.insertionPoint(d(),l,strand,index),strand,index};
    }
    function local(e) {
        let r = nodes.canvas.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top, inside: e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom };
    }
    function dragStart(e, id, charm, existing = null) {
        if(B.closingOrder)return;
        if (drag || e.button !== undefined && e.button !== 0)
            return;
        stopMotion(true);draw();
        drag = { x: e.clientX, y: e.clientY, id, charm, existing, moved: false, pointer: e.pointerId };
        try {
            e.currentTarget.setPointerCapture(e.pointerId);
        }
        catch {
        }
    }
    function dragMove(e) {
        if (!drag || e.pointerId !== drag.pointer)
            return;
        let q = drag;
        if(q.blank){if(Math.hypot(e.clientX-q.x,e.clientY-q.y)>7)q.moved=true;return;}
        if (!q.moved && Math.hypot(e.clientX - q.x, e.clientY - q.y) > 7) {
            q.moved = true;B.A.play('pickup');
            let ghost = document.getElementById('drag-ghost');
            ghost.replaceChildren(R.materialCanvas(q.id, q.charm));
            ghost.style.display = 'block';
        }
        if (q.moved) {
            let ghost = document.getElementById('drag-ghost');
            ghost.style.left = e.clientX + 'px';
            ghost.style.top = e.clientY + 'px';
            if(nodes.canvas?.isConnected){q.target=dropTarget(local(e),q);draw();}
        }
    }
    function dragEnd(e, cancel = false) {
        if (!drag || e.pointerId !== drag.pointer)
            return;
        let q = drag;
        drag = null;
        document.getElementById('drag-ghost').style.display = 'none';
        if (cancel || !nodes.canvas?.isConnected){draw();return;}
        if(q.blank){if(!q.moved){w().selection=null;w().replaceMode=w().moveMode=false;w().hintMessage=null;w().manualHint=false;w().hintId=null;update();}return;}
        if (!q.moved) {
            if (q.existing)
                onSelect(q.existing);
            else
                place(q.id, q.charm, null, w().strand, { x: q.x, y: q.y });
            return;
        }
        let p = local(e);
        let target=dropTarget(p,q);
        if(!target){
            // Dropping an existing piece back in the material tray removes it; an accidental off-mat drop does not.
            const tray=nodes.grid?.closest('.tray-side')?.getBoundingClientRect();
            if(q.existing&&tray&&e.clientX>=tray.left&&e.clientX<=tray.right&&e.clientY>=tray.top&&e.clientY<=tray.bottom){w().selection=q.existing;remove();}
            else {B.A.play('invalid');flyPiece(q.id,q.charm,{x:e.clientX,y:e.clientY},{x:q.x,y:q.y});U.toast('Drop onto the string or an available attachment point.');draw();}
            return;
        }
        const strand=target.strand;
        if(q.existing){
            const a=q.existing;
            if(a.type==='bead'){
                let i=target.index;if(i>a.i)i--;i=Math.max(0,Math.min(d().strands[a.s].length-1,i));
                if(i!==a.i)moveBead(a.s,a.i,i);
            }else if(d().charms[a.i].at!==target.index||d().charms[a.i].strand!==strand){mutate(()=>K.moveCharm(d(),a.i,target.index,strand),'charmMove','metal');}
            w().selection=null;w().replaceMode=w().moveMode=false;update();
        }else place(q.id,q.charm,target.index,strand,{x:e.clientX,y:e.clientY});
    }
    window.addEventListener('pointermove', dragMove);
    window.addEventListener('pointerup', e => dragEnd(e));
    window.addEventListener('pointercancel', e => dragEnd(e, true));
    W.cancelDrag = () => {
        drag = null;stopMotion();document.querySelectorAll('.return-piece').forEach(x=>x.remove());
        document.getElementById('drag-ghost').style.display = 'none';
    };
    function onSelect(hit) {
        w().hintId=null;w().manualHint=false;w().hintMessage=null;let a = w().selection;
        if (w().moveMode && a?.type === 'bead' && hit.type === 'bead' && a.s === hit.s) {
            if(a.i!==hit.i&&!moveBead(a.s,a.i,hit.i)){update();return;}
            w().moveMode = false;
            w().selection = null;
        }
        else {
            B.A.play('select');
            w().selection = a && a.type === hit.type && a.s === hit.s && a.i === hit.i ? null : hit;
            w().strand = hit.s;w().manualStrand=true;
            w().replaceMode = w().moveMode = false;
        }
        update();
    }
    function draw(now=performance.now()) {
        if (!nodes.canvas?.isConnected)
            return;
        if(nodes.refCanvas&&nodes.refRotation!==w().rotation){
            const c=nodes.refCanvas,ctx=c.getContext('2d');ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,c.width/2,c.height/2);R.drawBracelet(ctx,reference(),c.width/2,c.height/2,w().rotation,{opening:1});nodes.refRotation=w().rotation;
        }
        nodes.layout = R.canvasFit(nodes.canvas, (ctx, W, H) => {
            const displayScale=1.12;
            nodes.canvas.parentElement.style.setProperty('--cushion-width',Math.min(W*.96,H*1.35)+'px');
            const l=R.drawBracelet(ctx,d(),W,H,w().rotation,{opening:1,displayScale,settle:motion&&(motion.insert||motion.replace||motion.remove||motion.reorder)?{...motion,progress:Math.max(0,Math.min(1,(now-motion.start)/170))}:null,selection:w().selection,guides:true,strand:drag?.target?.strand??w().strand,anchorMode:(w().mode==='free'&&w().tab==='Charms'&&d().style!=='chain')||!!(drag?.charm&&drag.moved),movingCharm:drag?.existing?.type==='charm'?drag.existing.i:-1,drop:drag?.target,hideBead:motion&&!motion.charm&&!motion.remove&&!motion.pattern&&!motion.reorder?motion:null,hideCharm:motion?.charm?motion.i:undefined,pattern:motion?.pattern?{...motion,progress:Math.max(0,Math.min(1,(now-motion.start)/motion.duration))}:null});
            if(w().mode==='craft'&&(s().settings.guide!==false||w().manualHint)&&!motion&&!drag){
                const diff=guidance();
                if(diff){
                    const wrong=diff.type==='replace'||diff.type==='remove'?l.beads.find(b=>b.s===diff.s&&b.i===diff.i):diff.type==='removeCharm'?l.charms.find(c=>c.i===diff.i):null;
                    if(wrong){ctx.beginPath();ctx.arc(wrong.x,wrong.y,Math.max(9,wrong.rad*1.45),0,Math.PI*2);ctx.strokeStyle='#a52455';ctx.lineWidth=2.5;ctx.stroke();}
                }
            }
            if(motion&&!motion.remove&&!motion.pattern&&!motion.reorder)K.motion(ctx,l,motion,nodes.canvas.getBoundingClientRect(),now);
            return l;
        });
    }
    function update() {
        if (!nodes.canvas?.isConnected)
            return;
        advanceStrand();
        draw();
        let design = d(), st = w().strand, used = design.style === 'chain' ? design.charms.length : G.used(design, st) / 2, cap = design.style === 'chain' ? 6 : G.cap(design) / 2;
        nodes.status.replaceChildren(el('span', '', used===0&&w().mode==='free' ? (design.style==='chain'?'Pick a charm':design.style==='double'?`Decorate strand ${st+1}`:'Tap a bead') : ''));
        nodes.progress.setAttribute('aria-label',`${used} / ${cap} ${design.style==='chain'?'charms':'bead space'}`);
        nodes.progress.firstChild.style.width = (used / cap * 100) + '%';
        if (nodes.requirements) {
            const previous=nodes.requirements.querySelectorAll('.done').length;
            nodes.requirements.replaceChildren();
            let a = s().active;
            a.order.reqs.forEach(r => {
                if (r.type === 'package')
                    return;
                let done = O.check(r, a.designs, a.box);
                nodes.requirements.append(add(el('div', 'requirement' + (done ? ' done' : '')), el('span', 'mark', done ? '✓' : '○'), el('span', '', O.label(r))));
            });
            if (a.order.reqs.some(r => r.type === 'package'))
                nodes.requirements.append(add(el('div', 'requirement'), el('span', 'mark', '◇'), el('span', '', 'Gift packaging at delivery')));
            if(nodes.reqSummary)nodes.reqSummary.textContent=`Request · ${a.order.reqs.filter(r=>r.type!=='package'&&O.check(r,a.designs,a.box)).length}/${a.order.reqs.filter(r=>r.type!=='package').length} ✓`;
            if(nodes.initialized&&nodes.requirements.querySelectorAll('.done').length>previous&&G.used(design,st)>0)nodes.pendingReady='strand';
            const ref=a.order.refs[current()], placed=design.strands.flat().length+design.charms.length,total=ref.strands.flat().length+ref.charms.length;
            nodes.ready.textContent = O.ready(a.order, a.designs, s(), a.box, false) ? 'Ready to finish!' : O.matches(design,ref)?'This bracelet matches!':`${placed} / ${total} pieces placed`;
            nodes.ready.className = O.ready(a.order, a.designs, s(), a.box, false) ? 'tag green' : 'muted';
        }
        const ready=w().mode==='craft'?O.ready(s().active.order,s().active.designs,s(),s().active.box,false):K.finishable(design,s());
        if(nodes.finish){if(ready&&!nodes.finish.classList.contains('ready-finish')&&nodes.initialized)nodes.pendingReady='ready';nodes.finish.classList.toggle('ready-finish',ready);nodes.finish.classList.toggle('not-ready',!ready);nodes.finish.textContent=w().mode==='craft'?(ready?'Finish bracelet ✓':s().active.designs.length===2&&O.matches(design,s().active.order.refs[current()])?'Next bracelet':'Check bracelet'):(ready?'Finish bracelet ✓':'Finish bracelet');}
        nodes.undo.disabled = !w().undo.length;
        nodes.redo.disabled = !w().redo.length;
        nodes.remove.disabled = !w().selection;
        nodes.replace.disabled = !w().selection;
        nodes.move.disabled = !w().selection || w().selection.type !== 'bead';
        nodes.replace.classList.toggle('selected', w().replaceMode);
        nodes.move.classList.toggle('selected', w().moveMode);
        nodes.canvas.closest('.mat').classList.toggle('editing', !!w().selection);
        nodes.canvas.closest('.mat').classList.toggle('has-pieces',used>0);
        nodes.selectionLabel.textContent = w().selection ? (w().selection.type === 'bead' ? C.materials[design.strands[w().selection.s]?.[w().selection.i]]?.name : C.charms[design.charms[w().selection.i]?.id]?.name) || 'Selected' : design.style === 'chain' ? 'Tap a charm to attach it' : w().mode === 'craft' ? 'Match the reference' : 'Tap to thread · drag to insert';
        if(!w().selection&&w().mode==='free'){nodes.selectionLabel.textContent=used>=cap?(design.style==='chain'?'Charm chain is full':design.style==='double'?`Strand ${st+1} is full`:'Bracelet is full'):design.style==='chain'?'Tap a charm or drag it to a link':design.style==='adjustable'?'Thread beads onto the cord · leave space if you like':design.style==='double'?`Decorate strand ${st+1} · switch strands anytime`:'Tap to thread · drag to insert';}
        if(w().mode==='craft'){
            const diff=guidance();
            if(!w().selection)nodes.selectionLabel.textContent=O.matches(design,reference())?'Matches the reference ✓':!guideOn()?'Match the reference':diff?(diff.type==='add'?'Next: '+C.materials[diff.id].name:diff.type==='addCharm'?'Next: '+C.charms[diff.id].name:'Check the pattern · Hint'):(O.matches(design,reference())?'Matches the reference ✓':'Strand matches · choose the other strand');
            const usedCounts=O.materials(design),needed=O.materials(s().active.order.refs[current()]);
            nodes.grid?.querySelectorAll('[data-material]').forEach(b=>{const id=b.dataset.material,n=usedCounts.get(id)||0,m=needed.get(id)||0;const label=b.querySelector('.order-quantity');if(label){const newlyMet=n===m&&!b.classList.contains('quantity-met');label.textContent=`${n}/${m}${n===m?' ✓':''}`;if(newlyMet&&nodes.initialized&&!reduced())label.animate([{transform:'scale(1)'},{transform:'scale(1.12)'},{transform:'scale(1)'}],{duration:200});}b.classList.toggle('quantity-met',n===m);b.classList.toggle('quantity-over',n>m);});
            if((w().hintId||s().settings.guide!==false&&diff?.id)){nodes.grid?.querySelectorAll('.hinted').forEach(b=>b.classList.remove('hinted'));nodes.grid?.querySelector(`[data-material="${w().hintId||diff?.id}"]`)?.classList.add('hinted');}else nodes.grid?.querySelectorAll('.hinted').forEach(b=>b.classList.remove('hinted'));
            if(nodes.nextPiece){nodes.nextPiece.textContent=!guideOn()?'':nodes.selectionLabel.textContent;}
        }
        if(w().selection){
            if(w().replaceMode)nodes.selectionLabel.textContent='Choose a replacement from the tray';
            else if(w().moveMode)nodes.selectionLabel.textContent='Tap another bead on this strand';
            else nodes.selectionLabel.textContent+=' · Choose an edit action';
        }
        if(w().hintMessage)nodes.selectionLabel.textContent=w().hintMessage;
        nodes.move.hidden=w().selection?.type!=='bead';
        nodes.initialized=true;
        if (nodes.strandBtns)
            nodes.strandBtns.forEach((b, i) => {b.classList.toggle('selected', i === w().strand);b.classList.toggle('strand-active',i===w().strand);b.textContent=`Strand ${i+1}${(w().mode==='craft'?JSON.stringify(design.strands[i])===JSON.stringify(s().active.order.refs[current()].strands[i])&&JSON.stringify(design.charms.filter(c=>c.strand===i).map(c=>`${c.at}:${c.id}`).sort())===JSON.stringify(s().active.order.refs[current()].charms.filter(c=>c.strand===i).map(c=>`${c.at}:${c.id}`).sort()):false)?' ✓':''}`;b.setAttribute('aria-label','Strand '+(i+1));b.setAttribute('aria-pressed',String(i===w().strand));});
    }
    function colorFamily(hex) {
        let v = parseInt(hex.slice(1), 16), r = (v >> 16) / 255, g = ((v >> 8) & 255) / 255, b = (v & 255) / 255, max = Math.max(r, g, b), min = Math.min(r, g, b), delta = max - min;
        if (max>.87 && min>.77 && delta<.18 && r>=g && g>=b) return 'Ivory / white';
        if (delta < .09)
            return max > .78 ? 'Ivory / white' : 'Neutral';
        let hue = delta === 0 ? 0 : max === r ? ((g - b) / delta + 6) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
        hue *= 60;
        if (hue < 20 || hue >= 330)
            return 'Pink / red';
        if (hue < 48)
            return 'Peach / gold';
        if (hue < 70)
            return 'Yellow';
        if (hue < 170)
            return 'Green / mint';
        if (hue < 250)
            return 'Blue / aqua';
        return 'Purple / lilac';
    }
    function filterList() {
        if(w().mode==='craft')return [...O.materials(s().active.order.refs[current()]).keys()].map(id=>C.materials[id]||C.charms[id]);
        let mode = w().tab;
        let list = mode === 'Charms' ? C.charmList(s()) : C.materialList(s()).filter(m => mode === 'Extras' ? m.shape === 'spacer' : m.shape !== 'spacer');
        if (w().filter === 'Recent') {
            const recent = s().recentMaterials || [];
            list = list.filter(m => recent.includes(m.id)).sort((a,b)=>recent.indexOf(a.id)-recent.indexOf(b.id));
        } else if (w().filter === 'Order') {
            const ids = new Set((s().active?.order.refs || []).flatMap(d => [...d.strands.flat(), ...d.charms.map(c=>c.id)]));
            list = list.filter(m => ids.has(m.id));
        } else if (w().filter === 'Favourites')
            list = list.filter(m => s().favorites.includes(m.id));
        else if (w().filter.startsWith('shape:'))
            list = list.filter(m => m.shape === w().filter.slice(6));
        else if (w().filter.startsWith('color:'))
            list = list.filter(m => colorFamily(m.color) === w().filter.slice(6));
        else if (w().filter !== 'All')
            list = list.filter(m => m.finish === w().filter || m.pack === w().filter);
        return list;
    }
    function traySize(length) {
        if(w().mode==='craft'){
            // Three or fewer supplies form a tidy vertical rack; more use a compact grid.
            const cols=length<=3?1:length<=6?2:3;
            const rows=Math.min(4,Math.max(1,Math.ceil(length/cols)));
            return {cols,rows,n:cols*rows};
        }
        const compact=innerHeight<=420,cols=compact||innerHeight<540?2:3;
        const rows=innerHeight<300?1:compact?2:3;
        return {cols,rows,n:cols*rows};
    }
    function tray() {
        let grid = nodes.grid;
        grid.replaceChildren();
        let list=filterList(),{cols,rows,n}=traySize(list.length);
        grid.dataset.count=String(list.length);grid.style.setProperty("--rack-count",String(Math.max(1,list.length)));
        grid.classList.toggle('supply-rack',w().mode==='craft'&&list.length<=3);
        let pages = Math.max(1, Math.ceil(list.length / n));
        w().page = Math.max(0,Math.min(w().page, pages - 1));
        grid.style.gridTemplateColumns = `repeat(${cols},minmax(0,1fr))`;
        grid.style.gridTemplateRows = `repeat(${rows},minmax(0,1fr))`;
        nodes.page.textContent = `${w().page + 1} / ${pages}`;nodes.page.parentElement.hidden=pages===1;
        nodes.prev.disabled = w().page === 0;
        nodes.next.disabled = w().page === pages - 1;
        list.slice(w().page * n, (w().page + 1) * n).forEach(m => {
            let isCharm=!!C.charms[m.id];
            let b = el('button', 'tile');
            b.type = 'button';
            b.title = m.name + ' — tap to add; right-click to favourite';
            b.setAttribute('aria-label', m.name);
            b.dataset.material = m.id;
            b.append(R.materialCanvas(m.id, isCharm), el('span', 'tile-label', m.name));
            if(w().mode==='craft'){const count=O.materials(d()).get(m.id)||0,need=O.materials(s().active.order.refs[current()]).get(m.id)||0;b.append(el('span','order-quantity',`${count}/${need}${count===need?' ✓':''}`));b.classList.toggle('quantity-met',count===need);b.classList.toggle('quantity-over',count>need);}
            if (w().mode!=='craft'&&s().favorites.includes(m.id))
                b.append(el('span', 'star', '★'));
            b.addEventListener('pointerdown', e => dragStart(e, m.id, isCharm));
            b.addEventListener('click', e => {
                if (e.detail === 0) {const rect=b.getBoundingClientRect();place(m.id,isCharm,null,w().strand,{x:rect.x+rect.width/2,y:rect.y+rect.height/2});}
            });
            b.addEventListener('contextmenu', e => {
                e.preventDefault();
                if(w().mode==='free')toggleFavorite(m.id);
            });
            grid.append(b);
        });
        if (!list.length)
            grid.append(el('p', 'muted', 'No matching materials.'));
        if(w().mode==='free'&&nodes.swatches){const available=w().tab==='Charms'?C.charmList(s()):C.materialList(s()).filter(m=>w().tab==='Extras'?m.shape==='spacer':m.shape!=='spacer');nodes.swatches.querySelectorAll('button').forEach(b=>{b.disabled=b.dataset.filter!=='All'&&!available.some(m=>'color:'+colorFamily(m.color)===b.dataset.filter);});}
        nodes.filter.value = w().filter;
        if(nodes.swatches) nodes.swatches.querySelectorAll('button').forEach(b=>{b.classList.toggle('current',b.dataset.filter===w().filter);b.setAttribute('aria-pressed',String(b.dataset.filter===w().filter));});
        if(nodes.quick){const c=nodes.quick.querySelector('.compact-colours');if(c)c.textContent=w().filter.startsWith('color:')?w().filter.slice(6):'Colours';}
        if(nodes.quick) nodes.quick.querySelectorAll('button[data-filter]').forEach(b=>{b.classList.toggle('selected',b.dataset.filter===w().filter);b.setAttribute('aria-pressed',String(b.dataset.filter===w().filter));});
        nodes.tabs.forEach(b => b.classList.toggle('active', b.dataset.tab === w().tab));
        if(w().mode==='craft'){const id=w().hintId||(s().settings.guide!==false?guidance()?.id:null);if(id)grid.querySelector(`[data-material="${id}"]`)?.classList.add('hinted');}
    }
    function toggleFavorite(id) {
        if (s().favorites.includes(id))
            s().favorites = s().favorites.filter(x => x !== id);
        else
            s().favorites.push(id);
        U.save();
        tray();
        B.A.play('favorite');
        U.toast(s().favorites.includes(id) ? 'Added to favourite materials.' : 'Removed from favourites.');
    }
    function chooseTab(t) {
        if(w().mode==='craft'){w().tab='Order';w().filter='Order';tray();update();return;}
        const priorFilter=w().filter;
        w().tab = t;
        w().filter = 'All';
        w().page = 0;
        let opts = [{ id: 'All', name: 'All materials' }, { id: 'Favourites', name: 'Favourites' }, { id: 'Recent', name: 'Recently used' }];
        if(w().mode==='craft') opts.push({id:'Order',name:'Order materials'});
        if (t === 'Beads')
            opts.push(...[...new Set(C.materialList(s()).filter(m => m.shape !== 'spacer').map(m => m.finish))].map(f => ({ id: f, name: f[0].toUpperCase() + f.slice(1) })));
        if (t === 'Beads' || t === 'Charms' || t === 'Extras') {
            let list = t === 'Charms' ? C.charmList(s()) : C.materialList(s()).filter(m => t==='Extras'?m.shape==='spacer':m.shape !== 'spacer');
            opts.push({ id: 'starter', name: 'Collection: Starter supplies' }, ...C.packs.filter(p => list.some(m=>m.pack===p.id)).map(p => ({ id: p.id, name: 'Collection: ' + p.name })), ...[...new Set(list.map(m => m.shape))].sort().map(x => ({ id: 'shape:' + x, name: 'Shape: ' + x })), ...[...new Set(list.map(m => colorFamily(m.color)))].sort().map(x => ({ id: 'color:' + x, name: 'Colour: ' + x })));
        }
        if(opts.some(x=>x.id===priorFilter))w().filter=priorFilter;
        nodes.filter.replaceChildren(...opts.map(x => {
            let o = el('option', '', x.name);
            o.value = x.id;
            return o;
        }));
        tray();
        update();
    }
    function hint() {
        const a=s().active;if(!a)return;B.A.play('hint');
        let i=current(),diff=guidance()||O.difference(a.order.refs[i],d());
        if(!diff){let j=a.designs.findIndex((x,k)=>!O.matches(x,a.order.refs[k]));if(j>=0){a.index=j;w().strand=0;w().selection=null;w().hintId=null;w().hintMessage=null;w().manualHint=false;w().manualStrand=false;w().page=0;render('craft');return hint();}U.toast('All details match. Close your bracelet!');return;}
        w().selection=null;w().replaceMode=w().moveMode=false;w().strand=diff.s??0;w().manualStrand=true;
        let msg='',id=diff.id;
        if(diff.type==='foundation'){
            const ref=a.order.refs[i];
            msg='The bracelet foundation differs from the order. Start this order again to restore it.';
        }else if(diff.type==='remove'||diff.type==='replace'){
            w().selection={type:'bead',s:diff.s,i:diff.i};
            if(diff.type==='replace'&&G.used(d(),diff.s)-C.materials[d().strands[diff.s][diff.i]].units+C.materials[id].units<=G.cap(d())){w().replaceMode=true;msg=`Replace the selected bead with ${C.materials[id].name}.`;}
            else{msg='Remove the highlighted bead, then follow the reference.';id=null;}
        }else if(diff.type==='add'){
            if(G.used(d(),diff.s)+C.materials[id].units>G.cap(d())){w().selection={type:'bead',s:diff.s,i:d().strands[diff.s].length-1};msg='Remove the highlighted bead to make room.';id=null;}
            else msg=`Thread ${C.materials[id].name} next.`;
        }else if(diff.type==='removeCharm'){w().selection={type:'charm',s:diff.s,i:diff.i};msg='Remove the selected charm; it is not in this position.';id=null;}
        else if(diff.type==='addCharm'){msg=`Attach ${C.charms[id].name} ${d().style==='chain'?'at link':'after bead'} ${diff.at+1}.`;if(d().style!=='chain')w().selection={type:'bead',s:diff.s,i:diff.at};}
        w().manualHint=true;w().hintMessage=msg;w().hintId=id||null;if(id){const list=filterList(),idx=list.findIndex(m=>m.id===id),{n}=traySize(list.length);if(idx>=0)w().page=Math.floor(idx/n);tray();}
        update();if(nodes.selectionLabel)nodes.selectionLabel.textContent=msg;if(id)nodes.grid.querySelector(`[data-material="${id}"]`)?.classList.add('hinted');U.toast(msg);
    }
    function rotate() {
        stopMotion();
        let start = w().rotation, delta = Math.PI / 4, session = w(), canvas = nodes.canvas;
        if (s().settings.reduced||matchMedia('(prefers-reduced-motion: reduce)').matches) {
            w().rotation += delta;
            draw();
            return;
        }
        cancelAnimationFrame(raf);
        let begin = performance.now();
        function frame(now) {
            if (w() !== session || nodes.canvas !== canvas || !canvas.isConnected)
                return;
            let t = Math.min(1, (now - begin) / 220);
            session.rotation = start + delta * (1 - (1 - t) ** 3);
            draw();
            if (t < 1)
                raf = requestAnimationFrame(frame);
        }
        raf = requestAnimationFrame(frame);
    }
    function tools() {
        let body = el('div', 'stack');
        function act(name, desc, fn) {
            body.append(add(el('div', 'row between'), add(el('div', 'stack grow'), el('b', '', name), el('small', '', desc)), btn('Use', () => {
                U.close();
                fn();
            }, 'secondary')));
        }
        if(w().mode==='free'&&d().style!=='chain'){
        function pattern(kind){
            const preview=K.pattern(d(),s(),w().strand,kind);
            if(!preview){U.toast('This pattern will not fit with your attached charms.',true);return;}
            if(JSON.stringify(preview)===JSON.stringify(d())){U.toast('Your strand already matches this pattern.');return;}
            const body=add(el('div','pattern-preview'),R.preview(preview,320,240,{opening:1}),el('p','','Apply this pattern? Undo can restore your previous bracelet.'));
            U.modal('Preview pattern',body,[btn('Cancel',U.close),btn('Apply pattern',()=>{U.close();w().selection=null;w().replaceMode=w().moveMode=false;const previous=G.clone(d()),strand=w().strand;if(mutate(()=>{Object.assign(d(),preview);return true;},'pattern')&&!reduced()){animateMotion({pattern:true,previous,s:strand,duration:480,finish:C.materials[preview.strands[strand][0]]?.finish||'acrylic'});update();}},'primary')]);
        }
        act('Fill remaining', 'Repeat the last bead to fill free space.',()=>pattern('fill'));
        act('Mirror', 'Copy the beginning of this strand in reverse.',()=>pattern('mirror'));
        act('Repeat pattern', 'Repeat the first two beads to fill this strand.',()=>pattern('repeat'));
        act('Swap matching beads', 'Replace all copies of a selected bead with another material.', () => {
            let a = w().selection;
            if (!a || a.type !== 'bead')
                return U.toast('Select a bead first.');
            let old = d().strands[a.s][a.i], list = C.materialList(s()).filter(m => m.id !== old && m.units === C.materials[old].units), select = U.select(list, list[0]?.id, () => {
            });
            U.modal('Swap matching beads', add(el('div', 'stack'), el('p', '', 'Replace every matching bead on this strand with:'), select), [btn('Cancel', U.close), btn('Swap', () => {
                    U.close();
                    mutate(() => {
                        d().strands[a.s] = d().strands[a.s].map(id => id === old ? select.value : id);
                        return true;
                    });
                }, 'primary')]);
        });
        if (w().mode === 'craft' && s().active.designs.length === 2)
            act('Copy other bracelet', 'Use the other bracelet as a starting point for this one.', () => {
                let src = s().active.designs[1 - current()];
                if (src.style !== d().style || src.size !== d().size)
                    return U.toast('These foundations are different.');
                mutate(() => {
                    Object.assign(d(), G.clone(src));
                    return true;
                });
                w().selection = null;
                update();
            });
        if(w().selection?.type==='bead')act('Move selected bead', 'Tap another bead on this strand to move it there.',()=>{w().moveMode=true;w().replaceMode=false;U.toast('Tap another bead on this strand.');update();});
        act('Favourite selected piece', 'Keep a material in your favourites tray.', () => {
            let a = w().selection;
            if (!a)
                return U.toast('Select a bead or charm first.');
            toggleFavorite(a.type === 'bead' ? d().strands[a.s][a.i] : d().charms[a.i].id);
        });
        }
        act('Clear design', 'Remove all materials; Undo can restore them.', () => U.confirm('Clear bracelet?', 'You can undo this action.', () => {
            w().selection=null;w().replaceMode=w().moveMode=false;
            mutate(() => {
                let v = d();
                v.strands = v.strands.map(() => []);
                v.charms = [];
                if(v.ends)v.ends=[null,null];
                return true;
            }, 'remove');
            w().selection = null;
            update();
        }, 'Clear'));
        U.modal('Crafting tools', body);
    }
    function fields() {
        return B.optionsPanel({design:d,state:s,change:(next)=>{w().selection=null;w().replaceMode=false;return mutate(()=>{Object.assign(d(),next);return true;},'select');},styleChanged:(style)=>{w().strand=0;w().tab=style==='chain'?'Charms':'Beads';w().filter='All';w().page=0;render('free');},template:()=>{
            const v=d(),n=G.newDesign(s(),v.style,v.size);n.string=v.string;n.clasp=v.clasp;
            if(v.style==='chain'){G.attach(n,0,'c_heart',0);G.attach(n,0,'c_star',4);}
            else for(let i=0;i<n.strands.length;i++){let k=0;while(G.used(n,i)<G.cap(n)){let id=['a0','p9','a8','sp00'][k++%4];if(!G.insert(n,i,id))G.insert(n,i,'sp00');}if(i===0)G.attach(n,i,'c_heart',G.nextAnchor(n,i));}
            w().selection=null;mutate(()=>{Object.assign(v,n);return true;},'click');render('free');
        }});
    }
    function finish() {
        if(w().mode==='craft'){
            const a=s().active;
            if(!O.matches(d(),a.order.refs[current()])){hint();return;}
            if(!O.ready(a.order,a.designs,s(),a.box,false)){let next=a.designs.findIndex((x,i)=>!O.matches(x,a.order.refs[i]));if(next>=0){a.index=next;w().strand=0;w().selection=null;w().hintId=null;w().hintMessage=null;w().manualHint=false;w().manualStrand=false;w().replaceMode=w().moveMode=false;w().page=0;U.save();render('craft');}return;}
            B.F.finishOrder(a);return;
        }
        if(!K.finishable(d(),s())){
            let missing=d().strands.findIndex(a=>!a.some(id=>C.materials[id].shape!=='spacer'));
            if(missing>=0){w().strand=missing;w().selection=null;update();}
            U.toast(d().style==='chain'?'Choose at least one charm.':'Add at least one bead to each strand before finishing.',true);return;
        }
        B.F.closure(d(),id=>d().clasp===id||mutate(()=>{d().clasp=id;return true;},'click'),()=>{B.A.play('win');B.F.revealFree();});
    }
    function goPack() {
        B.go('pack');
    }
    function saveDesign() {
        if(B.S.freeMatchesSaved(s())&&B.S.storage){U.toast('This bracelet is already saved.');return;}
        if (!B.F.hasPieces(d())) {
            U.toast('Add a material to your bracelet first.', true);
            return;
        }
        const existing=s().collection.find(e=>e.id===s().freeSaveId);
        {const name=existing?.name||'My Bracelet ' + (s().collection.length + 1);
            if (SafeSave(name)) {
                U.toast('Saved to My Collection!');
                B.A.play('save');
            }
            else if(B.S.storage!==false)
                U.toast('Your collection is full.', true);
        }
    }
    function SafeSave(name) {
        let ok = U.commit(x=>B.S.saveFree(x,name,true));
        if(ok&&w().mode==='free')s().freeSaved=true;
        
        return ok;
    }
    function render(mode) {
        ensure(mode);
        W.cancelDrag();
        if (observer)
            observer.disconnect();
        nodes = {};
        if(mode==='craft'){s().active.stage='craft';}else{s().freeFinished=false;}
        let a = s().active, design = d(), theme = C.themes.find(t => t.id === s().theme) || C.themes[0], e = U.screen('craft', mode === 'free' ? 'Free Design' : a.order.name, () => B.go(mode === 'free' ? 'home' : 'orders'));
        e.classList.toggle('left-mode', s().settings.left);
        e.classList.toggle('free-mode',mode==='free');
        if(mode==='free')e.querySelector('.topbar .left').append(btn('+ New Bracelet',B.F.quickNew,'secondary new-bracelet','New Bracelet'));
        e.classList.toggle('first-commission',mode==='craft'&&s().completed===0);
        e.style.setProperty('--wood', theme.wood);
        e.style.setProperty('--mat', theme.mat);
        e.style.setProperty('--accent', theme.accent);
        let main = el('div', 'craft-main'), left = el('aside', 'order-side panel'), mat = el('section', 'mat'), right = el('aside', 'tray-side panel');
        if (mode === 'craft') {
            left.append(el('h3','request-title','Make this'));
            let art = el('button', 'side-art');
            art.type = 'button';
            art.setAttribute('aria-label', 'Enlarge reference bracelet');
            art.title = 'View bracelet and all requirements';
            nodes.refCanvas=R.preview(a.order.refs[current()],210,160,{opening:1,rotation:w().rotation});nodes.refRotation=w().rotation;art.append(nodes.refCanvas);
            art.onclick = () => {
                let wrap = add(el('div', 'display-art'), R.preview(a.order.refs[current()], 450, 330,{opening:1,rotation:w().rotation}));
                wrap.style.height = 'min(45vh,300px)';
                let list=el('div','expanded-requirements');a.order.reqs.forEach(r=>list.append(add(el('div','requirement'+(O.check(r,a.designs,a.box)?' done':'')),el('span','mark',O.check(r,a.designs,a.box)?'✓':'○'),el('span','',O.label(r)))));const seq=el('div','reference-sequence');const ref=a.order.refs[current()];ref.strands.forEach((strand,j)=>{if(!strand.length)return;seq.append(el('b','',`Strand ${j+1} · clockwise from the starting end`));let row=el('div','sequence-row');strand.forEach((id,k)=>{let cell=el('span','sequence-piece'+(d().strands[j][k]===id?' matched':''));cell.append(R.materialCanvas(id,false),el('small','',String(k+1)));cell.title=C.materials[id].name;row.append(cell);});seq.append(row);});if(ref.charms.length)seq.append(el('small','',ref.charms.map(c=>`${C.charms[c.id].name} · ${ref.style==='chain'?'link':'bead'} ${c.at+1}${ref.style==='double'?' / strand '+(c.strand+1):''}`).join(' · ')));U.modal('Order reference',add(el('div','stack'),add(el('div','reference-details'),wrap,list),seq));
            };
            art.append(el('span','reference-zoom'));left.append(art);
            nodes.requirements = el('div', 'requirements');
            nodes.ready = el('small', 'muted');nodes.nextPiece=el('small','next-piece');
            nodes.reqSummary=btn('View requirements',()=>art.onclick(),'secondary smallbtn req-summary');nodes.reqSummary.classList.toggle('many-reqs',a.order.reqs.length>1);
            left.append(nodes.ready,btn('Hint',hint,'secondary order-hint'));nodes.requirements.hidden=true;nodes.reqSummary.hidden=true;nodes.nextPiece.hidden=true;
            if (a.designs.length === 2)
                left.append(add(el('div', 'row'), ...a.designs.map((x, i) => btn('Bracelet ' + (i + 1), () => {
                    a.index = i;w().hintId=null;w().hintMessage=null;w().manualHint=false;w().manualStrand=false;w().replaceMode=w().moveMode=false;
                    w().strand = 0;
                    w().selection = null;w().page=0;U.save();
                    render(mode);
                }, 'secondary smallbtn' + (i === a.index ? ' selected' : '')))));

        }
        else {
            left.classList.add('free-rail');
        }
        let toolbar = el('div', 'mat-tools'), lt = el('div', 'row'), rt = el('div', 'row');toolbar.setAttribute('role','group');toolbar.setAttribute('aria-label','Crafting tools');
        nodes.undo = btn('↶', () => undo(), 'secondary icon', 'Undo');
        nodes.redo = btn('↷', () => undo(true), 'secondary icon', 'Redo');
        lt.append(nodes.undo, nodes.redo,btn('↻',rotate,'secondary icon','Rotate bracelet'));
        if(mode==='free')rt.append(btn('Bracelet',()=>U.modal('Bracelet options',fields()),'secondary','Bracelet options'),btn('Design tools',tools,'secondary','Design tools'));
        toolbar.append(lt, rt);
        let stage = el('div', 'mat-stage'), canvas = el('canvas', 'mat-canvas');
        canvas.setAttribute('aria-label', 'Bracelet crafting workspace');
        nodes.canvas = canvas;
        nodes.status = el('div', 'mat-status');
        stage.append(canvas, nodes.status);
        canvas.addEventListener('pointerdown', ev => {
            if(B.closingOrder)return;
            let p = local(ev), hit = selectedHit(p.x, p.y);
            if (hit) {
                let id = hit.type === 'charm' ? d().charms[hit.i].id : d().strands[hit.s][hit.i];
                dragStart(ev, id, hit.type === 'charm', hit);
            }
            else {
                if(drag||ev.button!==undefined&&ev.button!==0)return;
                stopMotion(true);cancelAnimationFrame(raf);
                const l=nodes.layout;if(!l)return;
                drag={blank:true,x:ev.clientX,y:ev.clientY,pointer:ev.pointerId,moved:false};
                try{canvas.setPointerCapture(ev.pointerId);}catch{}
            }
        });
        let foot = el('div', 'mat-footer');
        nodes.progress = U.progress(0);
        nodes.selectionLabel = el('small', 'center');
        nodes.remove = btn('Remove', remove, 'secondary smallbtn');
        nodes.replace = btn('Replace', () => {
            w().hintMessage=null;w().hintId=null;w().manualHint=false;
            w().replaceMode = !w().replaceMode;
            w().moveMode = false;
            if(w().replaceMode&&mode==='free'){const sel=w().selection;const tab=sel?.type==='charm'?'Charms':C.materials[d().strands[sel?.s]?.[sel?.i]]?.shape==='spacer'?'Extras':'Beads';if(w().tab!==tab)chooseTab(tab);}
            U.toast(w().replaceMode ? 'Choose a new material in the tray.' : 'Replacement cancelled.');
            update();
        }, 'secondary smallbtn');
        nodes.move = btn('Move', () => {
            w().hintMessage=null;w().hintId=null;w().manualHint=false;
            w().moveMode = !w().moveMode;
            w().replaceMode = false;
            U.toast(w().moveMode ? 'Tap another bead on this strand.' : 'Move cancelled.');
            update();
        }, 'secondary smallbtn');
        if (design.style === 'double') {
            nodes.strandBtns = design.strands.map((_, i) => btn('Strand ' + (i + 1), () => {
                w().strand = i;w().manualStrand=true;w().hintId=null;w().manualHint=false;w().hintMessage=null;
                w().selection = null;w().replaceMode=w().moveMode=false;
                update();
            }, 'secondary smallbtn'));
            foot.append(add(el('div', 'row'), ...nodes.strandBtns));
        }
        foot.append(nodes.selectionLabel, nodes.progress, add(el('div', 'row edit-actions'), nodes.remove, nodes.replace,nodes.move));
        mat.append(toolbar, stage, foot);
        let tabs = el('div', 'tray-tabs');
        nodes.tabs = ['Beads', 'Charms', 'Extras'].map(t => {
            let b = btn(t==='Extras'?'Spacers':t, () => chooseTab(t), 'tab');b.dataset.tab=t;
            if (design.style === 'chain' && t !== 'Charms')
                b.disabled = true;
            tabs.append(b);
            return b;
        });
        nodes.filter = el('select');
        nodes.filter.setAttribute('aria-label', 'Filter materials');
        nodes.filter.onchange = () => {
            w().filter = nodes.filter.value;
            w().page = 0;
            tray();
        };
        const applyFilter = f => { w().filter=f; w().page=0; tray(); };
        nodes.swatches = el('div','colour-swatches');
        const colours = [['All','All colours','#fff6df'],['color:Pink / red','Pink / red','#ed83a8'],['color:Peach / gold','Peach / gold','#e7ab69'],['color:Yellow','Yellow','#f0d270'],['color:Green / mint','Green / mint','#8bcba0'],['color:Blue / aqua','Blue / aqua','#83c7eb'],['color:Purple / lilac','Purple / lilac','#b295e2'],['color:Ivory / white','Ivory / white','#fff8ee'],['color:Neutral','Neutral','#b7a5ad']];
        colours.forEach(([key,name,color])=>{const b=btn(key==='All'?'✦':'',()=>applyFilter(key),'swatch',name);b.dataset.filter=key;b.style.setProperty('--swatch',color);nodes.swatches.append(b);});
        nodes.quick=el('div','tray-quick');
        nodes.quick.append(btn('Colours',()=>{const palette=el('div','colour-picker');colours.forEach(([key,name,color])=>{const b=btn('',()=>{U.close();applyFilter(key);},'flow-choice'+(w().filter===key?' selected':''),name);const dot=el('span','big-swatch');dot.style.background=color;b.append(dot,el('b','',name));b.disabled=!!nodes.swatches.querySelector(`[data-filter="${key}"]`)?.disabled;palette.append(b);});U.modal('Choose a colour',palette).classList.add('colour-picker-modal');},'secondary quick-btn compact-colours','Choose a colour'));
        [['Recent','Recent'],['Favourites','♥'],...(mode==='craft'?[['Order','Order']]:[])].forEach(([key,name])=>{let b=btn(name,()=>applyFilter(w().filter===key?'All':key),'secondary quick-btn',key==='Favourites'?'Favourite materials':key==='Order'?'Order materials':'Recently used');b.dataset.filter=key;nodes.quick.append(b);});
        nodes.quick.append(btn('Find materials',()=>B.materialLibrary({tab:w().tab,filter:w().filter,options:[...nodes.filter.options].map(o=>({id:o.value,name:o.textContent})),state:s(),choose:f=>{U.close();applyFilter(f);},toggle:id=>toggleFavorite(id)}),'secondary quick-btn','More material filters'));
        nodes.grid = el('div', 'tray-grid');
        nodes.prev = btn('‹', () => {
            w().page--;
            tray();
        }, 'secondary icon', 'Previous materials page');
        nodes.next = btn('›', () => {
            w().page++;
            tray();
        }, 'secondary icon', 'Next materials page');
        nodes.page = el('small');
        if(mode==='craft'){right.classList.add('required-tray');right.append(el('h3','order-tray-title','Order materials'),nodes.grid,add(el('div','tray-page'),nodes.prev,nodes.page,nodes.next));}else right.append(tabs,nodes.swatches,nodes.quick,add(el('div','tray-filter hidden-filter'),nodes.filter),nodes.grid,add(el('div','tray-page'),nodes.prev,nodes.page,nodes.next));
        if(mode==='free')main.append(mat,right);else main.append(left, mat, right);
        let bottom = el('div', 'footbar craft-bottom');
        if(mode==='free')bottom.append(btn('Shop', () => {
            B.returnFromShop = mode;
            B.go('shop', { from: mode });
        })); if(mode==='free')bottom.append(btn('Save draft',saveDesign));bottom.append((nodes.finish=btn('Finish bracelet',finish,'primary')),btn('Home',()=>B.go('home'),'secondary redundant-home'));
        e.append(main, bottom);
        let prevFilter = w().filter;
        const previousPage=w().page;chooseTab(w().tab);w().page=previousPage;tray();
        if (mode==='free'&&Array.from(nodes.filter.options).some(o => o.value === prevFilter)) {
            w().filter = prevFilter;
            tray();
        }
        observer = new ResizeObserver(() => {
            if (nodes.canvas?.isConnected) {
                draw();
                tray();
            }
        });
        observer.observe(canvas);
        update();
        U.save();
    }
    V.craft = () => {
        if (!s().active) {
            B.go('orders');
            return;
        }
        render('craft');
    };
    V.free = () => render('free');
    W.refresh = () => {
        if (nodes.canvas?.isConnected) {
            draw();
            tray();
        }
    };
    W.key = e => {
        if (B.closingOrder || !['craft', 'free'].includes(B.page) || document.getElementById('modal-root').children.length)
            return;
        if (e.ctrlKey && e.key.toLowerCase() === 'z') {
            e.preventDefault();
            undo(e.shiftKey);
        }
        else if (e.key === 'Delete') {
            e.preventDefault();
            remove();
        }
    };
})();
