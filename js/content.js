/* Beadibelle / catalogue: original procedural artwork, no network assets. */
(function () {
    'use strict';
    const B = window.B = window.B || {};
    const C = B.C = { materials: {}, charms: {}, items: {}, packs: [], strings: [], clasps: [], packages: [], themes: [], styles: [] };
    const colors = [['Rose', '#e990b0'], ['Cherry', '#d95e75'], ['Peach', '#efa88a'], ['Honey', '#e8c45f'], ['Leaf', '#9ac584'], ['Mint', '#80cbb0'], ['Sky', '#83b9e0'], ['Blue', '#8798d8'], ['Lilac', '#bea0e3'], ['Ivory', '#f5e8d4'], ['Grey', '#b5b2bc'], ['Cocoa', '#a67a65']];
    function bead(id, name, shape, finish, color, pack = 'starter', units = 2, pattern = '') {
        C.materials[id] = { id, name, shape, finish, color, pack, units, pattern };
        return id;
    }
    function charm(id, name, shape, color, pack = 'starter', metal = 'gold') {
        C.charms[id] = { id, name, shape, color, pack, metal };
        return id;
    }
    colors.forEach(([n, c], i) => bead('a' + i, n + ' acrylic', 'round', 'acrylic', c));
    [0, 5, 6, 8, 9, 10].forEach(i => bead('p' + i, colors[i][0] + ' pearl', 'round', 'pearl', colors[i][1]));
    [0, 8, 9].forEach(i => bead('h' + i, colors[i][0] + ' heart', 'heart', 'acrylic', colors[i][1], 'starter', 3));
    [3, 6, 8].forEach(i => bead('s' + i, colors[i][0] + ' star', 'star', 'clay', colors[i][1], 'starter', 3));
    [['heart', 'Heart', '#eaa1bd'], ['star', 'Star', '#f0d17b'], ['flower', 'Daisy', '#f4ebd9'], ['moon', 'Moon', '#c3b0ec']].forEach(([s, n, c]) => charm('c_' + s, n, s, c));
    const configs = [
        ['sweet', 'Sweet Hearts', 150, ['#f1a8c5', '#d85c89', '#f8dce7', '#eabf7a'], ['heart', 'bow', 'round', 'oval', 'disc'], ['acrylic', 'crystal', 'pearl', 'glitter'], ['heart', 'bow', 'doubleheart']],
        ['letters', 'Friendship Letters', 220, ['#f6e8d3', '#d8c5ef', '#a5cfdd', '#f0b9c8'], ['alphabet'], ['clay'], ['book', 'smile', 'infinity']],
        ['lavender', 'Lavender Dreams', 260, ['#e0d0f5', '#b49add', '#8a70bc', '#c7c7f1'], ['oval', 'round', 'disc', 'butterfly', 'cube'], ['glass', 'marble', 'pearl', 'acrylic'], ['flower', 'ribbon', 'butterfly']],
        ['pearl', 'Pearl Dreams', 300, ['#f9f0dd', '#e9c7c0', '#d9c0d9', '#dfbc83'], ['round', 'oval', 'heart', 'shell', 'disc'], ['pearl', 'pearl', 'pearl', 'metal'], ['drop', 'heart', 'shell']],
        ['garden', 'Secret Garden', 340, ['#b4d5a2', '#7cb49a', '#eba3b8', '#f1d77b'], ['flower', 'leaf', 'butterfly', 'round', 'disc'], ['clay', 'acrylic', 'glass', 'marble'], ['daisy', 'leaf', 'rose']],
        ['ocean', 'Ocean Fantasy', 380, ['#95d9d2', '#82b1db', '#b9e6e7', '#8c97d5'], ['shell', 'oval', 'round', 'bicone', 'star'], ['glass', 'crystal', 'pearl', 'marble'], ['starfish', 'seahorse', 'shell']],
        ['fruit', 'Fruit Fiesta', 420, ['#e96f83', '#edbd5e', '#9bcc84', '#f4a195'], ['strawberry', 'cherry', 'lemon', 'round', 'disc'], ['clay', 'acrylic', 'glitter', 'clay'], ['strawberry', 'cherry', 'lemon']],
        ['animal', 'Animal Friends', 460, ['#d9a585', '#f2c2d7', '#c9bae9', '#f3e3d2'], ['paw', 'round', 'cube', 'heart', 'oval'], ['clay', 'acrylic', 'marble', 'pearl'], ['cat', 'bunny', 'paw']],
        ['crystal', 'Crystal Glow', 500, ['#b8def3', '#c9b3ee', '#efa5c9', '#e2edfa'], ['crystal', 'bicone', 'heart', 'oval', 'cube'], ['crystal', 'glass', 'glitter', 'crystal'], ['diamond', 'drop', 'heart']],
        ['candy', 'Candy Rainbow', 540, ['#ed92bc', '#efcf69', '#92d0ad', '#a6b5ed'], ['cylinder', 'cube', 'round', 'disc', 'bow'], ['acrylic', 'clay', 'glitter', 'marble'], ['candy', 'rainbow', 'cupcake']],
        ['celestial', 'Celestial Magic', 580, ['#686aa9', '#a997d7', '#b9d4eb', '#e3c36f'], ['moon', 'star', 'round', 'crystal', 'bicone'], ['glitter', 'crystal', 'marble', 'metal'], ['moon', 'planet', 'comet']],
        ['royal', 'Royal Treasures', 600, ['#dcb15e', '#926cb0', '#569c91', '#f1dfc4'], ['crystal', 'oval', 'bicone', 'heart', 'round'], ['metal', 'crystal', 'glass', 'pearl'], ['crown', 'key', 'tiara']]
    ];
    configs.forEach(([id, name, price, palette, shapes, finishes, cs]) => {
        let mats = [], charms = [];
        if (id === 'letters') {
            for (let i = 0; i < 26; i++)
                mats.push(bead(id + i, String.fromCharCode(65 + i) + ' letter', 'alphabet', 'clay', '#f5e6d2', id, 3, String.fromCharCode(65 + i)));
        }
        else
            for (let i = 0; i < 20; i++) {
                let sh = shapes[Math.floor(i / 4)], f = finishes[i % 4], pat = id === 'candy' && i % 3 === 0 ? 'stripe' : id === 'celestial' ? 'stars' : '';
                mats.push(bead(id + i, name + ' ' + sh + ' ' + (i % 4 + 1), sh, f, palette[i % 4], id, ['round', 'disc', 'bicone'].includes(sh) ? 2 : 3 + (i % 4 === 3 ? 1 : 0), pat));
            }
        cs.forEach((s, i) => charms.push(charm(id + '_c' + i, s[0].toUpperCase() + s.slice(1), s, palette[i], id, i === 1 ? 'silver' : 'gold')));
        let item = { id, name, price, category: 'Collections', materials: mats, charms, palette, description: 'A coordinated set of ' + mats.length + ' beads and 3 charms.' };
        C.packs.push(item);
        C.items[id] = item;
    });
    const extras = (id, name, price, category, description) => C.items[id] = { id, name, price, category, description };
    extras('spacers', 'Decorative spacers', 180, 'Accessories', 'Nine extra metallic and jeweled spacers.');
    extras('strings', 'Premium strings', 240, 'Accessories', 'Seven additional cords and chains.');
    extras('clasps', 'Elegant clasps', 320, 'Accessories', 'Six additional closure designs.');
    ['#dcb45e', '#bec3cc', '#ce9b88'].forEach((c, i) => {
        for (let j = 0; j < 4; j++)
            bead('sp' + i + j, ['Gold', 'Silver', 'Rose gold'][i] + ' ' + ['spacer', 'ribbed', 'gem', 'twist'][j], 'spacer', 'metal', c, j === 0 ? 'starter' : 'spacers', 1, ['', 'rib', 'gem', 'twist'][j]);
    });
    C.strings = [['clear', 'Clear elastic', '#d4c8c6', 'starter', 'classic,double'], ['ivory', 'Ivory elastic', '#f2e2c9', 'starter', 'classic,double'], ['pink', 'Pink cord', '#d990b2', 'starter', 'classic,double,adjustable'], ['lav', 'Lavender cord', '#a891d5', 'strings', 'classic,double,adjustable'], ['mint', 'Mint cord', '#8abca6', 'strings', 'classic,double,adjustable'], ['satin', 'Satin cord', '#edb9cd', 'strings', 'classic,double,adjustable'], ['braid', 'Braided cord', '#ad8d74', 'strings', 'classic,double,adjustable'], ['gold', 'Gold chain', '#d2ac60', 'strings', 'chain'], ['silver', 'Silver chain', '#bdc4cd', 'strings', 'chain'], ['rose', 'Rose chain', '#cd9b88', 'strings', 'chain']].map(([id, name, color, pack, styles]) => ({ id, name, color, pack, styles: styles.split(',') }));
    C.clasps = [['knot', 'Elastic knot', '#d2b6bd', 'starter', 'classic,double'], ['lobster', 'Gold clasp', '#d7b15e', 'starter', 'classic,double,chain'], ['slider', 'Sliding knot', '#d990b2', 'starter', 'adjustable'], ['magnet', 'Magnetic clasp', '#c2c4ca', 'clasps', 'classic,double,chain'], ['toggle', 'Toggle clasp', '#cfa35d', 'clasps', 'classic,double,chain'], ['heart', 'Heart clasp', '#d49ab1', 'clasps', 'classic,double,chain'], ['rose', 'Rose clasp', '#cd9b88', 'clasps', 'classic,double,chain'], ['silver', 'Silver clasp', '#b3bac6', 'clasps', 'classic,double,chain'], ['bow', 'Bow knot', '#a892d5', 'clasps', 'adjustable']].map(([id, name, color, pack, styles]) => ({ id, name, color, pack, styles: styles.split(',') })); // slider is the adjustable style's included closure; 8 selectable alternatives
    C.styles = [{ id: 'classic', name: 'Classic', pack: 'starter', price: 0, description: 'A timeless circle of threaded beads.' }, { id: 'chain', name: 'Charm Chain', pack: 'style_chain', price: 240, description: 'Attach charms to a delicate metallic chain.' }, { id: 'adjustable', name: 'Adjustable Cord', pack: 'style_adjustable', price: 300, description: 'Decorate a cord with sliding closure and tails.' }, { id: 'double', name: 'Double Strand', pack: 'style_double', price: 450, description: 'Create two coordinated rows of beads.' }];
    C.styles.slice(1).forEach(s => extras(s.pack, s.name, s.price, 'Bracelet Styles', s.description));
    const pk = [['Classic', 0, '#e7a5bf', '#fff1d9'], ['Floral', 80, '#b9cea5', '#e8a6bb'], ['Friendship', 100, '#d2b7e8', '#f0d790'], ['Celestial', 120, '#8e8dc8', '#c7def0'], ['Luxury', 140, '#d3ad67', '#e8d5d0'], ['Pouches', 160, '#a8cbbb', '#e3b2c9']];
    pk.forEach(([n, p, c, d], i) => {
        let pack = i ? 'pkg' + i : 'starter';
        if (i)
            extras(pack, n + ' packaging', p, 'Packaging', 'Two reusable gift presentation styles.');
        [c, d].forEach((color, j) => C.packages.push({ id: 'box' + i + j, name: i === 5 ? (j ? 'Pink pouch' : 'Mint pouch') : n + ' ' + (j ? 'ribbon box' : 'gift box'), color, pack, pouch: i === 5 }));
    });
    const themes = [['Cozy Starter', 0, '#ead7c2', '#ead5e0', '#be9279'], ['Rose Boutique', 100, '#eed7cc', '#e8bfd1', '#bc839e'], ['Lavender Dreams', 150, '#e5dfef', '#d1c3ec', '#9e83b9'], ['Secret Garden', 200, '#e6ddc5', '#c9dfc7', '#8dab88'], ['Ocean Studio', 250, '#e1e9e7', '#bcdde5', '#82a9b9'], ['Peach Blossom', 300, '#f1e1cc', '#f0c6b5', '#c99178'], ['Royal Atelier', 350, '#ede4d5', '#e4d0a7', '#b39357'], ['Midnight Magic', 400, '#c8c0d6', '#9c91c4', '#7b6eaa']];
    themes.forEach(([name, price, wood, mat, accent], i) => {
        let id = 'theme' + i, pack = i ? id : 'starter';
        C.themes.push({ id, name, price, wood, mat, accent, pack });
        if (i)
            extras(id, name, price, 'Workshop', 'A new crafting mat, tray and tabletop palette.');
    });
    const colourNames={sweet:['Blush','Berry','Petal','Champagne'],lavender:['Mist','Lilac','Violet','Periwinkle'],pearl:['Ivory','Blush','Mauve','Champagne'],garden:['Leaf','Sage','Rose','Honey'],ocean:['Aqua','Ocean blue','Seafoam','Periwinkle'],fruit:['Berry','Lemon','Apple','Peach'],animal:['Caramel','Shell pink','Orchid','Cream'],crystal:['Ice blue','Lilac','Rose','Frost'],candy:['Candy pink','Lemon','Mint','Blue'],celestial:['Midnight','Lilac','Starlight','Gold'],royal:['Regal gold','Amethyst','Emerald','Vanilla']};
    for(const pack of C.packs){
        if(pack.id!=='letters')pack.materials.forEach((id,i)=>{const m=C.materials[id];m.name=`${colourNames[pack.id][i%4]} ${m.finish} ${m.shape}`;});
        pack.charms.forEach((id,i)=>{const c=C.charms[id];c.name=`${pack.name.split(' ')[0]} ${c.name}`;});
    }
    C.charms.c_heart.name='Classic Heart';
    C.ranks = [['Little Crafter', 0], ['Crafting Apprentice', 5], ['Bracelet Artist', 15], ['Jewellery Designer', 30], ['Boutique Master', 50], ['Master Jeweller', 80]];
    C.sizes = { S: 32, M: 48, L: 64 };
    C.owned = (s, p) => p === 'starter' || s.owned.includes(p);
    C.materialList = s => Object.values(C.materials).filter(m => C.owned(s, m.pack));
    C.charmList = s => Object.values(C.charms).filter(m => C.owned(s, m.pack));
    C.rank = s => C.ranks.filter(r => s.completed >= r[1]).at(-1);
    C.stringsFor = (s, style) => C.strings.filter(x => x.styles.includes(style) && (C.owned(s, x.pack) || (style === 'chain' && x.id === 'gold' && C.owned(s, 'style_chain'))));
    C.claspsFor = (s, style) => C.clasps.filter(x => x.styles.includes(style) && C.owned(s, x.pack));
})();
