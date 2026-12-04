/**
 * u29_solid.js  —  ㉙ 立体（体積・表面積・展開図）（図形分野 第6単元）
 *   Lv.1 体積                   … 円柱の容器に鉄の球を沈めていき、水があふれるのは何個目か（2006 東京消防庁Ⅲ類）
 *   Lv.2 表面積                 … 二つの直方体を組み合わせた立体の表面積（2015 国家一般職／税務職員）
 *   Lv.3 体積比                 … 円錐を底面に平行な平面で高さの等しい部分に切り分け、ある部分の体積から別の部分の体積（2008 刑務官）
 *   Lv.4 展開図（円錐）A         … 円から扇形を取り除いて円錐をつくる。円錐の高さ・底面の半径・角度のどれかから別のものを求める（2009 警視庁警察官Ⅲ類）
 *   Lv.5 展開図（円錐以外）      … 直方体の頂点Dから頂点Fに最短のかけ方でひもをかけたとき、辺BC上の点Xの位置（2009 刑務官）
 *   Lv.6 展開図（円錐）B         … 円錐の底面の円周上の点から側面を1周する糸の最短の長さ（2010 裁判所事務官Ⅲ種）
 * 図は座標から作る（立体は斜投影）。tests/run.js（checkU29）が図の座標から長さ・角度・体積などを測り直して答えを照合する。
 */
UnitRegistry.register({
    id: 'u29', name: '㉙ 立体（体積・表面積・展開図）', chap: 3, section: '図形分野',
    generate(level) {
        const fns = [soVolume, soSurface, soVolRatio, soSectorA, soBoxString, soSectorB];
        const lv = Number.isInteger(parseInt(level)) && parseInt(level) >= 1 && parseInt(level) <= fns.length ? parseInt(level) : getRandomInt(1, fns.length);
        return fns[lv - 1]();
    }
});

const SO_UNIT = '㉙ 立体（体積・表面積・展開図）';
const SO_LAB = ['①', '②', '③', '④', '⑤'];
const SO_PX = 0.43, SO_PY = 0.28;                                   // 斜投影の係数（奥行き 1 あたり 横 0.43・縦 0.28 ずれる）
const soLen = cm => (cm % 100 === 0 ? `${cm / 100}m` : `${cm}cm`);
const soNum = v => String(parseFloat(Number(v).toFixed(3)));
const soGcd = (a, b) => (b ? soGcd(b, a % b) : a);
const soFr = (n, d) => { const g = soGcd(n, d); n /= g; d /= g; return d === 1 ? String(n) : `{{${n}/${d}}}`; };
const soRI = (a, b) => getRandomInt(a, b);

// 5択をつくる。ans・cands は {v:数値, html:表示}。正解の位置を①〜⑤で偏らせない。near:true なら正解に近いものから採用
function soChoices(ans, cands, near) {
    const seen = new Set([Math.round(ans.v * 1e6)]), c = [];
    cands.forEach(x => { const k = Math.round(x.v * 1e6); if (x.v > 0 && isFinite(x.v) && !seen.has(k)) { seen.add(k); c.push(x); } });
    const lo = c.filter(x => x.v < ans.v).sort((a, b) => b.v - a.v), hi = c.filter(x => x.v > ans.v).sort((a, b) => a.v - b.v);
    const feas = [0, 1, 2, 3, 4].filter(p => lo.length >= p && hi.length >= 4 - p);
    if (!feas.length) return null;
    const p = getRandomChoice(feas), take = (arr, n) => (near ? arr.slice(0, n) : shuffleArray(arr.slice()).slice(0, n));
    const list = [...take(lo, p), ans, ...take(hi, 4 - p)].sort((a, b) => a.v - b.v);
    return list.map((x, i) => ({ value: x.v, label: SO_LAB[i], htmlText: `${SO_LAB[i]} ${x.html}`, isCorrect: x === ans }));
}
// 等間隔の整数（小数）候補
const soSteps = (ans, step, fmt) => ({ ans: { v: ans, html: fmt(ans) }, cands: [-4, -3, -2, -1, 1, 2, 3, 4].map(k => ({ v: ans + k * step, html: fmt(ans + k * step) })) });

// 斜投影（sx = +1: 奥が右上、−1: 奥が左上）
const soProj = (sx, x, y, z) => [x + sx * SO_PX * y, z + SO_PY * y];

