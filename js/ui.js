/* Shared, keyboard-accessible DOM components and modal routing. */
(function () {
    'use strict';
    const B = window.B, U = B.U = {};
    U.el = (tag, cls = '', text = '') => {
        let e = document.createElement(tag);
        if (cls)
            e.className = cls;
        if (text !== undefined && text !== '')
            e.textContent = text;
        return e;
    };
    U.add = (p, ...nodes) => {
        nodes.flat().filter(Boolean).forEach(n => p.append(n));
        return p;
    };
    U.btn = (text, fn, cls = 'secondary', title = '') => {
        let b = U.el('button', cls, text);
        b.type = 'button';
        if (title) {
            b.title = title;
            b.setAttribute('aria-label', title);
        }
        b.addEventListener('click', () => {
            const before=B.A.sequence();
            const priorPage=B.page,root=document.getElementById('modal-root'),priorModal=root.firstChild;
            fn?.();
            if(B.A.sequence()===before){const after=root.firstChild;let sound=B.buttonSound(title||text||b.textContent,cls);if(after!==priorModal&&after)sound='open';else if(!after&&priorModal&&B.page===priorPage)sound='close';B.A.play(sound);}
        });
        return b;
    };
    U.coin = (v = B.state.coins) => U.add(U.el('span', 'coin'), U.el('span', 'coin-icon'), U.el('span', '', v.toLocaleString()));
    U.tag = (s, green = false) => U.el('span', 'tag' + (green ? ' green' : ''), s);
    U.progress = (v) => {
        let p = U.el('div', 'progress'), i = U.el('i');
        i.style.width = Math.min(100, Math.max(0, v)) + '%';
        return U.add(p, i);
    };
    U.select = (items, value, fn) => {
        let e = U.el('select');
        items.forEach(it => {
            let o = U.el('option', '', it.name);
            o.value = it.id;
            e.append(o);
        });
        e.value = value;
        e.onchange = () => fn(e.value);
        return e;
    };
    U.field = (name, control) => {
        control.setAttribute('aria-label', name);
        return U.add(U.el('div', 'field'), U.el('label', '', name), control);
    };
    U.top = (title, back, settings = true) => {
        let bar = U.el('header', 'topbar'), l = U.el('div', 'left'), r = U.el('div', 'right');
        if (back)
            l.append(U.btn('‹', back, 'secondary icon', 'Back'));
        l.append(U.el('h2', '', title));
        r.append(U.coin());
        if (settings)
            r.append(U.btn('⚙', () => U.settings(), 'secondary icon', 'Settings'));
        return U.add(bar, l, r);
    };
    U.screen = (name, title, back) => {
        let e = U.el('main', 'screen ' + name);
        if (title)
            e.append(U.top(title, back));
        document.getElementById('app').replaceChildren(e);
        document.body.classList.toggle('large-controls', B.state.settings.large);
        document.body.classList.toggle('reduced', B.state.settings.reduced);
        B.A.scene(B.page||name);
        return e;
    };
    let toastTimer;
    U.toast = (message, error = false) => {
        let t = document.getElementById('toast');
        t.textContent = message;
        t.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => t.classList.remove('show'), Math.max(4000,Math.min(9000,message.length*85)));
        if (error)
            B.A.play('error');
    };
    U.save = () => {
        let ok = B.S.save();document.body.classList.toggle('save-unavailable',!ok);document.body.classList.toggle('save-conflict',!!B.S.conflict);
        if (!ok && !U.warned) {
            U.warned = true;
            U.toast('Saving is unavailable in this browser. You can still play.');
        }
        return ok;
    };
    U.commit=fn=>{const result=B.S.commit(fn);document.body.classList.toggle('save-unavailable',!B.S.storage);document.body.classList.toggle('save-conflict',!!B.S.conflict);if(!result&&B.S.storage===false)U.toast(B.S.conflict?'Another tab changed your boutique. Close the other tab and reload to use its saved progress.':'Could not save on this device. Your progress is still here. Please try again.',true);return result;};
    let modalFocus=null;
    U.close = () => {
        document.getElementById('modal-root').replaceChildren();
        B.resizeMaterialLibrary=null;
        document.getElementById('app').inert = false;
        if(modalFocus?.isConnected)modalFocus.focus({preventScroll:true});modalFocus=null;
    };
    U.modal = (title, content, actions) => {
        B.W?.cancelDrag();
        let root = document.getElementById('modal-root'), m = U.el('section', 'modal');
        m.setAttribute('role', 'dialog');
        m.setAttribute('aria-modal', 'true');
        m.setAttribute('aria-label', title);
        let h = U.add(U.el('div', 'row between'), U.el('h2', '', title), U.btn('×', U.close, 'ghost icon', 'Close'));
        let body = U.el('div', 'modal-content');
        if (typeof content === 'string')
            body.append(U.el('p', '', content));
        else
            body.append(content);
        let footer = U.el('div', 'footbar');
        (actions || [U.btn('Done', U.close, 'primary')]).forEach(a => footer.append(a));
        U.add(m, h, body, footer);
        if(!root.children.length)modalFocus=document.activeElement;
        root.replaceChildren(m);
        document.getElementById('app').inert = true;
        m.querySelector('button')?.focus();
        return m;
    };
    U.confirm = (title, msg, fn, yes = 'Confirm') => U.modal(title, msg, [U.btn('Cancel', U.close), U.btn(yes, () => {
            U.close();
            fn();
        }, 'primary')]);
    U.help = (fromSettings=false) => {
        let body = U.el('div', 'help-steps');
        [['1. Choose an order', 'Match the bracelet shown by the customer.'], ['2. Add your materials', 'Tap a bead to add it. Drag it to an insertion point. Tap a bead on the bracelet to select it.'], ['3. Make it yours', 'Tap a piece to edit it, or drag to move it. Use Undo to reverse changes.'], ['4. Check your order', 'Match every bead and charm in the reference. Hint shows what to correct. Both strands and both bracelets must match.'], ['5. Deliver and unlock', 'Finish the design, choose packaging if needed, and earn coins. Materials stay yours forever.'], ['Free Design', 'Create without requirements, save your creations and edit copies from My Collection.']].forEach(([h, d]) => body.append(U.add(U.el('div'), U.el('h3', '', h), U.el('p', '', d))));
        U.modal('How to play', body, [...(fromSettings===true?[U.btn('Back to settings', ()=>U.settings('About'))]:[]), U.btn('Ready!', U.close, 'primary')]);
    };
    U.settings = (section='Sound') => {
        if(!['Sound','Play','About'].includes(section))section='Sound';
        let body = U.el('div','settings-panel'), s = B.state.settings;
        let tabs=U.el('div','settings-tabs');['Sound','Play','About'].forEach(t=>{let b=U.btn(t,()=>U.settings(t),'secondary'+(t===section?' selected':''));b.setAttribute('aria-pressed',String(t===section));tabs.append(b);});body.append(tabs);
        let rows=U.el('div','settings-rows');body.append(rows);
        function toggle(name, k) {
            let row = U.el('label', 'setting'), x = U.el('input');
            x.type = 'checkbox';
            x.checked = k==='guide'?s[k]!==false:s[k];
            x.onchange = () => {
                s[k] = x.checked;
                if(k==='guide'&&B.work){B.work.hintId=null;B.work.manualHint=false;B.work.hintMessage=null;B.work.manualStrand=false;}
                B.A.settings();
                B.A.play('toggle');
                U.save();
                if (['left', 'large', 'reduced','guide'].includes(k))
                    B.refresh();
            };
            rows.append(U.add(row, U.el('span', '', name), x));
        }
        function range(name, k) {
            let row = U.el('label', 'setting'), x = U.el('input');
            x.type = 'range';
            x.min = '0';
            x.max = '1';
            x.step = '.05';
            x.value = s[k];
            x.oninput = () => {
                s[k] = +x.value;
                B.A.settings();
                U.save();
            };
            rows.append(U.add(row, U.el('span', '', name), x));
        }
        if(section==='Sound'){
            toggle('Music','music');range('Music volume','musicVolume');toggle('Sound effects','sound');range('Effects volume','soundVolume');
        }else if(section==='Play'){
            toggle('Crafting guide','guide');toggle('Left-handed workshop','left');toggle('Larger controls','large');toggle('Reduce motion','reduced');
            if(document.fullscreenEnabled&&document.documentElement.requestFullscreen){
                const fullscreen=U.btn(document.fullscreenElement?'Exit fullscreen':'Fullscreen',()=>{
                    try{Promise.resolve(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).then(()=>{if(body.isConnected)U.settings('Play');}).catch(()=>U.toast('Fullscreen is not available here. You can keep playing.'));}catch(e){U.toast('Fullscreen is not available here. You can keep playing.');}
                });rows.append(fullscreen);
            }
        }else{
            rows.append(U.btn('How to play',()=>U.help(true)),U.btn('Privacy',()=>U.modal('Privacy','This offline edition has no accounts, chat, advertisements, analytics or external connections. Game progress is stored locally in your browser and may be lost if browser data is cleared.',[U.btn('Back',()=>U.settings('About'))])),U.btn('Reset progress',()=>U.confirm('Reset your boutique?','This permanently clears your coins, purchases and saved bracelets on this browser.',()=>{if(!B.S.reset()){U.toast('Could not reset safely. Your progress is unchanged.',true);return;}B.deletedDesign=null;B.result=null;B.W.resetSession();B.A.settings();B.go('home');U.toast('A fresh boutique awaits!');},'Reset')));
            rows.append(U.el('p','muted studio-credit','Made by Oddberry Studios'));
        }
        U.modal('Settings',body).classList.add('settings-modal');
    };
    U.giftIcon = p => {
        let e = U.el('div', 'gift-icon');
        e.style.setProperty('--gift', p.color);e.classList.add('illustrated-gift');let im=U.el('img');im.src=p.pouch?'assets/gift-pouch.webp':'assets/gift-box.webp';im.alt='';let n=parseInt(p.color.slice(1),16),r=(n>>16)&255,g=(n>>8)&255,b=n&255,max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,h=d===0?0:max===r?((g-b)/d+6)%6:max===g?(b-r)/d+2:(r-g)/d+4;im.style.filter=`hue-rotate(${h*60-(p.pouch?290:330)}deg) ${d<30?'saturate(.35)':''}`;e.append(im);
        return e;
    };
    U.themeArt = t => {
        let e = U.el('div', 'theme-preview');
        e.style.setProperty('--wood', t.wood);
        e.style.setProperty('--mat', t.mat);
        e.append(U.add(U.el('div'), B.R.preview(B.R.sample(['a0', 'p9', 'a8']), 220, 130)));
        return e;
    };
    U.chooseName = (title, initial, fn) => {
        let x = U.el('input');
        x.type = 'text';
        x.maxLength = 36;
        x.value = initial;
        U.modal(title, U.add(U.el('div', 'stack'), U.el('p', 'muted', 'Choose a name for this design (saved on this device only).'), x), [U.btn('Cancel', U.close), U.btn('Save', () => {
                let v = x.value.trim() || 'My Bracelet';
                U.close();
                fn(v);
            }, 'primary')]);
        x.focus();
        x.select();
    };
})();
