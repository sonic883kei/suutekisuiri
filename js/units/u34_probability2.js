/**
 * u34_probability2.js  —  ㉞ 確率（排反事象と独立試行）（場合の数・確率 第4単元）
 *   Lv.1 排反事象と独立試行   … 「表ならカード+1、裏ならカード-1」のゲームで、T回以内にカードがなくなる確率（2007 海上保安学校ほか）
 *   Lv.2 じゃんけん           … 3人／4人で、1回で勝負がつく／ちょうどk回目で初めて勝負がつく／k回以内に勝負がつく／k回続けてあいこになる確率
 *   Lv.3 樹形図形式           … 情報伝達（そのまま流す確率p、変換して流す確率1-p）。最後の人が同じ／異なる情報を受ける確率（2007 刑務官）
 *   Lv.4 余事象               … N本のくじ中H本が当たり。r本引いて少なくとも1本当たりの確率（2011 警視庁警察官Ⅲ類 第2回）
 *   Lv.5 排反事象と独立試行B  … 硬貨を「2回（3回）連続して同じ面」が出るまで投げ続けるとき、T回以内に終了／ちょうどk回目に終了／T回でまだ終了しない確率（2008 海上保安学校 特別募集）
 * 答えは分数（Lv.3 は小数）。tests/run.js（checkU34）が問題文から全パターンの列挙で解き直して照合する。
 * 共通部品は u31（cnF, cnP, cnC, cnJoin）・u33（pbRed, pbFr, pbRaw, pbEq, pbChoices, pbQ）・u29（soChoices）。
 */
UnitRegistry.register({
    id: 'u34', name: '㉞ 確率（排反事象と独立試行）', chap: 4, section: '場合の数・確率',
    generate(level) {
        const fns = [psCoinCard, psJanken, psTree, psLottery, psCoinRun];
        const lv = Number.isInteger(parseInt(level)) && parseInt(level) >= 1 && parseInt(level) <= fns.length ? parseInt(level) : getRandomInt(1, fns.length);
        for (let i = 0; i < 30; i++) { const q = fns[lv - 1](); if (q) return q; }
        throw new Error('排反・独立: 問題を作れませんでした');
    }
});

const PS_UNIT = '㉞ 確率（排反事象と独立試行）';
const psPow = (b, e) => Math.pow(b, e);
const psSeqs = (len) => { let a = ['']; for (let i = 0; i < len; i++) a = a.flatMap(s => [s + '表', s + '裏']); return a; };
const psHL = c => (c === '表' ? 'H' : 'T');

// ============ Lv.1 排反事象と独立試行（カードがなくなる確率） ============
function psCoinCard() {
    const s = getRandomChoice([1, 1, 2]), T = s === 1 ? getRandomChoice([3, 4, 5]) : getRandomChoice([3, 4, 5]), tot = psPow(2, T);
    // k 回目で初めてカードが 0 枚になる並びを列挙
    const first = {}; let num = 0;
    psSeqs(T).forEach(seq => {
        let c = s;
        for (let i = 0; i < T; i++) { c += seq[i] === '表' ? 1 : -1; if (c === 0) { const k = i + 1; (first[k] = first[k] || new Set()).add(seq.slice(0, k)); num++; return; } }
    });
    // num は長さ T の並びの数（全並びのうち途中でなくなるもの）
    if (num < 2) return null;
    const text = `コインを投げて、表が出たらカードを 1 枚もらい、裏が出たらカードを 1 枚失うというゲームがある。カードを ${s} 枚持ってこのゲームを始めた場合、ゲーム回数 ${T} 回以内でカードがなくなってしまう確率はどれか。ただし、一度カードがなくなったら、ゲームを続行することはできない。また、コインの表裏が出る確率は等しいものとする。`;
    const ks = Object.keys(first).map(Number).sort((a, b) => a - b), terms = [];
    const steps = [`「${T} 回以内でカードがなくなる」は、「ちょうど k 回目で初めてなくなる」（k＝${ks.join('、')}）のいずれかが起こる場合。これらの事象は同時には起こらない（排反）ので、確率を足し合わせる`];
    ks.forEach(k => {
        const arr = [...first[k]].sort(), c = arr.length;
        steps.push(`${k} 回目で初めてなくなる：${arr.length <= 6 ? arr.join('、') + ` の ${c} 通り` : `${c} 通り`}（途中でカードが 0 枚にならずに、${k} 回目で 0 枚になる並び）。1 通りの確率は ${pbFr(1, psPow(2, k))}${c > 1 ? ` なので、${c}×${pbFr(1, psPow(2, k))}＝${pbFr(c, psPow(2, k))}` : ''}`);
        terms.push(pbFr(c, psPow(2, k)));
    });
    steps.push(terms.length > 1 ? `${terms.join('＋')}＝${pbFr(num, tot)}` : `答え：${pbFr(num, tot)}`);
    return pbQ('排反事象と独立試行', text, num, tot, [[num + 1, tot], [num - 1, tot], [num, psPow(2, T - 1)]], steps, null, PS_UNIT);
}