// ---------- Lv.1 体積（円柱の容器に球を沈める） ----------
function soVolume() {
    let q = null;
    for (let i = 0; i < 50000 && !q; i++) {
        const R = getRandomChoice([50, 60, 80, 100, 120, 150]), H = getRandomChoice([80, 100, 120, 150]), r = getRandomChoice([10, 12, 15, 20, 25, 30]);
        const s = getRandomChoice([4, 5, 6, 8, 10, 12, 15, 20, 24, 25, 30]), h = H - s;
        if (h < 2 * r + 10) continue;
        const num = 3 * R * R * s, den = 4 * r ** 3, fl = Math.floor(num / den), fr = (num - fl * den) / den;
        if (fl + 1 < 5 || fl + 1 > 25 || fr < 0.1 || fr > 0.9) continue;
        q = { R, H, r, s, h, num, den, n: fl + 1 };
    }
    if (!q) q = { R: 100, H: 100, r: 20, s: 10, h: 90, num: 300000, den: 32000, n: 10 };
    const { R, H, r, s, h, num, den, n } = q, ry = 0.28 * R, X = num / den;
    const items = [
        { k: 'ell', c: [0, H], rx: R, ry, tag: 'rim' }, { k: 'seg', a: [-R, H], b: [-R, 0] }, { k: 'seg', a: [R, H], b: [R, 0] },
        { k: 'ell', c: [0, 0], rx: R, ry, part: 'lower', tag: 'bot' }, { k: 'ell', c: [0, 0], rx: R, ry, part: 'upper', dash: true },
        { k: 'ell', c: [0, h], rx: R, ry, dash: true, tag: 'water' },
        { k: 'seg', a: [-1.3 * R, 0], b: [-1.3 * R, H] }, { k: 'seg', a: [-1.38 * R, 0], b: [-1.22 * R, 0] }, { k: 'seg', a: [-1.38 * R, H], b: [-1.22 * R, H] },
        { k: 'txt', p: [-1.3 * R, H / 2], s: `深さ ${soLen(H)}`, dx: -38 },
        { k: 'seg', a: [1.3 * R, 0], b: [1.3 * R, h] }, { k: 'seg', a: [1.22 * R, 0], b: [1.38 * R, 0] }, { k: 'seg', a: [1.22 * R, h], b: [1.38 * R, h] },
        { k: 'txt', p: [1.3 * R, h / 2], s: `水深 ${h}cm`, dx: 40 },
        { k: 'seg', a: [-2.2 * R, 0], b: [-2.2 * R, 0] }, { k: 'seg', a: [2.2 * R, 0], b: [2.2 * R, 0] },
        { k: 'seg', a: [0, 0], b: [R, 0], tag: 'rad' }, { k: 'dot', p: [0, 0] }, { k: 'txt', p: [R / 2, 0], s: `半径 ${soLen(R)}`, dy: 26 }
    ];
    const ch = soSteps(n, 1, v => `${v} 個`), cc = soChoices(ch.ans, ch.cands, true);
    return {
        unit: SO_UNIT, title: '体積',
        text: `図のように半径 ${soLen(R)}、深さ ${soLen(H)} の円柱の形をした容器があり、この容器の深さ ${h}cm のところまで水が入っている。この容器に半径 ${r}cm の鉄の球を 1 個ずつ沈めていくと、容器から水が溢れ出すのは何個目の球を入れたときか。`,
        prompt: '正しいものはどれか。',
        figure: { type: 'geom', items, pad: 30 },
        correctAnswer: n, customChoices: cc,
        steps: [
            `長さの単位を cm にそろえる。容器の半径は ${R}cm。水面から容器のふちまでの高さは ${H} − ${h} ＝ ${s}cm なので、あと入る水の量（円柱の体積）は π × ${R}² × ${s} ＝ ${R * R * s}π cm³`,
            `球 1 個の体積は 4/3 × π × ${r}³ ＝ ${soFr(4 * r ** 3, 3)}π cm³`,
            `あきの体積が球何個分かを求める。${R * R * s}π ÷ (${soFr(4 * r ** 3, 3)}π) ＝ ${R * R * s} × 3 ÷ ${4 * r ** 3} ＝ ${soNum(X)}（個分）`,
            `${n - 1} 個までは水が溢れず、${n} 個目の球を入れたときに溢れ出す　⇒　${n} 個目`
        ]
    };
}

