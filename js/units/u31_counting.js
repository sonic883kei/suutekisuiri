/**
 * u31_counting.js  —  ㉛ 場合の数（数え上げと順列）（場合の数・確率 第1単元）
 *   Lv.1 サイコロの目           … 大小2つのサイコロの目の「和・差・積」が k の倍数になる場合の数（2007 警視庁警察官Ⅲ類 第2回）
 *   Lv.2 整数作成A              … 数字カードから3枚で3けたの奇数（0を含む／含まない）（2017 警視庁警察官Ⅲ類 第3回）
 *   Lv.3 順列（並べ替え）        … n人が1列に並ぶ／n人からr人を選んで並べる
 *   Lv.4 順列（隣り合う・両端）  … 2人が隣り合う／2人が両端に立つ並び方（2014 東京消防庁Ⅲ類）
 *   Lv.5 順列（同じものを含む）  … 同じ色の玉をA〜の箱に1個ずつ入れる入れ方（2013 国家一般職／税務職員）
 *   Lv.6 整数作成B              … 数字カードから4枚で4けたの整数、○○以上かつ5の倍数（0を含む／含まない）（2004 国家Ⅲ種）
 *   Lv.7 順列B                  … 写真の並び（R列×m人）で「AとBが隣り合い、CとDも隣り合う」並び方（2016 海上保安学校 特別募集）
 * 答えは別の数え方（総当たり）でも求め、tests/run.js（checkU31）が問題文・図から解き直して照合する。
 * 共通部品は u29（soChoices, SO_LAB）。
 */
UnitRegistry.register({
    id: 'u31', name: '㉛ 場合の数（数え上げと順列）', chap: 4, section: '場合の数・確率',
    generate(level) {
        const fns = [cnDice, cnMakeA, cnPerm, cnAdjacent, cnSame, cnMakeB, cnGrid];
        const lv = Number.isInteger(parseInt(level)) && parseInt(level) >= 1 && parseInt(level) <= fns.length ? parseInt(level) : getRandomInt(1, fns.length);
        return fns[lv - 1]();
    }
});

const CN_UNIT = '㉛ 場合の数（数え上げと順列）';
const cnF = n => (n <= 1 ? 1 : n * cnF(n - 1));
const cnP = (n, r) => { let v = 1; for (let i = 0; i < r; i++) v *= n - i; return v; };
const cnC = (n, r) => cnP(n, r) / cnF(r);
const cnFmt = v => Number(v).toLocaleString('en-US');
const cnJoin = a => a.join('、');
const CN_LET = 'ABCDEFGHIJ';

// 5択（正解の位置が偏らない）。cands は誤答の候補（数値）。足りなければ ans を等間隔にずらして補う
function cnChoices(ans, cands, step, suf) {
    const mk = v => ({ v, html: cnFmt(v) + suf });
    const all = cands.slice();
    for (let k = 1; k <= 4; k++) { all.push(ans + k * step, ans - k * step); }
    const ch = soChoices(mk(ans), all.filter(v => Number.isInteger(v) && v > 0).map(mk), false);
    return ch;
}

