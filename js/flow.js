/* Player journey: prepare, decorate, finish, reveal. Draft choices are transactional. */
(function(){
'use strict';
const B=window.B,{C,G,R,U,V}=B,F=B.F={};const {el,add,btn}=U;
const s=()=>B.state,go=(p,o)=>B.go(p,o);
F.hasPieces=d=>!!d&&(d.strands.some(a=>a.length)||d.charms.length>0||G.endBeads(d).some(Boolean));
F.resumeOrder=()=>go(s().active?.stage==='pack'?'pack':'craft');
F.enterFree=()=>{if(s().free){go(s().freeFinished?'freeReveal':'free');}else F.quickNew();};
F.protectDraft=run=>{
 if(!F.hasPieces(s().free)||(B.S.freeMatchesSaved(s())&&B.S.storage)){U.close();run();return;}
 const original=s().free;
 const body=add(el('div','new-bracelet-question'),R.preview(original,240,160,{opening:s().freeFinished?0:1}),el('p','','Keep this bracelet in your collection before starting another?'));
 U.modal('Start a new bracelet?',body,[btn('Cancel',U.close),btn('Discard & Start New',()=>{if(s().free!==original)return;U.close();run();}),btn('Save & Start New',()=>{
  if(s().free!==original)return;
  const item=s().collection.find(e=>e.id===s().freeSaveId);
  if(!U.commit(x=>B.S.saveFree(x,item?.name||'My Bracelet '+(s().collection.length+1),!s().freeFinished))){if(B.S.storage!==false)U.toast('Your collection is full. Your bracelet is still here.',true);return;}
  U.close();run();
 },'primary')]).classList.add('new-bracelet-dialog');
};
F.quickNew=()=>F.protectDraft(()=>{B.W.cancelDrag();s().free=G.newDesign(s(),'classic','S');s().freeFinished=s().freeSaved=false;s().freeSaveId=null;s().freeSession=(s().freeSession||0)+1;B.W.resetSession('free');B.setup=null;U.save();go('free');});
F.startOrder=o=>{const run=()=>{if(!B.S.accept(s(),o)){U.toast('This order is no longer available.',true);go('orders');return;}B.W.resetSession('craft');U.save();go('craft');};if(s().active?.order.id===o.id)return F.resumeOrder();if(s().active)U.confirm('Start another order?','Your current unfinished order will be replaced.',run,'Start new');else run();};
F.newDesign=()=>{B.setup=G.newDesign(s(),'classic','S');go('chooseStyle');};
F.resizeDesign=(d,size,state)=>{let n=G.clone(d);n.size=size;return G.valid(n,state,false)?n:null;};
F.styleArt=id=>R.preview(R.sample(['a0','p9','a8','sp00'],id),260,260);
function tile(label,art,action,selected=false,locked=false){let b=btn('',action,'flow-choice'+(selected?' selected':'')+(locked?' locked-choice':''),label);b.append(art,el('b','',label));b.setAttribute('aria-pressed',String(selected));return b;}
function mini(d){return R.preview(d,260,180);}
function spool(x){let e=el('span',x.styles.includes('chain')?'flow-chain':'flow-spool');e.style.setProperty('--thread',x.color);return e;}
function clasp(x){return B.closureIcon(x);}
function group(title,items,art,value,onPick){let row=el('div','flow-picks');items.forEach(x=>row.append(tile(x.name,art(x),()=>onPick(x.id),x.id===value)));return add(el('section','flow-group'),el('h3','',title),row);}
F.foundationFields=(d,onPick,{size=true,closure=true}={})=>{let wrap=el('div','flow-fields');if(size)wrap.append(group('Size',[{id:'S',name:'Small'},{id:'M',name:'Medium'},{id:'L',name:'Large'}],x=>{let e=el('span','size-ring '+x.id);return e;},d.size,x=>onPick('size',x)));wrap.append(group(d.style==='chain'?'Chain':'String',C.stringsFor(s(),d.style),spool,d.string,x=>onPick('string',x)));if(closure)wrap.append(group('Closure',C.claspsFor(s(),d.style),clasp,d.clasp,x=>onPick('clasp',x)));return wrap;};
V.freeStart=()=>{if(!s().free||s().freeFinished)return F.newDesign();let e=U.screen('flow-screen','Free Design',()=>go('home'));let body=el('div','flow-resume');body.append(add(el('div','flow-display'),mini(s().free)),add(el('div','flow-resume-actions'),el('h1','','Your bracelet awaits'),btn('Continue designing',()=>go('free'),'primary'),btn('New bracelet',F.newDesign),el('small','','Your draft is kept until you start another.')));e.append(body);};
V.chooseStyle=()=>{let e=U.screen('flow-screen','Choose a bracelet',()=>go(s().free?(s().freeFinished?'freeReveal':'freeStart'):'home'));let grid=el('div','flow-style-grid');C.styles.forEach(st=>{let owned=C.owned(s(),st.pack);let b=tile(st.name,F.styleArt(st.id),()=>{if(!owned){U.modal(st.name,add(el('div','stack'),F.styleArt(st.id),el('p','',`Unlock this style in the shop for ${st.price} coins.`)),[btn('Back',U.close),btn('Visit shop',()=>{B.shopCat='Bracelet Styles';B.shopPage=0;B.shopId=st.pack;go('shop',{from:'chooseStyle'});},'primary')]);return;}B.setup=G.newDesign(s(),st.id,'S');go('prepare');},false,!owned);b.append(el('small','',owned?'Create':`🔒 ${st.price} coins`));grid.append(b);});e.append(grid,add(el('div','flow-step'),el('span','','1 Choose · 2 Prepare · 3 Create'),btn('Quick start',()=>{const run=()=>{s().free=G.newDesign(s(),'classic','S');s().freeSaved=s().freeFinished=false;s().freeSaveId=null;s().freeSession=(s().freeSession||0)+1;B.W.resetSession('free');B.setup=null;U.save();go('free');};F.protectDraft(run);},'secondary smallbtn')));};
V.prepare=()=>{let d=B.setup;if(!d)return F.newDesign();let e=U.screen('flow-screen','Prepare your bracelet',()=>go('chooseStyle'));let body=el('div','flow-prepare'),foundation=R.preview(d,350,350,{opening:1});body.append(add(el('div','flow-display foundation-display'),foundation,el('h2','',C.styles.find(x=>x.id===d.style).name+' · '+({S:'Small',M:'Medium',L:'Large'})[d.size])),F.foundationFields(d,(k,v)=>{d[k]=v;V.prepare();},{closure:false}));let start=()=>{s().free=G.clone(d);s().freeFinished=false;s().freeSaved=false;s().freeSaveId=null;B.setup=null;s().freeSession=(s().freeSession||0)+1;B.W.resetSession('free');U.save();go('free');};e.append(body,add(el('div','footbar'),el('small','','You can change the size and string later.'),btn('Start crafting',()=>{F.protectDraft(start);},'primary')));};
F.orderIntro=(o,accept)=>{let body=el('div','flow-order-intro'),art=el('div','flow-order-art');o.refs.forEach(d=>art.append(R.preview(d,300/o.refs.length,200)));let req=el('div','flow-order-req');o.reqs.forEach(r=>req.append(add(el('div','requirement'),el('span','mark','♡'),el('span','',B.O.label(r)))));body.append(add(el('div','flow-customer'),B.portrait(B.customerSeed(o.id)),el('h3','',s().completed===0?'Welcome to your boutique!':'Can you make this for me?'),U.coin(o.reward)),add(el('div','flow-order-example'),art,el('small','',o.kind==='exact'?'Match this design':'Make it your way — follow the request'),req));U.modal(o.name,body,[btn('Back',U.close),btn('Start crafting',()=>{U.close();accept();},'primary')]);};
F.closure=(design,apply,done,locked=false)=>{
    const body=el('div','flow-closure'),options=el('div','flow-picks');
    const choices=C.claspsFor(s(),design.style).filter(x=>!locked||x.id===design.clasp);let selected=design.clasp,busy=false;
    const preview=el('div','flow-display');
    function render(opening=1){
        const copy=G.clone(design);copy.clasp=selected;
        preview.replaceChildren(R.preview(copy,350,270,{opening}));
        options.replaceChildren(...choices.map(x=>tile(x.name,clasp(x),()=>{if(!busy){selected=x.id;render();}},x.id===selected)));
    }
    render();body.append(preview,add(el('div','flow-closure-choices'),el('h3','',locked?'Required closure':'Choose your finishing touch'),options,el('p','closure-hint',design.style==='adjustable'?'Join the cord ends or tap Close bracelet.':'Drag one end toward the other, or tap Close bracelet.')));
    let modal;
    const closeBtn=btn('Close bracelet',()=>{
        if(busy)return;busy=true;
        const finish=()=>{if(!modal.isConnected)return;U.close();if(!apply(selected))return;B.A.play('closure',selected);done();};
        if(s().settings.reduced||matchMedia('(prefers-reduced-motion: reduce)').matches){finish();return;}
        modal.querySelectorAll('button').forEach(b=>b.disabled=true);
        const canvas=preview.querySelector('canvas'),ctx=canvas.getContext('2d'),copy=G.clone(design);copy.clasp=selected;
        const begin=performance.now();
        function frame(now){
            if(!modal.isConnected)return;
            const t=Math.min(1,(now-begin)/520);
            ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,350,270);
            R.drawBracelet(ctx,copy,350,270,0,{opening:(1-t)**2,closing:true});
            if(t<1)requestAnimationFrame(frame);else finish();
        }
        requestAnimationFrame(frame);
    },'primary');
    modal=U.modal('Close your bracelet',body,[btn('Keep crafting',U.close),closeBtn]);
    // Delegated pointer interaction remains attached when the selected clasp redraws the canvas.
    let grab=null;
    function ends(canvas){let rect=canvas.getBoundingClientRect(),l=G.layout(design,350,270,0,{opening:1}),p=l.paths[0];return [p.start,p.start+p.span].map(a=>{let q=B.K.point(l,p,a);return {x:rect.left+q.x*rect.width/350,y:rect.top+q.y*rect.height/270};});}
    preview.addEventListener('pointerdown',e=>{if(busy||e.target.tagName!=='CANVAS')return;let points=ends(e.target),dist=points.map(p=>Math.hypot(p.x-e.clientX,p.y-e.clientY)),i=dist[0]<=dist[1]?0:1;if(dist[i]>24)return;grab={id:e.pointerId,from:points[i],to:points[1-i]};try{preview.setPointerCapture(e.pointerId);}catch{}});
    preview.addEventListener('pointerup',e=>{if(!grab||grab.id!==e.pointerId)return;const q=grab;grab=null;if(Math.hypot(e.clientX-q.to.x,e.clientY-q.to.y)<26&&Math.hypot(e.clientX-q.from.x,e.clientY-q.from.y)>5)closeBtn.click();});
    preview.addEventListener('pointercancel',()=>grab=null);
};
F.rewardEffect=e=>{
    if(s().settings.reduced||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const source=e.querySelector('.reward .coin-icon'),dest=e.querySelector('.topbar .coin-icon');
    if(!source||!dest)return;
    requestAnimationFrame(()=>{
        if(!e.isConnected)return;
        const a=source.getBoundingClientRect(),b=dest.getBoundingClientRect();
        for(let i=0;i<5;i++){
            let token=el('span','reward-flying-coin');document.body.append(token);
            token.style.left=(a.x+a.width/2)+'px';token.style.top=(a.y+a.height/2)+'px';
            let x=b.x+b.width/2-a.x-a.width/2,y=b.y+b.height/2-a.y-a.height/2;
            let animation=token.animate([{transform:'translate(-50%,-50%) scale(.6)',opacity:0},{transform:`translate(calc(-50% + ${x*.35}px),calc(-50% + ${y*.35-45-i*6}px)) scale(1.1)`,opacity:1,offset:.45},{transform:`translate(calc(-50% + ${x}px),calc(-50% + ${y}px)) scale(.55)`,opacity:.1}],{duration:550,delay:i*65,easing:'ease-in-out',fill:'both'});
            animation.onfinish=()=>{token.remove();if(e.isConnected&&i===4)B.A.play('coin');};setTimeout(()=>token.remove(),1000);
        }
    });
};
F.revealFree=()=>{s().freeFinished=true;const saved=s().collection.find(e=>e.id===s().freeSaveId);if(saved&&saved.draft)s().freeSaved=false;U.save();go('freeReveal');};
V.freeReveal=()=>{let d=s().free;if(!d||!B.K.finishable(d,s()))return go('free');let e=U.screen('flow-screen free-reveal','Beautiful creation!',()=>{s().freeFinished=false;U.save();go('free');});let preview=add(el('div','flow-display reveal-art'),R.preview(d,480,480));let buttons=el('div','flow-reveal-actions');let saved=B.S.freeMatchesSaved(s())&&B.S.storage;buttons.append(btn('Save to collection',()=>{const name=s().collection.find(x=>x.id===s().freeSaveId)?.name||'My Bracelet '+(s().collection.length+1);if(saved)return;if(U.commit(x=>B.S.saveFree(x,name,false))){saved=true;buttons.firstChild.disabled=true;buttons.firstChild.textContent='Saved ✓';B.A.play('save');}else if(B.S.storage!==false)U.toast('Your collection is full.',true);}, 'primary'),btn('Create another',F.quickNew),btn('Edit bracelet',()=>{s().freeFinished=false;U.save();go('free');}));if(saved){buttons.firstChild.disabled=true;buttons.firstChild.textContent='Saved ✓';}e.append(add(el('div','flow-reveal-body'),preview,add(el('div','flow-resume-actions'),el('h1','','Made by you!'),buttons)));};
})();
