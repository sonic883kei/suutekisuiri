/**
 * u30_solid2.js  —  ㉚ 立体（切断・回転体・その他）（図形分野 第7単元）
 *   Lv.1 立体の切断   … 立方体を3点を通る平面で切ったときの切断面の形（正三角形・長方形・ひし形・台形・五角形・六角形がどれも出る）／
 *                       頂点から出る3辺上の点で切り取る三角錐の体積（2005 海上保安学校 特別募集）
 *   Lv.2 回転体       … 正三角形・直角三角形・正方形・台形を軸のまわりに1回転させてできる立体の体積（2007 警視庁警察官Ⅲ類 第3回）
 *   Lv.3 その他（立体）… 逆さまに並べた2つの円すいの高さの中央にゆるみなく巻いたひもの長さ（2017 警視庁警察官Ⅲ類 第3回）
 * 切断は「同じ面の2点は直線で結ぶ」「平行な面の切り口は平行」の考え方で解説し、切断後の図（stepFigure）も付ける。
 * 図は座標から作り、tests/run.js（checkU30）が図の座標・問題文の数値から別の方法で解き直して照合する。
 * 共通部品は u29（soChoices, soSteps, soFr, soNum, soGcd, soRI, soProj）。
 */
UnitRegistry.register({
    id: 'u30', name: '㉚ 立体（切断・回転体・その他）', chap: 3, section: '図形分野',
    generate(level) {
        const fns = [so2Cut, so2Revolve, so2Cones];
        const lv = Number.isInteger(parseInt(level)) && parseInt(level) >= 1 && parseInt(level) <= fns.length ? parseInt(level) : getRandomInt(1, fns.length);
        return fns[lv - 1]();
    }
});

const SO2_UNIT = '㉚ 立体（切断・回転体・その他）';

// ============ Lv.1 立体の切断 ============
const CUBE_V = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], CUBE_L = 'ABCDEFGH';   // A〜D が下の面、E〜H が上の面（Aの真上がE）
const CUBE_E = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
const CUBE_F = [{ n: '面ABFE', ax: 1, val: 0, vis: true, opp: 1 }, { n: '面DCGH', ax: 1, val: 1, vis: false, opp: 0 }, { n: '面ADHE', ax: 0, val: 0, vis: false, opp: 3 }, { n: '面BCGF', ax: 0, val: 1, vis: true, opp: 2 }, { n: '面ABCD', ax: 2, val: 0, vis: false, opp: 5 }, { n: '面EFGH', ax: 2, val: 1, vis: true, opp: 4 }];
const so2Sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], so2Dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], so2Len = a => Math.sqrt(so2Dot(a, a));
const so2Cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const so2Lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const so2EdgeName = e => CUBE_L[CUBE_E[e][0]] + CUBE_L[CUBE_E[e][1]];

