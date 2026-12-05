/* Optional catalogue browser. The workshop remains a simple visual tray. */
(function(){
'use strict';const B=window.B,{C,R,U}=B,{el,btn,add}=U;
B.materialLibrary=api=>{
    const s=api.state,isCharm=api.tab==='Charms';
    const list=isCharm?C.charmList(s):C.materialList(s).filter(m=>api.tab==='Extras'?m.shape==='spacer':m.shape!=='spacer');
    const box=el('div','library-panel'),tabs=el('div','library-tabs'),grid=el('div','library-grid'),nav=el('div','library-nav');
    let mode='Collections',page=0,lastPer=0;
    const groups=[{id:'All',name:'All materials'},{id:'starter',name:'Starter supplies'},...C.packs.filter(p=>list.some(m=>m.pack===p.id)).map(p=>({id:p.id,name:p.name}))];
    const opts=api.options;
    const set=(name)=>{mode=name;page=0;draw();};
    function draw(){
        tabs.replaceChildren(...['Collections','Shapes','Finishes','Favourites'].filter(t=>t!=='Finishes'||opts.some(o=>!['All','Favourites','Recent','starter'].includes(o.id)&&!o.id.includes(':')&&!C.packs.some(p=>p.id===o.id))).map(t=>btn(t,()=>set(t),'secondary'+(mode===t?' selected':''))));
        grid.replaceChildren();nav.replaceChildren();grid.classList.toggle('favourite-library',mode==='Favourites');
        let choices=mode==='Collections'?groups:mode==='Shapes'?opts.filter(o=>o.id.startsWith('shape:')).map(o=>({...o,name:o.name.replace('Shape: ','')})):mode==='Finishes'?opts.filter(o=>!['All','Favourites','Recent','starter'].includes(o.id)&&!o.id.includes(':')&&!C.packs.some(p=>p.id===o.id)):list;
        const per=innerHeight<=420?4:8;lastPer=per;const pages=Math.max(1,Math.ceil(choices.length/per));page=Math.max(0,Math.min(page,pages-1));
        if(!choices.length)grid.append(el('p','muted','No materials in this group.'));
        for(const x of choices.slice(page*per,(page+1)*per)){
            if(mode==='Favourites'){
                const b=btn('',()=>{api.toggle(x.id);b.classList.toggle('selected',s.favorites.includes(x.id));b.setAttribute('aria-pressed',String(s.favorites.includes(x.id)));},'library-card'+(s.favorites.includes(x.id)?' selected':''),x.name);
                b.setAttribute('aria-pressed',String(s.favorites.includes(x.id)));b.append(R.materialCanvas(x.id,isCharm),el('b','',x.name),el('span','heart-mark',s.favorites.includes(x.id)?'♥':'♡'));b.addEventListener('click',()=>{b.querySelector('.heart-mark').textContent=s.favorites.includes(x.id)?'♥':'♡';});grid.append(b);
            }else{
                const sample=list.find(m=>x.id==='All'||x.id==='starter'&&m.pack==='starter'||m.pack===x.id||x.id===`shape:${m.shape}`||x.id===m.finish);
                const b=btn('',()=>api.choose(x.id),'library-card'+(api.filter===x.id?' selected':''),x.name);if(sample)b.append(R.materialCanvas(sample.id,isCharm));b.append(el('b','',x.name));grid.append(b);
            }
        }
        if(pages>1){const prev=btn('‹',()=>{page--;draw();},'secondary icon','Previous library page'),next=btn('›',()=>{page++;draw();},'secondary icon','Next library page');prev.disabled=page===0;next.disabled=page===pages-1;nav.append(prev,el('small','',`${page+1} / ${pages}`),next);}
        if(mode==='Favourites')nav.append(btn('Show favourites',()=>api.choose('Favourites'),'primary smallbtn'));
        else nav.append(btn('Recently used',()=>api.choose('Recent'),'secondary smallbtn'));
    }
    box.append(tabs,grid,nav);draw();const modal=U.modal('Find materials',box);modal.classList.add('material-library-modal');
    // Keep the open library usable when the viewport crosses the compact breakpoint.
    B.resizeMaterialLibrary=()=>{if(!modal.isConnected){B.resizeMaterialLibrary=null;return;}const per=innerHeight<=420?4:8;if(per!==lastPer){page=Math.floor(page*lastPer/per);draw();}};
};
})();
