/**
 * u28_area_other.js  —  ㉘ 面積（その他）（図形分野 第5単元）
 *   Lv.1 面積の加減           … 方眼上の2つの三角形を合わせた斜線部分の面積（2006 刑務官）
 *   Lv.2 面積比A              … 長方形を等分する縦線と対角線でできる三角形・台形の面積比（2015 東京都Ⅲ類）
 *   Lv.3 四角形の辺の長さ     … 縦が横より長い長方形の各辺を伸ばし（縮め）たときの面積の増減から、もとの面積（2015 大阪府公立義務教育諸学校事務）
 *   Lv.4 面積比B              … 正方形の土地 ＝ 正方形A＋正方形B＋L字形C の面積比（2015 刑務官）
 *   Lv.5 面積比C              … 正六角形の周上を動く3点 X・Y・Z がつくる △XYZ と △GHI の重なりの面積（2013 海上保安学校ほか）
 * 図は座標から作り、tests/run.js（checkU28）が座標から面積・比を実測して答えを照合する。
 * 共通部品は u24〜u26（tpFmt, frN, frTxt, TP2_LAB, tpMir, arPick, arPickInt, arPickRatio）。
 */
UnitRegistry.register({
    id: 'u28', name: '㉘ 面積（その他）', chap: 3, section: '図形分野',
    generate(level) {
        const fns = [aoAddSub, aoRatioA, aoRectSides, aoRatioB, aoRatioC];
        const lv = Number.isInteger(parseInt(level)) && parseInt(level) >= 1 && parseInt(level) <= fns.length ? parseInt(level) : getRandomInt(1, fns.length);
        return fns[lv - 1]();
    }
});

