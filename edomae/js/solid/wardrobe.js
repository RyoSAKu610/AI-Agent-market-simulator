// 江戸前 Edomae 立体 — wardrobe: what the 32 residents, the townsfolk and the animals look like, as options
// for forms.js. Pure data (no DOM, no imports). A resident's trait, size and gait stay in ../cast.js and
// ../looks.js; this only says how that person is cut and dressed in the round.
// hold: how the prop is carried · sig: the gesture they are known for (folk.js SIGNS)

/** residents with a modelled body: figures/<id>.fig, <id>.lite.fig, <id>.webp (see ../../THIRD_PARTY.md) */
export const FIGURES = new Set(['hakuuchi', 'jubei', 'hanshichi', 'sage', 'goldjack', 'lira', 'nego', 'kane', 'kisuke']);
export const WEAR = {
    dogu: { form: 'dogu', walk: true, sig: 'sing' },
    oracle: { garment: 'robe', main: '#2f4a7c', sub: '#c9a23a', trim: '#c9a23a', pattern: 'stars', hat: 'eboshi', style: 'tied', prop: 'scroll', sig: 'sky' },
    kamifuda: { kind: 'paper', garment: 'robe', main: '#fbf8ef', sub: '#c8403a', trim: '#c8403a', style: 'none', sig: 'spin' },
    hoshiito: { garment: 'robe', main: '#f1ecdd', sub: '#93b45a', trim: '#93b45a', style: 'bob', smile: 1, sig: 'thread' },
    kane: { garment: 'robe', main: '#26345c', sub: '#d9ab3a', trim: '#d9ab3a', pattern: 'stripes', style: 'tied', prop: 'abacus', hold: 'chest', sig: 'count' },
    hakuuchi: { garment: 'short', main: '#f4efe2', sub: '#2b3a5e', legs: '#2b3a5e', apron: '#2b3a5e', style: 'bun', prop: 'hammer', smile: 1, sig: 'strike' },
    nego: { garment: 'robe', main: '#8c2f63', sub: '#2c2a2a', trim: '#c9a23a', style: 'topknot', prop: 'tray', hold: 'tray', smile: 1, sig: 'offer' },
    nejikiri: { kind: 'gear', garment: 'short', main: '#6b5340', sub: '#c89a3e', legs: '#3b3430', apron: '#8a5a34', prop: 'hammer', sig: 'strike' },
    sage: { garment: 'kimono', main: '#4e8d80', sub: '#2f3f4a', pattern: 'kasuri', style: 'topknot', prop: 'abacus', hold: 'chest', smile: 1, sig: 'ask' },
    chahakobi: { garment: 'hakama', main: '#c8443a', sub: '#2c2a2a', legs: '#6e3430', style: 'topknot', prop: 'tray', hold: 'tray', wheels: true, smile: 1, sig: 'offer' },
    neon: { garment: 'short', main: '#24407a', sub: '#6fe6f0', trim: '#6fe6f0', legs: '#1f2c46', pattern: 'snow', style: 'wild', hair: '#1d3a5a', prop: 'lantern', sig: 'sky' },
    gennai_maru: { garment: 'kimono', main: '#d0962c', sub: '#4a3560', pattern: 'bolts', style: 'wild', hair: '#3a2c22', beard: 0.5, sig: 'spark' },
    hanshichi: { garment: 'kimono', main: '#6f665c', sub: '#a8322c', pattern: 'stripes', style: 'topknot', age: 0.4, sig: 'ask' },
    kisuke: { garment: 'short', main: '#3d5f86', sub: '#e8dcc0', legs: '#2f3f58', hat: 'kasa', style: 'topknot', prop: 'staff', hold: 'staff', beard: 0.4, sig: 'sky' },
    drone: { garment: 'hakama', main: '#7f9c58', sub: '#7a2e3a', legs: '#6e3430', pattern: 'arrows', hat: 'flightcap', style: 'none', back: 'satchel', sig: 'salute' },
    jubei: { garment: 'short', main: '#27365e', sub: '#e9e2d0', legs: '#3a3a42', hat: 'hachimaki', style: 'topknot', beard: 0.7, prop: 'hammer', sig: 'think' },
    lira: { garment: 'hakama', main: '#c23a5a', sub: '#54306e', legs: '#54306e', pattern: 'arrows', style: 'bob', hair: '#3a2430', smile: 1, sig: 'sing' },
    budori: { garment: 'coat', main: '#e8dcbc', sub: '#8a6a4a', legs: '#34507a', accent: '#d0744a', hat: 'flightcap', scarf: 'scarf', style: 'none', prop: 'scroll', sig: 'sky' },
    goldjack: { garment: 'coat', main: '#fbf6ea', sub: '#c8963a', legs: '#4a4038', accent: '#f07a2a', scarf: 'scarf', style: 'tied', hair: '#c8963a', skin: '#e8c0a0', prop: 'scroll', smile: 1, sig: 'laugh' },
    chomei: { kind: 'crab', garment: 'short', main: '#2f2d30', sub: '#f0832e', legs: '#2f2d30', back: 'shell', prop: 'keys', sig: 'spin' },
    zero: { garment: 'kimono', main: '#232027', sub: '#b98a3a', trim: '#7a2e3a', style: 'long', hair: '#d8d6de', sig: 'count' },
    pixel: { garment: 'short', main: '#efe6cc', sub: '#3a4d8a', legs: '#5a6a9a', accent: '#ff7ab8', apron: '#3a4d8a', style: 'bun', hair: '#5a4030', prop: 'book', hold: 'chest', smile: 1, sig: 'paint' },
    yaji_kita: { garment: 'kimono', main: '#4a7a52', sub: '#c8863a', pattern: 'stripes', hat: 'kasa', style: 'topknot', back: 'pack', smile: 1, sig: 'laugh' },
    kita: { garment: 'kimono', main: '#8a5a3a', sub: '#2f3f58', pattern: 'checks', hat: 'kasa', style: 'topknot', prop: 'staff', hold: 'staff', smile: 1, sig: 'laugh' },
    yami: { kind: 'cat', garment: 'short', main: '#2a2730', sub: '#8a5ac8', legs: '#2a2730', hair: '#1b1920', skin: '#26232c', tail: 'cat', sig: 'think' },
    kitsune: { kind: 'fox', garment: 'short', main: '#3a5688', sub: '#d9d3c4', legs: '#d08a48', hair: '#d08a48', skin: '#d08a48', tail: 'fox', barefoot: true, sig: 'offer' },
    zashiki: { garment: 'kimono', main: '#cf3a34', sub: '#f0a83a', pattern: 'spiral', style: 'bob', barefoot: true, smile: 1, sig: 'spin' },
    human: { garment: 'kimono', main: '#2a3c66', sub: '#d8d2c4', style: 'tied', beard: 0.6, prop: 'box', sig: 'ask' },
    otohime: { garment: 'kimono', main: '#ef8a72', sub: '#2f8a8a', trim: '#f4efe3', accent: '#7fe0e0', style: 'long', hat: 'crown', scarf: 'hire', smile: 1, sig: 'offer' },
    ryugu_nayotake: { garment: 'robe', main: '#a9c47c', sub: '#9b87c4', trim: '#e8e4f2', accent: '#ffe88a', style: 'long', scarf: 'hire', sig: 'sky' },
    eyevoid: { garment: 'kimono', main: '#f6f3fa', sub: '#6a4a9a', trim: '#6a4a9a', style: 'long', hair: '#5a2a98', hat: 'pins', sig: 'sky' },
    tenshu_momoroku: { garment: 'short', main: '#c99a62', sub: '#7a5232', legs: '#7a5232', hat: 'eboshi', style: 'topknot', hair: '#8a8480', beard: 0.8, age: 0.8, prop: 'hammer', sig: 'strike' },
    tenshu_yurimori: { garment: 'short', main: '#fbf8f0', sub: '#e0cc88', legs: '#d8d0c0', hat: 'kasa', style: 'tied', sig: 'offer' }
};