// 3点を通る平面と立方体の切り口（凸多角形）。各頂点は {pos, vtx} か {pos, edge, t}（辺 edge 上で始点から t）。反時計回りに並べる
function so2Section(p0, p1, p2) {
    const nrm = so2Cross(so2Sub(p1, p0), so2Sub(p2, p0)), nl = so2Len(nrm); if (nl < 1e-9) return null;
    const n = nrm.map(v => v / nl), d = so2Dot(n, p0), pts = [];
    const add = (pos, info) => { if (!pts.some(q => so2Len(so2Sub(q.pos, pos)) < 1e-7)) pts.push({ pos, ...info }); };
    CUBE_V.forEach((v, i) => { if (Math.abs(so2Dot(n, v) - d) < 1e-9) add(v, { vtx: i }); });
    CUBE_E.forEach(([i, j], ei) => { const fi = so2Dot(n, CUBE_V[i]) - d, fj = so2Dot(n, CUBE_V[j]) - d; if (fi * fj < -1e-12) add(so2Lerp(CUBE_V[i], CUBE_V[j], fi / (fi - fj)), { edge: ei, t: fi / (fi - fj) }); });
    if (pts.length < 3) return null;
    const c = [0, 1, 2].map(k => pts.reduce((s, q) => s + q.pos[k], 0) / pts.length), e1 = so2Sub(pts[0].pos, c), l1 = so2Len(e1), u1 = e1.map(v => v / l1), u2 = so2Cross(n, u1);
    pts.sort((a, b) => Math.atan2(so2Dot(so2Sub(a.pos, c), u2), so2Dot(so2Sub(a.pos, c), u1)) - Math.atan2(so2Dot(so2Sub(b.pos, c), u2), so2Dot(so2Sub(b.pos, c), u1)));
    return { pts, normal: n, d };
}
function so2Classify(sec) {
    const P = sec.pts.map(q => q.pos), n = P.length, v = P.map((p, i) => so2Sub(P[(i + 1) % n], p)), L = v.map(so2Len), eq = (a, b) => Math.abs(a - b) < 1e-7;
    if (n === 5) return '五角形';
    if (n === 6) return '六角形';
    if (n === 3) return L.every(l => eq(l, L[0])) ? '正三角形' : '三角形';
    if (n !== 4) return null;
    const par = (a, b) => so2Len(so2Cross(v[a], v[b])) < 1e-7 * L[a] * L[b], p02 = par(0, 2), p13 = par(1, 3), rect = [0, 1, 2, 3].every(i => Math.abs(so2Dot(v[i], v[(i + 1) % 4])) < 1e-7), sameSide = L.every(l => eq(l, L[0]));
    if (p02 && p13) { if (sameSide) return rect ? null : 'ひし形'; return rect ? '長方形' : null; }
    if (p02 !== p13) return '台形';
    return null;
}
let SO2_CAT = null;
function so2Catalog() {
    if (SO2_CAT) return SO2_CAT;
    const pts = [];
    CUBE_V.forEach((pos, i) => pts.push({ pos, vtx: i, simple: true }));
    CUBE_E.forEach(([i, j], ei) => [1 / 3, 1 / 2, 2 / 3].forEach(t => pts.push({ pos: so2Lerp(CUBE_V[i], CUBE_V[j], t), edge: ei, t, simple: t === 1 / 2 })));
    const cat = {};
    for (let a = 0; a < pts.length; a++) for (let b = a + 1; b < pts.length; b++) for (let c = b + 1; c < pts.length; c++) {
        const sec = so2Section(pts[a].pos, pts[b].pos, pts[c].pos); if (!sec) continue;
        const cl = so2Classify(sec); if (!cl) continue;
        const simple = pts[a].simple && pts[b].simple && pts[c].simple;
        (cat[cl] = cat[cl] || { simple: [], other: [] })[simple ? 'simple' : 'other'].push([a, b, c]);
    }
    return (SO2_CAT = { pts, cat });
}
const so2Frac = t => (Math.abs(t - 1 / 2) < 1e-9 ? '中点' : Math.abs(t - 1 / 3) < 1e-9 ? '1:2' : Math.abs(t - 2 / 3) < 1e-9 ? '2:1' : null);
function so2PtDesc(q) {
    if (q.vtx !== undefined) return `頂点${CUBE_L[q.vtx]}`;
    const e = so2EdgeName(q.edge), f = so2Frac(q.t), ratio = (() => { const d = Math.round(1 / Math.min(q.t, 1 - q.t)); return d; })();
    if (f === '中点') return `辺${e}の中点`;
    if (f === '1:2') return `辺${e}を 1:2 に分ける点（${e[0]}に近い側）`;
    if (f === '2:1') return `辺${e}を 2:1 に分ける点（${e[1]}に近い側）`;
    // 切断面の頂点として現れる任意の点（解説用）
    return `辺${e}上で ${e[0]}から辺の長さの ${soFr(Math.round(q.t * 12), 12)} のところの点`;
}
// √(n/d) の簡約表示（辺の長さを立方体の 1 辺 a に対する倍率で表す）
function so2SqrtTxt(x) {
    for (let d = 1; d <= 144; d++) {
        const n = Math.round(x * d); if (Math.abs(x * d - n) > 1e-7) continue;
        let m = n * d, s = 1; for (let f = 2; f * f <= m; f++) while (m % (f * f) === 0) { m /= f * f; s *= f; }
        const num = (s === 1 && m > 1 ? '' : String(s)) + (m > 1 ? `√${m}` : ''), dd = d;
        if (dd === 1) return num === '' ? '1' : num;
        return `{{${num === '' ? '1' : num}/${dd}}}`;
    }
    return soNum(Math.sqrt(x));
}
const so2P3 = (L, p) => soProj(1, p[0] * L, p[1] * L, p[2] * L);
function so2CubeItems(L, labelPts) {
    const P = v => so2P3(L, v), ctr = P([0.5, 0.5, 0.5]), items = [];
    CUBE_E.forEach(([i, j]) => items.push({ k: 'seg', a: P(CUBE_V[i]), b: P(CUBE_V[j]), dash: i === 3 || j === 3 }));     // D（後ろ下）につながる辺は見えない
    CUBE_V.forEach((v, i) => items.push({ k: 'lab', p: P(v), from: ctr, s: CUBE_L[i] }));
    return { items, P, ctr };
}
function so2FacesOf(a, b) { return CUBE_F.map((f, i) => ({ f, i })).filter(({ f }) => Math.abs(a[f.ax] - f.val) < 1e-7 && Math.abs(b[f.ax] - f.val) < 1e-7); }

