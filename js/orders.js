/* Constructive commission generation; requirements derive from a witnessed solution. */
(function () {
    'use strict';
    const B = window.B, C = B.C, G = B.G, O = B.O = {};
    O.rng = seed => () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
    };
    const pick = (a, r) => a[Math.floor(r() * a.length)];
    const intro = ['My First Bracelet', 'Pink Dreams', 'Little Heart', 'Rainbow Wishes', 'Pearl Surprise', 'Perfect Pair', 'Lucky Star', 'Sweet Friendship', 'Golden Touch', 'Birthday Gift', 'Colour Harmony', 'Creative Spark', 'Mirror Magic', 'Pretty Patterns', 'Little Boutique', 'Special Occasion', 'Dream Design', 'Elegant Creation', 'Signature Style', 'Jewellery Artist'];
    const themes = ['Birthday', 'Friendship', 'Ocean', 'Moonlight', 'Garden', 'Royal', 'Rainbow', 'Winter', 'Sunshine', 'Lucky', 'Sweet', 'Lavender', 'Pearl', 'Festival', 'Spring'];
    const suffix = ['Surprise', 'Wishes', 'Dreams', 'Treasure'];
    O.label = r => r.type === 'count' ? `At least ${r.min} ${r.field === 'id' ? C.materials[r.value].name : r.value} ${r.field === 'id' ? 'beads' : r.field === 'finish' ? 'pieces' : 'beads'}` : r.type === 'charm' ? `Add ${C.charms[r.id].name} charm` : r.type === 'exact' ? (r.target===1?'Match bracelet 2':'Match bracelet 1') : r.type === 'symmetry' ? 'Mirror the bead sequence' : r.type === 'pattern' ? `Repeat ${r.ids.map(i => C.materials[i].name).join(' / ')}` : r.type === 'package' ? 'Choose gift packaging' : r.type === 'set' ? 'Use the matching charm on both bracelets' : r.type === 'style' ? 'Use ' + C.styles.find(x => x.id === r.value).name : 'Complete design';
    O.check = (r, ds, box) => {
        let d = ds[r.target || 0];
        if (!d)
            return false;
        switch (r.type) {
            case 'count': return G.count(d, r.field, r.value) >= r.min;
            case 'charm': return d.charms.some(c => c.id === r.id);
            case 'exact': return O.matches(d,r);
            case 'symmetry': return G.symmetric(d) && d.strands.every(a => a.length >= 2);
            case 'pattern': return d.strands.every(a => a.length >= r.ids.length && a.every((id, i) => id === r.ids[i % r.ids.length]));
            case 'package': return !!box;
            case 'set': return ds.length === 2 && ds.every(x => x.charms.some(c => c.id === r.id));
            case 'style': return d.style === r.value;
            default: return false;
        }
    };
    const charmKey = c => `${c.strand}:${c.at}:${c.id}`;
    O.matches = (d,r) => !!d && !!r && Array.isArray(d.strands) && Array.isArray(d.charms) && Array.isArray(r.strands) && Array.isArray(r.charms) && ['style','size','string','clasp'].every(k=>r[k]===undefined||d[k]===r[k]) && JSON.stringify(G.endBeads(d))===JSON.stringify(G.endBeads(r)) && JSON.stringify(d.strands)===JSON.stringify(r.strands) && JSON.stringify(d.charms.map(charmKey).sort())===JSON.stringify(r.charms.map(charmKey).sort());
    O.strict = o => {
        if(!o || !Array.isArray(o.refs) || !o.refs.length) throw Error('Invalid order');
        const pack=Array.isArray(o.reqs)&&o.reqs.some(r=>r.type==='package');
        o.kind='exact';o.reqs=o.refs.map((d,target)=>({type:'exact',target,...G.clone(d)}));
        if(pack)o.reqs.push({type:'package'});
        return o;
    };
    O.ready = (o, ds, state, box, packaging = true) => !!o && Array.isArray(o.refs) && o.refs.length>=1 && o.refs.length<=2 && Array.isArray(o.reqs) && Array.isArray(ds) && ds.length===o.refs.length && ds.every((d,i)=>G.valid(d,state,true)&&O.matches(d,o.refs[i])) && (!packaging || !o.reqs.some(r=>r.type==='package') || !!box) && (!box || C.packages.some(p=>p.id===box&&C.owned(state,p.pack)));
    O.materials = d => { const counts=new Map(); for(const id of [...d.strands.flat(),...d.charms.map(c=>c.id)]) counts.set(id,(counts.get(id)||0)+1); return counts; };
    O.difference = (ref,d,onlyStrand=null) => {
        for(const k of ['style','size','string','clasp'])if(d[k]!==ref[k])return {type:'foundation',field:k};
        if(JSON.stringify(G.endBeads(ref))!==JSON.stringify(G.endBeads(d)))return {type:'foundation',field:'ends'};
        for(let s=0;s<ref.strands.length;s++){
            if(onlyStrand!==null&&s!==onlyStrand)continue;
            const a=d.strands[s],b=ref.strands[s];
            for(let i=0;i<Math.max(a.length,b.length);i++)if(a[i]!==b[i])return {type:!b[i]?'remove':!a[i]?'add':'replace',s,i,id:b[i]};
        }
        const extra=d.charms.findIndex(c=>(onlyStrand===null||c.strand===onlyStrand)&&!ref.charms.some(x=>charmKey(x)===charmKey(c)));
        if(extra>=0)return {type:'removeCharm',i:extra,s:d.charms[extra].strand};
        const missing=ref.charms.find(c=>(onlyStrand===null||c.strand===onlyStrand)&&!d.charms.some(x=>charmKey(x)===charmKey(c)));
        if(missing)return {type:'addCharm',...missing,s:missing.strand};
        return null;
    };
    // Advanced commissions use the entire eligible catalogue, with a bounded tray.
    function advanced(state,seed,variant){
        const r=O.rng(seed), n=state.completed, owned=C.styles.filter(x=>C.owned(state,x.pack));
        const featured=state.newPack, favStyle=owned.find(x=>x.pack===featured);
        let style=variant===0&&favStyle?favStyle.id:pick(owned,r).id;
        if(variant===0&&['strings','clasps','spacers','letters',...C.packs.map(x=>x.id)].includes(featured)&&!favStyle&&style==='chain')style='classic';
        const size=n<5?'S':pick(['S','M','L'],r),d=G.newDesign(state,style,size),refs=[d];
        const foundation=(choices)=>pick(variant===0&&choices.some(x=>x.pack===featured)?choices.filter(x=>x.pack===featured):choices,r).id;
        d.string=foundation(C.stringsFor(state,style));d.clasp=foundation(C.claspsFor(state,style));
        const pool=C.materialList(state), charms=C.charmList(state), fav=pool.filter(x=>x.pack===featured), favCharms=charms.filter(x=>x.pack===featured);
        let primary=pick(variant===0&&fav.length?fav:pool,r), name;
        const ch=pick(variant===0&&favCharms.length?favCharms:charms,r).id;
        if(style==='chain'){
            const amount=3+Math.floor(r()*3), palette=[ch,...Array.from({length:3},()=>pick(charms,r).id)];
            const available=Array.from({length:G.links(d)},(_,i)=>i);
            for(let i=0;i<amount;i++){let slots=available.filter(j=>G.canCharm(d,0,j));if(!slots.length)break;G.attach(d,0,palette[i%palette.length],pick(slots,r));}
            name='Charm '+pick(suffix,r);
        }else{
            const accent=pick(pool.filter(x=>x.id!==primary.id&&x.shape!=='spacer'),r),round=pick(pool.filter(x=>x.units===2),r),spacer=pick(pool.filter(x=>x.units===1),r);
            const letter=primary.shape==='alphabet';
            let pattern=primary.shape==='spacer'?[round.id,primary.id,accent.id,round.id]:letter?[round.id,primary.id,round.id,accent.id]:pick([[primary.id,accent.id,round.id],[primary.id,round.id,round.id],[round.id,primary.id,accent.id,primary.id],[primary.id,primary.id,round.id]],r);
            if(letter&&accent.shape==='alphabet')pattern=[round.id,primary.id,round.id];
            for(let s=0;s<d.strands.length;s++){
                let remaining=G.cap(d),i=0;
                while(remaining){let id=pattern[(i+++(s?1:0))%pattern.length];if(C.materials[id].units>remaining)id=remaining===1?spacer.id:round.id;G.insert(d,s,id);remaining-=C.materials[id].units;}
            }
            if(r()<.65||variant===0&&favCharms.length)G.attach(d,0,ch,G.nextAnchor(d,0));
            name=letter?`${primary.pattern} Initial Bracelet`:primary.pack==='starter'?`${primary.name.split(' ')[0]} ${pick(suffix,r)}`:`${C.items[primary.pack]?.name||'Decorative'} ${pick(suffix,r)}`;
        }
        if(n>=25&&r()<.12){const d2=G.clone(d);if(style==='chain'){d2.charms=d2.charms.map(c=>({...c,at:(c.at+2)%G.links(d2)}));}else{d2.strands=d2.strands.map(a=>[...a].reverse());d2.charms=[];if(d.charms.length)G.attach(d2,0,d.charms[0].id,G.nextAnchor(d2,0));}refs.push(d2);name='Friendship · '+name;}
        const pieces=refs.reduce((sum,x)=>sum+x.strands.flat().length+x.charms.length*2,0),reqs=r()<.23?[{type:'package'}]:[];
        const reward=O.reward(refs,reqs.length>0);
        const o=O.strict({id:'o'+seed.toString(36),seed,name,refs,reqs,reward,difficulty:pieces<20?'Easy':pieces<34?'Creative':'Advanced'});
        if(!O.ready(o,refs,state,'box00'))throw Error('Invalid advanced witness '+seed);return o;
    }
    const lessons=[
        ['My First Bracelet',['a0','p9']],['Rainbow Wishes',['a0','a3','a5','a6']],['A Little Heart',['a0','p9'],'c_heart'],['Pearl Dreams',['p9','p8','p0']],['Birthday Surprise',['a8','p9'],'c_star',true],
        ['Perfect Pair',['a5','a6']],['Lucky Star',['a6','a3','a6','p9'],'c_star'],['Sweet Friendship',['a0','a8','p9'],'c_heart'],['Golden Touch',['a0','sp00','p9','sp00']],['Garden Party',['a4','p9','a5'],'c_flower',true],
        ['Colour Harmony',['a2','a0','a8','p9']],['Creative Spark',['a1','a3','a9']],['Mirror Magic',['a0','p9','p8','p8','p9','a0'],'c_heart'],['Pretty Patterns',['a6','a6','p9','p9']],['Little Boutique',['p0','sp20','p8','sp20'],'c_moon'],
        ['Special Occasion',['p9','p10','sp10'],'c_star',true],['Dream Design',['a8','a6','a5','p9']],['Elegant Creation',['p9','sp00','p0','sp00'],'c_flower'],['Signature Style',['a8','p8','p9'],'c_moon'],['Jewellery Artist',['p9','a0','a8','p9'],'c_heart',true]
    ];
    function lesson(state,seed){const n=state.completed,[name,pattern,charm,wrap]=lessons[n],d=G.newDesign(state,'classic',n<10?'S':'M');let i=0;while(G.used(d)<G.cap(d)){const id=pattern[i++%pattern.length];if(!G.insert(d,0,id))G.insert(d,0,'sp00');}if(charm)G.attach(d,0,charm,Math.floor(d.strands[0].length/2));const reqs=wrap?[{type:'package'}]:[];const o=O.strict({id:'o'+seed.toString(36),seed,name,refs:[d],reqs,reward:n===0?60:O.reward([d],wrap),difficulty:n<5?'Easy':'Classic'});if(!O.ready(o,o.refs,state,'box00'))throw Error('Invalid authored order');return o;}
    O.reward=(refs,wrap)=>Math.min(250,Math.max(60,35+Math.round(refs.reduce((v,d)=>v+d.strands.flat().length*2.8+d.charms.length*(d.style==='chain'?12:7)+(d.style==='double'?12:0),0))+(refs.length-1)*15+(wrap?10:0)));
    O.generate = (state, seed, variant = 0) => {
        if(state.completed<20&&(state.completed===0||variant===0&&!state.newPack||variant===1&&state.newPack))return lesson(state,seed);
        if(state.completed>=20||(state.completed>0&&variant===0&&state.newPack&&C.items[state.newPack]?.category!=='Workshop'&&C.items[state.newPack]?.category!=='Packaging'))return advanced(state,seed,variant);
        let r = O.rng(seed), n = state.completed, early = n < 20, t = early ? n : Math.floor(r() * 8), style = 'classic', size = n < 5 ? 'S' : n < 15 ? pick(['S', 'M'], r) : pick(['S', 'M', 'L'], r), kind = 'creative';
        let owned = C.styles.filter(s => C.owned(state, s.pack));
        if (n >= 10 && r() < .32)
            style = pick(owned, r).id;
        if (n === 0) {
            style = 'classic';
            size = 'S';
        }
        let d = G.newDesign(state, style, size), pool = C.materialList(state).filter(m => m.shape !== 'spacer'), small = pool.filter(m => m.units === 2), ch = pick(C.charmList(state), r).id;
        let mode = early ? [0, 0, 2, 0, 3, 1, 2, 7, 3, 5, 0, 7, 4, 1, 3, 5, 3, 4, 7, 1][n] : t;
        if (early && variant && n > 0)
            mode = (mode + variant * 2) % 8;
        else if (!early) {
            let roll = r();
            mode = roll < .30 ? 1 : roll < .50 ? pick([4, 5, 6], r) : pick([0, 2, 3, 7], r);
        }
        let a = pick(small, r).id, b = pick(small.filter(x => x.id !== a), r).id;
        if(n>=5&&variant===0&&state.newPack){const featured=small.filter(m=>m.pack===state.newPack);if(featured.length)a=pick(featured,r).id;}
        if (n === 0) {
            a = 'a0';
            b = 'p9';
        }
        if (n === 2 && variant === 0)
            ch = 'c_heart';
        if (n === 6 && variant === 0)
            ch = 'c_star';
        if (n === 1)
            a = 'a0';
        if (n === 4)
            a = 'p9';
        if (mode === 2 && style !== 'chain')
            a = 'h0';
        if (n === 8)
            a = 'sp00';
        let reqs = [], refs = [d];
        if (style === 'chain') {
            for (let i = 0; i < 4; i++)
                G.attach(d, 0, i === 0 ? ch : pick(C.charmList(state), r).id, i * 3);
            reqs = [{ type: 'charm', id: ch }, { type: 'style', value: style }];
            kind = 'creative';
        }
        else {
            const third = n<5 ? a : pick(small,r).id;
            for (let s = 0; s < d.strands.length; s++) {
                let cap = G.cap(d), seq = [];
                if (mode === 4) {
                    let half = cap / 2;
                    while (half > 0) {
                        let id = half >= 2 ? pick([a, b, 'a9'], r) : 'sp00';
                        if (C.materials[id].units > half)
                            id = half === 1 ? 'sp00' : b;
                        seq.push(id);
                        half -= C.materials[id].units;
                    }
                    seq = seq.concat([...seq].reverse());
                }
                else {
                    let pos = 0;
                    while (cap > 0) {
                        let id = mode === 1 ? (pos % 2 ? a : b) : pos % 3 === 0 ? a : pos % 3 === 1 ? b : third;
                        if (mode === 1 && C.materials[id].units !== 2)
                            id = b;
                        if (C.materials[id].units > cap)
                            id = cap === 1 ? 'sp00' : b;
                        if (C.materials[id].units > cap)
                            id = 'sp00';
                        seq.push(id);
                        cap -= C.materials[id].units;
                        pos++;
                    }
                }
                seq.forEach(id => G.insert(d, s, id));
            }
            if (mode === 2 || mode === 5 || mode === 6 || mode === 7 || n === 2)
                G.attach(d, 0, ch, G.nextAnchor(d, 0));
            if (mode === 1) {
                kind = 'exact';
                reqs.push({ type: 'exact', strands: G.clone(d.strands), charms: G.clone(d.charms) });
            }
            else if (mode === 4) {
                kind = 'special';
                reqs.push({ type: 'symmetry' });
            }
            else {
                reqs.push({ type: 'count', field: 'id', value: a, min: Math.min(n === 0 ? 4 : 3, G.count(d, 'id', a)) });
                if (n > 0 && a !== b)
                    reqs.push({ type: 'count', field: 'id', value: b, min: Math.min(3, G.count(d, 'id', b)) });
                if (mode === 3) {
                    let f = C.materials[a].finish;
                    reqs.push({ type: 'count', field: 'finish', value: f, min: Math.min(4, G.count(d, 'finish', f)) });
                }
                if (d.charms.length)
                    reqs.push({ type: 'charm', id: ch });
                if (mode === 5) {
                    kind = 'special';
                    reqs.push({ type: 'package' });
                }
                if (mode === 6 && n >= 12) {
                    kind = 'special';
                    let d2 = G.clone(d);
                    d2.strands = d2.strands.map(x => [...x].reverse());
                    d2.charms = [];
                    G.attach(d2, 0, ch, G.nextAnchor(d2, 0));
                    refs.push(d2);
                    reqs.push({ type: 'set', id: ch });
                }
            }
        }
        let reward = n===0?60:O.reward(refs,reqs.some(r=>r.type==='package'));
        let name = early && variant === 0 ? intro[n] : pick(themes, r) + ' ' + pick(suffix, r);
        let o = O.strict({ id: 'o' + seed.toString(36), seed, name, kind, refs, reqs, reward, difficulty: n < 5 ? 'Easy' : n < 15 ? 'Growing' : n < 30 ? 'Creative' : 'Advanced' });
        if (!O.ready(o, refs, state, 'box00'))
            throw Error('Invalid witness ' + JSON.stringify(o));
        return o;
    };
    // A predictable easy commission is always available after the introductory lessons.
    function easy(state,seed){const r=O.rng(seed),d=G.newDesign(state,'classic','S'),pool=C.materialList(state).filter(m=>m.units===2&&m.shape==='round'),a=pick(pool,r),b=pick(pool.filter(m=>m.id!==a.id),r);let i=0;while(G.used(d)<G.cap(d))G.insert(d,0,(i++%2?a:b).id);return O.strict({id:'o'+seed.toString(36),seed,name:'Easy · '+a.name.split(' ').slice(0,2).join(' '),refs:[d],reqs:[],reward:O.reward([d],false),difficulty:'Easy'});}
    O.board = state => {
        let out=[],recent=state.recent||[],previous=new Set((state.board||[]).filter(Boolean).map(O.key));
        const completed=new Set(state.completedIds||[]),introSlot=state.completed<20?(state.completed===0||!state.newPack?0:1):-1;
        for(let i=0;i<(state.completed===0?1:3);i++){
            let best=null,bestScore=Infinity;
            for(let tries=0;tries<96;tries++){
                state.seed=(Math.imul(state.seed,1664525)+1013904223)>>>0;
                const o=state.completed>=20&&i===2?easy(state,state.seed):O.generate(state,state.seed,i),k=O.key(o);
                if(completed.has(o.id)||out.some(x=>O.key(x)===k||x.id===o.id))continue;
                // Keep the authored lesson pinned; refresh its alternatives instead.
                const score=i===introSlot?0:(previous.has(k)?4:0)+(recent.includes(k)?1:0);
                if(score<bestScore){best=o;bestScore=score;}
                if(!score)break;
            }
            if(best)out.push(best);
        }
        if(!out.length)throw Error('Unable to generate a new commission');
        state.recent = [...recent, ...out.map(O.key)].slice(-30);
        return out;
    };
    O.key = o => o.refs.map(d=>[d.style,d.size,d.string,d.clasp,d.strands.map(a=>a.join(',')).join('/'),d.charms.map(charmKey).sort().join(',')].join(':')).join('|');
})();