// ---------- Lv.2 表面積（二つの直方体を組み合わせた立体） ----------
function soSurface() {
    let q = null;
    for (let i = 0; i < 20000 && !q; i++) {
        const w1 = soRI(6, 12), d1 = soRI(4, 9), h1 = soRI(2, 5), w2 = soRI(2, w1 - 2), d2 = soRI(2, d1 - 2), h2 = soRI(2, 6);
        if (w1 === w2 + 0 || (w1 === d1 && d1 === h1)) continue;
        q = { w1, d1, h1, w2, d2, h2 };
    }
    const { w1, d1, h1, w2, d2, h2 } = q, c = d1 - d2, H2 = h1 + h2, P = (x, y, z) => soProj(1, x, y, z);
    const ud = 2 * w1 * d1, fb = 2 * (w1 * h1 + w2 * h2), lr = 2 * (d1 * h1 + d2 * h2), SA = ud + fb + lr;
    const items = [
        { k: 'poly', closed: true, tag: 'lowFront', pts: [P(0, 0, 0), P(w1, 0, 0), P(w1, 0, h1), P(0, 0, h1)] },
        { k: 'poly', closed: true, tag: 'lowRight', pts: [P(w1, 0, 0), P(w1, d1, 0), P(w1, d1, h1), P(w1, 0, h1)] },
        { k: 'poly', closed: true, tag: 'lowTop', pts: [P(0, 0, h1), P(w1, 0, h1), P(w1, d1, h1), P(w2, d1, h1), P(w2, c, h1), P(0, c, h1)] },
        { k: 'poly', closed: true, tag: 'upFront', pts: [P(0, c, h1), P(w2, c, h1), P(w2, c, H2), P(0, c, H2)] },
        { k: 'poly', closed: true, tag: 'upRight', pts: [P(w2, c, h1), P(w2, d1, h1), P(w2, d1, H2), P(w2, c, H2)] },
        { k: 'poly', closed: true, tag: 'upTop', pts: [P(0, c, H2), P(w2, c, H2), P(w2, d1, H2), P(0, d1, H2)] },
        { k: 'lab', tag: 'dim', p: P(w1 / 2, 0, 0), dir: [0, -1], s: String(w1) },
        { k: 'lab', tag: 'dim', p: P(0, 0, h1 / 2), dir: [-1, 0], s: String(h1) },
        { k: 'lab', tag: 'dim', p: P(w1, d1 / 2, 0), dir: [1, -0.5], s: String(d1) },
        { k: 'lab', tag: 'dim', p: P(0, c, h1 + h2 / 2), dir: [-1, 0], s: String(h2) },
        { k: 'lab', tag: 'dim', p: P(w2 / 2, d1, H2), dir: [0, 1], s: String(w2) },
        { k: 'lab', tag: 'dim', p: P(0, (c + d1) / 2, H2), dir: [-1, 0.6], s: String(d2) }
    ];
    const step = getRandomChoice([4, 6, 8, 8, 10, 12]), ch = soSteps(SA, step, v => String(v)), cc = soChoices(ch.ans, ch.cands, true);
    return {
        unit: SO_UNIT, title: '表面積',
        text: '図のように二つの直方体を組み合わせて作った立体の表面積はいくつか。ただし、図の数字は辺の長さ（単位は cm）とする。',
        prompt: '表面積（cm²）として正しいものはどれか。',
        figure: { type: 'geom', items, pad: 34 },
        correctAnswer: SA, unitSuffix: 'cm²', customChoices: cc,
        steps: [
            '階段のような形でへこみがないので、表面積は「上下」「前後」「左右」の 3 方向から見た面積をそれぞれ 2 倍して合わせると求められる（同じ形の面が反対側にもあるため）',
            `上下: 上から見ると縦 ${d1}・横 ${w1} の長方形 1 枚分なので、2 × (${d1} × ${w1}) ＝ ${ud}`,
            `前後: 前から見ると下の長方形（横 ${w1}・高さ ${h1}）と上の長方形（横 ${w2}・高さ ${h2}）なので、2 × (${w1} × ${h1} ＋ ${w2} × ${h2}) ＝ ${fb}`,
            `左右: 横から見ると下の長方形（奥行き ${d1}・高さ ${h1}）と上の長方形（奥行き ${d2}・高さ ${h2}）なので、2 × (${d1} × ${h1} ＋ ${d2} × ${h2}) ＝ ${lr}`,
            `表面積 ＝ ${ud} ＋ ${fb} ＋ ${lr} ＝ ${SA} cm²`
        ]
    };
}