function so2Cut() {
    if (Math.random() < 0.2) return so2Tetra();
    const shapes = ['正三角形', '長方形', 'ひし形', '台形', '五角形', '六角形'], shape = getRandomChoice(shapes), { pts, cat } = so2Catalog();
    const b = cat[shape], pool = (b.simple.length && Math.random() < 0.7) ? b.simple : (b.other.length ? b.other : b.simple), tri = getRandomChoice(pool);
    const given = tri.map(i => pts[i]), sec = so2Section(given[0].pos, given[1].pos, given[2].pos);
    // 点の名前: 頂点は頂点名、辺上の点は P・Q・R…
    const pool2 = 'PQRSTUVW'.split(''); let pi = 0; const names = [];
    sec.pts.forEach(q => { q.given = given.some(g => so2Len(so2Sub(g.pos, q.pos)) < 1e-7); });
    given.forEach(g => { g.name = g.vtx !== undefined ? CUBE_L[g.vtx] : pool2[pi++]; });
    sec.pts.forEach(q => { const g = given.find(x => so2Len(so2Sub(x.pos, q.pos)) < 1e-7); q.name = q.vtx !== undefined ? CUBE_L[q.vtx] : (g ? g.name : pool2[pi++]); });
    const L = 10, { items: base, P, ctr } = so2CubeItems(L, null), edgeGiven = given.filter(g => g.vtx === undefined);
    const qItems = base.slice();
    given.forEach(g => { qItems.push({ k: 'dot', p: P(g.pos), tag: 'pt' }); if (g.vtx === undefined) qItems.push({ k: 'lab', p: P(g.pos), from: ctr, s: g.name }); });
    const defs = edgeGiven.map(g => `点${g.name}は${so2PtDesc(g)}`).join('、'), list = given.map(g => (g.vtx !== undefined ? `頂点${g.name}` : `点${g.name}`)).join('、');
    const text = `図のような立方体ABCD－EFGHがある。${defs ? defs + '。' : ''}${list}の 3 点を通る平面でこの立方体を切断したとき、切断面の形として正しいものはどれか。`;
    // 選択肢: 6種類から 5 つ（正解を含む）。正解以外から 1 つ除く
    const drop = getRandomChoice(shapes.filter(s => s !== shape)), shown = shapes.filter(s => s !== drop);
    const choices = shown.map((s, i) => ({ value: shapes.indexOf(s) + 1, label: SO_LAB[i], htmlText: `${SO_LAB[i]} ${s}`, isCorrect: s === shape }));
    // 解説
    const poly = sec.pts, n = poly.length, edges = poly.map((q, i) => ({ a: q, b: poly[(i + 1) % n] }));
    edges.forEach(e => { e.faces = so2FacesOf(e.a.pos, e.b.pos); });
    const steps = [];
    steps.push('【切断の法則と注意点】法則1: 切り口は立体の表面に現れる。法則2: 平行な面に対して、切り口も平行に現れる。注意点1: 立体の内部を通ってはならない。注意点2: 通過点が同じ面にあれば、直線で結ぶ。注意点3: 異なる面にある点は、展開図の状態にして最短距離（直線）で結ぶ。');
    const pairTxt = [];
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) {
        const fs = so2FacesOf(given[i].pos, given[j].pos), nm = x => (x.vtx !== undefined ? x.name : `点${x.name}`);
        pairTxt.push(fs.length ? `${nm(given[i])}と${nm(given[j])}は ${fs.map(x => x.f.n).join('・')} 上にあるので直線で結ぶ（注意点2）` : `${nm(given[i])}と${nm(given[j])}は同じ面上にない（内部を通る直線では結べない）`);
    }
    steps.push(`与えられた 3 点を調べる。${pairTxt.join('。')}。`);
    const parPairs = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        const fi = edges[i].faces, fj = edges[j].faces; if (fi.length !== 1 || fj.length !== 1) continue;
        if (CUBE_F[fi[0].i].opp === fj[0].i) parPairs.push(`${fi[0].f.n}上の ${edges[i].a.name}${edges[i].b.name} と ${fj[0].f.n}上の ${edges[j].a.name}${edges[j].b.name}`);
    }
    steps.push(parPairs.length ? `向かい合う平行な面では切り口も平行になる（法則2）。${parPairs.join('、')} は平行。この関係を使って、残りの切り口を引く。` : '向かい合う平行な面の両方に切り口が現れるところはないので、同じ面にある点どうしを直線で結んでいく（注意点2）。');
    const others = poly.filter(q => !q.given && q.vtx === undefined);
    steps.push(`切り口の頂点は ${poly.map(q => q.name).join('、')} の ${n} つ。${others.length ? others.map(q => `点${q.name}は${so2PtDesc(q)}`).join('、') + '。' : ''}これらを順に結ぶと、切断面は ${n} 個の面を横切る ${n} 角形になる（立体の内部は通っていない）。`);
    const len = edges.map(e => so2Len(so2Sub(e.a.pos, e.b.pos))), lt = len.map(l => so2SqrtTxt(l * l));
    const vecs = edges.map(e => so2Sub(e.b.pos, e.a.pos)), par = (i, j) => so2Len(so2Cross(vecs[i], vecs[j])) < 1e-7 * len[i] * len[j];
    let why;
    if (shape === '正三角形') why = `3 辺 ${edges.map(e => e.a.name + e.b.name).join('、')} はどれも正方形の面の対角線で、長さは ${lt[0]}a（a は立方体の 1 辺）とすべて等しいので、正三角形。`;
    else if (shape === '長方形') why = `向かい合う辺が平行（${edges[0].a.name}${edges[0].b.name}∥${edges[2].a.name}${edges[2].b.name}、${edges[1].a.name}${edges[1].b.name}∥${edges[3].a.name}${edges[3].b.name}）で、辺の長さは ${lt[0]}a と ${lt[1]}a（a は立方体の 1 辺）、4 つの角はすべて直角なので、長方形。`;
    else if (shape === 'ひし形') why = `向かい合う辺が平行（法則2）で、4 辺の長さがすべて ${lt[0]}a（a は立方体の 1 辺）と等しく、角は直角ではないので、ひし形。`;
    else if (shape === '台形') why = `${par(0, 2) ? `${edges[0].a.name}${edges[0].b.name}∥${edges[2].a.name}${edges[2].b.name}` : `${edges[1].a.name}${edges[1].b.name}∥${edges[3].a.name}${edges[3].b.name}`}（法則2）の 1 組の辺だけが平行で、長さが ${par(0, 2) ? `${lt[0]}a と ${lt[2]}a` : `${lt[1]}a と ${lt[3]}a`}（a は立方体の 1 辺）と異なるので、台形。`;
    else if (shape === '五角形') why = '5 つの面を切っているので、切断面は五角形。（五角形になるときは、向かい合う面のうち 2 組で切り口が平行になる）';
    else why = '6 つの面すべてを切っているので、切断面は六角形。（辺の中点を結ぶ場合は正六角形になる）';
    steps.push(why);
    steps.push(`切断面の形は「${shape}」`);
    // 解説の図: 切断面に斜線。見えない面にある切り口の辺は破線
    const eItems = so2CubeItems(L, null).items.slice();
    eItems.push({ k: 'poly', pts: poly.map(q => P(q.pos)), closed: true, shade: true, nostroke: true, tag: 'cut' });
    edges.forEach(e => { const vis = e.faces.some(x => x.f.vis); eItems.push({ k: 'seg', a: P(e.a.pos), b: P(e.b.pos), dash: !vis, tag: 'cutedge' }); });
    poly.forEach(q => { eItems.push({ k: 'dot', p: P(q.pos) }); if (q.vtx === undefined) eItems.push({ k: 'lab', p: P(q.pos), from: P([0.5, 0.5, 0.5]), s: q.name }); });
    return {
        unit: SO2_UNIT, title: '立体の切断', text, prompt: '正しいものはどれか。',
        figure: { type: 'geom', items: qItems, pad: 34 }, stepFigure: { type: 'geom', items: eItems, pad: 34 },
        correctAnswer: shapes.indexOf(shape) + 1, customChoices: choices, steps
    };
}