// ------------------------------------------------------------------ townsfolk: five or six to a place
const w = (main, sub, o = {}) => ({ garment: 'kimono', main, sub, style: 'bun', ...o }), m = (main, sub, o = {}) => ({ garment: 'kimono', main, sub, style: 'topknot', ...o }), worker = (main, legs, o = {}) => ({ garment: 'short', main, sub: '#2c2a2a', legs, style: 'topknot', ...o }), child = (main, sub, o = {}) => ({ garment: 'kimono', main, sub, style: 'bob', size: 1.24, tall: 0.68, smile: 1, ...o }), west = (main, legs, o = {}) => ({ garment: 'coat', main, sub: '#efe6d2', legs, style: 'bob', ...o });
const EDO = [w('#7a4a6a', '#c9a24a', { pattern: 'checks', hat: 'pins', prop: 'book', hold: 'read' }), m('#3f4f6a', '#8a3a2a', { pattern: 'stripes' }), worker('#2f4a7a', '#2a3550', { hat: 'hachimaki', prop: 'box' }), child('#c8503a', '#e8c86a', { pattern: 'kasuri' }), w('#5a7a5a', '#a8322c', { apron: '#e9e2d0', hat: 'hokamuri', age: 0.7, hair: '#8a8480' }), m('#8a6a4a', '#2c2a2a', { prop: 'book', hold: 'read', age: 0.5 })];
const MEIJI = [{ garment: 'hakama', main: '#c88aa8', sub: '#6e3040', legs: '#6e3040', style: 'long', pattern: 'arrows', prop: 'book', hold: 'read' }, west('#3a3f4a', '#2c2f38', { hat: 'none', beard: 0.7, prop: 'staff', hold: 'staff' }), worker('#7a5a3a', '#4a4038', { hat: 'hachimaki' }), child('#4a6a9a', '#e8c86a'), w('#6a4a7a', '#c9a24a', { pattern: 'stripes' }), west('#6a4a34', '#3a3228', { prop: 'book', hold: 'read' })];
const tint = (list, cols) => list.map((o, i) => ({ ...o, main: cols[i % cols.length] }));
export const TOWN = {
    edo_sangaku: EDO,
    edo_raiden: [w('#1b2f5e', '#e2532d', { pattern: 'snow', hat: 'pins' }), m('#4a5a4a', '#2c2a2a', { pattern: 'checks', prop: 'book', hold: 'read' }), worker('#e2532d', '#2b2233', { hat: 'hachimaki', prop: 'lantern' }), child('#5a8ab8', '#e8c86a', { pattern: 'stars' }), w('#8a5a7a', '#c9a24a', { pattern: 'stripes', prop: 'tray', hold: 'tray' }), m('#6a5a4a', '#8a3a2a')],
    jomon_yuinawa: [0, 1, 2, 3, 4].map(i => ({ garment: 'tunic', main: ['#b9925e', '#a87a4a', '#8f6a44', '#c0a06a', '#9a5a3a'][i], sub: '#5a3a24', trim: '#7a2a1c', legs: '#6a4a30', pattern: i & 1 ? 'zig' : 'spiral', style: ['long', 'mizura', 'tied', 'bob', 'bun'][i], ...(i === 1 ? { prop: 'staff', hold: 'staff', beard: 0.7 } : i === 3 ? { size: 1.24, tall: 0.68, smile: 1 } : i === 2 ? { prop: 'box' } : {}) })),
    onmyoryo_rokoku: [{ garment: 'robe', main: '#d8647a', sub: '#f4e4d0', trim: '#4a8a6a', style: 'long' }, { garment: 'robe', main: '#4a6a4a', sub: '#e8dcc0', style: 'none', hat: 'eboshi', prop: 'scroll' }, { garment: 'robe', main: '#6a4a9a', sub: '#e8d8f0', style: 'long', pattern: 'snow' }, { ...child('#f0b84a', '#c8503a'), garment: 'robe', style: 'mizura' }, worker('#c8b890', '#8a7a5a', { hat: 'eboshi', prop: 'box' })],
    hiraizumi_zipangu: [{ garment: 'robe', main: '#c89a34', sub: '#2e9c8a', trim: '#f8e6b0', style: 'long' }, { garment: 'robe', main: '#7a4a2a', sub: '#e4b04a', style: 'none', prop: 'staff', hold: 'staff', age: 0.6 }, worker('#8a7a4a', '#3a4a4a', { hat: 'eboshi', prop: 'box' }), child('#2e9c8a', '#e4b04a'), w('#a85a3a', '#f0d890', { hat: 'hokamuri', prop: 'tray', hold: 'tray' })],
    sengoku_neji: [m('#c94a32', '#1d2440', { garment: 'hakama', legs: '#1d2440' }), w('#d8a93b', '#7a2a2a', { pattern: 'checks' }), worker('#4a4038', '#2c2a2a', { hat: 'hachimaki', prop: 'hammer' }), { garment: 'coat', main: '#1d2440', sub: '#d8a93b', legs: '#7a2a2a', style: 'tied', hair: '#8a5a34', beard: 0.7, skin: '#eec8a8', scarf: 'scarf', accent: '#f4efe2', smile: 1 }, child('#6a8a4a', '#e8c86a')],
    meiji_tamamushi: MEIJI,
    taisho_tenki: [west('#9d2933', '#2c2430', { hat: 'crown', accent: '#9d2933' }), { garment: 'hakama', main: '#5b3f86', sub: '#2a3a5a', legs: '#2a3a5a', style: 'bob', pattern: 'arrows', prop: 'book', hold: 'read', smile: 1 }, west('#4a5a6a', '#2c2f38', { hat: 'flightcap', prop: 'scroll' }), child('#b8d4ea', '#5b3f86', { pattern: 'snow', scarf: 'scarf', accent: '#e2412e' }), worker('#5a4a3a', '#3a3a42', { apron: '#e9e2d0', hat: 'hokamuri', prop: 'box' })],
    showa_hojo: [west('#f28c28', '#efe6d2', { smile: 1 }), west('#f4f1e8', '#3b5a8a', { prop: 'scroll' }), west('#3b7dd8', '#2c2f38', { style: 'bun', prop: 'book', hold: 'read' }), { ...child('#e85a7a', '#f4f1e8'), garment: 'coat', legs: '#3b7dd8' }, worker('#7a8a9a', '#4a5a6a', { hat: 'flightcap', prop: 'hammer' })],
    reiwa_mangekyo: [w('#ff4fa3', '#2ee6d6', { pattern: 'stars', hat: 'pins', hair: '#3a2a5a' }), west('#2a2d5a', '#4a3a7a', { hair: '#2ee6d6', style: 'wild' }), { garment: 'hakama', main: '#8b5cf6', sub: '#161a4a', legs: '#161a4a', style: 'tied', hair: '#e8d8ff', pattern: 'bolts' }, child('#f2c86b', '#ff4fa3', { pattern: 'snow' }), worker('#161a4a', '#2a2d5a', { trim: '#2ee6d6', hat: 'kasa', hatCol: '#3a3f7a', prop: 'lantern' })],
    ginga_tetsudo: [west('#26346e', '#1c2448', { hat: 'flightcap', prop: 'lantern' }), west('#7a8ac8', '#3a4a86', { smile: 1 }), { ...child('#3fa77a', '#f2b33d'), garment: 'coat', legs: '#26346e' }, w('#9fc3e8', '#2f5bd3', { pattern: 'stars' }), { garment: 'robe', main: '#e8f0ff', sub: '#9fc3e8', style: 'none', prop: 'book', hold: 'read', age: 0.6 }],
    ihatov: [worker('#5e6b2a', '#4a4038', { hat: 'kasa', prop: 'box' }), { kind: 'cat', garment: 'coat', main: '#7a5a3a', sub: '#efe6d2', legs: '#3a3a42', hair: '#c98a3c', skin: '#c98a3c', tail: 'cat', prop: 'book', hold: 'read' }, west('#b8432f', '#3a3a42', { smile: 1 }), child('#2e6e8e', '#d9a928', { hat: 'hokamuri' }), w('#6a5a7a', '#d9a928', { hat: 'hokamuri', apron: '#ede6d6' })],
    tono: [w('#3e5a49', '#b3341f', { hat: 'hokamuri', apron: '#e9e1cf', age: 0.8, hair: '#a8a29a' }), worker('#5a4a3a', '#3e4a49', { hat: 'kasa', back: 'pack' }), m('#4a5a6a', '#2c2a2a', { pattern: 'kasuri', prop: 'staff', hold: 'staff' }), child('#d98a35', '#3e5a49', { pattern: 'kasuri' }), w('#8a3a34', '#e9e1cf', { pattern: 'kasuri', prop: 'box' })],
    sakura_mori: tint([w('', '#9a5a45', { hat: 'pins' }), m('', '#4a3c4d'), w('', '#e8a8bd', { pattern: 'stripes', style: 'long' }), child('', '#e8a8bd'), m('', '#9a5a45', { prop: 'book', hold: 'read', age: 0.7, hair: '#a8a29a' })], ['#e8b8c8', '#6a5a6a', '#f2e4e8', '#c8788a', '#8a7a6a']),
    ryugu_horai: [{ garment: 'robe', main: '#1f8a8c', sub: '#f4efe3', trim: '#d8b45c', style: 'long', scarf: 'hire', accent: '#ee6a5a' }, { kind: 'crab', garment: 'robe', main: '#ee6a5a', sub: '#d8b45c' }, { garment: 'robe', main: '#0b2545', sub: '#d8b45c', style: 'none', hat: 'eboshi', prop: 'scroll', age: 0.7 }, { ...child('#f4c0b0', '#1f8a8c'), garment: 'robe', style: 'mizura' }, w('#7ac0b8', '#ee6a5a', { hat: 'crown', prop: 'tray', hold: 'tray' })],
    tsuki_no_miyako: [{ garment: 'robe', main: '#e8e4f2', sub: '#8f78c8', trim: '#e6c76a', style: 'long', scarf: 'hire', accent: '#a9c4f2' }, { garment: 'robe', main: '#8f78c8', sub: '#e8e4f2', style: 'none', hat: 'eboshi', prop: 'staff', hold: 'staff' }, { garment: 'robe', main: '#a9c4f2', sub: '#161a3a', style: 'long', prop: 'lantern' }, { ...child('#e6c76a', '#8f78c8'), garment: 'robe', style: 'mizura' }, { garment: 'robe', main: '#c8b8e8', sub: '#e6c76a', style: 'long', prop: 'tray', hold: 'tray' }],
    tenshu: [w('#a24a7b', '#d9be6e', { style: 'long', hat: 'pins', pattern: 'snow' }), m('#1b2547', '#c9ced6', { garment: 'hakama', legs: '#3a4668' }), w('#bfe3e8', '#a24a7b', { style: 'long', pattern: 'arrows', prop: 'tray', hold: 'tray' }), child('#d9be6e', '#a24a7b'), w('#6a5a8a', '#f2eee3', { style: 'long', prop: 'book', hold: 'read' })],
    yume_juya: [w('#f7f3ea', '#c9482f', { style: 'long' }), m('#1f2a44', '#8a7a5a', { prop: 'staff', hold: 'staff' }), west('#3a3f4a', '#2c2f38', { beard: 0.8, prop: 'book', hold: 'read' }), child('#4a8a94', '#e8b861'), worker('#8a5a34', '#4a4038', { hat: 'hachimaki', prop: 'hammer' })]
};