// ============ Lv.2 じゃんけん ============
function psJanken() {
    const n = getRandomChoice([3, 3, 4, 4]), tot = psPow(3, n), D = 3 * (psPow(2, n) - 2), E = tot - D;
    const kind = getRandomChoice(['one', 'at', 'at', 'within', 'within', 'draw', 'draw', 'draw']);
    const k = kind === 'one' ? 1 : kind === 'draw' ? getRandomInt(1, 3) : getRandomInt(2, 3);
    let num, den = psPow(tot, k);
    if (kind === 'one') num = D, den = tot;
    else if (kind === 'at') num = psPow(E, k - 1) * D;
    else if (kind === 'within') num = den - psPow(E, k);
    else num = psPow(E, k);
    const what = kind === 'one' ? '1 回で勝負がつく' : kind === 'at' ? `ちょうど ${k} 回目で初めて勝負がつく` : kind === 'within' ? `${k} 回以内に勝負がつく` : (k === 1 ? '1 回であいこになる' : `${k} 回続けてあいこになる`);
    const text = `${n} 人がじゃんけんを${kind === 'one' || (kind === 'draw' && k === 1) ? ' 1 回する' : 'くり返す'}。${what}確率は次のうちどれか。ただし、あいこにならず、勝ちと負けが分かれることを「勝負がつく」とする。`;
    const [dn, dd] = pbRed(D, tot), [en, ed] = pbRed(E, tot);
    const steps = [
        `${n} 人の手の出し方は、1 人ずつグー・チョキ・パーの 3 通りなので 3^${n}＝${tot} 通り`,
        `勝負がつくのは、出た手がちょうど 2 種類のとき（例：グーとチョキだけ）。2 種類の選び方は 3 通りで、${n} 人がその 2 種類に分かれる分け方は 2^${n}＝${psPow(2, n)} 通りから「全員が同じ手」の 2 通りを除いた ${psPow(2, n) - 2} 通り。よって 3×${psPow(2, n) - 2}＝${D} 通り`,
        `1 回で勝負がつく確率は ${pbEq(D, tot)}、あいこになる確率は 1－${pbFr(D, tot)}＝${pbFr(E, tot)}（あいこは「全員同じ手」の 3 通りと「3 種類とも出る」${tot - D - 3} 通りの合計 ${E} 通り）`
    ];
    if (kind === 'at') steps.push(`ちょうど ${k} 回目で初めて勝負がつくのは、${k - 1} 回続けてあいこになり、${k} 回目で勝負がつく場合。各回は独立なので、確率は掛け算：${Array.from({ length: k - 1 }, () => pbFr(E, tot)).join('×')}×${pbFr(D, tot)}＝${pbEq(num, den)}`);
    if (kind === 'within') steps.push(`「${k} 回以内に勝負がつく」の余事象は「${k} 回続けてあいこ」。${Array.from({ length: k }, () => pbFr(E, tot)).join('×')}＝${pbFr(psPow(E, k), den)} なので、1－${pbFr(psPow(E, k), den)}＝${pbEq(num, den)}`);
    if (kind === 'draw' && k > 1) steps.push(`各回は独立なので、${k} 回続けてあいこになる確率は ${Array.from({ length: k }, () => pbFr(E, tot)).join('×')}＝${pbEq(num, den)}`);
    if (kind === 'draw' && k === 1) steps.push(`答え：${pbFr(E, tot)}`);
    if (kind === 'one') steps.push(`答え：${pbFr(D, tot)}`);
    const ex = [[D, tot + 3], [E, tot], [dn * dn, dd * dd], [num, den + 1], [en, ed * 2]];
    return pbQ('じゃんけん', text, num, den, ex, steps, null, PS_UNIT);
}

