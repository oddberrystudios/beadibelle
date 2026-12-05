/* Concept B: a separate illustrated home screen. Gameplay routing and storage are unchanged. */
(function(){
    'use strict';
    const B=window.B,U=B.U,V=B.V;
    const el=U.el,add=U.add;
    function picture(file,cls,alt=''){
        const image=el('img',cls);image.alt=alt;image.draggable=false;
        image.src=file;return image;
    }
    function illustratedButton(label,cls,src,sound,action){
        const button=U.btn(label,()=>{B.A.play(sound);action();},'menu84-button '+cls,label);
        button.replaceChildren();
        const image=picture(src,'menu84-button-image');
        const fallback=el('span','menu84-fallback',label);
        button.append(image,fallback);
        image.addEventListener('load',()=>button.classList.add('art-ready'));
        image.addEventListener('error',()=>button.classList.remove('art-ready'));
        if(image.complete&&image.naturalWidth)button.classList.add('art-ready');
        return button;
    }
    V.home=()=>{
        const screen=U.screen('home');screen.classList.add('menu84');
        const bar=el('header','topbar menu84-top');
        bar.append(add(el('div','row'),U.btn('?',U.help,'secondary icon','How to play')),add(el('div','row'),add(el('div','home-coin-stack'),U.coin(),B.Gift.button()),U.btn('⚙',U.settings,'secondary icon','Settings')));
        const stage=el('div','menu84-stage');
        const logo=el('div','menu84-logo');
        const title=picture('assets/logo.webp','menu84-title','Beadibelle: Bracelet Boutique');
        const titleFallback=el('div','menu84-title-fallback','Beadibelle: Bracelet Boutique');
        logo.append(title,titleFallback);
        title.addEventListener('load',()=>logo.classList.add('art-ready'));
        if(title.complete&&title.naturalWidth)logo.classList.add('art-ready');
        const active=!!B.state.active;
        const play=illustratedButton(active?'Resume order':'Play','menu84-play','assets/menu-play.webp','play',()=>B.state.active?B.F.resumeOrder():B.state.completed===0?B.F.startOrder(B.state.board[0]):B.go('orders'));
        play.id='play';
        if(active)play.append(el('span','menu84-resume','Resume order'));
        const links=el('nav','menu84-links');links.setAttribute('aria-label','Boutique activities');
        links.append(illustratedButton('Collection','menu84-collection','assets/menu-collection.webp','favorite',()=>B.go('collection')),
          illustratedButton('Free Design','menu84-free','assets/menu-free.webp','reveal',()=>B.F.enterFree()),
          illustratedButton('Shop','menu84-shop','assets/menu-shop.webp','nav',()=>B.go('shop')));
        const hero=el('div','menu84-hero');hero.setAttribute('aria-hidden','true');
        const heroArt=picture('assets/menu-hero.webp','menu84-hero-image');hero.append(heroArt,el('i','menu84-glint one'),el('i','menu84-glint two'));
        // A procedural sample remains available if the optional decorative asset fails.
        heroArt.addEventListener('error',()=>{hero.classList.add('fallback');hero.replaceChildren(B.R.preview(B.R.sample(['crystal0','p9','sweet9','p0','crystal1','p9','sweet10','p8'],'classic','sweet_c0'),550,460));});
        stage.append(logo,play,links,hero);screen.append(stage,bar);
    };
})();
