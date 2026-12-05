/* One optional visual setup panel, with one choice group at a time. */
(function(){
'use strict';const B=window.B,{C,G,R,U,F}=B,{el,btn,add}=U;
B.optionsPanel=api=>{
    const box=el('div','foundation-panel options-panel'),tabs=el('div','options-tabs'),content=el('div','options-content');
    let selected='Type',endSide=0,endPage=0;
    function changeStyle(st){
        const s=api.state(),old=api.design();
        if(!C.owned(s,st.pack)){U.modal(st.name,`Unlock for ${st.price} coins. Your current bracelet stays safe.`,[btn('Not now',U.close),btn('Visit shop',()=>{B.shopCat='Bracelet Styles';B.shopPage=0;B.shopId=st.pack;B.go('shop',{from:'free'});},'primary')]);return;}
        if(st.id===old.style)return;
        const next=G.newDesign(s,st.id,old.size);next.ends=[null,null];
        if(C.stringsFor(s,st.id).some(x=>x.id===old.string))next.string=old.string;
        if(C.claspsFor(s,st.id).some(x=>x.id===old.clasp))next.clasp=old.clasp;
        let preserve=st.id!=='chain'&&old.style!=='chain'&&old.strands.slice(next.strands.length).every(a=>!a.length)&&old.charms.every(c=>c.strand<next.strands.length);
        if(preserve){old.strands.slice(0,next.strands.length).forEach((a,i)=>next.strands[i]=[...a]);next.charms=G.clone(old.charms);preserve=G.valid(next,s,false);}
        if(!preserve){next.strands=next.strands.map(()=>[]);next.charms=[];}
        const run=()=>{if(api.change(next)){U.close();api.styleChanged(st.id);}};
        if(G.endBeads(old).some(Boolean)&&preserve)U.confirm('Change bracelet type?','Cord-end beads will be removed. The main design will be kept. Undo restores the ends.',run,'Change type');else if(F.hasPieces(old)&&!preserve)U.confirm('Change bracelet type?','Some pieces will not fit this style. Start with an empty bracelet? Undo can restore your design.',run,'Change type');else run();
    }
    function choice(k,v){const next=G.clone(api.design());next[k]=v;if(!G.valid(next,api.state(),false)){U.toast('This size is too small for your current bracelet.',true);return;}api.change(next);show();}
    function show(){
        tabs.replaceChildren(...['Type','Size','String','Closure'].map(t=>btn(t,()=>{selected=t;show();},'secondary'+(selected===t||selected==='Ends'&&t==='Closure'?' selected':''))));
        content.replaceChildren();
        if(selected==='Type'){
            const grid=el('div','simple-styles');
            C.styles.forEach(st=>{const owned=C.owned(api.state(),st.pack);const b=btn('',()=>changeStyle(st),'flow-choice'+(api.design().style===st.id?' selected':'')+(!owned?' locked-choice':''),st.name);b.append(F.styleArt(st.id),el('b','',st.name+(owned?'':` · ${st.price} coins`)));grid.append(b);});
            content.append(grid);
            content.append(add(el('div','options-extra'),btn('Use template',()=>U.confirm('Use a design template?','Replace this draft with a coordinated starter design. Undo restores your work.',api.template,'Use template'))));
        }else if(selected==='Ends'){
            const ends=G.endBeads(api.design()),list=C.materialList(api.state()).filter(m=>G.endEligible(m.id,api.state()));
            const per=4,pages=Math.max(1,Math.ceil(list.length/per));endPage=Math.max(0,Math.min(endPage,pages-1));
            const choose=id=>{const next=G.clone(api.design());next.ends=[...G.endBeads(next)];next.ends[endSide]=id;if(api.change(next))show();};
            const side=el('div','row cord-end-side');['Left end','Right end'].forEach((label,i)=>side.append(btn(label+(ends[i]?' ✓':''),()=>{endSide=i;show();},'secondary'+(endSide===i?' selected':''),label)));
            const grid=el('div','cord-end-grid');list.slice(endPage*per,endPage*per+per).forEach(m=>{const b=btn('',()=>choose(m.id),'flow-choice'+(ends[endSide]===m.id?' selected':''),m.name);b.dataset.endMaterial=m.id;b.append(R.materialCanvas(m.id),el('b','',m.name));grid.append(b);});
            const nav=el('div','row cord-end-nav'),prev=btn('‹',()=>{endPage--;show();},'secondary','Previous end beads'),next=btn('›',()=>{endPage++;show();},'secondary','Next end beads');prev.disabled=endPage===0;next.disabled=endPage===pages-1;nav.append(prev,el('small','',`${endPage+1} / ${pages}`),next,btn('No bead',()=>choose(null),'secondary'),btn('Back',()=>{selected='Closure';show();},'secondary','Back to closure'));
            content.append(side,grid,nav);
        }else{
            const group=F.foundationFields(api.design(),choice,{size:true,closure:true});
            const idx=['Type','Size','String','Closure'].indexOf(selected)-1;
            const child=group.children[idx];if(child)content.append(child);
            if(selected==='Closure'&&api.design().style==='adjustable')content.append(btn('Decorate cord ends',()=>{selected='Ends';endSide=0;endPage=0;show();},'secondary'));
        }
    }
    box.append(tabs,content);show();return box;
};
})();