// ---------- Lv.3 体積比（円錐を高さの等しい部分に切り分ける） ----------
function soVolRatio() {
    const n = getRandomChoice([3, 3, 4]), parts = [];
    for (let i = 1; i <= n; i++) parts.push(i ** 3 - (i - 1) ** 3);
    const nm = i => (i === 1 ? '円錐A' : `円錐台${'ABCD'[i - 1]}`), planes = ['P', 'Q', 'R'].slice(0, n - 1);
    let g = 2, a = 3, k = 3;
    for (let t = 0; t < 1000; t++) {
        const g1 = soRI(1, n), a1 = soRI(1, n), k1 = soRI(1, 14);
        if (a1 === 1 && Math.random() > 0.12) continue;
        if (g1 !== a1 && k1 * parts[g1 - 1] <= 400 && k1 * parts[a1 - 1] <= 999) { g = g1; a = a1; k = k1; break; }
    }
    const V = k * parts[g - 1], ans = k * parts[a - 1], H = 6, R = 2.6;
    const items = [{ k: 'seg', a: [0, H], b: [-R, 0] }, { k: 'seg', a: [0, H], b: [R, 0] }];
    for (let i = 1; i <= n; i++) {
        const z = H * (1 - i / n), rx = R * i / n;
        items.push({ k: 'ell', c: [0, z], rx, ry: 0.28 * rx, part: 'lower', tag: `pl${i}` }, { k: 'ell', c: [0, z], rx, ry: 0.28 * rx, part: 'upper', dash: true });
        if (i < n) items.push({ k: 'lab', p: [-rx, z], dir: [-1, 0.2], s: planes[i - 1] });
    }
    for (let i = 1; i <= n; i++) items.push({ k: 'txt', p: [0, H * (1 - (i - 0.5) / n)], s: 'ABCD'[i - 1], dy: i === 1 ? 6 : 16 });
    const cands = [];
    for (let j = 1; j <= n; j++) cands.push({ v: k * parts[j - 1], html: `${k * parts[j - 1]}cm³` });
    [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6].forEach(m => cands.push({ v: ans + m * k, html: `${ans + m * k}cm³` }));
    [1, 8, 27, 64].slice(0, n).forEach(c => cands.push({ v: k * c, html: `${k * c}cm³` }));
    const cc = soChoices({ v: ans, html: `${ans}cm³` }, cands, false);
    const cut = planes.length === 2 ? '2 つの平面 P、Q' : '3 つの平面 P、Q、R', names = [...Array(n)].map((_, i) => nm(i + 1)).join('、');
    return {
        unit: SO_UNIT, title: '体積比',
        text: `図のように、円錐を底面に平行な ${cut} で切断し、高さの等しい${names}に分けた。このとき${nm(g)}の体積が ${V}cm³ であったとすると、${nm(a)}の体積はいくらか。`,
        prompt: '正しいものはどれか。',
        figure: { type: 'geom', items, pad: 30 },
        correctAnswer: ans, unitSuffix: 'cm³', customChoices: cc,
        steps: [
            `高さが等しいので、頂点から数えて、円錐 A、A＋B、${n === 3 ? 'A＋B＋C' : 'A＋B＋C、A＋B＋C＋D'} の高さの比は ${[...Array(n)].map((_, i) => i + 1).join(' : ')}。これらは相似な円錐で、相似比は ${[...Array(n)].map((_, i) => i + 1).join(' : ')}`,
            `体積比は相似比の 3 乗なので、${[...Array(n)].map((_, i) => `${i + 1}³`).join(' : ')} ＝ ${[...Array(n)].map((_, i) => (i + 1) ** 3).join(' : ')}`,
            `各部分の体積比は差をとって、${[...Array(n)].map((_, i) => `${nm(i + 1)}: ${(i + 1) ** 3}${i ? ` − ${i ** 3}` : ''} ＝ ${parts[i]}`).join('、')}　⇒　${parts.join(' : ')}`,
            `${nm(g)}の比 ${parts[g - 1]} が ${V}cm³ なので、比の 1 は ${V} ÷ ${parts[g - 1]} ＝ ${k}cm³`,
            `${nm(a)}の体積 ＝ ${parts[a - 1]} × ${k} ＝ ${ans}cm³`
        ]
    };
}