// 頂点から出る 3 辺上の点で切り取る三角錐（例題の型）
function so2Tetra() {
    const V = soRI(0, 7), nb = CUBE_E.filter(e => e.includes(V)).map(e => (e[0] === V ? e[1] : e[0]));
    const ts = [1, 1, 1 / 2, 1 / 2, 1 / 3, 2 / 3];
    let t = [1, 1, 1], tries = 0;
    do { t = [getRandomChoice(ts), getRandomChoice(ts), getRandomChoice(ts)]; tries++; } while (tries < 200 && (t[0] * t[1] * t[2] < 1 / 60 || (t[0] === 1 && t[1] === 1 && t[2] === 1 && Math.random() < 0.5)));
    const fr = x => (x === 1 ? [1, 1] : x === 1 / 2 ? [1, 2] : x === 1 / 3 ? [1, 3] : [2, 3]), f3 = t.map(fr), num = f3[0][0] * f3[1][0] * f3[2][0], den = 6 * f3[0][1] * f3[1][1] * f3[2][1], g = soGcd(num, den), nn = num / g, dd = den / g;
    const L = 10, { items, P, ctr } = so2CubeItems(L, null), pos = nb.map((w, i) => so2Lerp(CUBE_V[V], CUBE_V[w], t[i])), names = [], pool = ['P', 'Q', 'R'];
    const defs = [];
    nb.forEach((w, i) => {
        const e = CUBE_L[V] + CUBE_L[w];
        if (t[i] === 1) { names.push(CUBE_L[w]); defs.push(null); }
        else { const nm = pool.shift(); names.push(nm); defs.push(`点${nm}は辺${e}の${t[i] === 1 / 2 ? '中点' : t[i] === 1 / 3 ? `${CUBE_L[V]}に近い方の 3 等分点（${CUBE_L[V]}${nm}：${nm}${CUBE_L[w]} ＝ 1：2）` : `${CUBE_L[w]}に近い方の 3 等分点（${CUBE_L[V]}${nm}：${nm}${CUBE_L[w]} ＝ 2：1）`}`); }
    });
    pos.forEach((p, i) => { items.push({ k: 'dot', p: P(p), tag: 'pt' }); if (t[i] !== 1) items.push({ k: 'lab', p: P(p), from: ctr, s: names[i] }); });
    // 切り取る三角形を斜線にする（見える面か、見えない面かで辺を実線・破線に）
    const tri = pos.map(P);
    items.push({ k: 'poly', pts: tri, closed: true, shade: true, nostroke: true, tag: 'cut' });
    const segs = [[0, 1], [1, 2], [2, 0]].map(([i, j]) => { const fs = so2FacesOf(pos[i], pos[j]); return { a: tri[i], b: tri[j], dash: !fs.some(x => x.f.vis) }; });
    segs.forEach(s => items.push({ k: 'seg', a: s.a, b: s.b, dash: s.dash, tag: 'cutedge' }));
    const vname = CUBE_L[V], text = `図のような立方体ABCD－EFGHの頂点${vname}から出る 3 辺${nb.map(w => `${vname}${CUBE_L[w]}`).join('、')}上に、${names.map((n2, i) => (t[i] === 1 ? `頂点${n2}` : `点${n2}`)).join('、')}をとり、この 3 点を通る平面で切断してできる三角錐${vname}－${names.join('')}の体積は、もとの立方体の体積の何倍か。${defs.filter(Boolean).length ? ' ただし、' + defs.filter(Boolean).join('、') + 'とする。' : ''}`;
    const tfr = x => (x === 1 ? '1' : x === 1 / 2 ? '{{1/2}}' : x === 1 / 3 ? '{{1/3}}' : '{{2/3}}');
    const steps = [
        `立方体の 1 辺を a とする。三角錐${vname}－${names.join('')}は、頂点${vname}で 3 辺が互いに垂直（立方体の辺）なので、${vname}${names[0]}、${vname}${names[1]}、${vname}${names[2]} が互いに垂直な三角錐`,
        `${vname}${names[0]} ＝ ${tfr(t[0])}a、${vname}${names[1]} ＝ ${tfr(t[1])}a、${vname}${names[2]} ＝ ${tfr(t[2])}a`,
        `底面を △${vname}${names[0]}${names[1]}（直角三角形）、高さを ${vname}${names[2]} とすると、体積 ＝ 1/3 × (1/2 × ${vname}${names[0]} × ${vname}${names[1]}) × ${vname}${names[2]} ＝ 1/6 × ${tfr(t[0])} × ${tfr(t[1])} × ${tfr(t[2])} × a³`,
        `＝ ${soFr(nn, dd)} a³。立方体の体積は a³ なので、${soFr(nn, dd)} 倍`
    ];
    // 選択肢（分数、小さい順）
    const ansV = nn / dd, cand = [];
    [[1, 6], [1, 8], [1, 9], [1, 12], [1, 16], [1, 18], [1, 24], [1, 27], [1, 36], [1, 48], [1, 54], [1, 72], [1, 4], [1, 3], [1, 2], [1, 32], [1, 96]].forEach(([a, b]) => cand.push({ v: a / b, html: `${soFr(a, b)}倍` }));
    for (let k = 1; k <= 4; k++) { cand.push({ v: ansV * (1 + k / 3), html: null }); }
    const cands = cand.filter(c => c.html), cc = soChoices({ v: ansV, html: `${soFr(nn, dd)}倍` }, cands, true);
    return {
        unit: SO2_UNIT, title: '立体の切断', text, prompt: '正しいものはどれか。',
        figure: { type: 'geom', items, pad: 34 }, correctAnswer: ansV, fraction: true, customChoices: cc, steps
    };
}

