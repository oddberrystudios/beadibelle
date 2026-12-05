(function () {
    'use strict';
    const B = window.B, C = B.C, G = B.G, R = B.R, S = B.S, U = B.U, V = B.V = {};
    const go = (n, o) => B.go(n, o), btn = U.btn, el = U.el, add = U.add;
    const portrait = (seed=0) => { let im=el('img','customer-portrait'); im.src='assets/customer-'+(Math.abs(seed)%8)+'.webp'; im.alt=''; return im; };
    B.portrait = portrait;
    B.customerSeed = id => Array.from(String(id)).reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))|0,0);
    V.orders = () => {
        let s = B.state, e = U.screen('orders', 'Customer Orders', () => go(B.ordersFrom||'home')), body = el('div', 'orders-body');
        let grid = el('div', 'order-grid' + (s.board.length === 1 ? ' single' : ''));
        s.board.forEach(o => {
            let card = el('article', 'order-card panel'), art = el('div', 'order-art');
            o.refs.forEach(d => art.append(R.preview(d, 300 / o.refs.length, 240)));
            let info = el('div', 'order-info');
            info.append(add(el('div', 'row'), U.tag(o.refs.length===2?'2 bracelets':o.refs[0].style==='double'?'2 strands':'Match design'), U.coin(o.reward)));
            let accept = btn(s.active?.order.id===o.id?'Continue':'Make this', () => {
                if(s.active?.order.id===o.id){B.F.resumeOrder();return;}
                B.F.startOrder(o);
            }, 'primary');
            card.append(portrait(B.customerSeed(o.id)), el('h2', '', o.name), art, info, accept);
            grid.append(card);
        });
        body.append(grid);
        let foot = el('div', 'footbar');
        if(s.active&&!s.board.some(o=>o.id===s.active.order.id))foot.append(btn('Continue order',()=>B.F.resumeOrder(),'primary'));
        if(!s.active&&s.completed>0)foot.append(btn('↻ Refresh',()=>{s.board=B.O.board(s);U.save();V.orders();},'secondary'));
        foot.append(btn('Milestones',()=>go('achievements',{from:'orders'}),'secondary'));
        body.append(foot);
        e.append(body);
    };
    const categories = ['Collections', 'Accessories', 'Bracelet Styles', 'Packaging', 'Workshop'];
    function itemArt(item, large = false) {
        let e = el('div', large ? 'detail-mats' : 'mini-art');
        if(item.category==='Collections' && !large)e.classList.add('bead-bowl');
        if (item.category === 'Collections') {
            let ids = large ? item.materials.slice(0, 12) : item.materials.filter((_, i) => i % 5 === 0).slice(0, 3);
            ids.forEach(id => e.append(R.materialCanvas(id)));
            if (large)
                item.charms.forEach(id => e.append(R.materialCanvas(id, true)));
        }
        else if (item.category === 'Bracelet Styles') {
            let style = C.styles.find(s => s.pack === item.id)?.id || 'classic';
            e.className = large ? 'display-art' : 'mini-art';
            e.append(R.preview(R.sample(['a0', 'p9', 'a8', 'sp00'], style), 250, 200));
        }
        else if (item.category === 'Workshop') {
            return U.themeArt(C.themes.find(t => t.id === item.id) || C.themes[0]);
        }
        else if (item.category === 'Packaging') {
            let p = C.packages.find(p => p.pack === item.id) || C.packages[0];
            e.append(U.giftIcon(p));
            if (large)
                e.append(U.giftIcon(C.packages.find(x => x.pack === item.id && x.id !== p.id) || p));
        }
        else {
            if (item.id === 'spacers')
                ['sp01', 'sp12', 'sp23'].forEach(id => e.append(R.materialCanvas(id)));
            else if (item.id === 'strings' || item.id === 'clasps') {
                const list=(item.id==='strings'?C.strings:C.clasps).filter(x=>x.pack===item.id);
                list.slice(0,large?list.length:3).forEach(x=>{let icon=item.id==='clasps'?B.closureIcon(x):el('span',x.styles.includes('chain')?'flow-chain':'flow-spool');icon.style.setProperty('--thread',x.color);e.append(add(el('div','accessory-preview'),icon,el('small','',x.name)));});
            }
        }
        return e;
    }
    V.shop = () => {
        let s = B.state, e = U.screen('shop', 'Material Boutique', () => go(B.returnFromShop || 'home')), layout = el('div', 'shop-layout'), nav = el('aside', 'shop-nav panel'), grid = el('div', 'shop-grid scroll'), detail = el('aside', 'shop-detail panel');
        e.querySelector('.topbar .right').prepend(B.Gift.button());
        let cat = B.shopCat || 'Collections';
        let items = Object.values(C.items).filter(i => i.category === cat);
        if (cat === 'Workshop')
            items = [{ id: 'theme0', name: 'Cozy Starter', price: 0, category: 'Workshop', description: 'Your original crafting workspace.' }, ...items];
        if (cat === 'Bracelet Styles')
            items = [{ id: 'starterStyle', name: 'Classic', price: 0, category: 'Bracelet Styles', description: 'Your original bracelet style.' }, ...items];
        let selected = items.find(i => i.id === B.shopId) || items[0];
        B.shopId = selected.id;
        categories.forEach(c => nav.append(btn(c, () => {
            B.shopCat = c;
            B.shopId = null;
            B.shopPage=0;
            V.shop();
        }, 'secondary' + (c === cat ? ' selected' : ''))));
        let owned = i => i.price === 0 || C.owned(s, i.id);
        let shopPages=Math.max(1,Math.ceil(items.length/4));B.shopPage=Math.max(0,Math.min(B.shopPage||0,shopPages-1));
        if(!items.slice(B.shopPage*4,B.shopPage*4+4).includes(selected))selected=items[B.shopPage*4],B.shopId=selected.id;
        items.slice(B.shopPage*4,B.shopPage*4+4).forEach(i => {
            let b = btn('', () => {
                B.shopId = i.id;
                V.shop();
            }, 'shop-card' + (i.id === selected.id ? ' selected' : ''));
            b.append(itemArt(i), el('b', '', i.name), owned(i) ? U.tag('Owned', true) : U.coin(i.price));
            grid.append(b);
        });
        detail.append(el('h2', '', selected.name), add(el('div', 'display-art'), itemArt(selected, true)), el('p', 'muted', selected.description));
        if (selected.category === 'Collections')
            detail.append(btn('View all supplies', () => {
                let grid = el('div', 'supply-gallery');
                selected.materials.forEach(id => grid.append(add(el('div', 'supply-card'), R.materialCanvas(id), el('small', '', C.materials[id].name))));
                selected.charms.forEach(id => grid.append(add(el('div', 'supply-card'), R.materialCanvas(id, true), el('small', '', C.charms[id].name + ' charm'))));
                U.modal(selected.name, grid);
            }, 'secondary smallbtn'));
        if (owned(selected)) {
            if (cat === 'Workshop')
                detail.append(btn(s.theme === selected.id ? 'Equipped' : 'Equip theme', () => {
                    s.theme = selected.id;S.clearFeatured(s,[selected.id]);
                    U.save();
                    V.shop();
                }, 'mint'));
            else
                detail.append(U.tag('Permanently owned', true));
        }
        else {
            let b = btn(s.coins >= selected.price ? `Buy · ${selected.price} coins` : `Need ${selected.price - s.coins} more coins`, () => {
                if (s.coins < selected.price) {
                    U.modal('Earn more coins',`You need ${selected.price-s.coins} more coins. Complete a customer order to earn them.`,[btn('Keep shopping',U.close),btn('Customer orders',()=>go('orders',{from:'shop'}),'primary')]);
                    return;
                }
                U.confirm('Unlock ' + selected.name + '?', `Spend ${selected.price} coins to unlock this permanently.`, () => {
                    if (U.commit(x=>S.buy(x, selected.id))) {
                        B.A.play('buy');
                        V.shop();
                        U.modal('New supplies!',itemArt(selected,true),[btn('Lovely!',U.close,'primary')]);
                    }
                }, 'Buy');
            }, 'primary');
            detail.append(b);
        }
        let foot = el('div', 'footbar');
        const shopPage=add(el('div','paged-controls'),btn('‹',()=>{B.shopPage--;B.shopId=null;V.shop();},'secondary icon','Previous shop page'),el('b','',`${B.shopPage+1} / ${shopPages}`),btn('›',()=>{B.shopPage++;B.shopId=null;V.shop();},'secondary icon','Next shop page'));shopPage.firstChild.disabled=B.shopPage===0;shopPage.lastChild.disabled=B.shopPage===shopPages-1;
        shopPage.hidden=shopPages===1;foot.append(shopPage);
        e.append(add(layout, nav, grid, detail), foot);
    };
    V.collection = () => {
        let s = B.state, e = U.screen('collection', 'My Collection', () => go('home')), layout = el('div', 'collection-layout'), left = el('div', 'collection-left'), tabs = el('div', 'row wrap'), grid = el('div', 'collection-grid scroll'), detail = el('div', 'collection-detail panel');
        let filter = B.collectionFilter || 'All', all = [...s.collection, ...s.history], items = all.filter(x => filter === 'All' || filter === 'Favourites' && x.favorite || filter === 'Orders' && x.source === 'order' || filter === 'Free Design' && x.source === 'free');
        ['All', 'Favourites', 'Orders', 'Free Design'].forEach(t => tabs.append(btn(t, () => {
            B.collectionFilter = t;
            B.collectionId = null;
            B.collectionPage=0;
            V.collection();
        }, 'secondary smallbtn' + (t === filter ? ' selected' : ''))));
        let perPage=6, albumPages=Math.max(1,Math.ceil(items.length/perPage));B.collectionPage=Math.max(0,Math.min(B.collectionPage||0,albumPages-1));let visible=items.slice(B.collectionPage*perPage,(B.collectionPage+1)*perPage);
        grid.dataset.count=String(visible.length);
        let selected = visible.find(x => x.id === B.collectionId) || visible[0];
        if (selected)
            B.collectionId = selected.id;
        visible.forEach(x => {
            let b = btn('', () => {
                B.collectionId = x.id;
                V.collection();
            }, 'collection-card' + (x === selected ? ' selected' : ''),x.name);
            b.setAttribute('aria-pressed',String(x===selected));
            b.append(R.preview(x.design, 150, 105,{displayScale:1.12}), el('small', '', x.name + (x.draft?' · Draft':'') + (x.favorite ? ' ♥' : '')));
            grid.append(b);
        });
        if (!selected) {
            left.append(tabs, add(el('div', 'empty panel grow'), el('b', '', 'Your jewellery album'), el('p', '', filter==='Favourites'?'Choose a saved bracelet and tap Favourite to see it here.':'Create a bracelet and save it here.'), btn('Free Design', () => B.F.enterFree(), 'primary')));
            detail.append(el('h2', '', 'Create something beautiful'), el('p', 'muted', 'Completed orders and personal designs appear here.'));
        }
        else {
            left.append(tabs, grid);
            detail.append(el('h2', '', selected.name), add(el('div', 'display-art'), R.preview(selected.design, 360, 260,{displayScale:1.12})), U.tag(selected.source==='order'?'Customer order':selected.draft?'Draft':selected.origin==='order'?'Order copy':'Personal design'));
            let actions = el('div', 'detail-actions');
            const continueDraft=()=>{
                if(s.free&&s.freeSaveId===selected.id&&!s.freeFinished){U.close();go('free');return;}
                B.F.protectDraft(()=>{U.close();const item=s.collection.find(x=>x.id===selected.id&&x.draft);if(!item){V.collection();return;}s.free=G.clone(item.design);s.freeFinished=false;s.freeSaved=true;s.freeSaveId=item.id;s.freeSession=(s.freeSession||0)+1;B.W.resetSession('free');U.save();go('free');});
            };
            actions.append(btn(selected.favorite ? '♥ Favourited' : '♡ Favourite', () => {
                U.close();if(!selected.favorite&&selected.source==='order'&&s.history.filter(e=>e.favorite).length>=100){U.toast('You can keep 100 favourite orders. Remove a favourite first.',true);return;}if(!U.commit(x=>{const e=[...x.collection,...x.history].find(e=>e.id===selected.id);if(!e)return false;e.favorite=!e.favorite;S.trimHistory(x);return true;}))return;
                V.collection();
            }), btn('Edit copy', () => {
                const run = () => {
                    U.close();s.free = G.clone(selected.design); s.freeFinished=false; s.freeSaved=false;s.freeSaveId=null;
                    s.freeSession=(s.freeSession||0)+1;B.W.resetSession('free');
                    U.save();
                    go('free');
                };
                B.F.protectDraft(run);
            }), btn('Duplicate', () => {
                U.close();if (U.commit(x=>S.addDesign(x, selected.design, selected.name + ' copy',{origin:selected.origin||selected.source,orderId:selected.orderId,box:selected.box,ribbon:selected.ribbon,draft:selected.draft}))) {
                    U.toast('Design copied');
                    V.collection();
                }
                else if(S.storage!==false)
                    U.toast('Your personal album is full.', true);
            }), btn('Rename', () => U.chooseName('Rename bracelet', selected.name, n => {
                if(!U.commit(x=>{const e=[...x.collection,...x.history].find(e=>e.id===selected.id);if(!e)return false;e.name=n;return true;}))return;
                V.collection();
            })), btn('Delete', () => U.confirm('Delete this bracelet?', 'This removes the saved design, not your materials or coins.', () => {
                if(!U.commit(x=>{const personal=x.collection.some(e=>e.id===selected.id),from=personal?x.collection:x.history;
                x.deletedDesign={item:G.clone(selected),personal,index:from.findIndex(e=>e.id===selected.id),wasFree:x.freeSaveId===selected.id,freeSession:x.freeSession};
                x.collection=x.collection.filter(e=>e.id!==selected.id);x.history=x.history.filter(e=>e.id!==selected.id);
                if(x.freeSaveId===selected.id){x.freeSaveId=null;x.freeSaved=false;}return true;}))return;
                B.collectionId=null;
                V.collection();
            }, 'Delete'), 'secondary danger'));
            if(selected.draft&&selected.source==='free')detail.append(btn('Continue editing',continueDraft,'primary smallbtn'));
            detail.append(btn('View bracelet',()=>{let angle=0;const art=el('div','display-art full-preview');const render=()=>{const c=R.preview(selected.design,640,460,{displayScale:1.06});const ctx=c.getContext('2d');ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,640,460);R.drawBracelet(ctx,selected.design,640,460,angle,{displayScale:1.06});art.replaceChildren(c);};render();U.modal(selected.name,art,[btn('Rotate',()=>{angle+=Math.PI/4;render();},'secondary'),btn('Done',U.close,'primary')]);},(selected.draft?'secondary':'primary')+' smallbtn'),btn('Edit & manage',()=>U.modal(selected.name,actions),'secondary smallbtn'));
        }
        let albumNav=add(el('div','paged-controls'),btn('‹',()=>{B.collectionPage--;B.collectionId=null;V.collection();},'secondary icon','Previous collection page'),el('b','',`${B.collectionPage+1} / ${albumPages}`),btn('›',()=>{B.collectionPage++;B.collectionId=null;V.collection();},'secondary icon','Next collection page'));albumNav.firstChild.disabled=B.collectionPage===0;albumNav.lastChild.disabled=B.collectionPage===albumPages-1;
        albumNav.hidden=albumPages===1;const footer=add(el('div','footbar'),albumNav,el('small','album-space',`${s.collection.length}/150 saved · ${s.history.length} order bracelets`),btn('Milestones',()=>go('achievements',{from:'collection'})));
        if(s.deletedDesign)footer.append(btn('Undo delete',()=>{const q=s.deletedDesign;if(!U.commit(x=>{const arr=q.personal?x.collection:x.history;if(q.personal&&arr.length>=150)return false;if(arr.some(e=>e.id===q.item.id))return false;
        arr.splice(Math.min(q.index,arr.length),0,G.clone(q.item));if(!q.personal){S.trimHistory(x);if(!arr.some(e=>e.id===q.item.id)||!x.history.some(e=>e.id===q.item.id))return false;}
        if(q.wasFree&&x.free&&x.freeSession===q.freeSession&&!x.freeSaveId){x.freeSaveId=q.item.id;x.freeSaved=S.freeMatchesSaved(x);}x.deletedDesign=null;return true;})){if(S.storage!==false)U.toast('Make space before restoring this bracelet.',true);return;}B.collectionId=q.item.id;V.collection();},'secondary smallbtn'));

        e.append(add(layout,left,detail),footer);
    };
    V.achievements = () => {
        let s = B.state, e = U.screen('achievements', 'Boutique Milestones', () => go(B.achievementsFrom||'collection')), grid = el('div', 'award-grid scroll grow');
        let list = [['First creation', s.completed >= 1, 'Complete your first order'], ['Apprentice', s.completed >= 5, 'Complete 5 orders'], ['Bracelet artist', s.completed >= 15, 'Complete 15 orders'], ['Jewellery designer', s.completed >= 30, 'Complete 30 orders'], ['Boutique master', s.completed >= 50, 'Complete 50 orders'], ['Master jeweller', s.completed >= 80, 'Complete 80 orders'], ['Creative spirit', s.collection.length >= 10, 'Save 10 personal designs'], ['Collector', C.packs.filter(p => C.owned(s, p.id)).length >= 6, 'Own 6 material collections'], ['Dream studio', C.themes.every(t => C.owned(s, t.pack)), 'Own all workshop themes'], ['Jewellery treasure', C.packs.every(p => C.owned(s, p.id)), 'Own all material collections']];
        list.forEach(([name, earned, desc], idx) => {
            let yes = earned || s.awards?.includes(idx);
            grid.append(add(el('div', 'award' + (!yes ? ' locked' : '')), el('span', '', yes ? '✦' : '◇'), el('h3', '', name), el('small', '', desc), el('div', '', yes ? 'Earned' : 'Not yet')));
        });
        e.append(grid);
    };
    V.pack = () => {
        let a = B.state.active;
        if (!a) {
            go('orders');
            return;
        }
        if(!B.O.ready(a.order,a.designs,B.state,a.box,false)){a.stage='craft';U.save();go('craft');return;}
        a.stage='pack';U.save();
        let e = U.screen('pack', 'Wrap Your Creation', () => {a.stage='craft';U.save();go('craft');}), layout = el('div', 'pack-layout'), art = el('div', 'pack-display panel'), opts = el('div', 'pack-options panel'), available = C.packages.filter(p => C.owned(B.state, p.pack)), p = available.find(p => p.id === a.box) || available[0], stage = el('div', 'gift-stage' + (p.pouch ? ' pouch' : '')), base = el('div', 'gift-base'), inner = el('div', 'gift-inner'), lid = el('div', 'gift-lid');
        a.designs.forEach(d => inner.append(R.preview(d, 220, 220,{displayScale:1.12})));
        inner.style.display = 'flex';
        stage.style.setProperty('--gift', p.color);stage.classList.toggle('pouch-stage',p.pouch);stage.dataset.pattern=p.pack;
        stage.style.setProperty('--ribbon', a.ribbon || '#fff0dc');
        stage.append(el('div','gift-tie'));stage.dataset.kind=p.pouch?'pouch':'box';
        base.append(inner);
        stage.append(base, lid);
        art.append(stage);
        let grid = el('div', 'pack-grid'), nav=el('div','pack-page row'), per=3, page=Math.floor(Math.max(0,available.indexOf(p))/per);
        function drawPackages(){
            grid.replaceChildren();nav.replaceChildren();const pages=Math.ceil(available.length/per);
            available.slice(page*per,(page+1)*per).forEach(x=>{
                let b=btn('',()=>{p=x;a.box=x.id;U.save();stage.classList.toggle('pouch',p.pouch);stage.classList.toggle('pouch-stage',p.pouch);stage.dataset.pattern=p.pack;stage.dataset.kind=p.pouch?'pouch':'box';stage.style.setProperty('--gift',p.color);drawPackages();},'pack-card'+(x.id===p.id?' selected':''),x.name);
                b.setAttribute('aria-pressed',String(x.id===p.id));b.append(U.giftIcon(x),el('span','',x.name));grid.append(b);
            });
            if(pages>1){let prev=btn('‹',()=>{page--;drawPackages();},'secondary icon','Previous gift page'),next=btn('›',()=>{page++;drawPackages();},'secondary icon','Next gift page');prev.disabled=page===0;next.disabled=page===pages-1;nav.append(prev,el('small','',`${page+1} / ${pages}`),next);}nav.hidden=pages<=1;
        }drawPackages();
        let colors = el('div', 'row ribbon-choices');
        ['#fff0dc', '#e9b5d1', '#ccb6eb', '#b4d8c4', '#ead189'].forEach((c,i) => {
            let b = btn('', () => {
                a.ribbon = c;
                U.save();
                stage.style.setProperty('--ribbon', c);colors.querySelectorAll('button').forEach(x=>{const yes=x.dataset.color===c;x.classList.toggle('selected',yes);x.setAttribute('aria-pressed',String(yes));});
            }, 'ribbon-dot', ['Ivory ribbon','Pink ribbon','Lilac ribbon','Mint ribbon','Gold ribbon'][i]);
            b.style.background = c;b.dataset.color=c;b.classList.toggle('selected',c===a.ribbon);b.setAttribute('aria-pressed',String(c===a.ribbon));
            colors.append(b);
        });
        opts.append(el('h2', '', 'Choose a gift'), grid, nav, el('small', 'ribbon-label', 'Ribbon colour'), colors);
        let required = a.order.reqs.some(r => r.type === 'package'), busy = false;
        function deliver(wrap) {
            if (busy)
                return;
            busy = true;
            a.box = wrap ? p.id : null;
            if (!B.O.ready(a.order, a.designs, B.state, a.box)) {
                busy = false;
                U.toast('Complete the order requirements first.', true);
                return;
            }
            const complete = () => {
                if (B.state.active !== a || B.page !== 'pack' || !e.isConnected){busy=false;return;}
                let res = U.commit(S.complete);
                if (!res) {busy=false;V.pack();return;}
                B.result = res; B.state.lastResult=res;
                B.W.resetSession('craft');
                B.A.play(res.rankAfter!==res.rankBefore?'rank':'win');
                go('result');
            };
            if (wrap && !B.state.settings.reduced&&!matchMedia('(prefers-reduced-motion: reduce)').matches) {
                stage.classList.add('closed');
                e.querySelectorAll('button').forEach(b => b.disabled = true);
                B.A.play('wrap');
                setTimeout(complete, 900);
            }
            else
                complete();
        }
        let foot = el('div', 'footbar');
        if(!required)foot.append(btn('Skip wrapping',()=>deliver(false)));foot.append(btn('Wrap & deliver',()=>deliver(true),'primary'));
        e.append(add(layout, art, opts), foot);
    };
    V.result = () => {
        let res = B.state.lastResult || B.result;
        if (!res) {
            go('home');
            return;
        }
        let e = U.screen('result', 'Order Complete', () => go('home')), layout = el('div', 'result-layout'), art = el('div', 'result-display panel'), cush = el('div', 'cushion');
        res.designs.forEach(d => cush.append(R.preview(d, 450 / res.designs.length, 330)));
        art.append(cush);
        let copy = el('div', 'result-copy panel'), buttons = el('div', 'buttons');
        buttons.append(btn('Next order', () => go('orders'), 'primary'), btn('Visit shop', () => go('shop',{from:'result'})));const extra=el('div','row wrap');extra.append(btn('My collection', () => go('collection')), btn(res.savedCopy?'Saved copy ✓':'Save personal copy', () => {
            if(res.savedCopy)return;
            if(B.state.collection.length+res.designs.length>150){U.toast('Make space in your collection first.',true);return;}
            if(!U.commit(x=>{for(const [i,d] of res.designs.entries())if(!S.addDesign(x,d,res.name+(res.designs.length>1?' '+(i+1):''),{origin:'order',orderId:res.id,box:res.box,ribbon:res.ribbon}))return false;x.lastResult.savedCopy=true;return true;}))return;
            extra.lastChild.disabled=true;extra.lastChild.textContent='Saved copy ✓';U.toast('Saved to your personal album.');

        }));
        copy.append(portrait(B.customerSeed(res.id)), el('h1', '', ['Beautiful work!','Exactly what I wanted!','These colours are lovely!','Thank you for making it special!'][Math.abs(B.customerSeed(res.id))%4]), add(el('div', 'reward row'), U.coin(res.reward), el('span', '', ' earned!')), U.tag(res.rankAfter !== res.rankBefore ? 'New rank: ' + res.rankAfter : 'Saved in your order history', true), buttons);
        if(res.savedCopy)extra.lastChild.disabled=true;buttons.append(btn('More options',()=>U.modal('Your bracelet',extra),'secondary smallbtn'));
        if(B.state.completed===1&&!C.owned(B.state,'sweet')&&B.state.coins>=150)copy.insertBefore(el('small','reward-shop-note','Your first new collection is ready to unlock!'),buttons);
        e.append(add(layout, art, copy));
        if(!res.revealShown){res.revealShown=true;B.state.lastResult=res;U.save();B.F.rewardEffect(e);}
    };
})();
