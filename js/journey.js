/* Single-action order finishing and consistent delivery. */
(function(){
'use strict';
const B=window.B,{O,S,U,F,A,R}=B;
const eligible=a=>B.state.active===a&&O.ready(a.order,a.designs,B.state,a.box,false);
function deliver(a){
    if(!eligible(a))return;
    A.play('closure',a.designs[a.index].clasp);
    if(a.order.reqs.some(r=>r.type==='package')){a.stage='pack';U.save();B.go('pack');return;}
    a.box=null;
    const res=U.commit(S.complete);
    if(!res){if(S.storage!==false)U.toast('Check your bracelet first.',true);B.refresh();return;}
    B.result=res;B.W.resetSession('craft');A.play(res.rankAfter!==res.rankBefore?'rank':'win');B.go('result');
}
F.finishOrder=a=>{
    if(!eligible(a)||B.closingOrder)return;
    const canvas=document.querySelector('.mat-canvas'),screen=canvas?.closest('.screen');
    if(!canvas||!screen||B.state.settings.reduced||matchMedia('(prefers-reduced-motion: reduce)').matches){deliver(a);return;}
    B.W.cancelDrag();B.closingOrder=a;
    screen.querySelectorAll('button').forEach(b=>b.disabled=true);canvas.style.pointerEvents='none';
    const begin=performance.now(),rotation=B.work?.rotation||0,design=a.designs[a.index];
    function frame(now){
        if(!screen.isConnected||B.page!=='craft'||!eligible(a)){B.closingOrder=null;return;}
        const t=Math.min(1,(now-begin)/500);
        R.canvasFit(canvas,(ctx,w,h)=>R.drawBracelet(ctx,design,w,h,rotation,{opening:(1-t)**2,closing:true}));
        if(t<1)requestAnimationFrame(frame);else{B.closingOrder=null;deliver(a);}
    }
    requestAnimationFrame(frame);
};
})();