// ============ Lv.1 サイコロの目 ============
function cnDice() {
    for (;;) {
        const s = getRandomChoice([2, 3, 3, 4, 5]), lo = s, hi = s + 5;                 // 大: 1〜6、小: s〜s+5
        const op = getRandomChoice(['和', '和', '差', '積', '積']);
        const k = op === '和' ? getRandomChoice([3, 4, 5, 6, 7]) : op === '差' ? getRandomChoice([2, 3, 4]) : getRandomChoice([3, 4, 5, 6]);
        const f = (a, b) => (op === '和' ? a + b : op === '差' ? Math.abs(a - b) : a * b);
        const rows = [], big = [1, 2, 3, 4, 5, 6], small = []; for (let b = lo; b <= hi; b++) small.push(b);
        let ans = 0;
        big.forEach(a => { const bs = small.filter(b => f(a, b) % k === 0); rows.push({ a, bs }); ans += bs.length; });
        if (ans < 5 || ans > 20) continue;
        const overlap = lo <= 6;
        const note = op === '差' ? `（大きいほうの数から小さいほうの数を引いた数。${overlap ? `同じ数のときは 0 で、0 も ${k} の倍数とみなす` : ''}）`.replace('。）', '）') : '';
        const text = `大小 2 つのサイコロがあり、大きなサイコロには 1 から 6 までの数字が、小さいサイコロには ${lo} から ${hi} までの数字が書かれている。2 つのサイコロを同時に投げるとき、出た数字の${op}${note}が${k}の倍数になるのは何通りか。`;
        // 解説用の表（○がついたものが条件に合う組）
        const items = [], cols = small.length;
        for (let j = 0; j <= cols + 1; j++) items.push({ k: 'seg', a: [j - 0.5, 0.5], b: [j - 0.5, big.length + 1.5] });
        for (let i = 0; i <= big.length + 1; i++) items.push({ k: 'seg', a: [-0.5, i + 0.5], b: [cols + 0.5, i + 0.5] });
        items.push({ k: 'txt', p: [0, big.length + 1], s: '大＼小' });
        small.forEach((b, j) => items.push({ k: 'txt', p: [j + 1, big.length + 1], s: String(b) }));
        rows.forEach((r, i) => {
            const y = big.length - i;
            items.push({ k: 'txt', p: [0, y], s: String(r.a) });
            small.forEach((b, j) => {
                items.push({ k: 'txt', p: [j + 1, y], s: String(f(r.a, b)) });
                if (f(r.a, b) % k === 0) items.push({ k: 'circ', c: [j + 1, y], r: 0.4, tag: 'hit' });
            });
        });
        const opw = op;
        const steps = [
            `大の目は 1〜6 の 6 通り、小の目は ${lo}〜${hi} の 6 通りなので、目の出方は全部で 6×6＝36 通り。この 36 通りについて、${opw}を表にして、${k} の倍数になる組に ○ をつけて数える${op === '差' && overlap ? '（差が 0 のときも ○）' : ''}`,
            ...rows.map(r => `大が ${r.a} のとき：${r.bs.length ? `小が ${cnJoin(r.bs)} の ${r.bs.length} 通り` : '0 通り'}（${small.map(b => `${f(r.a, b)}`).join('、')} のうち ${k} の倍数になるもの）`),
            `合計：${rows.map(r => r.bs.length).join('＋')}＝${ans} 通り`
        ];
        return { unit: CN_UNIT, title: 'サイコロの目', text, prompt: '最も妥当なのはどれか。', correctAnswer: ans, consecutive: true, step: 1, unitSuffix: '通り', tight: true, steps, stepFigure: { type: 'geom', items, pad: 14 } };
    }
}

// ============ Lv.2 整数作成A（3枚で3けたの奇数） ============
function cnMakeA() {
    const withZero = getRandomChoice([true, false]), n = getRandomChoice([5, 5, 6, 7]);
    const cards = []; for (let i = 0; i < n; i++) cards.push(withZero ? i : i + 1);
    const odd = cards.filter(d => d % 2 === 1), o = odd.length;
    // 数え上げの検算（総当たり）
    let brute = 0;
    cards.forEach(a => cards.forEach(b => cards.forEach(c => { if (a !== b && b !== c && a !== c && a !== 0 && c % 2 === 1) brute++; })));
    const ans = withZero ? o * (n - 2) * (n - 2) : o * (n - 1) * (n - 2);
    if (ans !== brute) throw new Error('整数作成A: 公式と総当たりが不一致');
    const text = `${cnJoin(cards)} の ${n} 枚のカードがある。このカードから 3 枚抜き出して、3 けたの奇数をつくった。このとき、できる奇数の個数として、最も妥当なのはどれか。`;
    const steps = withZero ? [
        `3 けたの整数の百の位には 0 を使えない。また、奇数なので一の位は奇数。このように制限のある位から先に決める`,
        `一の位は奇数のカード ${cnJoin(odd)} の ${o} 通り（0 は偶数なので使えない）`,
        `百の位は 0 以外で、一の位に使ったカードを除いた ${n - 1}−1＝${n - 2} 通り`,
        `十の位は 0 も使えて、残りの ${n - 2} 枚の ${n - 2} 通り`,
        `${o}×${n - 2}×${n - 2}＝${ans} 個`
    ] : [
        `一の位は奇数でなければならないので、奇数のカード ${cnJoin(odd)} の ${o} 通り`,
        `百の位は、一の位に使ったカードを除いた ${n - 1} 通り`,
        `十の位は、残りの ${n - 2} 通り`,
        `${o}×${n - 1}×${n - 2}＝${ans} 個`
    ];
    return { unit: CN_UNIT, title: '整数作成A', text, prompt: '', correctAnswer: ans, consecutive: true, step: 3, unitSuffix: '個', tight: true, steps };
}

