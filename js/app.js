(function () {
    'use strict';
    const B = window.B;
    B.page = 'home';
    B.work = null;
    B.returnFromShop = null;
    B.go = (page, options = {}) => {
        B.W.cancelDrag();
        B.U.close();
        if(page==='shop'&&B.page!=='orders')B.returnFromShop=options.from||null;
        if(page==='orders'&&(options.from!==undefined||!['orders','craft','pack','achievements'].includes(B.page)))B.ordersFrom=options.from||null;
        if(page==='achievements')B.achievementsFrom=options.from||B.page;
        B.page = page;
        B.V[page]?.();
        B.state.lastPage=B.page;B.U.save();
        document.body.classList.toggle("save-unavailable",!B.S.storage);
        if (!B.S.storage && !B.U.warned) {
            B.U.warned = true;
            B.U.toast('Local saving is unavailable. Your current session still works.');
        }
    };
    B.refresh = () => B.V[B.page]?.();
    document.addEventListener('pointerdown', () => B.A.init(), { passive: true });
    document.addEventListener('keydown', e => {
        B.A.init();
        if (e.key === 'Escape' && document.getElementById('modal-root').children.length) {
            B.U.close();
            return;
        }
        B.W.key(e);
    });
    let resize = 0;
    window.addEventListener('resize', () => {
        B.W.cancelDrag();
        if (innerWidth < innerHeight)
            B.A.pause();
        else
            B.A.resume();
        clearTimeout(resize);
        resize = setTimeout(() => {if(innerWidth>=innerHeight){B.W.refresh();B.resizeMaterialLibrary?.();}}, 80);
    });
    window.addEventListener('pagehide', () => B.S.save());
    B.S.load();
    const p=B.state.lastPage;
    if(B.state.active&&['craft','pack'].includes(p))B.F.resumeOrder();else if(B.state.free&&['free','freeReveal'].includes(p))B.F.enterFree();else if(p==='result'&&B.state.lastResult)B.go('result');else B.go('home');
})();
