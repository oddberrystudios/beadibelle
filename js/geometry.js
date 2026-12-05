/* Pure construction model. All capacities are integer half-units. */
(function () {
    'use strict';
    const B = window.B, C = B.C, G = B.G = {};
    G.clone = x => JSON.parse(JSON.stringify(x));
    G.cap = d => C.sizes[d.size] || 32;
    G.links = d => ({ S: 12, M: 16, L: 20 }[d.size] || 12);
    G.used = (d, s = 0) => (d.strands[s] || []).reduce((v, id) => v + (C.materials[id]?.units || 0), 0);
    G.newDesign = (state, style = 'classic', size = 'S') => ({ style, size, string: C.stringsFor(state, style)[0]?.id || 'clear', clasp: C.claspsFor(state, style)[0]?.id || 'knot', strands: style === 'double' ? [[], []] : [[]], charms: [] });
    G.anchorCount = (d, s) => d.style === 'chain' ? G.links(d) : d.strands[s]?.length || 0;
    G.anchorDistance = (d, s, a, b) => {
        if (d.style === 'chain') {
            let n = G.links(d), v = Math.abs(a - b);
            return Math.min(v, n - v) * 3;
        }
        let beads = d.strands[s], lo = Math.min(a, b), hi = Math.max(a, b);
        let v = beads.slice(lo + 1, hi + 1).reduce((t, id) => t + C.materials[id].units, 0);
        return d.style === 'adjustable' ? v : Math.min(v, G.cap(d) - v);
    };
    G.canCharm = (d, s, at, ignore = -1) => Number.isInteger(at) && at >= 0 && at < G.anchorCount(d, s) && d.charms.filter((c, i) => c.strand === s && i !== ignore).length < (d.style === 'chain' ? 6 : 4) && d.charms.every((c, i) => i === ignore || c.strand !== s || G.anchorDistance(d, s, c.at, at) >= 6);
    G.insert = (d, s, id, at) => {
        let a = d.strands[s], m = C.materials[id];
        if (d.style === 'chain' || !a || !m || G.used(d, s) + m.units > G.cap(d))
            return false;
        at = Math.max(0, Math.min(a.length, at ?? a.length));
        a.splice(at, 0, id);
        d.charms.forEach(c => {
            if (c.strand === s && c.at >= at)
                c.at++;
        });
        return true;
    };
    G.remove = (d, s, at) => {
        let a = d.strands[s];
        if (!a || at < 0 || at >= a.length)
            return false;
        a.splice(at, 1);
        d.charms = d.charms.filter(c => c.strand !== s || c.at !== at);
        d.charms.forEach(c => {
            if (c.strand === s && c.at > at)
                c.at--;
        });
        return true;
    };
    G.replace = (d, s, at, id) => {
        let a = d.strands[s], m = C.materials[id];
        if (!a || !m || !C.materials[a[at]] || G.used(d, s) - C.materials[a[at]].units + m.units > G.cap(d))
            return false;
        let old = a[at];
        a[at] = id;
        if (!G.charmsValid(d)) {
            a[at] = old;
            return false;
        }
        return true;
    };
    G.move = (d, s, from, to) => {
        let a = d.strands[s];
        if (!a || from < 0 || from >= a.length || to < 0 || to >= a.length || from === to)
            return false;
        let prev = G.clone(d);
        let id = a.splice(from, 1)[0];
        a.splice(to, 0, id);
        d.charms.forEach(c => {
            if (c.strand !== s)
                return;
            if (c.at === from)
                c.at = to;
            else if (from < to && c.at > from && c.at <= to)
                c.at--;
            else if (to < from && c.at >= to && c.at < from)
                c.at++;
        });
        if (!G.charmsValid(d)) {
            Object.assign(d, prev);
            return false;
        }
        return true;
    };
    G.attach = (d, s, id, at) => {
        if (!C.charms[id] || !G.canCharm(d, s, at))
            return false;
        d.charms.push({ strand: s, id, at });
        return true;
    };
    G.nextAnchor = (d, s) => {
        let n = G.anchorCount(d, s);
        let candidates = Array.from({ length: n }, (_, i) => i).sort((a, b) => Math.abs(a - n / 2) - Math.abs(b - n / 2));
        return candidates.find(i => G.canCharm(d, s, i)) ?? -1;
    };
    G.charmsValid = d => d.charms.every((c, i) => G.canCharm(d, c.strand, c.at, i));
    G.endBeads = d => Array.isArray(d?.ends) ? d.ends : [null,null];
    G.endEligible = (id,state) => {const m=C.materials[id];return !!m&&m.shape==='round'&&m.units===2&&C.owned(state,m.pack);};
    G.valid = (d, state, full = true) => {
        if (!d || !C.sizes[d.size] || !C.styles.some(x => x.id === d.style && C.owned(state, x.pack)) || !C.stringsFor(state, d.style).some(x => x.id === d.string) || !C.claspsFor(state, d.style).some(x => x.id === d.clasp) || !Array.isArray(d.strands) || d.strands.length !== (d.style === 'double' ? 2 : 1) || !Array.isArray(d.charms))
            return false;
        if(d.ends!==undefined&&(!Array.isArray(d.ends)||d.ends.length!==2||d.ends.some(id=>id!==null&&(d.style!=='adjustable'||!G.endEligible(id,state)))))return false;
        for (let s = 0; s < d.strands.length; s++) {
            let a = d.strands[s];
            if (!Array.isArray(a) || a.some(id => !C.materials[id] || !C.owned(state, C.materials[id].pack)))
                return false;
            if (d.style === 'chain') {
                if (a.length || full && !d.charms.length)
                    return false;
            }
            else if (G.used(d, s) > G.cap(d) || full && G.used(d, s) !== G.cap(d))
                return false;
        }
        return d.charms.every(c => C.charms[c.id] && C.owned(state, C.charms[c.id].pack) && Number.isInteger(c.strand) && c.strand >= 0 && c.strand < d.strands.length) && G.charmsValid(d);
    };
    G.count = (d, field, value) => d.strands.flat().filter(id => field === 'id' ? id === value : C.materials[id]?.[field] === value).length;
    G.symmetric = d => d.strands.every(a => a.every((id, i) => id === a[a.length - 1 - i]));
    G.layout = (d, w, h, rotation = 0, opts = {}) => {
        const cx = w / 2, cy = h / 2 - (d.style === 'adjustable' ? h * .035 : 0), outer = Math.min(w, h) * .33 * Math.max(1,Math.min(d.style==='adjustable'?(d.charms.length?1:1.06):d.charms.length?1.02:1.12,opts.displayScale||1)) * ({S:.9,M:.95,L:1}[d.size]||.9), base = rotation - Math.PI / 2;
        let result = { cx, cy, outer, beads: [], anchors: [], paths: [], charms: [] };
        d.strands.forEach((arr, s) => {
            let r = outer * (s === 1 ? .64 : 1),
                gap = d.style === 'adjustable' ? Math.PI * .50 : Math.max(0, Math.min(1, opts.opening || 0)) * .36,
                span = Math.PI * 2 - gap, start = base + gap / 2, cap = G.cap(d), step = span / cap;
            // Center partial strands at the bottom; reserve room at both open ends.
            let offsetAngle = d.style === 'chain' ? 0 : Math.max(0, cap - G.used(d,s)) * step / 2;
            result.paths.push({ s, r, start, span, step, offsetAngle });
            if (d.style === 'chain') {
                for (let i = 0; i < G.links(d); i++) {
                    let a = start + (i + .5) * span / G.links(d);
                    result.anchors.push({ s, at: i, a, x: cx + r * Math.cos(a), y: cy + r * Math.sin(a), r });
                }
            }
            else {
                let pos = 0;
                arr.forEach((id, i) => {
                    let m = C.materials[id];
                    let a = start + offsetAngle + (pos + m.units / 2) * step, wide = r * Math.sin(m.units * step / 2) * .93;
                    let rad = Math.min(wide, r * .19);
                    result.beads.push({ id, s, i, a, x: cx + r * Math.cos(a), y: cy + r * Math.sin(a), rad });
                    pos += m.units;
                    let aa = start + offsetAngle + pos * step;
                    result.anchors.push({ s, at: i, a: aa, x: cx + r * Math.cos(aa), y: cy + r * Math.sin(aa), r });
                });
            }
        });
        d.charms.forEach((c, i) => {
            let a = result.anchors.find(a => a.s === c.strand && a.at === c.at);
            if (!a)
                return;
            let rad = outer * .145, offset = (d.style === 'double' && c.strand === 1 ? -1 : 1) * (rad * 1.7 + outer * .065);
            result.charms.push({ ...c, i, a: a.a, x: a.x + offset * Math.cos(a.a), y: a.y + offset * Math.sin(a.a), ax: a.x, ay: a.y, rad });
        });
        return result;
    };
})();