// ============ Lv.3 樹形図形式（情報伝達） ============
function psTree() {
    const p10 = getRandomChoice([6, 7, 7, 8, 9]), s = getRandomChoice([2, 2, 3]), dec = s, scale = psPow(10, s);
    const same = getRandomChoice([false, false, true]);                                 // false: 最後の人が「×」（A と異なる）を受ける
    const names = 'ABCD'.slice(0, s + 1).split('');
    const paths = []; let ans = 0;
    for (let mask = 0; mask < (1 << s); mask++) {
        let st = 0, w = 1, str = '○'; const parts = [];
        for (let i = 0; i < s; i++) { const keep = !(mask >> i & 1); st = keep ? st : 1 - st; w *= keep ? p10 : 10 - p10; parts.push(keep ? p10 : 10 - p10); str += '→' + (st === 0 ? '○' : '×'); }
        if ((st === 0) === same) { paths.push({ st, w, parts, mask }); ans += w; }
    }
    const pv = p10 / 10, qv = (10 - p10) / 10, fmt = v => v.toFixed(dec);
    const text = `${names.join('、')}の情報伝達者がいる。情報は、${names.join('が')}に引き継いで流すものとし、情報の種類は○か×の 2 種類である。${s + 1} 人とも伝えられた情報をそのまま流す確率は ${pv}、もう一方に変換して流す確率は ${qv.toFixed(1)} とする。いま、${names[0]}が○という情報を受け取ったとき、${names[s]}が${same ? '○' : '×'}という情報を受ける確率はいくらか。`.replace(`${names.join('が')}に引き継いで`, names.slice(0, -1).map((c, i) => `${c}が${names[i + 1]}`).join('、') + 'に引き継いで');
    const lines = paths.map(pa => {
        let st = 0, seq = names[0] + '○';
        for (let i = 0; i < s; i++) { const keep = !(pa.mask >> i & 1); st = keep ? st : 1 - st; seq += `→${names[i + 1]}${st === 0 ? '○' : '×'}`; }
        return `${seq}：${pa.parts.map(x => (x / 10).toFixed(1)).join('×')}＝${fmt(pa.w / scale)}`;
    });
    const ch = (() => {
        const mk = v => ({ v, html: v.toFixed(dec) });
        const P = pv, Q = qv, c = [P * P, Q * Q, P * Q, 2 * P * Q, P * P + Q * Q, 0.5, P * Q * Q, P * P * Q, 3 * P * P * Q, 3 * P * Q * Q, P * P * P, Q * Q * Q, P, Q, 1 - P * Q];
        for (let k = 1; k <= 6; k++) { c.push(ans / scale + k * 0.01 * (s === 2 ? 1 : 3), ans / scale - k * 0.01 * (s === 2 ? 1 : 3)); }
        const a = ans / scale, seen = new Set();
        const cs = c.map(v => Math.round(v * scale) / scale).filter(v => v > 0 && v < 1 && Math.abs(v - a) > 1e-9 && !seen.has(v) && seen.add(v)).map(mk);
        return soChoices(mk(a), cs, false);
    })();
    if (!ch) return null;
    const steps = [
        `${names[0]}から${names[s]}まで、${s} 回の伝達がある。各回で、そのまま流す確率が ${pv}、変換する確率が ${qv.toFixed(1)}。各回は独立なので、確率は掛け算で求める`,
        `${names[0]}が○を受け取ったとき、${names[s]}が${same ? '○' : '×'}になる経路（樹形図の枝）は ${paths.length} 通り（${same ? '変換する回数が偶数回' : '変換する回数が奇数回'}の場合）`,
        ...lines,
        `これらは同時には起こらない（排反）ので足す：${paths.map(pa => fmt(pa.w / scale)).join('＋')}＝${fmt(ans / scale)}`
    ];
    return { unit: PS_UNIT, title: '樹形図形式', text, prompt: '', correctAnswer: ans / scale, decimals: dec, customChoices: ch, steps };
}

// ============ Lv.4 余事象（くじ） ============
function psLottery() {
    const N = getRandomInt(8, 15), H = getRandomInt(2, 5), r = getRandomInt(2, 4);
    if (N - H < r) return null;
    const tot = cnC(N, r), none = cnC(N - H, r), num = tot - none;
    const text = `${N} 本のくじの中に、${H} 本の当たりくじが入っている。このくじを ${r} 本引くとき、少なくとも 1 本当たりくじである確率として、正しいのはどれか。`;
    const steps = [
        `「少なくとも 1 本当たり」は、当たりが 1 本、2 本、…と場合分けすると大変。そこで、余事象「1 本も当たらない（${r} 本ともはずれ）」の確率を求めて 1 から引く`,
        `${N} 本から ${r} 本を引く引き方は ${N}C${r}＝${tot} 通り`,
        `はずれくじは ${N - H} 本。${r} 本ともはずれを引く引き方は ${N - H}C${r}＝${none} 通り。その確率は ${pbEq(none, tot)}`,
        `求める確率 ＝ 1－${pbFr(none, tot)}＝${pbEq(num, tot)}`
    ];
    const ex = [[none, tot], [H, N], [num, tot * 2], [H * r, N], [num + none, tot * 2]];
    return pbQ('余事象', text, num, tot, ex, steps, null, PS_UNIT);
}

