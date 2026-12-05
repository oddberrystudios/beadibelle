/* Original vector jewellery renderer. Raster sprites are cached and reused. */
(function () {
    'use strict';
    const B = window.B, C = B.C, R = B.R = {};
    const TAU = 2 * Math.PI, cache = new Map();
    R.cache = cache;
    const color = (hex, k) => {
        let n = parseInt(hex.slice(1), 16), v = [n >> 16, (n >> 8) & 255, n & 255].map(x => Math.round(k >= 0 ? x + (255 - x) * k : x * (1 + k)));
        return `rgb(${v.join(',')})`;
    };
    R.color = color;
    const poly = (n, inner = 1, rot = -Math.PI / 2) => {
        let p = new Path2D();
        for (let i = 0; i < n * (inner === 1 ? 1 : 2); i++) {
            let a = rot + i * TAU / (n * (inner === 1 ? 1 : 2)), r = i % 2 === 1 ? inner : 1;
            p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
        }
        p.closePath();
        return p;
    };
    function path(shape) {
        let p = new Path2D();
        switch (shape) {
            case 'round':
                p.arc(0, 0, 1, 0, TAU);
                break;
            case 'oval':
            case 'drop':
                p.ellipse(0, 0, .72, 1, 0, 0, TAU);
                break;
            case 'disc':
                p.ellipse(0, 0, .46, .92, 0, 0, TAU);
                break;
            case 'cube':
            case 'alphabet':
                p.roundRect(-.83, -.83, 1.66, 1.66, .22);
                break;
            case 'cylinder':
                p.roundRect(-.68, -.92, 1.36, 1.84, .22);
                break;
            case 'spacer':
                p.roundRect(-.34, -.92, .68, 1.84, .22);
                break;
            case 'heart':
            case 'doubleheart':
                p.moveTo(0, .91);
                p.bezierCurveTo(-1.7, -.14, -.88, -1.32, 0, -.55);
                p.bezierCurveTo(.88, -1.32, 1.7, -.14, 0, .91);
                break;
            case 'star':
            case 'starfish':
            case 'comet': return poly(5, .49);
            case 'flower':
            case 'daisy':
            case 'rose':
                for (let i = 0; i < 6; i++) {
                    let a = i * TAU / 6;
                    p.ellipse(.5 * Math.cos(a), .5 * Math.sin(a), .5, .42, a, 0, TAU);
                }
                break;
            case 'butterfly':
            case 'bow':
            case 'ribbon':
                p.moveTo(0, -.15);
                p.bezierCurveTo(-1.45, -1.5, -1.42, .18, -.35, .15);
                p.bezierCurveTo(-1.45, 1.2, -.4, 1.1, 0, .24);
                p.bezierCurveTo(.4, 1.1, 1.45, 1.2, .35, .15);
                p.bezierCurveTo(1.42, .18, 1.45, -1.5, 0, -.15);
                break;
            case 'crystal': return poly(8);
            case 'bicone':
            case 'diamond': return poly(4);
            case 'leaf':
                p.moveTo(-.65, .87);
                p.quadraticCurveTo(-1.1, -.7, .72, -.9);
                p.quadraticCurveTo(1.2, .58, -.65, .87);
                break;
            case 'shell':
                p.moveTo(0, .94);
                p.bezierCurveTo(-1.6, .02, -1.2, -.95, -.45, -.82);
                p.quadraticCurveTo(0, -1.25, .45, -.82);
                p.bezierCurveTo(1.2, -.95, 1.6, .02, 0, .94);
                break;
            case 'moon':
                p.arc(0, 0, 1, -1.1, 1.1, true);
                p.quadraticCurveTo(-.55, 0, .454, -.891);
                break;
            case 'strawberry':
                p.moveTo(0, .98);
                p.bezierCurveTo(-1.6, -.45, -.8, -1.12, 0, -.73);
                p.bezierCurveTo(.8, -1.12, 1.6, -.45, 0, .98);
                break;
            case 'cherry':
                p.arc(-.49, .3, .49, 0, TAU);
                p.moveTo(.98, .3);
                p.arc(.49, .3, .49, 0, TAU);
                break;
            case 'lemon':
                p.ellipse(0, 0, 1, .65, -.5, 0, TAU);
                break;
            case 'paw':
                p.ellipse(0, .35, .66, .51, 0, 0, TAU);
                for (let i = 0; i < 4; i++) {
                    let x = (i - 1.5) * .48;
                    p.moveTo(x + .23, -.37);
                    p.ellipse(x, -.37 - Math.sin(i * Math.PI / 3) * .16, .23, .31, 0, 0, TAU);
                }
                break;
            case 'cat':
                p.moveTo(-.94, -.13);
                p.lineTo(-.82, -.95);
                p.lineTo(-.24, -.65);
                p.lineTo(.24, -.65);
                p.lineTo(.82, -.95);
                p.lineTo(.94, -.13);
                p.bezierCurveTo(1.12, 1.18, -1.12, 1.18, -.94, -.13);
                break;
            case 'bunny':
                p.ellipse(0, .35, .78, .6, 0, 0, TAU);
                p.ellipse(-.36, -.48, .28, .7, -.16, 0, TAU);
                p.ellipse(.36, -.48, .28, .7, .16, 0, TAU);
                break;
            case 'crown':
            case 'tiara':
                p.moveTo(-1, -.65);
                p.lineTo(-.48, -.05);
                p.lineTo(0, -.98);
                p.lineTo(.48, -.05);
                p.lineTo(1, -.65);
                p.lineTo(.75, .75);
                p.lineTo(-.75, .75);
                break;
            case 'key':
                p.arc(0, -.52, .45, 0, TAU);
                p.rect(-.15, -.2, .3, 1.15);
                p.rect(.05, .45, .45, .22);
                p.rect(.05, .8, .32, .18);
                break;
            case 'book':
                p.roundRect(-.9, -.76, 1.8, 1.52, .13);
                break;
            case 'rainbow':
                p.arc(0, .48, .94, Math.PI, 0);
                p.lineTo(.94, .7);
                p.lineTo(-.94, .7);
                break;
            case 'cupcake':
                p.moveTo(-.7, .05);
                p.lineTo(.7, .05);
                p.lineTo(.48, .93);
                p.lineTo(-.48, .93);
                p.closePath();
                p.moveTo(-.95, .08);
                p.bezierCurveTo(-.95, -.5, -.48, -.6, -.3, -.75);
                p.quadraticCurveTo(0, -1.2, .38, -.62);
                p.quadraticCurveTo(1, -.5, .95, .08);
                break;
            case 'candy':
                p.ellipse(0, 0, .72, .64, 0, 0, TAU);
                p.moveTo(-.48, 0);
                p.lineTo(-1, -.6);
                p.lineTo(-1, .6);
                p.closePath();
                p.moveTo(.48, 0);
                p.lineTo(1, -.6);
                p.lineTo(1, .6);
                break;
            case 'planet':
                p.arc(0, 0, .75, 0, TAU);
                p.ellipse(0, 0, 1.1, .32, -.35, 0, TAU);
                break;
            case 'infinity':
                p.ellipse(-.45, 0, .56, .4, -.3, 0, TAU);
                p.ellipse(.45, 0, .56, .4, .3, 0, TAU);
                break;
            case 'seahorse':
                p.moveTo(-.5, -.5);
                p.quadraticCurveTo(-.7, -1, .1, -1);
                p.lineTo(.7, -.6);
                p.lineTo(.15, -.35);
                p.quadraticCurveTo(.85, .3, .2, .8);
                p.quadraticCurveTo(-.65, 1.25, -.5, .4);
                p.quadraticCurveTo(.1, .8, -.06, .16);
                p.closePath();
                break;
            default: p.arc(0, 0, .94, 0, TAU);
        }
        p.closePath();
        return p;
    }
    R.path = path;
    function line(ctx, pts, stroke, width = .055) {
        ctx.beginPath();
        pts.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y));
        ctx.strokeStyle = stroke;
        ctx.lineWidth = width;
        ctx.lineCap = 'round';
        ctx.stroke();
    }
    function details(ctx, m) {
        let s = m.shape;
        const dot = (x, y, r, c) => {
            ctx.fillStyle = c;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, TAU);
            ctx.fill();
        };
        if (['flower', 'daisy', 'rose'].includes(s))
            dot(0, 0, .27, '#e8c36b');
        if (['butterfly', 'bow', 'ribbon'].includes(s)) {
            ctx.fillStyle = '#d8af72';
            ctx.beginPath();
            ctx.roundRect(-.11, -.4, .22, .8, .1);
            ctx.fill();
        }
        if (s === 'leaf')
            line(ctx, [[-.65, .75], [.6, -.72]], color(m.color, -.25));
        if (s === 'shell')
            for (let i = -2; i <= 2; i++)
                line(ctx, [[0, .76], [i * .32, -.65]], color(m.color, -.18), .04);
        if (s === 'alphabet') {
            ctx.font = 'bold 1.19px Georgia';
            ctx.fillStyle = '#9a704b';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(m.pattern, 0, .05);
        }
        if (s === 'strawberry') {
            ctx.fillStyle = '#79a56d';
            ctx.beginPath();
            ctx.moveTo(-.57, -.65);
            ctx.lineTo(-.2, -.98);
            ctx.lineTo(0, -.72);
            ctx.lineTo(.35, -.97);
            ctx.lineTo(.6, -.65);
            ctx.lineTo(0, -.5);
            ctx.fill();
            for (let i = 0; i < 8; i++)
                dot((i % 3 - 1) * .31, Math.floor(i / 3) * .35 - .22, .045, '#f8e6b3');
        }
        if (s === 'cherry') {
            line(ctx, [[-.49, .1], [-.25, -.73], [.49, .1]], '#749c69', .12);
            dot(-.23, -.72, .15, '#7da96e');
        }
        if (['cat', 'bunny', 'smile'].includes(s)) {
            dot(-.26, .1, .075, '#695260');
            dot(.26, .1, .075, '#695260');
            ctx.strokeStyle = '#695260';
            ctx.lineWidth = .055;
            ctx.beginPath();
            ctx.arc(0, .14, .2, .2, Math.PI - .2);
            ctx.stroke();
        }
        if (s === 'doubleheart') {
            ctx.strokeStyle = '#fff4dd';
            ctx.lineWidth = .07;
            ctx.beginPath();
            ctx.moveTo(.05, .55);
            ctx.bezierCurveTo(-.48, .05, -.2, -.48, .05, -.18);
            ctx.bezierCurveTo(.3, -.48, .58, .05, .05, .55);
            ctx.stroke();
        }
        if (s === 'rose') {
            ctx.strokeStyle = '#aa587c';
            ctx.lineWidth = .07;
            ctx.beginPath();
            for (let i = 0; i < 55; i++) {
                let a = i * .24, rr = .03 + i * .011;
                ctx[i ? 'lineTo' : 'moveTo'](rr * Math.cos(a), rr * Math.sin(a));
            }
            ctx.stroke();
        }
        if (s === 'daisy') {
            dot(0, 0, .31, '#e5b85c');
            for (let i = 0; i < 8; i++)
                dot(.18 * Math.cos(i * TAU / 8), .18 * Math.sin(i * TAU / 8), .035, '#9b6b38');
        }
        if (s === 'starfish') {
            for (let i = 0; i < 5; i++)
                for (let j = 1; j <= 3; j++) {
                    let a = i * TAU / 5 - Math.PI / 2;
                    dot(j * .23 * Math.cos(a), j * .23 * Math.sin(a), .035, '#f9e6bd');
                }
        }
        if (s === 'comet') {
            line(ctx, [[-.76, .6], [-.1, .1]], '#fce5ac', .1);
            line(ctx, [[-.65, .8], [.1, .22]], '#fff8e7', .065);
        }
        if (s === 'tiara') {
            dot(0, .2, .19, '#bfa6e8');
        }
        if (s === 'ribbon') {
            line(ctx, [[0, .1], [-.28, .75], [-.55, .9]], color(m.color, -.3), .10);
            line(ctx, [[0, .1], [.28, .75], [.55, .9]], color(m.color, -.3), .10);
        }
        if (s === 'book')
            line(ctx, [[0, -.65], [0, .65]], '#fff4de', .09);
        if (s === 'rainbow') {
            for (let i = 0; i < 4; i++) {
                ctx.strokeStyle = ['#e99dbb', '#e8c66d', '#91c8a9', '#aba4d8'][i];
                ctx.lineWidth = .15;
                ctx.beginPath();
                ctx.arc(0, .45, .8 - i * .15, Math.PI, 0);
                ctx.stroke();
            }
        }
        if (s === 'planet') {
            ctx.strokeStyle = '#ead19b';
            ctx.lineWidth = .13;
            ctx.beginPath();
            ctx.ellipse(0, 0, 1.05, .27, -.35, 0, TAU);
            ctx.stroke();
        }
        if (s === 'crown' || s === 'tiara')
            for (let i = -1; i <= 1; i++)
                dot(i * .35, .26, .1, '#fff1c1');
    }
    R.sprite = (m, charm = false) => {
        let key = (charm ? 'c' : 'm') + m.id;
        if (cache.has(key))
            return cache.get(key);
        let cn = document.createElement('canvas');
        cn.width = cn.height = 160;
        let ctx = cn.getContext('2d');
        if ((charm && B.art?.drawCharm?.(ctx,m)) || (!charm && B.art?.draw(ctx,m.id))) {cache.set(key,cn);return cn;}
        ctx.translate(80, 80);
        ctx.scale(62, 62);
        let p = path(m.shape);
        ctx.save();
        ctx.clip(p);
        let f = charm ? 'acrylic' : m.finish, base = m.color, gr;
        if (f === 'metal') {
            gr = ctx.createLinearGradient(-1, -.8, 1, .9);
            [[0, -.42], [.2, .25], [.38, .83], [.5, -.18], [.7, .65], [1, -.32]].forEach(([a, k]) => gr.addColorStop(a, color(base, k)));
        }
        else {
            gr = ctx.createRadialGradient(-.38, -.44, .04, .15, .22, 1.25);
            let stops = f === 'pearl' ? [[0, .98], [.26, .62], [.6, .22], [.83, -.08], [1, -.26]] : f === 'clay' ? [[0, .32], [.7, 0], [1, -.19]] : f === 'glass' ? [[0, .7], [.34, -.09], [.62, .24], [.85, .58], [1, -.35]] : [[0, .77], [.26, .23], [.67, 0], [1, -.4]];
            stops.forEach(([a, k]) => gr.addColorStop(a, color(base, k)));
        }
        ctx.fillStyle = gr;
        ctx.fillRect(-1.2, -1.2, 2.4, 2.4);
        if (f === 'crystal') {
            for (let i = 0; i < 12; i++) {
                let a = i * TAU / 12, b = (i + 1) * TAU / 12;
                ctx.fillStyle = color(base, [.64, .2, -.22, .45, -.12, .1][i % 6]);
                ctx.beginPath();
                ctx.moveTo(Math.cos(a), Math.sin(a));
                ctx.lineTo(Math.cos(b), Math.sin(b));
                ctx.lineTo(.47 * Math.cos(b), .47 * Math.sin(b));
                ctx.lineTo(.47 * Math.cos(a), .47 * Math.sin(a));
                ctx.fill();
                ctx.strokeStyle = '#ffffff4f';
                ctx.lineWidth = .014;
                ctx.stroke();
            }
            ctx.fillStyle = color(base, .3);
            ctx.beginPath();
            ctx.arc(0, 0, .47, 0, TAU);
            ctx.fill();
        }
        if (f === 'marble' || m.pattern === 'stripe') {
            for (let i = -4; i <= 4; i++) {
                ctx.strokeStyle = i % 2 ? '#ffffff68' : color(base, -.11);
                ctx.lineWidth = .08 + (i + 4) % 3 * .06;
                ctx.beginPath();
                ctx.moveTo(-1.2, i * .35);
                ctx.bezierCurveTo(-.2, i * .35 - .7, .4, i * .35 + .5, 1.2, i * .35 - .3);
                ctx.stroke();
            }
        }
        if (f === 'glitter' || m.pattern === 'stars') {
            for (let i = 0; i < 85; i++) {
                let x = Math.sin(i * 78.32), y = Math.cos(i * 47.71), r = .012 + (i % 5) * .012;
                ctx.fillStyle = ['#ffffffaa', '#ffe7a5aa', '#e5d4f9aa'][i % 3];
                ctx.beginPath();
                ctx.arc(x, y, r, 0, TAU);
                ctx.fill();
            }
        }
        if (f === 'pearl') {
            let ir = ctx.createLinearGradient(-.8, .8, .9, -.5);
            ir.addColorStop(0, '#e5b5ea00');
            ir.addColorStop(.28, '#e3b5ee55');
            ir.addColorStop(.5, '#a7ebde33');
            ir.addColorStop(1, '#ffffff00');
            ctx.fillStyle = ir;
            ctx.fillRect(-1, -1, 2, 2);
        }
        if (f !== 'clay' && f !== 'crystal') {
            ctx.save();
            ctx.rotate(-.45);
            let hi = ctx.createRadialGradient(-.18, -.59, 0, -.18, -.59, .48);
            hi.addColorStop(0, f === 'pearl' ? '#ffffffcc' : '#ffffffe8');
            hi.addColorStop(1, '#ffffff00');
            ctx.fillStyle = hi;
            ctx.beginPath();
            ctx.ellipse(-.18, -.57, .48, .2, 0, 0, TAU);
            ctx.fill();
            ctx.restore();
        }
        if (m.pattern === 'rib' || m.pattern === 'twist' || m.pattern === 'gem') {
            for (let i = -3; i <= 3; i++) {
                if (m.pattern === 'gem') {
                    ctx.fillStyle = '#f9f8ff';
                    ctx.beginPath();
                    ctx.arc(0, i * .23, .09, 0, TAU);
                    ctx.fill();
                }
                else
                    line(ctx, [[-.25, i * .25], [.25, i * .25 + (m.pattern === 'twist' ? .17 : 0)]], color(base, -.25), .045);
            }
        }
        details(ctx, m);
        ctx.restore();
        ctx.strokeStyle = charm ? (m.metal === 'silver' ? '#a7adb9' : '#b98c42') : color(base, -.2);
        ctx.lineWidth = charm ? .085 : .025;
        ctx.stroke(p);
        if (charm) {
            ctx.strokeStyle = m.metal === 'silver' ? '#d9dce3' : '#f3d994';
            ctx.lineWidth = .035;
            ctx.stroke(p);
        }
        else if (!['alphabet', 'spacer', 'round'].includes(m.shape)) {
            ctx.fillStyle = color(base, -.54);
            ctx.beginPath();
            ctx.ellipse(-.81, 0, .105, .19, 0, 0, TAU);
            ctx.fill();
            ctx.fillStyle = '#ffffff65';
            ctx.beginPath();
            ctx.ellipse(-.79, -.09, .07, .04, 0, 0, TAU);
            ctx.fill();
        }
        if (cache.size > 420)
            cache.delete(cache.keys().next().value);
        cache.set(key, cn);
        return cn;
    };
    const holeCache=new Map();
    function portSprite(m){
        const key=m.color;if(holeCache.has(key))return holeCache.get(key);
        const c=document.createElement('canvas');c.width=c.height=48;const x=c.getContext('2d');
        const g=x.createRadialGradient(24,24,0,24,24,21);g.addColorStop(0,color(key,-.65));g.addColorStop(.68,color(key,-.40));g.addColorStop(1,color(key,.12));
        x.fillStyle=g;x.beginPath();x.ellipse(24,24,15,20,0,0,TAU);x.fill();x.strokeStyle='#ffffff85';x.lineWidth=3;x.beginPath();x.ellipse(24,24,14,19,0,.12,Math.PI*.87);x.stroke();
        if(holeCache.size>=160)holeCache.delete(holeCache.keys().next().value);holeCache.set(key,c);return c;
    }
    R.drawMaterial = (ctx, m, x, y, r, angle = 0, charm = false, shadow = true) => {
        if (!m)
            return;
        ctx.save();
        ctx.translate(x, y);
        if (shadow) {
            ctx.fillStyle = '#66455325';
            ctx.beginPath();
            ctx.ellipse(r * .10, r * .75, r * .83, r * .32, 0, 0, TAU);
            ctx.fill();
        }
        ctx.rotate(!charm && m.shape === 'round' ? 0 : angle);
        let size = r * 160 / 62;
        ctx.drawImage(R.sprite(m, charm), -size / 2, -size / 2, size, size);
        if (!charm && m.shape === 'round' && r >= 4) {
            ctx.rotate(angle);
            ctx.drawImage(portSprite(m),-r*1.00,-r*.19,r*.42,r*.38);
        }
        ctx.restore();
    };
    R.materialCanvas = (id, charm = false) => {
        let canvas = document.createElement('canvas');
        canvas.width = canvas.height = 96;
        let ctx = canvas.getContext('2d');
        R.drawMaterial(ctx, (charm ? C.charms : C.materials)[id], 48, 46, 39, 0, charm);
        return canvas;
    };
})();