// ------------------------------------------------------------------ animals of the street, and the world's creatures by id
export const BEAST = {
    cat: ['beast', { long: 0.24, legs: 0.15, wide: 0.04, fat: 0.062, head: 0.052, neck: 0.055, fwd: 0.06, ear: 0.032, snout: 0.022, tail: 0.24, tailUp: 0.2, main: '#d8a05a', sub: '#f4ead8', spots: true, step: 0.0075 }],
    blackcat: ['beast', { long: 0.24, legs: 0.15, wide: 0.04, fat: 0.06, head: 0.052, neck: 0.055, fwd: 0.06, ear: 0.034, snout: 0.022, tail: 0.26, tailUp: 0.22, main: '#25232a', sub: '#3a3640', step: 0.0075 }],
    dog: ['beast', { long: 0.34, legs: 0.24, wide: 0.055, fat: 0.085, head: 0.075, neck: 0.11, fwd: 0.07, ear: 0.045, snout: 0.055, tail: 0.17, curl: true, brush: 0.02, main: '#c98a4a', sub: '#f4ead8' }],
    fox: ['beast', { long: 0.33, legs: 0.24, wide: 0.045, fat: 0.07, head: 0.066, neck: 0.09, fwd: 0.08, ear: 0.07, snout: 0.075, tail: 0.32, brush: 0.05, main: '#d0782c', sub: '#f8f0e0', socks: '#2a1c14', tip: '#f8f0e0' }],
    whitefox: ['beast', { long: 0.33, legs: 0.24, wide: 0.045, fat: 0.07, head: 0.066, neck: 0.09, fwd: 0.08, ear: 0.07, snout: 0.075, tail: 0.32, brush: 0.05, main: '#eef0ea', sub: '#ffffff', tip: '#c8d0d0' }],
    hare: ['beast', { long: 0.17, legs: 0.09, wide: 0.036, fat: 0.066, head: 0.05, neck: 0.055, fwd: 0.045, ear: 0.115, earW: 0.018, earOut: 0.55, snout: 0.015, tail: 0.04, brush: 0.02, main: '#f4f2ee', sub: '#ffffff', step: 0.0075 }],
    deer: ['beast', { long: 0.62, legs: 0.6, wide: 0.085, fat: 0.135, head: 0.095, neck: 0.36, fwd: 0.2, ear: 0.085, earOut: 1.5, snout: 0.09, tail: 0.1, brush: 0.02, main: '#9a6236', sub: '#efe0c4', spots: true, step: 0.016 }],
    raiju: ['beast', { long: 0.3, legs: 0.2, wide: 0.05, fat: 0.08, head: 0.07, neck: 0.08, fwd: 0.07, ear: 0.08, snout: 0.04, tail: 0.3, tailUp: 0.25, brush: 0.045, mane: true, main: '#3a5a9a', sub: '#cfeaff', tip: '#ffe07a' }],
    turtle: ['beast', { long: 0.4, legs: 0.1, wide: 0.15, fat: 0.16, head: 0.06, neck: 0.02, fwd: 0.16, ear: 0, snout: 0.03, tail: 0.1, main: '#4a6a48', sub: '#c8b878', belly: 0.5, step: 0.012 }],
    crabhouse: ['beast', { long: 0.2, legs: 0.08, wide: 0.11, fat: 0.13, head: 0.045, neck: 0, fwd: 0.12, ear: 0, snout: 0.02, tail: 0.02, main: '#e8dcc8', sub: '#f0832e', step: 0.0095 }],
    sparrow: ['bird', { main: '#7a5232', sub: '#efe4d0', tip: '#3a2618', cap: '#6a3a22' }],
    crow: ['bird', { size: 2, main: '#16161c', sub: '#24242c', tip: '#0c0c10', beak: '#1a1a1c', legs: 0.05 }],
    crane: ['bird', { size: 3.2, main: '#f8f8f4', sub: '#ffffff', tip: '#1c1c20', legs: 0.16, neck: 0.12, bill: 0.03, cap: '#c8302a', span: 0.17, beak: '#4a4a3a' }],
    goldbird: ['bird', { size: 1.7, main: '#e4b04a', sub: '#f8e6b0', tip: '#b8781e', cap: '#c8302a' }],
    swallow: ['bird', { size: 1.1, main: '#1f2f5a', sub: '#f8f4ec', tip: '#121a30', span: 0.17 }],
    goose: ['bird', { size: 2.6, main: '#c8dcf4', sub: '#ffffff', tip: '#5a7ab8', neck: 0.07, legs: 0.05, span: 0.17 }],
    koi: ['fish', { seed: 2 }], goldfish: ['fish', { long: 0.22, main: '#ff7a4a', sub: '#ffe8d8', seed: 5 }], shachi: ['fish', { long: 1.5, main: '#d9be6e', sub: '#f2eee3', seed: 3 }], cloudwhale: ['fish', { whale: true, long: 3.6, main: '#e8eef6', sub: '#c4d2e2', fat: 0.2 }]
};
/** creature id → [shape, how it lives, colours of its wings if it has them] */
export const CREATURE = {
    hisui_ageha: ['wings', 'flit', '#7fd8a8', '#1f5a44'], jomon_tsukiyo_ga: ['wings', 'flit', '#c8402c', '#2a1410'], jomon_morioi_jika: ['deer', 'graze'], dogu_mori: ['wisp', 'float', '#c88a5a'],
    raden_ageha: ['wings', 'flit', '#8ff0e0', '#3a2a6a'], kyakusei_shijimi: ['wings', 'flit', '#ffe8a0', '#2a3a7a'], rokoku_game: ['turtle', 'graze'], hoshi_kaiko: ['wisp', 'float', '#e8f0ff'], heian_hakururi_cho: ['wings', 'flit', '#e8fbff', '#8fb8d0'], heian_sanju_medaka: ['goldfish', 'swim'],
    kinpaku_shijimi: ['wings', 'flit', '#ffd35a', '#a8781e'], icho_dori: ['goldbird', 'perch'], hiraizumi_kinkei: ['goldbird', 'perch'], hiraizumi_furinokoshi_ruri: ['wings', 'flit', '#4a8af0', '#16244a'], kogane_goke: ['wisp', 'float', '#e4c05a'],
    harutsuge_gifu: ['wings', 'flit', '#f4d86a', '#1c1a18'], fumi_uo: ['koi', 'swim'], sengoku_gin_vidro: ['wings', 'flit', '#e4ecf4', '#8a94a4'], sengoku_isoho_kitsune: ['fox', 'graze'],
    ruri_sancho: ['wings', 'flit', '#4a7ae8', '#141c3a'], sangaku_renzuru: ['crane', 'perch'], sangaku_madoka_tonbo: ['wings', 'dart', '#bfe8ff', '#c8402c'],
    tokimadara: ['wings', 'flit', '#f0a04a', '#2a1a14'], rai_botaru: ['wisp', 'float', '#c8ff7a'], hari_kingyo: ['goldfish', 'swim'], jinari_namazu: ['koi', 'swim'], raiden_aizuri_ageha: ['wings', 'flit', '#3a6ab8', '#e8f0f8'], raiden_nade_raiju: ['raiju', 'graze'],
    asagi_glass_madara: ['wings', 'flit', '#a8f0ec', '#3a4a8a'], niji_murasaki: ['wings', 'flit', '#b07aff', '#2a1a4a'], michi_nenkin: ['wisp', 'float', '#f2c86b'], tomoshibi_chochin: ['wisp', 'float', '#ffb060'], reiwa_mange_cho: ['wings', 'flit', '#ff7ac0', '#2ee6d6'], reiwa_shiori_suzume: ['sparrow', 'perch'],
    tamamushi_ageha: ['wings', 'flit', '#2ac88a', '#7a2a6a'], ama_tamamushi: ['wings', 'dart', '#1f9a6c', '#c8a83a'], meiji_kohaku_tomoshiga: ['wings', 'flit', '#f0a83a', '#5a3214'], meiji_ehagaki_tsubame: ['swallow', 'perch'],
    kumo_kujira: ['cloudwhale', 'sky'], sekka_usagi: ['hare', 'graze'], koseki_tonbo: ['wings', 'dart', '#9ad8f0', '#5b3f86'], taisho_rikka_cho: ['wings', 'flit', '#f0f8ff', '#a8c8e8'], taisho_teruteru_gumo: ['wisp', 'float', '#ffffff'],
    gokuraku_gumo: ['wisp', 'float', '#ffe0a0'], hojo_yadokari: ['crabhouse', 'graze'], hoshi_kurage: ['wisp', 'float', '#bfe0ff'], showa_marumado_ageha: ['wings', 'flit', '#f8b04a', '#3b7dd8'],
    kurambon: ['wisp', 'float', '#c8f0ff'], kenji_gento_sukashi: ['wings', 'flit', '#ffe8c0', '#6a4a8a'], kenji_donguri_shu: ['wisp', 'float', '#d9a060'], kenji_albireo_ageha: ['wings', 'flit', '#ffc84a', '#3a6aff'], kenji_kanro_gan: ['goose', 'perch'],
    zashiki_warashi: ['wisp', 'float', '#ffb8a0'], kappa_suishamori: ['wisp', 'float', '#8ad8a0'], hakudo_kitsune: ['whitefox', 'graze'], tono_shuwan_cho: ['wings', 'flit', '#d8402c', '#1c1412'], tono_shijima_usagi: ['hare', 'graze'],
    ryugu_otoshigo: ['wisp', 'float', '#8ff0e8'], ryugu_shimaoi_ogame: ['turtle', 'graze'], ryugu_shiratama_cho: ['wings', 'flit', '#fdf8ee', '#e8b8b0'], gekkoseki_shijimi: ['wings', 'flit', '#e8ecff', '#8f9cd8'], ryugu_tsuki_tsubame: ['swallow', 'perch'], ryugu_mochizuki_usagi: ['hare', 'graze'],
    muou_koi: ['koi', 'swim'], tenshu_hyakunen_yuri: ['wisp', 'float', '#fff8e0'], tenshu_tsuyu_hari_cho: ['wings', 'flit', '#dff6ff', '#8ab0c8'], tenshu_shachi: ['shachi', 'swim']
};
/** the ordinary animals about the streets of a place */
export const STREET = {
    edo_sangaku: ['cat', 'sparrow', 'sparrow', 'sparrow', 'dog'], edo_raiden: ['blackcat', 'sparrow', 'sparrow', 'dog', 'crow'], jomon_yuinawa: ['dog', 'sparrow', 'sparrow', 'hare'], onmyoryo_rokoku: ['cat', 'sparrow', 'sparrow', 'crane'], hiraizumi_zipangu: ['sparrow', 'sparrow', 'dog', 'crow'], sengoku_neji: ['dog', 'sparrow', 'sparrow', 'cat'], meiji_tamamushi: ['crow', 'crow', 'dog', 'cat'], taisho_tenki: ['cat', 'sparrow', 'sparrow', 'dog'], showa_hojo: ['dog', 'sparrow', 'sparrow', 'cat'], reiwa_mangekyo: ['blackcat', 'cat', 'sparrow', 'crow'], ginga_tetsudo: ['goose', 'goose', 'hare'], ihatov: ['cat', 'blackcat', 'sparrow', 'deer'], tono: ['deer', 'hare', 'sparrow', 'crow'], sakura_mori: ['sparrow', 'sparrow', 'sparrow', 'deer'], ryugu_horai: ['turtle'], tsuki_no_miyako: ['hare', 'hare', 'hare'], tenshu: ['crane', 'cat', 'crow', 'sparrow'], yume_juya: ['blackcat', 'sparrow', 'crane']
};