// ============ Lv.2 回転体 ============
const so2Coef = (n, d, k) => {                                  // (n/d)√k π の表示
    const g = soGcd(n, d); n /= g; d /= g;
    const top = (k > 1 ? (n === 1 ? '' : String(n)) + `√${k}` : String(n));
    return (d === 1 ? top : `{{${top}/${d}}}`) + 'π';
};
// 回転体の図（断面の輪郭を軸のまわりに回す）。prof = 軸からの距離 ρ と軸方向の位置 s の組 [[ρ,s],...]
function so2RevFig(prof) {
    const items = [], mx = Math.max(...prof.map(p => p[0])), ss = prof.map(p => p[1]), s0 = Math.min(...ss), s1 = Math.max(...ss);
    for (let i = 0; i + 1 < prof.length; i++) [1, -1].forEach(sg => items.push({ k: 'seg', a: [sg * prof[i][0], prof[i][1]], b: [sg * prof[i + 1][0], prof[i + 1][1]] }));
    items.push({ k: 'seg', a: [prof[prof.length - 1][0] === 0 && prof[0][0] === 0 ? 0 : 0, s0 - 0.08 * (s1 - s0)], b: [0, s1 + 0.08 * (s1 - s0)], dash: true });
    prof.forEach(p => { if (p[0] > 1e-9) items.push({ k: 'ell', c: [0, p[1]], rx: p[0], ry: 0.28 * p[0], part: 'lower' }, { k: 'ell', c: [0, p[1]], rx: p[0], ry: 0.28 * p[0], part: 'upper', dash: true }); });
    return items;
}
function so2Revolve() {
    const kind = getRandomChoice(['reg', 'reg', 'reg', 'right', 'right', 'right', 'sq', 'trap', 'trap']);
    let text, figItems, prof, ans, steps, cands = [];
    const mult = [[1, 2], [2, 1], [3, 1], [1, 3], [3, 2], [2, 3], [4, 1], [1, 4], [3, 4], [4, 3], [5, 4], [3, 8]];
    if (kind === 'reg') {
        const a = getRandomChoice([4, 6, 8, 10, 10, 12, 14, 16]), h = a * Math.sqrt(3) / 2;
        text = `次の図のような 1 辺が ${a}cm の正三角形ABCを、辺ACを軸として 1 回転させたときにできる立体の体積はいくらか。ただし、円周率をπとする。`;
        figItems = [{ k: 'poly', pts: [[0, a], [-h, a / 2], [0, 0]], closed: true, tag: 'fig' }, { k: 'lab', p: [0, a], dir: [0, 1], s: 'A' }, { k: 'lab', p: [-h, a / 2], dir: [-1, 0], s: 'B' }, { k: 'lab', p: [0, 0], dir: [0, -1], s: 'C' }];
        prof = [[0, a], [h, a / 2], [0, 0]];
        ans = [a ** 3, 4, 1];
        steps = [`正三角形ABCを辺ACを軸に回転させると、底面を共有する 2 つの円すいを合わせた立体になる。底面は、頂点Bが描く円`,
            `ACの中点をMとすると、△ABM は 30°・60°・90° の直角三角形（辺の比 1 : 2 : √3）なので、BM ＝ ${a} × √3/2 ＝ ${soFr(a, 2)}√3 cm（円すいの底面の半径）、AM ＝ ${a / 2}cm（円すいの高さ）`,
            `円すい 1 つ分の体積 ＝ 1/3 × π × (${soFr(a, 2)}√3)² × ${a / 2} ＝ 1/3 × π × ${3 * a * a / 4} × ${a / 2} ＝ ${soFr(a ** 3, 8)}π cm³`,
            `2 つ合わせて ${soFr(a ** 3, 8)}π × 2 ＝ ${soFr(a ** 3, 4)}π cm³`];
        cands = [[a ** 3, 8, 1], [a ** 3, 8, 3], [a ** 3, 4, 3], [a ** 3, 2, 1], [a ** 3, 2, 3], [a ** 3, 12, 3], [a ** 3, 6, 1]];
    } else if (kind === 'right') {
        const [p, q, c] = getRandomChoice([[3, 4, 5], [6, 8, 10], [9, 12, 15], [5, 12, 13], [8, 15, 17], [12, 16, 20], [4, 3, 5], [12, 5, 13], [15, 8, 17]]), ax = getRandomChoice(['p', 'q', 'c']);
        // 直角三角形 ABC（∠B＝90°、AB＝p、BC＝q、AC＝c）。図は B を原点、A を上、C を右に置く
        const axName = ax === 'p' ? '辺AB' : ax === 'q' ? '辺BC' : '辺AC';
        text = `次の図のような直角三角形ABC（AB ＝ ${p}cm、BC ＝ ${q}cm、AC ＝ ${c}cm、∠B ＝ 90°）を、${axName}を軸として 1 回転させたときにできる立体の体積はいくらか。ただし、円周率をπとする。`;
        figItems = [{ k: 'poly', pts: [[0, p], [0, 0], [q, 0]], closed: true, tag: 'fig' }, { k: 'rt', v: [0, 0], a: [0, p], b: [q, 0] },
            { k: 'lab', p: [0, p], dir: [-0.5, 1], s: 'A' }, { k: 'lab', p: [0, 0], dir: [-1, -1], s: 'B' }, { k: 'lab', p: [q, 0], dir: [1, -0.5], s: 'C' },
            { k: 'txt', p: [0, p / 2], s: `${p}cm`, dx: -22 }, { k: 'txt', p: [q / 2, 0], s: `${q}cm`, dy: 16 }, { k: 'txt', p: [q / 2, p / 2], s: `${c}cm`, dx: 24, dy: -6 }];
        if (ax === 'p') { prof = [[0, p], [q, 0], [0, 0]]; ans = [q * q * p, 3, 1]; steps = [`辺ABを軸に回転させると、底面の半径が BC ＝ ${q}cm、高さが AB ＝ ${p}cm の円すいができる`, `体積 ＝ 1/3 × π × ${q}² × ${p} ＝ ${soFr(q * q * p, 3)}π cm³`]; cands = [[q * q * p, 1, 1], [p * p * q, 3, 1], [q * q * p, 6, 1], [p * q * c, 3, 1]]; }
        else if (ax === 'q') { prof = [[0, 0], [p, 0], [0, q]]; ans = [p * p * q, 3, 1]; steps = [`辺BCを軸に回転させると、底面の半径が AB ＝ ${p}cm、高さが BC ＝ ${q}cm の円すいができる`, `体積 ＝ 1/3 × π × ${p}² × ${q} ＝ ${soFr(p * p * q, 3)}π cm³`]; cands = [[p * p * q, 1, 1], [q * q * p, 3, 1], [p * p * q, 6, 1], [p * q * c, 3, 1]]; }
        else {
            prof = [[0, 0], [p * q / c, p * p / c], [0, c]]; ans = [p * p * q * q, 3 * c, 1];
            steps = [`斜辺ACを軸に回転させると、底面を共有する 2 つの円すいを合わせた立体になる。底面の半径は、頂点Bから ACにおろした垂線BHの長さ`,
                `△ABC の面積から、AC × BH ÷ 2 ＝ AB × BC ÷ 2　⇒　${c} × BH ＝ ${p} × ${q}　⇒　BH ＝ ${soFr(p * q, c)}cm`,
                `2 つの円すいの高さの合計は AC ＝ ${c}cm なので、体積 ＝ 1/3 × π × (${soFr(p * q, c)})² × ${c} ＝ ${soFr(p * p * q * q, 3 * c)}π cm³`];
            cands = [[p * p * q * q, c, 1], [p * p * q * q, 3 * c * 2, 1], [q * q * p, 3, 1], [p * p * q, 3, 1], [p * p * q * q, c * c, 1]];
        }
    } else if (kind === 'sq') {
        const a = getRandomChoice([6, 6, 12]), r = a / Math.sqrt(2);
        text = `次の図のような 1 辺が ${a}cm の正方形ABCDを、対角線ACを軸として 1 回転させたときにできる立体の体積はいくらか。ただし、円周率をπとする。`;
        figItems = [{ k: 'poly', pts: [[0, 0], [a, 0], [a, a], [0, a]], closed: true, tag: 'fig' }, { k: 'seg', a: [0, 0], b: [a, a], dash: true }, { k: 'lab', p: [0, 0], dir: [-1, -1], s: 'A' }, { k: 'lab', p: [a, 0], dir: [1, -1], s: 'B' }, { k: 'lab', p: [a, a], dir: [1, 1], s: 'C' }, { k: 'lab', p: [0, a], dir: [-1, 1], s: 'D' }];
        prof = [[0, 0], [r, r], [0, 2 * r]];
        ans = [a ** 3, 6, 2];
        steps = [`正方形ABCDを対角線ACを軸に回転させると、底面を共有する 2 つの円すいを合わせた立体になる（BとDが同じ円を描く）`,
            `対角線 AC ＝ ${a}√2 cm。ACの中点をMとすると、BM ＝ AM ＝ CM ＝ ${soFr(a, 2)}√2 cm（直角二等辺三角形 ABM の辺の比 1 : 1 : √2 より）`,
            `円すい 1 つ分の体積 ＝ 1/3 × π × (${soFr(a, 2)}√2)² × ${soFr(a, 2)}√2 ＝ 1/3 × π × ${a * a / 2} × ${soFr(a, 2)}√2 ＝ ${soFr(a ** 3, 12)}√2 π cm³`,
            `2 つ合わせて ${soFr(a ** 3, 6)}√2 π cm³`];
        cands = [[a ** 3, 12, 2], [a ** 3, 6, 1], [a ** 3, 3, 2], [a ** 3, 12, 1], [a ** 3, 2, 2], [a ** 3, 4, 2]];
    } else {
        let tp = null;
        for (let i = 0; i < 5000 && !tp; i++) {
            const R = soRI(4, 12), r = soRI(2, R - 1), h = soRI(3, 12), num = r * h, den = R - r;
            if (num % den === 0 && (h * (R * R + R * r + r * r)) % 3 === 0) tp = { R, r, h, x: num / den };
        }
        if (!tp) tp = { R: 6, r: 3, h: 4, x: 4 };
        const { R, r, h, x } = tp, S = h * (R * R + R * r + r * r);
        text = `次の図のような AD∥BC、∠A ＝ ∠B ＝ 90° の台形ABCD（AD ＝ ${r}cm、BC ＝ ${R}cm、AB ＝ ${h}cm）を、辺ABを軸として 1 回転させたときにできる立体の体積はいくらか。ただし、円周率をπとする。`;
        figItems = [{ k: 'poly', pts: [[0, h], [r, h], [R, 0], [0, 0]], closed: true, tag: 'fig' }, { k: 'rt', v: [0, 0], a: [0, h], b: [R, 0] }, { k: 'rt', v: [0, h], a: [0, 0], b: [r, h] },
            { k: 'lab', p: [0, h], dir: [-1, 1], s: 'A' }, { k: 'lab', p: [0, 0], dir: [-1, -1], s: 'B' }, { k: 'lab', p: [R, 0], dir: [1, -0.5], s: 'C' }, { k: 'lab', p: [r, h], dir: [1, 1], s: 'D' },
            { k: 'txt', p: [0, h / 2], s: `${h}cm`, dx: -22 }, { k: 'txt', p: [R / 2, 0], s: `${R}cm`, dy: 16 }, { k: 'txt', p: [r / 2, h], s: `${r}cm`, dy: -12 }];
        prof = [[0, h], [r, h], [R, 0], [0, 0]];
        ans = [S, 3, 1];
        steps = [`辺ABを軸に回転させると、円すい台ができる。ADとBCを軸の側に延ばして、大きい円すいから上の小さい円すいを引く考え方で求める`,
            `DCを延長して軸と交わる点をOとし、OA ＝ x とする。△OAD ∽ △OBC より、x : (x ＋ ${h}) ＝ ${r} : ${R}　⇒　${R}x ＝ ${r}x ＋ ${r * h}　⇒　x ＝ ${x}cm`,
            `大きい円すい（底面の半径 ${R}cm、高さ ${x + h}cm）の体積 ＝ 1/3 × π × ${R}² × ${x + h} ＝ ${soFr(R * R * (x + h), 3)}π cm³`,
            `小さい円すい（底面の半径 ${r}cm、高さ ${x}cm）の体積 ＝ 1/3 × π × ${r}² × ${x} ＝ ${soFr(r * r * x, 3)}π cm³`,
            `円すい台の体積 ＝ ${soFr(R * R * (x + h), 3)}π − ${soFr(r * r * x, 3)}π ＝ ${soFr(S, 3)}π cm³`];
        cands = [[R * R * (x + h), 3, 1], [r * r * x, 3, 1], [R * R * h, 3, 1], [R * R * h, 1, 1], [S, 1, 1], [S, 6, 1]];
    }
    const val = t => t[0] / t[1] * Math.sqrt(t[2]) * Math.PI, fmt = t => `${so2Coef(t[0], t[1], t[2])} cm³`, aa = { v: val(ans), html: fmt(ans) };
    const all = [...cands, ...mult.map(([m1, m2]) => [ans[0] * m1, ans[1] * m2, ans[2]])].map(t => ({ v: val(t), html: fmt(t) }));
    const ch = soChoices(aa, all, false);
    return {
        unit: SO2_UNIT, title: '回転体', text, prompt: '正しいものはどれか。',
        figure: { type: 'geom', items: figItems, pad: 38 }, stepFigure: { type: 'geom', items: so2RevFig(prof), pad: 34 },
        correctAnswer: val(ans), fraction: true, customChoices: ch, steps
    };
}

