(function () {
    'use strict';
    const B = window.B, C = B.C, G = B.G, O = B.O, S = B.S = {};
    const key = 'beadibelle.v1';
    S.fresh = () => ({ version: 1, coins: 100, welcomeGiftClaimed: false, owned: [], completed: 0, completedIds: [], newPack: null, newPacks: [], deletedDesign: null, freeSession: 0, seed: (Math.random() * 4294967296) >>> 0, recent: [], board: [], active: null, free: null, freeFinished: false, freeSaved: false, freeSaveId: null, lastResult: null, collection: [], history: [], theme: 'theme0', favorites: [], recentMaterials: [], awards: [], settings: { guide:true, music: true, sound: true, musicVolume: .3, soundVolume: .65, left: false, large: false, reduced: false }, serial: 1 });
    S.trimHistory=s=>{let stars=0,recent=0;s.history=s.history.filter(e=>{if(e.favorite&&stars<100){stars++;return true;}if(e.favorite)e.favorite=false;return ++recent<=100;});};
    const safeOrder=(o,s)=>{try{return !!o&&typeof o.id==='string'&&Number.isSafeInteger(o.reward)&&o.reward>=40&&o.reward<=250&&Array.isArray(o.refs)&&o.refs.length>=1&&o.refs.length<=2&&Array.isArray(o.reqs)&&o.reqs.every(r=>r&&typeof r.type==='string')&&O.ready(o,o.refs,s,'box00');}catch{return false;}};
    S.normalize = x => {
        if (!x || x.version !== 1 || !Number.isSafeInteger(x.coins) || x.coins < 0 || !Array.isArray(x.owned) || !Number.isSafeInteger(x.completed) || x.completed < 0 || !Array.isArray(x.collection) || !Array.isArray(x.history))
            throw Error('Invalid save');
        let y = { ...S.fresh(), ...x, settings: { ...S.fresh().settings, ...x.settings } };
        y.welcomeGiftClaimed = x.welcomeGiftClaimed === true;
        y.completedIds=[...new Set([...(Array.isArray(x.completedIds)?x.completedIds:[]),...y.history.map(e=>e?.orderId),y.lastResult?.id].filter(id=>typeof id==='string'&&/^o[0-9a-z]+$/.test(id)))];
        if(y.active&&y.completedIds.includes(y.active.order?.id))y.active=null;
        y.recentMaterials = Array.isArray(y.recentMaterials) ? y.recentMaterials.filter(id=>C.materials[id]||C.charms[id]).slice(0,24) : [];
        y.favorites = Array.isArray(y.favorites) ? y.favorites.filter(id=>C.materials[id]||C.charms[id]) : [];
        y.owned = [...new Set(y.owned.filter(id => C.items[id]))];
        if (!C.themes.some(t => t.id === y.theme && C.owned(y, t.pack)))
            y.theme = 'theme0';
        const validDesign=d=>{try{return G.valid(d,y,false);}catch{return false;}};
        const records=arr=>{const seen=new Set();return arr.filter(e=>e&&typeof e.id==='string'&&!seen.has(e.id)&&validDesign(e.design)&&seen.add(e.id)).map(e=>({...e,name:typeof e.name==='string'?e.name.slice(0,36):'My Bracelet',favorite:!!e.favorite}));};
        y.collection=records(y.collection).slice(0,150);
        y.history=records(y.history);S.trimHistory(y);
        y.newPacks=[...new Set([y.newPack,...(Array.isArray(y.newPacks)?y.newPacks:[])].filter(id=>C.items[id]&&C.owned(y,id)))];y.newPack=y.newPacks[0]||null;
        y.serial=Math.max(Number.isSafeInteger(y.serial)?y.serial:1,1,...[...y.collection,...y.history].map(e=>Number(e.id.match(/\d+$/)?.[0])||0).map(n=>n+1));
        y.freeSession=Number.isSafeInteger(y.freeSession)?y.freeSession:0;
        y.recent=Array.isArray(y.recent)?y.recent.filter(v=>typeof v==='string').slice(-30):[];
        y.awards=Array.isArray(y.awards)?y.awards.filter(v=>Number.isInteger(v)&&v>=0&&v<10):[];
        if(!y.deletedDesign?.item||!validDesign(y.deletedDesign.item.design)||typeof y.deletedDesign.item.id!=='string')y.deletedDesign=null;
        if(y.lastResult&&(!Array.isArray(y.lastResult.designs)||!y.lastResult.designs.length||!y.lastResult.designs.every(validDesign)||!Number.isSafeInteger(y.lastResult.reward)))y.lastResult=null;
        y.settings.musicVolume=Number.isFinite(y.settings.musicVolume)?Math.max(0,Math.min(1,y.settings.musicVolume)):.3;
        y.settings.soundVolume=Number.isFinite(y.settings.soundVolume)?Math.max(0,Math.min(1,y.settings.soundVolume)):.65;
        for(const k of ['music','sound','guide','left','large','reduced'])if(typeof y.settings[k]!=='boolean')y.settings[k]=S.fresh().settings[k];
        if (y.free && !validDesign(y.free)) y.free = null;
        if(!y.free){y.freeFinished=false;y.freeSaved=false;y.freeSaveId=null;}
        if(y.freeSaveId&&!y.collection.some(e=>e.id===y.freeSaveId)){y.freeSaveId=null;y.freeSaved=false;}
        if(y.active?.order){try{O.strict(y.active.order);}catch{y.active=null;}}
        if (y.active && (!y.active.order || !Array.isArray(y.active.designs) || y.active.designs.length!==y.active.order.refs.length || !y.active.designs.every(validDesign) || !safeOrder(y.active.order,y)))
            y.active = null;
        y.board = Array.isArray(y.board) ? y.board.filter(o => {
            try {
                return !y.completedIds.includes(o?.id)&&safeOrder(o,y);
            }
            catch {
                return false;
            }
        }) : [];
        y.board.forEach(o=>{O.strict(o);o.name=typeof o.name==='string'&&o.name.trim()?o.name.slice(0,60):'Lovely Bracelet';});
        if(y.active){const o=y.active.order;o.name=typeof o.name==='string'&&o.name.trim()?o.name.slice(0,60):'Lovely Bracelet';}
        if(y.active){const a=y.active;a.index=Math.max(0,Math.min(a.designs.length-1,Number.isInteger(a.index)?a.index:0));if(a.stage==='pack'&&!O.ready(a.order,a.designs,y,a.box,false))a.stage='craft';if(a.stage!=='pack')a.stage='craft';}
        if (!y.board.length)
            y.board = O.board(y);
        return y;
    };
    let owner=null,expectedRaw=null;
    S.load = () => {
        let data=null,raw=null;
        try {raw=localStorage.getItem(key);for(const source of [raw,localStorage.getItem(key+'.backup')]){try{if(source){data=S.normalize(JSON.parse(source));break;}}catch{}}}catch{}
        B.state=data||S.fresh();owner=B.state;expectedRaw=raw;S.conflict=false;
        if(!B.state.board.length)B.state.board=O.board(B.state);
        S.save();return B.state;
    };
    S.awards = s => {
        let tests = [s.completed >= 1, s.completed >= 5, s.completed >= 15, s.completed >= 30, s.completed >= 50, s.completed >= 80, s.collection.length >= 10, C.packs.filter(p => C.owned(s, p.id)).length >= 6, C.themes.every(t => C.owned(s, t.pack)), C.packs.every(p => C.owned(s, p.id))];
        s.awards = [...new Set([...(s.awards || []), ...tests.map((v, i) => v ? i : -1).filter(i => i >= 0)])];
    };
    // Compare against the last observed primary save; never overwrite a newer session.
    // Primary is authoritative; backup is a best-effort copy of the latest committed state.
    S.persist = candidate => {
        S.awards(candidate);
        try {
            const raw=JSON.stringify(candidate),old=localStorage.getItem(key);
            if(owner!==B.state){owner=B.state;expectedRaw=old;}
            if(old!==expectedRaw){S.conflict=true;S.storage=false;return false;}
            if(old!==raw){localStorage.setItem(key,raw);expectedRaw=raw;try{localStorage.setItem(key+'.backup',raw);}catch{}}
            S.conflict=false;S.storage=true;return true;
        }catch{S.storage=false;return false;}
    };
    S.save=()=>S.persist(B.state);
    S.commit=fn=>{const candidate=G.clone(B.state),result=fn(candidate);if(!result)return null;if(!S.persist(candidate))return null;Object.assign(B.state,candidate);return result;};
    S.clearFeatured=(s,ids)=>{s.newPacks=[...new Set([s.newPack,...(s.newPacks||[])].filter(id=>id&&C.items[id]&&!ids.includes(id)))];s.newPack=s.newPacks[0]||null;};
    S.buy = (state, id) => {
        let item = C.items[id];
        if (!item || C.owned(state, id) || state.coins < item.price)
            return false;
        state.coins -= item.price;
        state.owned.push(id);
        state.newPacks=[id,...new Set([state.newPack,...(state.newPacks||[])].filter(x=>x&&x!==id))];state.newPack=id;
        if(!state.active&&state.completed>0)state.board=O.board(state);
        return true;
    };
    S.accept = (s, o) => {
        if(!o||(s.completedIds||[]).includes(o.id)||!O.ready(o,o.refs,s,'box00'))return null;
        s.active = { order: O.strict(G.clone(o)), designs: o.refs.map(d => ({...G.newDesign(s,d.style,d.size),string:d.string,clasp:d.clasp})), index: 0, stage:'craft', box: null, ribbon: '#fff0dc' };
        return s.active;
    };
    S.complete = (s) => {
        let a = s.active;
        if (!a || (s.completedIds||[]).includes(a.order.id) || !O.ready(a.order, a.designs, s, a.box))
            return null;
        let res = { id: a.order.id, name: a.order.name, reward: a.order.reward, designs: G.clone(a.designs), box: a.box, ribbon:a.box?a.ribbon:null, rankBefore: C.rank(s)[0] };
        (s.completedIds ||= []).push(a.order.id);
        s.coins += a.order.reward;
        s.completed++;
        res.rankAfter = C.rank(s)[0];
        a.designs.forEach((d, i) => s.history.unshift({ id: 'hist' + s.serial++, name: a.order.name + (a.designs.length > 1 ? ' ' + (i + 1) : ''), design: G.clone(d), favorite: false, source: 'order', orderId:a.order.id, box:a.box, ribbon:a.box?a.ribbon:null }));
        S.trimHistory(s);
        s.lastResult=res;s.lastPage='result';
        const used=new Set(a.order.refs.flatMap(d=>[C.strings.find(x=>x.id===d.string)?.pack,C.clasps.find(x=>x.id===d.clasp)?.pack,C.styles.find(x=>x.id===d.style)?.pack,...d.strands.flat().map(id=>C.materials[id].pack),...d.charms.map(c=>C.charms[c.id].pack)]));
        if(a.box)used.add(C.packages.find(x=>x.id===a.box)?.pack);S.clearFeatured(s,[...used]);
        s.active = null;
        s.board = O.board(s);
        return res;
    };
    S.addDesign = (s, d, name = 'My Bracelet', meta={}) => {
        if (s.collection.length >= 150 || !G.valid(d, s, false))
            return false;
        s.collection.unshift({ id: 'design' + s.serial++, name:String(name).trim().slice(0,36)||'My Bracelet', design: G.clone(d), favorite: false, source: 'free', ...meta });
        return true;
    };
    S.freeMatchesSaved = s => {
 const item=s.collection.find(e=>e.id===s.freeSaveId);
 const key=d=>JSON.stringify([d.style,d.size,d.string,d.clasp,G.endBeads(d),d.strands,d.charms.map(c=>[c.strand,c.at,c.id]).sort()]);
 return !!(s.free&&item&&key(s.free)===key(item.design)&&(!s.freeFinished||!item.draft));
};
    S.saveFree = (s,name,draft) => {
        if(!s.free||!G.valid(s.free,s,false)||(!s.free.strands.some(a=>a.length)&&!s.free.charms.length&&!G.endBeads(s.free).some(Boolean)))return false;
        const item=s.collection.find(e=>e.id===s.freeSaveId);
        if(item){if(S.freeMatchesSaved(s)&&!item.draft)draft=false;item.design=G.clone(s.free);item.name=String(name).trim().slice(0,36)||'My Bracelet';item.draft=!!draft;}
        else {if(!S.addDesign(s,s.free,name,{draft:!!draft}))return false;s.freeSaveId=s.collection[0].id;}
        s.freeSaved=true;return true;
    };
    S.reset = () => {const candidate=S.fresh();candidate.board=O.board(candidate);if(!S.persist(candidate))return false;Object.assign(B.state,candidate);for(const k of Object.keys(B.state))if(!(k in candidate))delete B.state[k];return true;};
})();