// ============ Lv.3 順列（並べ替え） ============
function cnPerm() {
    const kind = getRandomChoice(['fact', 'perm']);
    if (kind === 'fact') {
        const n = getRandomInt(4, 7), ans = cnF(n), who = getRandomChoice(['家族', '生徒', '友人', '社員']);
        const text = `${who}が ${n} 人、縦 1 列に並ぶとき、並び方は全部で何通りあるか。`;
        const cands = [ans / 2, cnF(n - 1), cnF(n + 1), ans * 2, ans / 3, ans * 5 / 6, ans * 7 / 6, ans * 3 / 2];
        const ch = cnChoices(ans, cands.filter(Number.isInteger), Math.max(1, Math.round(ans / 6)), '通り');
        const prod = Array.from({ length: n }, (_, i) => n - i);
        return {
            unit: CN_UNIT, title: '順列（並べ替え）', text, prompt: '', correctAnswer: ans, customChoices: ch,
            steps: [
                `先頭に並ぶ人は ${n} 通り、2 番目は先頭の人を除いた ${n - 1} 通り、3 番目は ${n - 2} 通り、…、最後は 1 通り`,
                `${prod.join('×')}＝${cnFmt(ans)}`,
                `これは ${n} 人全員の順列で、${n}! （${n} の階乗）＝ ${cnFmt(ans)} 通り`
            ]
        };
    }
    const n = getRandomInt(5, 9), r = getRandomInt(2, 4), ans = cnP(n, r);
    const text = `${n} 人の中から ${r} 人を選んで、1 列に並べるとき、並べ方は全部で何通りあるか。`;
    const cands = [cnC(n, r), Math.pow(n, r), cnP(n, r - 1), cnP(n, r + 1), cnF(n), cnP(n, r) / 2, cnF(r), cnC(n, r) * r];
    const ch = cnChoices(ans, cands.filter(Number.isInteger), Math.max(1, Math.round(ans / 5)), '通り');
    const prod = Array.from({ length: r }, (_, i) => n - i);
    return {
        unit: CN_UNIT, title: '順列（並べ替え）', text, prompt: '', correctAnswer: ans, customChoices: ch,
        steps: [
            `1 番目に並ぶ人は ${n} 通り、2 番目は残りの ${n - 1} 通り、…と、${r} 人分を順に決めていく（${r} 番目は ${n - r + 1} 通り）`,
            `${prod.join('×')}＝${cnFmt(ans)} 通り`,
            `これは ${n} 人から ${r} 人を選んで並べる順列で、${n}P${r}＝${cnFmt(ans)}`
        ]
    };
}

// ============ Lv.4 順列（隣り合う・両端） ============
function cnAdjacent() {
    const n = getRandomInt(5, 8), kind = getRandomChoice(['adj', 'adj', 'end']);
    const L = CN_LET.slice(0, n).split(''), pair = shuffleArray(L.slice()).slice(0, 2).sort(), [p, q] = pair;
    const ans = kind === 'adj' ? 2 * cnF(n - 1) : 2 * cnF(n - 2);
    const text = `${cnJoin(L)} の ${n} 人が横 1 列に並ぶとき、${p} と ${q} が${kind === 'adj' ? '隣り合う' : '両端に立つ'}並び方の総数として、最も妥当なのはどれか。`;
    const cands = kind === 'adj'
        ? [cnF(n), cnF(n - 1), cnF(n) / 2, cnF(n - 2) * 2, 4 * cnF(n - 2), cnF(n) * 2 / 3, cnF(n - 1) * 3, cnF(n) - cnF(n - 1)]
        : [cnF(n - 2), cnF(n - 1), 2 * cnF(n - 1), cnF(n) / 2, cnF(n - 2) * 4, 2 * cnF(n - 3), cnF(n - 2) * 3, cnF(n - 1) / 2];
    const ch = cnChoices(ans, cands.filter(Number.isInteger), Math.max(2, Math.round(ans / 4)), '通り');
    const steps = kind === 'adj' ? [
        `${p} と ${q} をひとまとまり（1 人）と考えると、${n - 1} 人の並び方になる`,
        `${n - 1} 人の並び方は ${n - 1}!＝${cnFmt(cnF(n - 1))} 通り`,
        `まとまりの中で、${p}${q} の順と ${q}${p} の順の 2 通りがある`,
        `${cnFmt(cnF(n - 1))}×2＝${cnFmt(ans)} 通り`
    ] : [
        `${p} と ${q} が両端に立つ立ち方は、左端が ${p} で右端が ${q} の場合と、左端が ${q} で右端が ${p} の場合の 2 通り`,
        `残りの ${n - 2} 人は、間の ${n - 2} か所に自由に並ぶので ${n - 2}!＝${cnFmt(cnF(n - 2))} 通り`,
        `2×${cnFmt(cnF(n - 2))}＝${cnFmt(ans)} 通り`
    ];
    return { unit: CN_UNIT, title: '順列（隣り合う・両端）', text, prompt: '', correctAnswer: ans, customChoices: ch, steps };
}