// ============ Lv.5 排反事象と独立試行B（連続して同じ面が出るまで） ============
function psCoinRun() {
    const run = getRandomChoice([2, 2, 3]), kind = getRandomChoice(['within', 'within', 'exact', 'notEnd']);
    const T = run === 2 ? getRandomInt(3, 6) : getRandomInt(4, 6), k = kind === 'exact' ? getRandomInt(3, run === 2 ? 6 : 6) : T;
    const endAt = seq => { for (let i = run - 1; i < seq.length; i++) { let ok = true; for (let j = 1; j < run; j++) if (seq[i - j] !== seq[i]) ok = false; if (ok) return i + 1; } return 0; };
    const len = kind === 'exact' ? k : T, all = psSeqs(len), enders = {};
    all.forEach(sq => { const e = endAt(sq); if (e && (kind === 'exact' ? e === k : true)) (enders[e] = enders[e] || new Set()).add(sq.slice(0, e)); });
    const ks = Object.keys(enders).map(Number).sort((a, b) => a - b), tot = psPow(2, len);
    const cntEnd = ks.reduce((s, e) => s + enders[e].size * psPow(2, len - e), 0), num = kind === 'notEnd' ? tot - cntEnd : cntEnd;
    if (num <= 0 || num >= tot) return null;
    const runTxt = run === 2 ? '2 回連続して表、あるいは 2 回連続して裏' : '3 回連続して表、あるいは 3 回連続して裏';
    const ask = kind === 'within' ? `${T} 回以内で終了する` : kind === 'exact' ? `ちょうど ${k} 回目で終了する` : `${T} 回投げ終えた時点で、まだ終了していない`;
    const text = `1 枚の硬貨を投げて、${runTxt}になったときに硬貨投げを終了するが、それ以外のときにはこの終了のための条件を満たすまで、硬貨を投げ続けることにした。この硬貨投げについて、${ask}確率はいくらか。`;
    const steps = [];
    const listing = ks.map(e => { const arr = [...enders[e]].sort(), c = arr.length; return { e, arr, c }; });
    if (kind === 'notEnd') steps.push(`「${T} 回投げ終えた時点でまだ終了していない」の余事象は「${T} 回以内に終了する」。まず ${T} 回以内に終了する確率を求め、1 から引く`);
    else steps.push(kind === 'within' ? `「${T} 回以内で終了する」は、「ちょうど e 回目で終了する」（e＝${ks.join('、')}）のいずれか。これらは同時には起こらない（排反）ので、確率を足す` : `ちょうど ${k} 回目で終了するのは、${k - run + 1}〜${k} 回目が同じ面で、それより前に終了していない並び方`);
    listing.forEach(({ e, arr, c }) => steps.push(`${e} 回目で初めて終了する：${arr.length <= 6 ? arr.join('、') + ` の ${c} 通り` : `${c} 通り`}。1 通りの確率は ${pbFr(1, psPow(2, e))} なので、${c}×${pbFr(1, psPow(2, e))}＝${pbFr(c, psPow(2, e))}`));
    if (kind === 'within') steps.push(`${listing.map(l => pbFr(l.c, psPow(2, l.e))).join('＋')}＝${pbEq(num, tot)}`);
    else if (kind === 'notEnd') steps.push(`${T} 回以内に終了する確率は ${listing.map(l => pbFr(l.c, psPow(2, l.e))).join('＋')}＝${pbFr(cntEnd, tot)}。よって 1－${pbFr(cntEnd, tot)}＝${pbEq(num, tot)}`);
    else steps.push(`答え：${pbFr(num, tot)}`);
    const ex = [[num + 1, tot], [num - 1, tot], [num, tot / 2], [num * 2, tot], [tot - num, tot], [cntEnd, tot * 2]];
    return pbQ('排反事象と独立試行B', text, num, tot, ex.filter(([a, b]) => Number.isInteger(a) && Number.isInteger(b)), steps, null, PS_UNIT);
}
