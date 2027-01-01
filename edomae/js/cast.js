// 江戸前 Edomae — the thirty-two residents, told apart: build, head, garment, colours and one
// line each. Pure data (no imports) so the tests load it as is; what they carry, wear and do
// with their hands is drawn in regalia.js, and the rest of a look is derived in looks.js.
//
// build: width of the body (1 is ordinary), head: size of the head, scale: height.
// habit: seconds between the moments when they do their own thing unasked.

export const CAST = {
    dogu: { trait: '縄目で歌う、森の古株', build: 1.35, head: 1, scale: 0.92, habit: 11, look: { garment: 'dogu', main: '#bb6a4c', sub: '#8a4632', accent: '#9fe8ff', hat: 'none', hair: 'none', prop: 'none', pattern: 'none', mask: true, back: 'none', apron: null } },
    oracle: { trait: '外れた予報も捨てない星読み', build: 0.95, head: 1, scale: 1.1, habit: 13, look: { garment: 'robe', main: '#2f4a7c', sub: '#c9a23a', accent: '#8fe6f2', hat: 'eboshi', hair: 'tied', prop: 'none', pattern: 'stars', back: 'none' } },
    kamifuda: { trait: '雨がきらいな、せっかち式神', build: 1, head: 1.25, scale: 0.64, habit: 6, look: { garment: 'paper', main: '#fbf8ef', sub: '#c8403a', accent: '#c8403a', hat: 'origami', hair: 'none', prop: 'none', pattern: 'none', back: 'none' } },
    hoshiito: { trait: '星を糸にする小さな織り手', build: 1, head: 1.34, scale: 0.8, habit: 12, look: { garment: 'robe', main: '#f1ecdd', sub: '#93b45a', accent: '#cfe6ff', hat: 'none', hair: 'bob', prop: 'none', pattern: 'none', back: 'none' } },
    kane: { trait: 'なんでも数える光の両替屋', build: 1.16, head: 1.04, scale: 0.98, habit: 9, look: { garment: 'robe', main: '#26345c', sub: '#d9ab3a', accent: '#ffd35a', hat: 'none', hair: 'tied', prop: 'none', pattern: 'stripes', back: 'none' } },
    hakuuchi: { trait: '四拍で笑う箔打ち', build: 1.06, head: 1.08, scale: 1.02, habit: 8, look: { garment: 'short', main: '#f4efe2', sub: '#2b3a5e', legs: '#2b3a5e', apron: '#2b3a5e', accent: '#e0b23e', hat: 'none', hair: 'bun', prop: 'hammer', pattern: 'none', back: 'none' } },
    nego: { trait: '茶を点てて値を決める商人', build: 1.24, head: 1.02, scale: 1, habit: 12, look: { garment: 'robe', main: '#8c2f63', sub: '#2c2a2a', accent: '#e8c86a', hat: 'none', hair: 'short', prop: 'none', pattern: 'none', back: 'none' } },
    nejikiri: { trait: 'ねじ山を愛しすぎた絡繰', build: 1.16, head: 1, scale: 0.94, habit: 9, look: { garment: 'short', main: '#6b5340', sub: '#c89a3e', legs: '#3b3430', apron: '#8a5a34', accent: '#ffb84a', hat: 'none', hair: 'none', prop: 'hammer', pattern: 'none', mask: true, back: 'none' } },
    sage: { trait: '「なぜ？」が止まらない筆子', build: 0.98, head: 1.26, scale: 0.8, habit: 9, look: { garment: 'kimono', main: '#4e8d80', sub: '#2f3f4a', accent: '#8ff0cf', hat: 'none', hair: 'topknot', prop: 'abacus', pattern: 'kasuri', back: 'none' } },
    chahakobi: { trait: '一滴もこぼさない茶運び', build: 1.02, head: 1.36, scale: 0.78, habit: 10, look: { garment: 'hakama', main: '#c8443a', sub: '#2c2a2a', accent: '#d8a93c', hat: 'none', hair: 'topknot', prop: 'tray', pattern: 'none', wheels: true, back: 'none' } },
    neon: { trait: '夜になると元気な蛍守', build: 1, head: 1.08, scale: 0.98, habit: 10, look: { garment: 'short', main: '#24407a', sub: '#6fe6f0', legs: '#1f2c46', accent: '#6fe6f0', hat: 'none', hair: 'none', prop: 'none', pattern: 'snow', back: 'none', hip: 'none' } },
    gennai_maru: { trait: 'ひらめきで髪が逆立つ発明屋', build: 1.05, head: 1.12, scale: 1.02, habit: 7, look: { garment: 'kimono', main: '#d0962c', sub: '#4a3560', accent: '#fff07a', hat: 'none', hair: 'none', prop: 'none', pattern: 'bolts', back: 'none', hip: 'none' } },
    hanshichi: { trait: '大福に弱い、聞き込み名人', build: 1.02, head: 1, scale: 0.98, habit: 11, look: { garment: 'kimono', main: '#6f665c', sub: '#a8322c', accent: '#a8322c', hat: 'none', hair: 'topknot', prop: 'none', pattern: 'stripes', stoop: 1, back: 'none' } },
    kisuke: { trait: '足るを知る船頭', build: 1.08, head: 1, scale: 1.05, habit: 14, look: { garment: 'short', main: '#3d5f86', sub: '#e8dcc0', legs: '#2f3f58', accent: '#ffd58a', hat: 'kasa', hair: 'short', prop: 'none', pattern: 'none', back: 'none', hip: 'none' } },
    drone: { trait: '一分も遅れない烏の郵便屋', build: 0.96, head: 1.1, scale: 0.94, habit: 8, look: { garment: 'hakama', main: '#7f9c58', sub: '#7a2e3a', accent: '#57c66a', hat: 'flightcap', hair: 'none', prop: 'satchel', pattern: 'arrows', back: 'none' } },
    jubei: { trait: '近道をしない大棟梁', build: 1.34, head: 0.94, scale: 1.24, habit: 12, look: { garment: 'short', main: '#27365e', sub: '#e9e2d0', legs: '#3a3a42', accent: '#e9e2d0', hat: 'hachimaki', hair: 'short', prop: 'none', pattern: 'none', back: 'none' } },
    lira: { trait: '雪の音を拾う歌い手', build: 0.94, head: 1.1, scale: 1, habit: 8, look: { garment: 'hakama', main: '#c23a5a', sub: '#54306e', accent: '#ffd0dc', hat: 'none', hair: 'bob', hairColour: '#3a2430', prop: 'none', pattern: 'arrows', back: 'none' } },
    budori: { trait: '小さな雲になつかれた技師', build: 0.84, head: 0.98, scale: 1.2, habit: 11, look: { garment: 'coat', main: '#e8dcbc', sub: '#8a6a4a', accent: '#d0744a', hat: 'flightcap', hair: 'none', prop: 'scroll', pattern: 'none', scarf: 'scarf', back: 'none' } },
    goldjack: { trait: '笑い声で紙が飛ぶ大風呂敷', build: 1.36, head: 1.06, scale: 1.14, habit: 8, look: { garment: 'coat', main: '#fbf6ea', sub: '#c8963a', accent: '#f07a2a', hat: 'none', hair: 'none', prop: 'scroll', pattern: 'none', scarf: 'scarf', back: 'none' } },
    chomei: { trait: '家ごと引っ越す絡繰', build: 1.04, head: 1, scale: 0.8, habit: 12, look: { garment: 'short', main: '#2f2d30', sub: '#f0832e', legs: '#2f2d30', accent: '#f0832e', hat: 'none', hair: 'none', prop: 'keys', pattern: 'none', mask: true, back: 'none' } },
    zero: { trait: '十の時計に囲まれた時守', build: 0.96, head: 1, scale: 1.1, habit: 13, look: { garment: 'kimono', main: '#232027', sub: '#b98a3a', accent: '#ff4a4a', hat: 'none', hair: 'long', hairColour: '#d8d6de', prop: 'none', pattern: 'none', back: 'none' } },
    pixel: { trait: '絵がこぼれてしまう絵師', build: 1, head: 1.16, scale: 0.92, habit: 9, look: { garment: 'short', main: '#efe6cc', sub: '#3a4d8a', legs: '#5a6a9a', apron: '#3a4d8a', accent: '#ff7ab8', hat: 'none', hair: 'bun', hairColour: '#5a4030', prop: 'none', pattern: 'none', back: 'none' } },
    yaji_kita: { trait: '寄り道が本業のふたり', build: 1.22, head: 1.06, scale: 0.96, habit: 7, look: { garment: 'kimono', main: '#4a7a52', sub: '#c8863a', accent: '#d94a3a', hat: 'kasa', hair: 'topknot', prop: 'carry', pattern: 'stripes', back: 'none' },
        partner: { id: 'kita', build: 0.86, head: 0.96, scale: 1.06, look: { garment: 'short', main: '#c8b48a', sub: '#34507a', legs: '#34507a', accent: '#34507a', hat: 'hokamuri', hair: 'short', prop: 'lantern', pattern: 'kasuri', back: 'pack' } } },
    yami: { trait: 'べつに興味ない黒猫', build: 0.98, head: 1, scale: 0.88, habit: 9, look: { garment: 'short', main: '#2a2730', sub: '#8a5ac8', legs: '#2a2730', accent: '#5aa8ff', hat: 'none', hair: 'none', prop: 'none', pattern: 'none', mask: true, tail: false, back: 'none' } },
    kitsune: { trait: '片手袋の、正直な子狐', build: 1, head: 1, scale: 0.84, habit: 9, look: { garment: 'short', main: '#3a5688', sub: '#d9d3c4', legs: '#d08a48', accent: '#e8c25a', hat: 'none', hair: 'none', prop: 'none', pattern: 'none', mask: true, tail: false, scarf: 'none', back: 'none', barefoot: true } },
    zashiki: { trait: 'すぐ消えるいたずらっ子', build: 1.04, head: 1.52, scale: 0.7, habit: 6, look: { garment: 'kimono', main: '#cf3a34', sub: '#f0a83a', accent: '#ff9a3a', hat: 'none', hair: 'bob', prop: 'none', pattern: 'spiral', barefoot: true, back: 'none' } },
    human: { trait: 'どの時代にもいない旅人', build: 1.14, head: 1, scale: 1, habit: 14, look: { garment: 'kimono', main: '#2a3c66', sub: '#d8d2c4', accent: '#e8e2f4', hat: 'none', hair: 'none', prop: 'box', pattern: 'none', back: 'none' } },
    otohime: { trait: 'お茶の約束を忘れない姫', build: 1, head: 1.02, scale: 1.1, habit: 12, look: { garment: 'kimono', main: '#ef8a72', sub: '#2f8a8a', accent: '#7fe0e0', hat: 'none', hair: 'long', prop: 'none', pattern: 'none', scarf: 'none', back: 'none' } },
    ryugu_nayotake: { trait: '物語をねだる竹の姫', build: 0.92, head: 1.06, scale: 1, habit: 10, look: { garment: 'robe', main: '#a9c47c', sub: '#9b87c4', accent: '#ffe88a', hat: 'none', hair: 'long', prop: 'none', pattern: 'none', back: 'none' } },
    eyevoid: { trait: '動かない星見の姫', build: 1.02, head: 1, scale: 1.12, habit: 16, look: { garment: 'kimono', main: '#f6f3fa', sub: '#6a4a9a', accent: '#66f0ff', hat: 'none', hair: 'long', hairColour: '#7a3ac0', prop: 'none', pattern: 'none', back: 'none' } },
    tenshu_momoroku: { trait: '木の声を聞く獅子頭師', build: 1.1, head: 1, scale: 1, habit: 10, look: { garment: 'short', main: '#c99a62', sub: '#7a5232', legs: '#7a5232', accent: '#e8c23a', hat: 'eboshi', hair: 'short', prop: 'hammer', pattern: 'none', back: 'none' } },
    tenshu_yurimori: { trait: 'つぼみに付いてこられる園丁', build: 1, head: 1, scale: 0.98, habit: 13, look: { garment: 'short', main: '#fbf8f0', sub: '#e0cc88', legs: '#d8d0c0', accent: '#ffe9a8', hat: 'kasa', hair: 'tied', prop: 'none', pattern: 'none', back: 'none' } }
};

/** a derived look with the character's own choices laid over it */
export function castLook(look, cast) {
    if (!cast) return look;
    const out = { ...look, ...cast.look, build: cast.build, head: cast.head, scale: cast.scale };
    out.gaitKind = ['kimono', 'robe', 'paper', 'dogu'].includes(out.garment) ? 'shuffle' : 'walk';
    return out;
}