// ---------- Lv.4 展開図（円錐）A ----------
const SO_TRI = [[5, 3, 4], [5, 4, 3], [10, 6, 8], [10, 8, 6], [15, 9, 12], [15, 12, 9], [20, 12, 16], [20, 16, 12], [25, 15, 20], [25, 20, 15], [30, 18, 24], [30, 24, 18], [35, 21, 28], [35, 28, 21], [40, 24, 32], [40, 32, 24]];   // [母線 ℓ, 底面の半径 r, 高さ h]（360r/ℓ が整数）
function soSectorA() {
    const kind = getRandomChoice(['h2a', 'h2a', 'r2a', 'r2a', 'a2h']);
    let l, r, h;
    if (kind === 'r2a') {
        for (let t = 0; t < 1000; t++) { l = soRI(4, 30); r = soRI(1, l - 1); const a = 360 * r / l; if (Number.isInteger(a) && a >= 60 && a <= 330 && a !== 180) break; }
        h = Math.sqrt(l * l - r * r);
    } else [l, r, h] = getRandomChoice(SO_TRI);
    const al = 360 * r / l, sh = 360 - al, B = [l * Math.sin(al * Math.PI / 180), l * Math.cos(al * Math.PI / 180)];
    const items = [{ k: 'circ', c: [0, 0], r: l }], arc = [[0, 0]];
    for (let d = 0; d <= sh + 1e-9; d += 3) arc.push([l * Math.cos((90 + d) * Math.PI / 180), l * Math.sin((90 + d) * Math.PI / 180)]);
    if (sh % 3 !== 0) arc.push([B[0], B[1]]);
    items.push({ k: 'poly', pts: arc, closed: true, shade: true, tag: 'shade' }, { k: 'seg', a: [0, 0], b: [0, l] }, { k: 'seg', a: [0, 0], b: B }, { k: 'dot', p: [0, 0] });
    items.push({ k: 'lab', p: [0, l], dir: [0, 1], s: 'A' }, { k: 'lab', p: B, dir: B, s: 'B' }, { k: 'lab', p: [0, 0], dir: [0.3, -1], s: 'O' });
    const ar = [], rr = 0.28 * l;
    for (let d = 0; d <= al + 1e-9; d += 4) ar.push([rr * Math.cos((90 - d) * Math.PI / 180), rr * Math.sin((90 - d) * Math.PI / 180)]);
    items.push({ k: 'poly', pts: ar, closed: false, tag: 'arc' }, { k: 'txt', p: [0.5 * l * Math.cos((90 - al / 2) * Math.PI / 180) + 0.1 * l, 0.5 * l * Math.sin((90 - al / 2) * Math.PI / 180)], s: 'α' });
    items.push({ k: 'txt', p: [0, 1.5 * l], s: '図1' });
    const X0 = 2.7 * l, y0 = -0.45 * l, ry = 0.25 * r;
    items.push({ k: 'seg', a: [X0, y0 + h], b: [X0 - r, y0] }, { k: 'seg', a: [X0, y0 + h], b: [X0 + r, y0] }, { k: 'ell', c: [X0, y0], rx: r, ry, part: 'lower', tag: 'cb' }, { k: 'ell', c: [X0, y0], rx: r, ry, part: 'upper', dash: true },
        { k: 'seg', a: [X0, y0 + h], b: [X0, y0], dash: true, tag: 'ch' }, { k: 'dot', p: [X0, y0] },
        { k: 'lab', p: [X0, y0 + h], dir: [0, 1], s: 'O' }, { k: 'lab', p: [X0, y0], dir: [0.3, -1], s: 'P' }, { k: 'lab', p: [X0 + r, y0], dir: [1, -0.2], s: 'A' }, { k: 'txt', p: [X0, 1.5 * l], s: '図2' });
    let text, prompt, ans, fmt, step;
    const head = `図1のような中心がOで半径OAが ${l}cm の円から、影を付けた扇形の部分を取り除いて、残った部分のOAとOBをつなげて図2のような円錐を作ったとき、`;
    const tail = 'ただし、図の角度や長さは必ずしも正確ではない。';
    const steps = [];
    if (kind === 'h2a') {
        text = `${head}円錐の高さOPが ${h}cm であった。このとき、図1の角度αは、次のうちどれか。${tail}`; prompt = '正しいものはどれか。';
        steps.push(`円錐の母線 OA ＝ ${l}cm、高さ OP ＝ ${h}cm の直角三角形 OPA で三平方の定理より、底面の半径 AP ＝ √(${l}² − ${h}²) ＝ √${l * l - h * h} ＝ ${r}cm`);
    } else if (kind === 'r2a') {
        text = `${head}底面の円の半径APが ${r}cm であった。このとき、図1の角度αは、次のうちどれか。${tail}`; prompt = '正しいものはどれか。';
        steps.push(`底面の半径 AP ＝ ${r}cm、母線 OA ＝ ${l}cm`);
    } else {
        text = `${head}図1の角度αが ${al}° であった。このとき、円錐の高さOPはいくらか。${tail}`; prompt = '正しいものはどれか。';
        steps.push(`図1の残った扇形の弧の長さが、円錐の底面の円周になる。扇形の半径 ${l}cm、中心角 ${al}° の弧の長さは 2π × ${l} × ${soFr(al, 360)}`);
    }
    if (kind !== 'a2h') {
        steps.push(`扇形の弧の長さ（半径 ${l}cm、中心角 α）＝ 底面の円周（2π × ${r}）。2π × ${l} × α/360 ＝ 2π × ${r}`);
        steps.push(`α/360 ＝ ${r}/${l}　⇒　α ＝ 360 × ${r} ÷ ${l} ＝ ${al}°`);
        steps.push(`（確かめ: 取り除いた影の部分は 360 − ${al} ＝ ${sh}°。α は影のついていない残った扇形の角）`);
        ans = al;
        const sp = getRandomChoice([6, 8, 8, 10, 12, 12, 15, 24]); fmt = v => `${v}°`;
        let ch = null; for (const s2 of [sp, 8, 6, 12, 4, 2]) { const c0 = soSteps(al, s2, fmt); c0.cands = c0.cands.filter(x => x.v < 360); ch = soChoices(c0.ans, c0.cands, true); if (ch) break; }
        return { unit: SO_UNIT, title: '展開図（円錐）A', text, prompt, figure: { type: 'geom', items, pad: 26, w: 400 }, correctAnswer: ans, unitSuffix: '°', customChoices: ch, steps };
    }
    steps.push(`円錐の底面の円周は 2π × ${l} × ${al}/360 ＝ ${soFr(2 * l * al, 360)}π。底面の半径を r とすると 2π r ＝ ${soFr(2 * l * al, 360)}π　⇒　r ＝ ${r}cm`);
    steps.push(`円錐の高さ OP は、直角三角形 OPA（OA ＝ ${l}、AP ＝ ${r}）で三平方の定理より √(${l}² − ${r}²) ＝ √${l * l - r * r} ＝ ${h}cm`);
    const c0 = soSteps(h, getRandomChoice([1, 1, 2, 2, 3]), v => `${v}cm`);
    return { unit: SO_UNIT, title: '展開図（円錐）A', text, prompt, figure: { type: 'geom', items, pad: 26, w: 400 }, correctAnswer: h, unitSuffix: 'cm', customChoices: soChoices(c0.ans, c0.cands, true), steps };
}