// ============ Lv.5 順列（同じものを含む順列） ============
function cnSame() {
    const sets = [[3, 2, 1], [2, 2, 1], [3, 1, 1], [2, 1, 1, 1], [4, 2], [3, 3], [2, 2, 2], [4, 1, 1], [3, 2, 2], [4, 2, 1], [3, 3, 1], [3, 2, 1, 1], [2, 2, 1, 1], [4, 2, 2], [3, 3, 2], [5, 2, 1]];
    const cnt = getRandomChoice(sets), cols = ['赤', '青', '白', '黄'], n = cnt.reduce((s, c) => s + c, 0);
    const prod = cnt.reduce((s, c) => s * cnF(c), 1), ans = cnF(n) / prod;
    const last = CN_LET[n - 1];
    const text = `${cnt.map((c, i) => `${cols[i]}玉が ${c} 個`).join('、')}ある。これら ${n} 個の玉を図のような A〜${last} の箱に 1 個ずつ入れていくとき、入れ方は全部で何通りあるか。`;
    const items = [];
    for (let i = 0; i < n; i++) { items.push({ k: 'poly', pts: [[i, 0], [i + 1, 0], [i + 1, 1], [i, 1]], closed: true, tag: 'box' }, { k: 'txt', p: [i + 0.5, 0.5], s: CN_LET[i] }); }
    const cands = [cnF(n), ...cnt.map(c => cnF(n) / cnF(c)), cnF(n) / (prod * 2), cnF(n) / (prod / (cnt[0] > 1 ? cnF(cnt[0]) : 1)), ans * 2, ans + n * 2, Math.round(ans * 0.8), cnP(n, 2) * cnt.length, cnC(n, cnt[0])];
    const ch = cnChoices(ans, cands.filter(Number.isInteger), Math.max(2, Math.round(ans / 5)), '通り');
    let rem = n; const cs = cnt.map(c => { const s = { n: rem, c, v: cnC(rem, c) }; rem -= c; return s; });
    const facs = cnt.filter(c => c > 1);
    const steps = [
        `${n} 個の玉をすべて区別できるものとすると、箱への入れ方は ${n}!＝${cnFmt(cnF(n))} 通り`,
        `ところが、同じ色の玉どうしは入れ替えても同じ入れ方なので、同じ色の玉の入れ替え分 ${facs.map(c => `${c}!`).join('×')}＝${prod} 通りずつ重複して数えている`,
        `重複を取り除くため割る：${cnFmt(cnF(n))}÷${prod}＝${cnFmt(ans)} 通り`,
        `〔別解〕箱の選び方で数える：${cs.slice(0, -1).map((s, i) => `${cols[i]}玉を入れる ${s.c} 個の箱を ${s.n} 個から選ぶ ${s.n}C${s.c}＝${s.v} 通り`).join('、')}、最後の${cols[cnt.length - 1]}玉は残りの箱に入れるので 1 通り。${cs.length > 2 ? cs.slice(0, -1).map(s => s.v).join('×') + '＝' : ''}${cnFmt(ans)} 通り`
    ];
    return { unit: CN_UNIT, title: '順列（同じものを含む順列）', text, prompt: '', figure: { type: 'geom', items, pad: 10 }, correctAnswer: ans, customChoices: ch, steps };
}