// ============ Lv.3 その他（立体）：逆さまに並べた円すいに巻くひも ============
function so2Cones() {
    const r = soRI(4, 16), h = soRI(8, 30), tot = Math.PI * r + 2 * r, ry = 0.28;
    const items = [
        { k: 'seg', a: [0, h], b: [-r, 0] }, { k: 'seg', a: [0, h], b: [r, 0] }, { k: 'ell', c: [0, 0], rx: r, ry: ry * r, part: 'lower' }, { k: 'ell', c: [0, 0], rx: r, ry: ry * r, part: 'upper', dash: true },
        { k: 'seg', a: [r, 0], b: [2 * r, h] }, { k: 'ell', c: [r, h], rx: r, ry: ry * r },
        { k: 'ell', c: [0, h / 2], rx: r / 2, ry: ry * r / 2, part: 'lower', tag: 'mid1' }, { k: 'ell', c: [0, h / 2], rx: r / 2, ry: ry * r / 2, part: 'upper', dash: true },
        { k: 'ell', c: [r, h / 2], rx: r / 2, ry: ry * r / 2, part: 'lower', tag: 'mid2' }, { k: 'ell', c: [r, h / 2], rx: r / 2, ry: ry * r / 2, part: 'upper', dash: true },
        { k: 'seg', a: [0, h / 2 - ry * r / 2], b: [r, h / 2 - ry * r / 2] }, { k: 'seg', a: [0, h / 2 + ry * r / 2], b: [r, h / 2 + ry * r / 2], dash: true },
        { k: 'seg', a: [0, -0.12 * h], b: [0, 1.28 * h], dash: true, tag: 'axisA' }, { k: 'seg', a: [r, -0.12 * h], b: [r, 1.28 * h], dash: true, tag: 'axisB' },
        { k: 'seg', a: [0, 1.2 * h], b: [r, 1.2 * h] }, { k: 'seg', a: [0, 1.17 * h], b: [0, 1.23 * h] }, { k: 'seg', a: [r, 1.17 * h], b: [r, 1.23 * h] }, { k: 'txt', p: [r / 2, 1.2 * h], s: `${r}cm`, dy: -12 },
        { k: 'seg', a: [2.45 * r, 0], b: [2.45 * r, h] }, { k: 'seg', a: [2.37 * r, 0], b: [2.53 * r, 0] }, { k: 'seg', a: [2.37 * r, h], b: [2.53 * r, h] }, { k: 'txt', p: [2.45 * r, h / 2], s: `${h}cm`, dx: 24 }
    ];
    const fm = (a, b) => `${a}π＋${b}cm`, f1 = (c, b) => (b ? `${c}π＋${b} cm` : `${c}π cm`);
    const ans = { v: tot, html: f1(r, 2 * r) };
    const cands = [[r, 0], [r, r], [r, 3 * r], [r, 4 * r], [2 * r, 0], [2 * r, r], [2 * r, 2 * r], [2 * r, 4 * r], [2 * r, 3 * r], [3 * r, 0], [3 * r, 2 * r], [3 * r, 3 * r], [4 * r, 2 * r], [r / 2, r], [r / 2, 2 * r]].filter(([c]) => Number.isInteger(c)).map(([c, b]) => ({ v: Math.PI * c + b, html: f1(c, b) }));
    const ch = soChoices(ans, cands, false);
    return {
        unit: SO2_UNIT, title: 'その他（立体）',
        text: `底面の円の半径が ${r}cm、高さが ${h}cm の円すいを、図のように互いに逆さまに並べて、その高さの中央部分に伸び縮みしないひもをゆるみなく、円すいの底面に平行になるように一周巻き付けた。このとき、使用したひもの長さとして、最も妥当なのはどれか。ただし、円周率をπとする。`,
        prompt: '正しいものはどれか。',
        figure: { type: 'geom', items, pad: 34 },
        correctAnswer: tot, fraction: true, customChoices: ch,
        steps: [
            `高さの中央で切った断面は円で、円すいの相似（上の小さい円すいと元の円すいの相似比 1 : 2）から、半径は底面の半径の半分、${r} ÷ 2 ＝ ${soFr(r, 2)}cm`,
            `2 つの円すいは互いに逆さまで母線どうしが接しているので、2 本の軸の間隔は底面の半径 ${r}cm に等しい。2 つの断面の円（半径 ${soFr(r, 2)}cm）の中心間の距離は ${r}cm で、2 つの円はちょうど接している`,
            `ひもは、接している 2 つの同じ大きさの円を外側からぴったり囲む。ひもの長さ ＝ 円周部分（2 つの円の半円どうしを合わせて、円 1 つ分）＋ 平行な直線部分 2 本`,
            `円周部分 ＝ 2π × ${soFr(r, 2)} ＝ ${r}π cm`,
            `直線部分は、2 つの円の中心間の距離と同じ ${r}cm が 2 本で ${2 * r}cm`,
            `ひもの長さ ＝ ${r}π ＋ ${2 * r} cm`
        ]
    };
}