// ---------- Lv.5 展開図（円錐以外）：直方体のひも ----------
function soBoxString() {
    const kind = getRandomChoice(['bx', 'bx', 'cx', 'len']);
    let q = null;
    for (let i = 0; i < 50000 && !q; i++) {
        const w = soRI(12, 40), d = soRI(6, 30), h = soRI(6, 30);
        if (!(w > d && w > h)) continue;                                  // BC をまたぐ経路が最短になる条件（w > d かつ w > h）
        const S = h + d, bx = w * h / S, cx = w * d / S, L2 = w * w + S * S;
        if (kind === 'bx' && !Number.isInteger(bx)) continue;
        if (kind === 'cx' && !Number.isInteger(cx)) continue;
        if (kind === 'len' && !(Number.isInteger(Math.sqrt(L2)) && Number.isInteger(bx) )) continue;
        q = { w, d, h, S, bx, cx, L: Math.sqrt(L2) };
    }
    if (!q) q = { w: 27, d: 20, h: 16, S: 36, bx: 12, cx: 15, L: 45 };
    const { w, d, h, S, bx, cx, L } = q, P = (x, y, z) => soProj(-1, x, y, z);
    const F = P(0, 0, 0), G = P(w, 0, 0), B = P(0, 0, h), C = P(w, 0, h), E = P(0, d, 0), Hh = P(w, d, 0), A = P(0, d, h), D = P(w, d, h), X = P(bx, 0, h);
    const items = [
        { k: 'poly', closed: true, pts: [F, G, C, B] }, { k: 'seg', a: B, b: A }, { k: 'seg', a: C, b: D }, { k: 'seg', a: A, b: D }, { k: 'seg', a: A, b: E }, { k: 'seg', a: E, b: F },
        { k: 'seg', a: E, b: Hh, dash: true }, { k: 'seg', a: Hh, b: G, dash: true }, { k: 'seg', a: Hh, b: D, dash: true },
        { k: 'poly', closed: false, pts: [D, X, F], tag: 'string' }, { k: 'dot', p: D }, { k: 'dot', p: X }, { k: 'dot', p: F },
        { k: 'lab', p: A, dir: [-1, 0.5], s: 'A' }, { k: 'lab', p: B, dir: [-1, 0.5], s: 'B' }, { k: 'lab', p: C, dir: [1, 0.4], s: 'C' }, { k: 'lab', p: D, dir: [1, 0.5], s: 'D' },
        { k: 'lab', p: E, dir: [-1, -0.2], s: 'E' }, { k: 'lab', p: F, dir: [-1, -0.7], s: 'F' }, { k: 'lab', p: G, dir: [1, -0.5], s: 'G' }, { k: 'lab', p: Hh, dir: [1, -0.4], s: 'H' }, { k: 'lab', p: X, dir: [0, 1], s: 'X' },
        { k: 'lab', p: P(w / 2, 0, 0), dir: [0, -1], s: `${w}cm`, tag: 'dim' }, { k: 'lab', p: P(0, d / 2, 0), dir: [-0.7, -1], s: `${d}cm`, tag: 'dim' }, { k: 'lab', p: P(0, d, h / 2), dir: [-1, 0], s: `${h}cm`, tag: 'dim' }
    ];
    const base = `図のような横 ${w}cm、奥行き ${d}cm、高さ ${h}cm の直方体の箱の頂点Dから頂点Fに最短のかけ方でひもをかけたとき、`;
    const steps = [
        `ひもが通る面（上の面と手前の面）を、辺BCでつながった 1 つの平面に開いて考える。最短のひもは、この展開図で D と F を結ぶ直線になる`,
        `展開図では、BC を横の辺（${w}cm）として、上の面は B から奥へ ${d}cm、手前の面は B から下へ ${h}cm。D と F の縦の距離は ${d} ＋ ${h} ＝ ${S}cm、横の距離は ${w}cm`
    ];
    let text, ans, unitSuffix = 'cm', ch;
    const fmt = v => `${v}cm`;
    if (kind === 'len') {
        text = `${base}ひもの長さが最短になるようにしたとき、そのひもの長さはいくらか。`;
        steps.push(`直角三角形（横 ${w}cm・縦 ${S}cm）の斜辺なので、三平方の定理より √(${w}² ＋ ${S}²) ＝ √${w * w + S * S} ＝ ${L}cm`);
        steps.push(`（比べると、ほかの面を通るひもは ${soNum(Math.sqrt((w + h) ** 2 + d * d))}cm、${soNum(Math.sqrt((w + d) ** 2 + h * h))}cm と長いので、上の面と手前の面を通る ${L}cm が最短）`);
        ans = L; const c0 = soSteps(L, getRandomChoice([1, 2, 3, 5]), fmt); ch = soChoices(c0.ans, c0.cands, true);
    } else {
        const rb = `展開図で D・X・F は一直線上にあり、△XBF と △XCD は、直角（B と C）と対頂角（X）が等しいので相似な直角三角形。BF ＝ ${h}cm（手前の面の高さ）、CD ＝ ${d}cm（上の面の奥行き）より、`;
        if (kind === 'bx') {
            text = `${base}ひもが辺BCと交わる点Xは、頂点Bから何cmのところか。`;
            steps.push(`${rb}BX : XC ＝ BF : CD ＝ ${h} : ${d}`);
            steps.push(`BX ＝ ${w} × ${h} ÷ (${h} ＋ ${d}) ＝ ${w} × ${h} ÷ ${S} ＝ ${bx}cm`);
            ans = bx;
        } else {
            text = `${base}ひもが辺BCと交わる点Xは、頂点Cから何cmのところか。`;
            steps.push(`${rb}BX : XC ＝ BF : CD ＝ ${h} : ${d}`);
            steps.push(`XC ＝ ${w} × ${d} ÷ (${h} ＋ ${d}) ＝ ${w} × ${d} ÷ ${S} ＝ ${cx}cm`);
            ans = cx;
        }
        const c0 = soSteps(ans, getRandomChoice([1, 2, 2, 3]), fmt); ch = soChoices(c0.ans, c0.cands, true);
    }
    return { unit: SO_UNIT, title: '展開図（円錐以外）', text, prompt: '正しいものはどれか。', figure: { type: 'geom', items, pad: 36 }, correctAnswer: ans, unitSuffix, customChoices: ch, steps };
}