// ============ Lv.6 整数作成B（4枚で4けた、○○以上かつ5の倍数） ============
function cnMakeB() {
    const withZero = getRandomChoice([true, false]), n = getRandomChoice([5, 5, 6]);
    const cards = []; for (let i = 0; i < n; i++) cards.push(withZero ? i : i + 1);
    const t = getRandomChoice([2, 2, 3]), lim = t * 1000, units = cards.filter(d => d % 5 === 0);
    let ans = 0; const per = [];
    units.forEach(u => {
        const th = cards.filter(d => d >= t && d !== u), x = th.length * (n - 2) * (n - 3);
        per.push({ u, th, x }); ans += x;
    });
    // 総当たりの検算
    let brute = 0;
    cards.forEach(a => cards.forEach(b => cards.forEach(c => cards.forEach(d => { if (new Set([a, b, c, d]).size === 4 && a * 1000 + b * 100 + c * 10 + d >= lim && d % 5 === 0) brute++; }))));
    if (brute !== ans) throw new Error('整数作成B: 公式と総当たりが不一致');
    if (ans < 6) return cnMakeB();
    const text = `${cnJoin(cards)} の数字の書かれたカードがそれぞれ 1 枚ずつある。これら ${n} 枚のカードから 4 枚を取り出して作る 4 けたの整数のうち、${lim} 以上でかつ 5 で割り切れるものは全部で何通りか。`;
    const steps = [
        `5 で割り切れる整数なので、一の位は ${units.length === 1 ? units[0] : units.join(' か ')}${withZero ? '' : '（0 のカードはない）'}。また ${lim} 以上なので、千の位は ${t} 以上。このように制限のある位から先に決め、一の位で場合分けする`,
        ...per.map(p => `一の位が ${p.u} のとき：千の位は ${cnJoin(p.th)} の ${p.th.length} 通り、百の位は残り ${n - 2} 枚から ${n - 2} 通り、十の位は ${n - 3} 通り → ${p.th.length}×${n - 2}×${n - 3}＝${p.x} 通り`),
        ...(per.length > 1 ? [`${per.map(p => p.x).join('＋')}＝${ans} 通り`] : [])
    ];
    return { unit: CN_UNIT, title: '整数作成B', text, prompt: '', correctAnswer: ans, consecutive: true, step: n === 5 ? 2 : 6, unitSuffix: '通り', tight: true, steps };
}

// ============ Lv.7 順列B（2列に並んで写真、隣り合う2組） ============
function cnGrid() {
    const [R, m] = getRandomChoice([[2, 3], [2, 3], [2, 3], [2, 4], [2, 4], [3, 2]]), n = R * m;
    const doms = []; for (let r = 0; r < R; r++) for (let c = 0; c < m - 1; c++) doms.push({ r, c });
    const disj = (a, b) => a.r !== b.r || Math.abs(a.c - b.c) >= 2;
    const groups = {}; let P = 0;
    doms.forEach(d => {
        const same = doms.filter(e => e.r === d.r && e !== d && disj(d, e)).length, other = (R - 1) * (m - 1), k = same + other;
        (groups[k] = groups[k] || { k, same, other, pos: [] }).pos.push(d); P += k;
    });
    const f = cnF(n - 4), ans = P * 4 * f;
    const colTxt = ` ${R} 列`, perTxt = `${m} 人ずつ`;
    const text = `図のように、A〜${CN_LET[n - 1]} の ${n} 人が ${perTxt}${colTxt}に並んで写真を撮ることになった。A と B の 2 人が隣り合い、かつ、C と D の 2 人も隣り合うように並ぶとき、${n} 人の並び方は何通りか。ただし、同じ列の中で左右に並ぶことを隣り合うとする。`;
    const items = [];
    for (let r = 0; r < R; r++) for (let c = 0; c < m; c++) items.push({ k: 'poly', pts: [[c, -r], [c + 1, -r], [c + 1, -r - 1], [c, -r - 1]], closed: true, tag: 'cell' });
    const step = 4 * f, cands = [];
    for (let k = 1; k <= 5; k++) { cands.push(ans + k * step, ans - k * step); }
    cands.push(P * 2 * f, P * 4 * cnF(n - 3), cnF(n) / 4);
    const ch = cnChoices(ans, cands.filter(Number.isInteger), step, '通り');
    const gs = Object.values(groups).sort((a, b) => b.k - a.k);
    const posTxt = d => `上から ${d.r + 1} 列目の左から ${d.c + 1}・${d.c + 2} 番目`;
    const steps = [
        `「隣り合う」のは同じ列の中で左右に並ぶ 2 マス。A と B が入る 2 マスは、1 列に ${m - 1} か所あるので、全部で ${R}×${m - 1}＝${doms.length} か所`,
        ...gs.map(g => `${g.pos.map(posTxt).join('、')}（${g.pos.length} か所）に A と B が入ると、C と D が入れる 2 マスは、他の列に ${R - 1}×${m - 1}＝${g.other} か所${g.same ? `、同じ列に ${g.same} か所` : ''}で、あわせて ${g.k} か所`),
        `A と B の場所、C と D の場所の決め方は ${gs.map(g => `${g.pos.length}×${g.k}`).join('＋')}＝${P} 通り`,
        `A と B の左右の入れ替えが 2 通り、C と D の左右の入れ替えが 2 通り`,
        `残りの ${n - 4} 人は、残りの ${n - 4} マスに自由に並ぶので ${n - 4}!＝${f} 通り`,
        `${P}×2×2×${f}＝${cnFmt(ans)} 通り`
    ];
    return { unit: CN_UNIT, title: '順列B', text, prompt: '', figure: { type: 'geom', items, pad: 10 }, correctAnswer: ans, customChoices: ch, steps };
}