const AO_UNIT = '㉘ 面積（その他）';
const aoP = p => `(${p[0]}, ${p[1]})`;
const aoCross3 = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
const aoArea = pts => Math.abs(pts.reduce((s, a, i) => { const b = pts[(i + 1) % pts.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
const aoCCW = t => aoCross3(t[0], t[1], t[2]) > 0 ? t : [t[0], t[2], t[1]];
const aoSame = (a, b) => Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9;
const aoLat = p => Math.abs(p[0] - Math.round(p[0])) < 1e-9 && Math.abs(p[1] - Math.round(p[1])) < 1e-9;
const aoFrTxt = p => p[1] === 1 ? String(p[0]) : `{{${p[0]}/${p[1]}}}`;
// 凸多角形（反時計回り）S を、凸多角形 C で切り取った共通部分
function aoClip(S, C) {
    let out = S.slice();
    for (let i = 0; i < C.length && out.length; i++) {
        const a = C[i], b = C[(i + 1) % C.length], inside = p => aoCross3(a, b, p) >= -1e-9, inp = out; out = [];
        inp.forEach((p, j) => {
            const q = inp[(j + 1) % inp.length], ip = inside(p), iq = inside(q);
            const inter = () => { const d1 = [b[0] - a[0], b[1] - a[1]], d2 = [q[0] - p[0], q[1] - p[1]], den = d2[0] * d1[1] - d2[1] * d1[0], t = ((a[0] - p[0]) * d1[1] - (a[1] - p[1]) * d1[0]) / den; return [p[0] + d2[0] * t, p[1] + d2[1] * t]; };
            if (ip) { out.push(p); if (!iq) out.push(inter()); } else if (iq) out.push(inter());
        });
    }
    const dd = []; out.forEach(p => { if (!dd.length || !aoSame(dd[dd.length - 1], p)) dd.push(p); });
    if (dd.length > 1 && aoSame(dd[0], dd[dd.length - 1])) dd.pop();
    return dd.filter((p, i) => Math.abs(aoCross3(dd[(i + dd.length - 1) % dd.length], p, dd[(i + 1) % dd.length])) > 1e-9);
}
const aoMinAng = t => Math.min(Geom.angle(t[0], t[1], t[2]), Geom.angle(t[1], t[0], t[2]), Geom.angle(t[2], t[0], t[1]));

// ---- 方眼の三角形の面積の求め方（解説）：横（縦）の辺があれば 底辺×高さ÷2、なければ 囲む長方形 − まわりの余り ----
function aoTriExpl(t) {
    const V = aoCCW(t), area = aoArea(V);
    for (let i = 0; i < 3; i++) {
        const p = V[i], q = V[(i + 1) % 3], r = V[(i + 2) % 3];
        if (p[1] === q[1]) { const b = Math.abs(p[0] - q[0]), h = Math.abs(r[1] - p[1]); return { area, text: `横の辺 ${aoP(p)}－${aoP(q)} を底辺（${b}）とすると、高さは ${h}。${b} × ${h} ÷ 2 ＝ ${tpFmt(area)}` }; }
        if (p[0] === q[0]) { const b = Math.abs(p[1] - q[1]), h = Math.abs(r[0] - p[0]); return { area, text: `縦の辺 ${aoP(p)}－${aoP(q)} を底辺（${b}）とすると、高さは ${h}。${b} × ${h} ÷ 2 ＝ ${tpFmt(area)}` }; }
    }
    const xs = V.map(p => p[0]), ys = V.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), W = x1 - x0, H = y1 - y0, PER = 2 * (W + H);
    const pos = p => p[1] === y0 ? p[0] - x0 : p[0] === x1 ? W + p[1] - y0 : p[1] === y1 ? W + H + x1 - p[0] : p[0] === x0 ? 2 * W + H + y1 - p[1] : -1;
    if (V.some(p => pos(p) < 0)) return null;
    const cor = [[x0, y0, 0], [x1, y0, W], [x1, y1, W + H], [x0, y1, 2 * W + H]], pieces = [];
    let sum = 0;
    for (let i = 0; i < 3; i++) {
        const p = V[i], q = V[(i + 1) % 3]; let s = pos(p), e = pos(q); if (e <= s) e += PER;
        const cs = cor.filter(c => { let cp = c[2]; if (cp <= s) cp += PER; return cp > s && cp < e; }).sort((a, b) => ((a[2] <= s ? a[2] + PER : a[2]) - (b[2] <= s ? b[2] + PER : b[2])));
        if (cs.length > 2) return null;
        const poly = [p, ...cs.map(c => [c[0], c[1]]), q], pa = aoArea(poly); sum += pa;
        if (pa < 1e-9) continue;
        const d = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
        if (cs.length === 1) pieces.push({ pa, txt: `${d(p, cs[0])} × ${d(q, cs[0])} ÷ 2 ＝ ${tpFmt(pa)}` });
        else pieces.push({ pa, txt: `(${d(p, cs[0])} ＋ ${d(q, cs[1])}) × ${d(cs[0], cs[1])} ÷ 2 ＝ ${tpFmt(pa)}` });
    }
    if (Math.abs(W * H - sum - area) > 1e-9) return null;
    return { area, text: `この三角形を囲む長方形（横 ${W}・縦 ${H}）の面積は ${W * H}。余る部分は ${pieces.map(x => x.txt).join('、')} なので、${W * H} − ${tpFmt(sum)} ＝ ${tpFmt(area)}` };
}

// ---- Lv.1 面積の加減（方眼の上の2つの三角形） ----
function aoAddSub() {
    for (let t = 0; t < 60000; t++) {
        const rp = () => [getRandomInt(0, 7), getRandomInt(0, 7)];
        const T1 = aoCCW([rp(), rp(), rp()]), T2 = aoCCW([rp(), rp(), rp()]), a1 = aoArea(T1), a2 = aoArea(T2);
        if (a1 < 4 || a2 < 4 || a1 > 22 || a2 > 22 || aoMinAng(T1) < 22 || aoMinAng(T2) < 22) continue;
        const all = [...T1, ...T2], xs = all.map(p => p[0]), ys = all.map(p => p[1]);
        if (Math.max(...xs) - Math.min(...xs) < 5 || Math.max(...ys) - Math.min(...ys) < 5) continue;
        const ov = aoClip(T1, T2), ova = ov.length >= 3 ? aoArea(ov) : 0, share = T1.some(p => T2.some(q => aoSame(p, q)));
        let kind;
        if (ova < 1e-9) { if (!share) continue; kind = 'sum'; }
        else { if (ov.length !== 3 || !ov.every(aoLat) || ova < 1.5 || ova > Math.min(a1, a2) - 1.5) continue; kind = 'overlap'; }
        if (kind === 'sum' && getRand() < 0.35) continue;                 // 重なりのある問題を多めに
        const tot = a1 + a2 - ova; if (!Number.isInteger(tot) || tot < 8 || tot > 32) continue;
        const e1 = aoTriExpl(T1), e2 = aoTriExpl(T2), e3 = kind === 'overlap' ? aoTriExpl(ov.map(p => p.map(Math.round))) : null;
        if (!e1 || !e2 || (kind === 'overlap' && !e3)) continue;
        const ans = tot, st = getRandomChoice([1, 1, 1, 2]), ch = arPickInt(ans, [], 0, 80, st, v => `${v}cm²`); if (!ch) continue;
        const items = [];
        for (let i = 0; i <= 7; i++) { items.push({ k: 'seg', a: [i, 0], b: [i, 7], thin: true, tag: 'grid' }, { k: 'seg', a: [0, i], b: [7, i], thin: true, tag: 'grid' }); }
        items.push({ k: 'poly', pts: [[0, 0], [7, 0], [7, 7], [0, 7]], closed: true, tag: 'frame' });
        items.push({ k: 'poly', pts: T1, closed: true, shade: true, tag: 't1' }, { k: 'poly', pts: T2, closed: true, shade: true, tag: 't2' });
        [...T1, ...T2].forEach(p => items.push({ k: 'dot', p, tag: 'v' }));
        const rn = ov.map(p => p.map(Math.round));
        const steps = kind === 'sum' ? [
            '左下の角を原点として、右へ x 目盛り・上へ y 目盛りの点を (x, y) と表す。斜線部分は、重なりのない2つの三角形を合わせた図形なので、それぞれの面積を求めて足す',
            `三角形 ${T1.map(aoP).join('・')}：${e1.text}`,
            `三角形 ${T2.map(aoP).join('・')}：${e2.text}`,
            `斜線部分の面積 ＝ ${tpFmt(a1)} ＋ ${tpFmt(a2)} ＝ ${tot}cm²（1目盛り＝1cm なので 1目盛り四方＝1cm²）`
        ] : [
            '左下の角を原点として、右へ x 目盛り・上へ y 目盛りの点を (x, y) と表す。斜線部分は2つの三角形が重なった図形。面積を足すと重なり部分を2回数えるので、足してから重なり部分を1回引く',
            `三角形 ${T1.map(aoP).join('・')}：${e1.text}`,
            `三角形 ${T2.map(aoP).join('・')}：${e2.text}`,
            `重なり部分は三角形 ${rn.map(aoP).join('・')}：${e3.text}`,
            `斜線部分の面積 ＝ ${tpFmt(a1)} ＋ ${tpFmt(a2)} − ${tpFmt(ova)} ＝ ${tot}cm²`
        ];
        return {
            unit: AO_UNIT, title: '面積の加減',
            text: '図のような方眼があり、1目盛りは 1cm である。斜線部分の面積として、最も妥当なのはどれか。',
            figure: { type: 'geom', items, pad: 30 },
            prompt: '斜線部分の面積は何 cm² ですか。',
            correctAnswer: ans, unitSuffix: 'cm²', tight: true, customChoices: ch, steps
        };
    }
    throw new Error('u28 Lv.1 の生成に失敗');
}

// ---- Lv.2 面積比A（長方形を n 等分する縦線と対角線 BD） ----
function aoRatioA() {
    for (let t = 0; t < 8000; t++) {
        const n = getRandomInt(5, 9), h = getRandomChoice([3, 4, 5]), kind = getRandomChoice(['strips', 'strips', 'strips', 'triTrap', 'triTrap', 'trapTrap', 'triAbove']);
        let j, k, x, y, aName, iName;
        if (kind === 'strips') { j = getRandomInt(1, n - 3); k = getRandomInt(j + 1, n - 1); x = 2 * j + 1; y = 2 * k + 1; }
        else if (kind === 'triTrap') { j = getRandomInt(2, n - 2); k = getRandomInt(j + 1, n - 1); x = j * j; y = k * k - j * j; }
        else if (kind === 'trapTrap') { j = getRandomInt(1, n - 3); k = getRandomInt(j + 1, n - 1); x = k * k - j * j; y = n * n - k * k; }
        else { j = getRandomInt(2, n - 2); k = getRandomInt(2, n - 1); x = j * j; y = 2 * n * k - k * k; }
        const ans = frN(x, y); if (ans[0] === ans[1] || ans[0] > 150 || ans[1] > 150) continue;
        const mir = getRand() < 0.5, M = p => mir ? [n - p[0], p[1]] : p, ym = c => h * c / n;       // 対角線の高さ
        const Pt = (a, b) => M([a, b]);
        const reg = {
            strips: { a: [[j, 0], [j + 1, 0], [j + 1, ym(j + 1)], [j, ym(j)]], b: [[k, 0], [k + 1, 0], [k + 1, ym(k + 1)], [k, ym(k)]] },
            triTrap: { a: [[0, 0], [j, 0], [j, ym(j)]], b: [[j, 0], [k, 0], [k, ym(k)], [j, ym(j)]] },
            trapTrap: { a: [[j, 0], [k, 0], [k, ym(k)], [j, ym(j)]], b: [[k, 0], [n, 0], [n, h], [k, ym(k)]] },
            triAbove: { a: [[0, 0], [j, 0], [j, ym(j)]], b: [[0, 0], [k, ym(k)], [k, h], [0, h]] }
        }[kind];
        const A = Pt(0, h), B = Pt(0, 0), C = Pt(n, 0), D = Pt(n, h), ctr = M([n / 2, h / 2]);
        const items = [{ k: 'poly', pts: [A, B, C, D], closed: true, tag: 'rect' }];
        for (let i = 1; i < n; i++) items.push({ k: 'seg', a: Pt(i, 0), b: Pt(i, h), tag: 'strip' });
        items.push({ k: 'seg', a: B, b: D, tag: 'diag' });
        const ra = reg.a.map(p => M(p)), rb = reg.b.map(p => M(p));
        items.push({ k: 'poly', pts: ra, closed: true, shade: true, tag: 'ア' }, { k: 'poly', pts: rb, closed: true, shade: kind === 'strips', tag: 'イ' });
        const cen = pts => [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
        const ca = cen(ra), cb = cen(rb), tri = kind === 'triTrap' || kind === 'triAbove';
        items.push({ k: 'txt', p: ca, s: 'ア', dx: !tri ? 0 : (mir ? 7 : -7), dy: 6, tag: 'ア' }, { k: 'txt', p: cb, s: 'イ', dx: 0, dy: 0, tag: 'イ' });
        [['A', A], ['B', B], ['C', C], ['D', D]].forEach(([s, p]) => items.push({ k: 'lab', p, s, from: ctr }));
        const unit = `底辺 1 の三角形`;
        const nm1 = tri ? 'ア（三角形）' : 'ア（台形）';
        const stepsHead = [
            `対角線 BD で、長方形は直角三角形 ABD と BCD に分かれる。BC を ${n} 等分した縦線と BD でできる三角形は、どれも △BCD と相似（直角三角形で、B の角を共有）`,
            `横が 1 目盛りぶんの小さな三角形（底辺 1）の面積を 1 とおく。底辺が t 目盛りの三角形は、相似比 1：t なので面積比は 1：t²、つまり面積は t² と表せる。（△BCD は底辺 ${n} なので ${n * n}）`
        ];
        let steps, shapeA, shapeI;
        if (kind === 'strips') {
            shapeA = '台形ア'; shapeI = '台形イ';
            steps = [...stepsHead, `ア ＝ 底辺 ${j + 1} の三角形 − 底辺 ${j} の三角形 ＝ ${j + 1}² − ${j}² ＝ ${(j + 1) ** 2} − ${j * j} ＝ ${x}`, `イ ＝ 底辺 ${k + 1} の三角形 − 底辺 ${k} の三角形 ＝ ${k + 1}² − ${k}² ＝ ${(k + 1) ** 2} − ${k * k} ＝ ${y}`, `ア：イ ＝ ${x}：${y}${ans[0] === x ? '' : ` ＝ ${ans[0]}：${ans[1]}`}`];
        } else if (kind === 'triTrap') {
            shapeA = '三角形ア'; shapeI = '台形イ';
            steps = [...stepsHead, `ア ＝ 底辺 ${j} の三角形 ＝ ${j}² ＝ ${j * j}`, `イ ＝ 底辺 ${k} の三角形 − ア ＝ ${k}² − ${j}² ＝ ${k * k} − ${j * j} ＝ ${y}`, `ア：イ ＝ ${x}：${y} ＝ ${ans[0]}：${ans[1]}`];
        } else if (kind === 'trapTrap') {
            shapeA = '台形ア'; shapeI = '台形イ';
            steps = [...stepsHead, `ア ＝ 底辺 ${k} の三角形 − 底辺 ${j} の三角形 ＝ ${k * k} − ${j * j} ＝ ${x}`, `イ ＝ △BCD − 底辺 ${k} の三角形 ＝ ${n * n} − ${k * k} ＝ ${y}`, `ア：イ ＝ ${x}：${y} ＝ ${ans[0]}：${ans[1]}`];
        } else {
            shapeA = '三角形ア'; shapeI = '台形イ';
            steps = [...stepsHead, `ア ＝ 底辺 ${j} の三角形 ＝ ${j}² ＝ ${x}`, `長方形 ABCD は △BCD の2倍で ${2 * n * n}。左から ${k} 目盛りぶんの長方形は全体の ${k}/${n} なので ${2 * n * n} × ${k}/${n} ＝ ${2 * n * k}`, `イ ＝ 左から ${k} 目盛りぶんの長方形 − 底辺 ${k} の三角形 ＝ ${2 * n * k} − ${k * k} ＝ ${y}`, `ア：イ ＝ ${x}：${y} ＝ ${ans[0]}：${ans[1]}`];
        }
        const wr = [[j, k - j], [j * j, k * k], [j, k], [y, x], [x, y + x], [x, 2 * y], [2 * x, y]];
        const ch = arPickRatio(ans, wr); if (!ch) continue;
        return {
            unit: AO_UNIT, title: '面積比A',
            text: `図のように、長方形 ABCD を辺 AB に平行な線分で ${n} 等分し、さらに対角線 BD を引いた。斜線をつけた ${shapeA} の面積と、${shapeI} の面積の比を最も簡単な整数の比で表したものとして、最も妥当なのはどれか。`,
            figure: { type: 'geom', items, pad: 34 },
            prompt: 'ア：イ として正しいのはどれですか。',
            correctAnswer: ans[0] / ans[1], fraction: true, tight: true, customChoices: ch, steps
        };
    }
    throw new Error('u28 Lv.2 の生成に失敗');
}

// ---- Lv.3 四角形の辺の長さ（縦＝横＋d の長方形の各辺を e だけ増減） ----
function aoRectSides() {
    for (let t = 0; t < 5000; t++) {
        const kind = getRandomChoice(['plus', 'plus', 'minus', 'times']);
        let w, l, e, d, kk, delta, text, steps;
        e = getRandomChoice([2, 3, 3, 4, 5]);
        if (kind === 'plus') {
            d = getRandomInt(2, 12); w = getRandomInt(4, 24); l = w + d; delta = e * (w + l) + e * e;
            text = `縦の長さが横の長さより ${d}cm 長い長方形がある。縦と横をそれぞれ ${e}cm ずつ長くしたところ、面積が ${delta}cm² 増えた。もとの長方形の面積はいくらか。`;
            steps = [
                `長くした後の長方形は、もとの長方形に「横に沿った帯（${e} × 縦）」「縦に沿った帯（${e} × 横）」「角の正方形（${e} × ${e}）」を加えたもの。増えた面積 ＝ ${e} × 縦 ＋ ${e} × 横 ＋ ${e}×${e}`,
                `角の正方形は ${e * e}cm² なので、帯の部分は ${delta} − ${e * e} ＝ ${delta - e * e}cm²。${e} × (縦 ＋ 横) ＝ ${delta - e * e} より、縦 ＋ 横 ＝ ${delta - e * e} ÷ ${e} ＝ ${w + l}cm`,
                `縦は横より ${d}cm 長いので、横 ＝ (${w + l} − ${d}) ÷ 2 ＝ ${w}cm、縦 ＝ ${w}＋${d} ＝ ${l}cm`,
                `もとの面積 ＝ ${w} × ${l} ＝ ${w * l}cm²`
            ];
        } else if (kind === 'minus') {
            d = getRandomInt(2, 12); w = getRandomInt(e + 2, 24); l = w + d; delta = e * (w + l) - e * e;
            text = `縦の長さが横の長さより ${d}cm 長い長方形がある。縦と横をそれぞれ ${e}cm ずつ短くしたところ、面積が ${delta}cm² 減った。もとの長方形の面積はいくらか。`;
            steps = [
                `もとの長方形から、短くした後の長方形を除くと、「横に沿った帯（${e} × 縦）」と「縦に沿った帯（${e} × 横）」がL字形に残る。このL字形は、2つの帯を足して、重なる角の正方形（${e}×${e}＝${e * e}）を1回引いたもの。減った面積 ＝ ${e} × 縦 ＋ ${e} × 横 − ${e * e}`,
                `帯の合計は ${delta} ＋ ${e * e} ＝ ${delta + e * e}cm²。${e} × (縦 ＋ 横) ＝ ${delta + e * e} より、縦 ＋ 横 ＝ ${delta + e * e} ÷ ${e} ＝ ${w + l}cm`,
                `縦は横より ${d}cm 長いので、横 ＝ (${w + l} − ${d}) ÷ 2 ＝ ${w}cm、縦 ＝ ${w}＋${d} ＝ ${l}cm`,
                `もとの面積 ＝ ${w} × ${l} ＝ ${w * l}cm²`
            ];
        } else {
            kk = getRandomChoice([2, 3]); w = getRandomInt(3, 14); l = kk * w; delta = e * (w + l) + e * e;
            text = `縦の長さが横の長さの ${kk} 倍である長方形がある。縦と横をそれぞれ ${e}cm ずつ長くしたところ、面積が ${delta}cm² 増えた。もとの長方形の面積はいくらか。`;
            steps = [
                `増えた面積 ＝ 「横に沿った帯（${e} × 縦）」＋「縦に沿った帯（${e} × 横）」＋「角の正方形（${e}×${e}＝${e * e}）」`,
                `帯の部分は ${delta} − ${e * e} ＝ ${delta - e * e}cm²。${e} × (縦 ＋ 横) ＝ ${delta - e * e} より、縦 ＋ 横 ＝ ${delta - e * e} ÷ ${e} ＝ ${w + l}cm`,
                `縦は横の ${kk} 倍なので、縦 ＋ 横 ＝ 横の ${kk + 1} 倍。横 ＝ ${w + l} ÷ ${kk + 1} ＝ ${w}cm、縦 ＝ ${w} × ${kk} ＝ ${l}cm`,
                `もとの面積 ＝ ${w} × ${l} ＝ ${w * l}cm²`
            ];
        }
        const ans = w * l; if (ans < 40 || ans > 700) continue;
        const sp = ans >= 150 ? getRandomChoice([10, 20]) : getRandomChoice([5, 10]);
        const ch = arPickInt(ans, [], 0, 1200, sp, v => `${v}cm²`); if (!ch) continue;
        return {
            unit: AO_UNIT, title: '四角形の辺の長さ', text, prompt: 'もとの長方形の面積は何 cm² ですか。',
            correctAnswer: ans, unitSuffix: 'cm²', tight: true, customChoices: ch, steps
        };
    }
    throw new Error('u28 Lv.3 の生成に失敗');
}

// ---- 分数の5択（「◯倍」）。(n+1)/n 型の答えなら同じ型を並べる ----
function aoPickFrac(ans, wr, fmt) {
    const key = p => p[0] / p[1], d = ans[0] - ans[1];
    let cand = [];
    if (Math.abs(d) === 1) { for (let n = 1; n <= 14; n++) cand.push(d === 1 ? [n + 1, n] : [n, n + 1]); }
    else {
        cand = shuffleArray(wr.map(p => frN(p[0], p[1])));
        for (let g = 0; g < 60; g++) { const q = getRandomInt(2, 9); cand.push(frN(getRandomInt(1, 3 * q), q)); }
    }
    cand = cand.filter(p => p[0] > 0 && p[1] > 0 && !(p[0] === ans[0] && p[1] === ans[1]) && key(p) > 0.15 && key(p) < 9);
    if (Math.abs(d) === 1) cand.sort((a, b) => Math.abs(key(a) - key(ans)) - Math.abs(key(b) - key(ans)));
    const arr = arPick({ key: key(ans), p: ans }, cand.map(p => ({ key: key(p), p }))); if (!arr) return null;
    return arr.map((o, i) => ({ value: o.key, label: TP2_LAB[i], htmlText: `${TP2_LAB[i]} ${fmt(o.p)}`, isCorrect: o.p[0] === ans[0] && o.p[1] === ans[1] }));
}

// ---- Lv.4 面積比B（正方形の土地 ＝ A ＋ B ＋ L字形の C。C ＝ 2ab） ----
function aoRatioB() {
    for (let t = 0; t < 5000; t++) {
        const kind = getRandomChoice(['CB', 'CB', 'CA', 'side']);
        let a, b, K, ans, text, prompt, steps, ch, extra = {}, showA = true;
        const common = [
            'A の1辺を a、B の1辺を b とすると、土地全体は1辺 a＋b の正方形。C ＝ 全体 − A − B ＝ (a＋b)² − a² − b² ＝ 2ab（a × b の長方形2つ分）'
        ];
        if (kind === 'CB' || kind === 'side') {
            K = getRandomChoice([3, 3, 5, 6, 7]); a = getRandomChoice([2, 4, 6, 8, 10]); b = K * a / 2;
            if (b / a > 3.6) continue;
        } else {
            do { a = getRandomInt(2, 9); b = getRandomInt(2, 9); } while (a === b || tpGcd(a, b) !== 1 || Math.max(a, b) / Math.min(a, b) > 3.6);
            showA = false;
        }
        const Sd = a + b, Ca = 2 * a * b;
        if (kind === 'CB') {
            ans = frN(4, K);
            text = `図のように、正方形の土地が、2つの正方形の土地 A、B と L 字形の土地 C に分けられている。C の面積は A の面積の ${K} 倍で、A の1辺の長さは ${a}m である。C の面積は B の面積の何倍か。`;
            prompt = 'C の面積は B の面積の何倍ですか。';
            steps = [...common, `C の面積が A の ${K} 倍なので、2ab ＝ ${K} × a²。両辺を a で割って、2b ＝ ${K}a、b ＝ ${K}a ÷ 2。a ＝ ${a}m を入れると b ＝ ${b}m`, `A ＝ ${a * a}m²、B ＝ ${b * b}m²、C ＝ ${Ca}m²（＝ ${K} × ${a * a}）`, `C ÷ B ＝ ${Ca} ÷ ${b * b} ＝ ${aoFrTxt(ans)} 倍（A の辺 ${a}m の値は、比を出すだけなら不要）`];
        } else if (kind === 'CA') {
            const cb = frN(2 * a, b); ans = frN(2 * b, a);
            text = `図のように、正方形の土地が、2つの正方形の土地 A、B と L 字形の土地 C に分けられている。C の面積は B の面積の ${aoFrTxt(cb)} 倍である。C の面積は A の面積の何倍か。`;
            prompt = 'C の面積は A の面積の何倍ですか。';
            steps = [...common, `C ÷ B ＝ 2ab ÷ b² ＝ 2a ÷ b ＝ ${aoFrTxt(cb)} より、a ： b ＝ ${cb[0]} ： ${2 * cb[1]}（2a ÷ b ＝ ${cb[0]} ÷ ${cb[1]} から a ÷ b ＝ ${cb[0]} ÷ ${2 * cb[1]}）`, `C ÷ A ＝ 2ab ÷ a² ＝ 2b ÷ a ＝ 2 × ${2 * cb[1]} ÷ ${cb[0]} ＝ ${aoFrTxt(ans)} 倍`];
        } else {
            ans = b;
            text = `図のように、正方形の土地が、2つの正方形の土地 A、B と L 字形の土地 C に分けられている。C の面積は A の面積の ${K} 倍で、A の1辺の長さは ${a}m である。B の1辺の長さは何 m か。`;
            prompt = 'B の1辺の長さは何 m ですか。';
            steps = [...common, `C の面積が A の ${K} 倍なので、2ab ＝ ${K} × a²。両辺を a で割って、2b ＝ ${K}a`, `b ＝ ${K} × ${a} ÷ 2 ＝ ${b}m`];
        }
        if (kind === 'side') {
            ch = arPickInt(b, [K * a, a * K - a, a * K / 2 + a, b + a, 2 * b], 0, 120, b >= 20 ? 2 : 1, v => `${v}m`); if (!ch) continue;
            extra = { unitSuffix: 'm' };
        } else {
            ch = aoPickFrac(ans, kind === 'CB' ? [[K, 4], [2, K], [4, K + 1], [K, 2], [3, K], [K + 1, 4]] : [[a, 2 * b], [2 * a, b], [b, a], [a, b], [b + 1, a]], p => `${aoFrTxt(p)}倍`); if (!ch) continue;
            extra = { fraction: true };
        }
        const items = [], big = a > b ? a : b;
        const Ap = [[0, 0], [a, 0], [a, a], [0, a]], Bp = [[a, 0], [Sd, 0], [Sd, b], [a, b]], Cp = [[0, a], [a, a], [a, b], [Sd, b], [Sd, Sd], [0, Sd]];
        void big;
        items.push({ k: 'poly', pts: Cp, closed: true, shade: true, tag: 'C' }, { k: 'poly', pts: Ap, closed: true, tag: 'A' }, { k: 'poly', pts: Bp, closed: true, tag: 'B' });
        items.push({ k: 'txt', p: [a / 2, a / 2], s: 'A', tag: 'tA' }, { k: 'txt', p: [a + b / 2, b / 2], s: 'B', tag: 'tB' });
        const cx = a < b ? [Sd / 2, (Sd + b) / 2] : [Sd / 2, (Sd + a) / 2];
        items.push({ k: 'txt', p: cx, s: 'C', tag: 'tC', dx: 0, dy: 0 });
        if (showA) items.push({ k: 'txt', p: [a / 2, 0], s: `${a}m`, dx: 0, dy: 15, tag: 'lenA' });
        return {
            unit: AO_UNIT, title: '面積比B', text, prompt,
            figure: { type: 'geom', items, pad: 34 },
            correctAnswer: ans && ans.length === 2 ? ans[0] / ans[1] : ans, tight: true, customChoices: ch, steps, ...extra
        };
    }
    throw new Error('u28 Lv.4 の生成に失敗');
}

// ---- Lv.5 面積比C（正六角形の周上を動く3点 X・Y・Z） ----
const AO_SIDES = ['AB', 'BC', 'CD', 'DE', 'EF', 'FA'];
function aoHexPts(s) {
    const r3 = Math.sqrt(3), V = []; let p = [-s / 2, s / 2 * r3];
    for (let k = 0; k < 6; k++) { V.push(p); p = [p[0] + s * Math.cos(-k * Math.PI / 3), p[1] + s * Math.sin(-k * Math.PI / 3)]; }
    return V;
}
// 周上 A から時計回りに d の位置
function aoHexAt(V, s, d) { d = ((d % (6 * s)) + 6 * s) % (6 * s); const k = Math.floor(d / s + 1e-12), f = d - k * s, a = V[k % 6], b = V[(k + 1) % 6]; return [a[0] + (b[0] - a[0]) * f / s, a[1] + (b[1] - a[1]) * f / s]; }
function aoHexOverlap(V, s, d) {
    const G = [0, 1, 2].map(i => Geom.lerp(V[(2 * i + 1) % 6], V[(2 * i + 2) % 6], 0.5)), X = [0, 2, 4].map(i => aoHexAt(V, s, s * i + d));
    return aoArea(aoClip(aoCCW(X), aoCCW(G)));
}
function aoRatioC() {
    for (let t = 0; t < 5000; t++) {
        const s = getRandomChoice([2, 4, 6, 8]), v = getRandomChoice([1, 1, 2, 3]), kind = getRandomChoice(['ratio', 'ratio', 'area', 'hex']);
        const okT = []; for (let tt = 1; tt <= 24; tt++) { const k = 2 * v * tt / s; if (Number.isInteger(k) && k % 2 === 1) okT.push({ t: tt, k }); }
        if (okT.length < 2) continue;
        const cls = o => o.k % 4 === 1 ? 'star' : 'same';          // star＝△GHI と △XYZ が六芒星、same＝△XYZ が △GHI に一致
        const V = aoHexPts(s), hexA = 3 * Math.sqrt(3) / 2 * s * s, u24 = Math.sqrt(3) * s * s / 16;
        const nTri = c => c === 'star' ? 6 : 9;
        let o1, o2, ans, ch, text, prompt, tail, extra = {};
        const sideOf = o => AO_SIDES[((o.k - 1) / 2) % 6];
        if (kind === 'ratio') {
            const A = shuffleArray(okT.filter(o => cls(o) === 'star')), B = shuffleArray(okT.filter(o => cls(o) === 'same')); if (!A.length || !B.length) continue;
            [o1, o2] = getRand() < 0.5 ? [A[0], B[0]] : [B[0], A[0]];
            ans = frN(nTri(cls(o1)), nTri(cls(o2)));
            const wr = [[4, 5], [5, 6], [3, 4], [3, 5], [5, 9], [1, 2], [2, 5], [4, 9], [5, 8], [6, 7]];
            ch = arPickRatio(ans, wr); if (!ch) continue;
            text = `図のように、1辺の長さが ${s}cm の正六角形 ABCDEF があり、辺 BC、DE、FA の中点をそれぞれ G、H、I とする。点 X、Y、Z は、それぞれ頂点 A、C、E を同時に出発し、この正六角形の周上を時計回りに毎秒 ${v}cm の速さで動く。△GHI と △XYZ の重なっている部分の面積について、出発してから ${o1.t} 秒後と ${o2.t} 秒後の面積の比（${o1.t} 秒後：${o2.t} 秒後）を最も簡単な整数の比で表したものとして、最も妥当なのはどれか。`;
            prompt = `重なり部分の面積の比（${o1.t}秒後：${o2.t}秒後）はどれですか。`;
            extra = { fraction: true }; ans = ans[0] / ans[1];
            tail = [`${o1.t} 秒後の重なり：${o2.t} 秒後の重なり ＝ ${nTri(cls(o1))} ： ${nTri(cls(o2))} ＝ ${frN(nTri(cls(o1)), nTri(cls(o2))).join(' ： ')}`];
        } else {
            const pool = shuffleArray(okT); o1 = pool[0];
            const c = cls(o1), n = nTri(c);
            if (kind === 'hex') {
                const r = frN(n, 24); ans = r[0] / r[1];
                ch = arPickRatio(r, [[1, 3], [3, 8], [1, 4], [1, 2], [2, 9], [3, 16], [5, 24], [1, 6], [3, 10]]); if (!ch) continue;
                text = `図のように、1辺の長さが ${s}cm の正六角形 ABCDEF があり、辺 BC、DE、FA の中点をそれぞれ G、H、I とする。点 X、Y、Z は、それぞれ頂点 A、C、E を同時に出発し、この正六角形の周上を時計回りに毎秒 ${v}cm の速さで動く。出発してから ${o1.t} 秒後の、△GHI と △XYZ の重なっている部分の面積と、正六角形 ABCDEF の面積の比（重なり：正六角形）を最も簡単な整数の比で表したものとして、最も妥当なのはどれか。`;
                prompt = '重なり部分：正六角形 ABCDEF の面積比はどれですか。';
                extra = { fraction: true };
                tail = [`重なり部分は小さな正三角形 ${n} 個分、正六角形は 24 個分なので、重なり：正六角形 ＝ ${n} ： 24 ＝ ${r[0]} ： ${r[1]}`];
            } else {
                const cf = frN(n * s * s, 16); ans = cf[0] / cf[1] * Math.sqrt(3);
                const f2 = c2 => { const m = c2[0] === 1 ? '' : c2[0]; return c2[1] === 1 ? `${m}√3` : `{{${m}√3/${c2[1]}}}`; };
                const wr = [frN(3 * s * s, 2), frN((nTri(c === 'star' ? 'same' : 'star')) * s * s, 16), frN(n * s * s, 8), frN(n * s * s, 32), frN(9 * s * s, 8), frN(n * s * s, 4), frN(s * s * 3, 4)];
                const seen = new Set([cf.join('/')]), cand = shuffleArray(wr).filter(p => p[0] > 0 && !seen.has(p.join('/')) && seen.add(p.join('/')));
                for (let g = 0; g < 60; g++) { const q = getRandomChoice([1, 2, 4, 8]), p = frN(Math.max(1, Math.round(cf[0] / cf[1] * q * getRandomChoice([0.5, 0.7, 0.8, 1.2, 1.3, 1.5, 2]))), q); if (!seen.has(p.join('/'))) { seen.add(p.join('/')); cand.push(p); } }
                const arr = arPick({ key: cf[0] / cf[1], p: cf }, cand.filter(p => p[0] > 0).map(p => ({ key: p[0] / p[1], p }))); if (!arr) continue;
                ch = arr.map((o, i) => ({ value: o.key * Math.sqrt(3), label: TP2_LAB[i], htmlText: `${TP2_LAB[i]} ${f2(o.p)}cm²`, isCorrect: o.p[0] === cf[0] && o.p[1] === cf[1] }));
                text = `図のように、1辺の長さが ${s}cm の正六角形 ABCDEF があり、辺 BC、DE、FA の中点をそれぞれ G、H、I とする。点 X、Y、Z は、それぞれ頂点 A、C、E を同時に出発し、この正六角形の周上を時計回りに毎秒 ${v}cm の速さで動く。出発してから ${o1.t} 秒後の、△GHI と △XYZ の重なっている部分の面積として、最も妥当なのはどれか。`;
                prompt = '重なり部分の面積は何 cm² ですか。';
                extra = { unitSuffix: 'cm²', fraction: true };
                tail = [`小さな正三角形（1辺 ${s / 2}cm）1個の面積は √3/4 × ${s / 2}² ＝ ${f2(frN(s * s, 16))}（cm²）`,
                    `重なり部分は ${n} 個分なので、${n} × ${f2(frN(s * s, 16))} ＝ ${f2(cf)}（cm²）`];
            }
        }
        // 解説（位置の特定 → 六角形を24個の正三角形に分ける → 重なり）
        const sideTxt = (o) => { const N = v * o.t, q = Math.floor(N / s), r = N - q * s, j = q % 6; return `${N} ÷ ${s} ＝ ${q} あまり ${tpFmt(r)} より、X は A から ${q} 辺ぶん進んだ辺 ${AO_SIDES[j]} の上で、その辺の端から ${tpFmt(r)}cm（＝ ${s}cm の半分）、つまり辺 ${AO_SIDES[j]} の中点にいる`; };
        const pos = (o) => {
            const j = ((o.k - 1) / 2) % 6, mids = [j, (j + 2) % 6, (j + 4) % 6].map(i => AO_SIDES[i]);
            return `${o.t} 秒後：${v} × ${o.t} ＝ ${v * o.t}cm 進む。${sideTxt(o)}。Y、Z は X より周上で ${2 * s}cm、${4 * s}cm 先（C、E は A から 2辺、4辺 先）に出発したので、それぞれ辺 ${mids[1]}、辺 ${mids[2]} の中点にいる`;
        };
        const kindTxt = (o) => cls(o) === 'star'
            ? `${o.t} 秒後：X、Y、Z は辺 ${[0, 2, 4].map(i => AO_SIDES[(((o.k - 1) / 2) + i) % 6]).join('、')} の中点。G、H、I は辺 BC、DE、FA の中点なので、△XYZ と △GHI は互いに逆向きの正三角形（六芒星）。重なりは中央の正六角形で、△GHI（9個分）から先端の小三角形3個を除いた 9 − 3 ＝ 6 個分`
            : `${o.t} 秒後：X、Y、Z は辺 ${[0, 2, 4].map(i => AO_SIDES[(((o.k - 1) / 2) + i) % 6]).join('、')} の中点で、G、H、I と同じ位置。△XYZ ＝ △GHI なので、重なりは △GHI 全体の 9 個分`;
        const steps = [
            `まず X、Y、Z の位置を求める。正六角形の1辺は ${s}cm、点は毎秒 ${v}cm 進む`,
            ...(kind === 'ratio' ? [pos(o1), pos(o2)] : [pos(o1)]),
            `正六角形は、対角線で1辺 ${s}cm の正三角形6個に分かれ、各々を中点を結んでさらに1辺 ${s / 2}cm の小さな正三角形4個に分けられるので、全部で 24 個。G、H、I は辺の中点なので、この分割の頂点になっている`,
            `△GHI の外側の部分は、たとえば台形 GCDH（辺 CD の両端が C・D、GH 上）で小三角形 5 個分、同じものが3か所。よって △GHI ＝ 24 − 5×3 ＝ 9 個分`,
            ...(kind === 'ratio' ? [kindTxt(o1), kindTxt(o2)] : [kindTxt(o1)]),
            ...tail
        ];
        // 図
        const ctr = [0, 0], items = [{ k: 'poly', pts: V, closed: true, tag: 'hex' }];
        const G = [0, 1, 2].map(i => Geom.lerp(V[(2 * i + 1) % 6], V[(2 * i + 2) % 6], 0.5));
        items.push({ k: 'poly', pts: G, closed: true, tag: 'ghi' });
        ['A（X）', 'B', 'C（Y）', 'D', 'E（Z）', 'F'].forEach((nm, i) => items.push({ k: 'lab', p: V[i], s: nm, from: ctr, tag: 'v' + 'ABCDEF'[i] }));
        ['G', 'H', 'I'].forEach((nm, i) => items.push({ k: 'dot', p: G[i], tag: nm }, { k: 'lab', p: G[i], s: nm, from: ctr, tag: 'p' + nm }));
        const ssd = items.filter(x => x.k === 'dot').length; void ssd;
        return {
            unit: AO_UNIT, title: '面積比C', text, prompt,
            figure: { type: 'geom', items, pad: 44 },
            correctAnswer: ans, tight: true, customChoices: ch, steps, ...extra
        };
    }
    throw new Error('u28 Lv.5 の生成に失敗');
}