// ---------- Lv.6 展開図（円錐）B：側面を 1 周する糸 ----------
function soSurd(n, d, k) {          // (n/d)√k cm の表示
    if (k === 1) return `${soFr(n, d)}cm`;
    const g = soGcd(n, d), nn = n / g, dd = d / g;
    return dd === 1 ? `${nn === 1 ? '' : nn}√${k} cm` : `${soFr(nn, dd)}√${k} cm`;
}
function soSectorB() {
    const kind = getRandomChoice(['full', 'full', 'full', 'toP', 'toP']);
    let q = null;
    for (let i = 0; i < 20000 && !q; i++) {
        const m = getRandomChoice([3, 4, 6]), r = soRI(1, 8), l = m * r;           // 母線 ℓ ＝ m × 半径 r（中心角 360/m）
        if (l > 40 || l < 6) continue;
        const th = 360 / m, cos = m === 3 ? -0.5 : m === 4 ? 0 : 0.5;
        if (kind === 'full') q = { m, r, l, th, p: 0 };
        else { const p = soRI(2, l - 2), L2 = l * l + p * p - 2 * l * p * cos; if (Number.isInteger(Math.sqrt(L2))) q = { m, r, l, th, p, len: Math.sqrt(L2) }; }
    }
    if (!q) q = { m: 3, r: 3, l: 9, th: 120, p: 0 };
    const { m, r, l, th, p } = q, Hc = Math.sqrt(l * l - r * r), ry = 0.27 * r, items = [];
    items.push({ k: 'seg', a: [0, Hc], b: [-r, 0] }, { k: 'seg', a: [0, Hc], b: [r, 0] }, { k: 'ell', c: [0, 0], rx: r, ry, part: 'lower', tag: 'cb' }, { k: 'ell', c: [0, 0], rx: r, ry, part: 'upper', dash: true });
    const end = p ? [p * Math.cos(th * Math.PI / 180), p * Math.sin(th * Math.PI / 180)] : [l * Math.cos(th * Math.PI / 180), l * Math.sin(th * Math.PI / 180)];
    const pt = s => { const x = l + (end[0] - l) * s, y = end[1] * s, rho = Math.hypot(x, y), phi = Math.atan2(y, x), ang = Math.PI + phi / (th * Math.PI / 180) * 2 * Math.PI, rad = rho * r / l; return { X: rad * Math.cos(ang), Y: Hc - rho * Hc / l + ry / r * rad * Math.sin(ang), front: Math.sin(ang) < 0 }; };
    let prev = pt(0); const N = 72, thread = [];
    for (let i = 1; i <= N; i++) { const cur = pt(i / N); items.push({ k: 'seg', a: [prev.X, prev.Y], b: [cur.X, cur.Y], dash: !(prev.front && cur.front), tag: 'thread' }); thread.push([prev.X, prev.Y]); prev = cur; }
    const endPt = pt(1);
    items.push({ k: 'dot', p: [-r, 0] }, { k: 'lab', p: [-r, 0], dir: [-1, -0.5], s: 'A' }, { k: 'lab', p: [0, Hc], dir: [0, 1], s: 'O' }, { k: 'dot', p: [0, 0] }, { k: 'seg', a: [0, 0], b: [r, 0] },
        { k: 'txt', p: [r / 2, 0], s: `${r}cm`, dy: 16 }, { k: 'txt', p: [r * 0.62 + 0.0, Hc * 0.5], s: `${l}cm`, dx: 22 });
    if (p) items.push({ k: 'dot', p: [endPt.X, endPt.Y] }, { k: 'lab', p: [endPt.X, endPt.Y], dir: [1, 0.2], s: 'P' });
    const L = p ? q.len : null;
    let text, ans, ch;
    const steps = [`側面を展開すると、半径 ${l}cm（母線の長さ）の扇形になる。弧の長さは底面の円周 2π × ${r} ＝ ${2 * r}π に等しいので、中心角は 360° × ${r} ÷ ${l} ＝ ${th}°`];
    if (kind === 'full') {
        text = `底面の半径が ${r}cm、母線の長さが ${l}cm の円錐がある。下の図のように底面の円周上の点Aから側面に沿って 1 周するように糸を巻きつける。糸が最も短くなるように巻きつけたときの糸の長さはいくらか。`;
        steps.push(`糸が最短になるのは、展開図で A から 1 周後の A′ までを結ぶ直線のとき。OA ＝ OA′ ＝ ${l}cm、∠AOA′ ＝ ${th}° の二等辺三角形の底辺 AA′ が糸の長さ`);
        let val, surd;
        if (m === 6) { surd = [l, 1, 1]; steps.push(`中心角 ${th}° の二等辺三角形は正三角形なので、AA′ ＝ OA ＝ ${l}cm`); }
        else if (m === 4) { surd = [l, 1, 2]; steps.push(`中心角 ${th}° の二等辺三角形は直角二等辺三角形（辺の比 1 : 1 : √2）なので、AA′ ＝ ${l}√2 cm`); }
        else { surd = [l, 1, 3]; steps.push(`中心角 ${th}° の二等辺三角形は、O から AA′ におろした垂線で 30°・60°・90° の直角三角形（辺の比 1 : 2 : √3）2 つに分かれる。AA′ の半分は ${l} × √3/2 なので、AA′ ＝ ${l}√3 cm`); }
        val = surd[0] * Math.sqrt(surd[2]); ans = { v: val, html: soSurd(surd[0], 1, surd[2]) };
        const cs = [[l, 1, 1], [l, 1, 2], [l, 1, 3], [l, 2, 2], [l, 2, 3], [2 * l, 1, 1], [2 * l, 1, 2], [2 * l, 1, 3], [4 * l, 3, 3], [l, 3, 3], [3 * l, 2, 3]].map(([n, d, k]) => ({ v: n / d * Math.sqrt(k), html: soSurd(n, d, k) }));
        ch = soChoices(ans, cs, false);
        if (!ch) { const c0 = soSteps(Math.round(val), 1, v => `${v}cm`); ch = soChoices(c0.ans, c0.cands, true); }
        return { unit: SO_UNIT, title: '展開図（円錐）B', text, prompt: '正しいものはどれか。', figure: { type: 'geom', items, pad: 34 }, correctAnswer: val, fraction: true, customChoices: ch, steps };
    }
    text = `底面の半径が ${r}cm、母線の長さが ${l}cm の円錐がある。下の図のように底面の円周上の点Aから側面に沿って 1 周し、母線OA上の点P（OP ＝ ${p}cm）に達するように糸を巻きつける。糸が最も短くなるように巻きつけたときの糸の長さはいくらか。`;
    const cosTxt = m === 3 ? '−1/2' : m === 4 ? '0' : '1/2';
    steps.push(`展開図では、糸は A（OA ＝ ${l}）から、1 周後の母線上の点 P′（OP′ ＝ ${p}）までの直線になる。∠AOP′ ＝ ${th}°`);
    if (m === 4) steps.push(`∠AOP′ ＝ 90° なので、三平方の定理より AP′ ＝ √(${l}² ＋ ${p}²) ＝ √${l * l + p * p} ＝ ${L}cm`);
    else {
        const hh = m === 6 ? `P′ から OA におろした垂線の足を H とすると、△OP′H は 30°・60°・90° の直角三角形で OH ＝ ${soFr(p, 2)}、P′H ＝ ${soFr(p, 2)}√3。AH ＝ ${l} − ${soFr(p, 2)}` : `P′ から OA の延長におろした垂線の足を H とすると、△OP′H は 30°・60°・90° の直角三角形で OH ＝ ${soFr(p, 2)}、P′H ＝ ${soFr(p, 2)}√3。AH ＝ ${l} ＋ ${soFr(p, 2)}`;
        const ah = m === 6 ? l - p / 2 : l + p / 2;
        steps.push(hh);
        steps.push(`三平方の定理より AP′² ＝ AH² ＋ P′H² ＝ (${soFr(2 * ah, 2)})² ＋ (${soFr(p, 2)}√3)² ＝ ${L * L}（余弦定理 ${l}² ＋ ${p}² − 2×${l}×${p}×cos${th}°（cos${th}° ＝ ${cosTxt}）でも同じ）　⇒　AP′ ＝ ${L}cm`);
    }
    ans = L; const cs = [L - 3, L - 2, L - 1, L + 1, L + 2, L + 3, l - p, l + p, l].map(v => ({ v, html: `${v}cm` }));
    ch = soChoices({ v: L, html: `${L}cm` }, cs, true);
    if (!ch) { const c0 = soSteps(L, 1, v => `${v}cm`); ch = soChoices(c0.ans, c0.cands, true); }
    return { unit: SO_UNIT, title: '展開図（円錐）B', text, prompt: '正しいものはどれか。', figure: { type: 'geom', items, pad: 34 }, correctAnswer: L, unitSuffix: 'cm', customChoices: ch, steps };
}
