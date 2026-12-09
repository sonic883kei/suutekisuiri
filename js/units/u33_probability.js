/**
 * u33_probability.js  —  ㉝ 確率（順列と組合せ）（場合の数・確率 第3単元）
 *   Lv.1 数え上げ        … 2個のサイコロの目の和（＝k／k以上）・積（＝k）の確率（2009 警視庁警察官Ⅲ類 第2回）
 *   Lv.2 順列            … 1〜nのカードを1列に並べるとき、奇数と偶数が交互に並ぶ確率（2009 東京都Ⅲ類）
 *   Lv.3 組合せ          … 色の違うボールを同時に2個取り出したとき、色が異なる／同じ確率（2013 警視庁警察官Ⅲ類 第2回）
 *   Lv.4 数え上げB       … 硬貨を「表（裏）が続けて2回出るまで」投げ続け、n回目で初めて続く確率（2006 裁判所事務官Ⅲ種）
 *   Lv.5 順列B           … N人の競技で、指定の2〜3人がそろって上位m位までに入る確率（2010 国家Ⅲ種）
 *   Lv.6 順列C           … ○△□のカードを1列に並べ、△が連続し、かつ□も連続する確率（2005 海上保安学校ほか）
 * 答えは分数（既約）。tests/run.js（checkU33）が問題文から総当たり（全パターンの列挙）で解き直して照合する。
 * 共通部品は u29（soChoices）・u31（cnF, cnP, cnC, cnJoin）。
 */
UnitRegistry.register({
    id: 'u33', name: '㉝ 確率（順列と組合せ）', chap: 4, section: '場合の数・確率',
    generate(level) {
        const fns = [pbDice, pbAlt, pbBalls, pbCoin, pbRank, pbShapes];
        const lv = Number.isInteger(parseInt(level)) && parseInt(level) >= 1 && parseInt(level) <= fns.length ? parseInt(level) : getRandomInt(1, fns.length);
        for (let i = 0; i < 30; i++) { const q = fns[lv - 1](); if (q) return q; }
        throw new Error('確率: 問題を作れませんでした');
    }
});

const PB_UNIT = '㉝ 確率（順列と組合せ）';
const pbGcd = (a, b) => (b ? pbGcd(b, a % b) : a);
const pbRed = (n, d) => { const g = pbGcd(n, d); return [n / g, d / g]; };
const pbFr = (n, d) => { [n, d] = pbRed(n, d); return d === 1 ? String(n) : `{{${n}/${d}}}`; };    // 既約分数の表記
const pbRaw = (n, d) => `{{${n}/${d}}}`;
const pbEq = (n, d) => { const [a, b] = pbRed(n, d); return a === n && b === d ? pbFr(n, d) : `${pbRaw(n, d)}＝${pbFr(n, d)}`; };                                                           // 約分前の表記（途中式用）

// 分数5択（正解の位置は偏らない）。extra は誤答の候補 [[分子, 分母], …]
function pbChoices(n, d, extra, pure) {
    [n, d] = pbRed(n, d);
    const mk = (a, b) => { const [x, y] = pbRed(a, b); return { v: x / y, html: pbFr(x, y) }; };
    const ok = ([a, b]) => Number.isInteger(a) && Number.isInteger(b) && a > 0 && b > 0 && a < b && a / b > n / d / 6 && a / b < n / d * 6;   // 正解から極端に離れた値は誤答にしない
    const prim = extra.slice();                                   // 典型的な誤答＋分母をそろえたまま分子をずらしたもの
    if (!pure) for (let k = -3; k <= 4; k++) if (k) prim.push([n + k, d]);          // pure: 典型的な誤答だけを使う（分子をずらしただけの値は混ぜない）
    [[3, 4], [2, 3], [1, 2], [1, 3], [3, 5], [4, 5], [4, 3], [3, 2], [2, 1], [5, 4]].forEach(([x, y]) => prim.push([n * x, d * y]));
    [[1, 2], [2, 3], [3, 4], [4, 3], [3, 2]].forEach(([x, y]) => prim.push([d * y - (d - n) * x, d * y]));   // 1 に近い側・遠い側（余事象の分数をずらしたもの）
    const sec = [[n + 1, d + 1], [n, d + 1], [n, d - 1], [n, d + 2], [3 * n, d]];
    for (const set of [prim, prim.concat(sec)]) {
        const ch = soChoices(mk(n, d), set.filter(ok).map(([a, b]) => mk(a, b)), false);
        if (ch) return ch;
    }
    return null;
}
const pbQ = (title, text, n, d, extra, steps, figure, unit, pure) => {
    const ch = pbChoices(n, d, extra, pure); if (!ch) return null;
    const [a, b] = pbRed(n, d);
    return { unit: unit || PB_UNIT, title, text, prompt: '', correctAnswer: a / b, fraction: true, customChoices: ch, steps, ...(figure ? { figure } : {}) };
};

// ============ Lv.1 数え上げ（2個のサイコロ） ============
function pbDice() {
    const kind = getRandomChoice(['eq', 'eq', 'ge', 'prod']);
    const f = kind === 'prod' ? (a, b) => a * b : (a, b) => a + b;
    const k = kind === 'eq' ? getRandomInt(3, 11) : kind === 'ge' ? getRandomInt(8, 11) : getRandomChoice([4, 6, 8, 9, 10, 12, 15, 18]);
    const hit = []; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (kind === 'ge' ? f(a, b) >= k : f(a, b) === k) hit.push([a, b]);
    const c = hit.length, [rn, rd] = pbRed(c, 36);
    if (rd === 1 || c < 2) return null;
    const what = kind === 'prod' ? `目の積が ${k} になる` : kind === 'eq' ? `目の和が ${k} になる` : `目の和が ${k} 以上になる`;
    const text = `2 個のサイコロを同時に投げるとき、${what}確率はどれか。`;
    const pairs = hit.map(([a, b]) => `(${a},${b})`).join(' ');
    const steps = [
        `サイコロを 2 個投げたときの目の出方は、6×6＝36 通り（2 個のサイコロは区別して数える。(1,2) と (2,1) は別の出方）`,
        kind === 'ge' ? `和が ${k} 以上になる組は、和が ${Array.from({ length: 13 - k }, (_, i) => k + i).join('、')} の場合。その組を数えると ${pairs} の ${c} 通り`
            : `${what}組は ${pairs} の ${c} 通り`,
        `確率 ＝ ${c} ÷ 36 ＝ ${pbEq(c, 36)}`
    ];
    const ex = [[c, 21], [c + 1, 36], [c - 1, 36], [c, 12], [c, 11], [c * 2, 36], [c, 18]];
    return pbQ('数え上げ', text, c, 36, ex, steps);
}

// ============ Lv.2 順列（奇数と偶数が交互） ============
function pbAlt() {
    const n = getRandomInt(5, 8), o = Math.ceil(n / 2), e = Math.floor(n / 2), ways = o === e ? 2 : 1, cnt = ways * cnF(o) * cnF(e), tot = cnF(n);
    const text = `中が見えない袋の中に ${n} 枚のカードが入っており、それぞれのカードには 1 から ${n} までの異なる一つの数字が書かれている。この袋の中から、カードを 1 枚ずつ取り出して机の上に一列に並べるとき、奇数のカードと偶数のカードが交互に ${n} 枚並ぶ確率として、正しいのはどれか。`;
    const steps = [
        `${n} 枚のカードの並べ方は全部で ${n}!＝${pbFmt(tot)} 通り`,
        `奇数のカードは ${o} 枚、偶数のカードは ${e} 枚。${o === e ? `奇数と偶数が同じ枚数なので、「奇数・偶数・奇数・…」と並ぶ場合と「偶数・奇数・偶数・…」と並ぶ場合の 2 通りがある` : `奇数のほうが 1 枚多いので、「奇数・偶数・奇数・…・奇数」の並び方しかない（奇数が両端）`}`,
        `奇数のカードの並べ方 ${o}!＝${pbFmt(cnF(o))} 通り、偶数のカードの並べ方 ${e}!＝${pbFmt(cnF(e))} 通り${ways === 2 ? '、さらに奇数始まりか偶数始まりかで 2 通り' : ''}`,
        `交互に並ぶ並べ方は ${ways === 2 ? '2×' : ''}${pbFmt(cnF(o))}×${pbFmt(cnF(e))}＝${pbFmt(cnt)} 通り`,
        `確率 ＝ ${pbFmt(cnt)} ÷ ${pbFmt(tot)} ＝ ${pbEq(cnt, tot)}`
    ];
    const ex = [[cnF(o) * cnF(e), tot], [cnt * 2, tot], [cnt / 2, tot], [cnF(o), tot], [1, cnF(n - 1)], [cnF(o) * cnF(e) * 2, cnF(n - 1)]];
    return pbQ('順列', text, cnt, tot, ex.filter(([a, b]) => Number.isInteger(a)), steps);
}
const pbFmt = v => Number(v).toLocaleString('en-US');

// ============ Lv.3 組合せ（色の異なるボール） ============
function pbBalls() {
    const a = getRandomInt(2, 6), b = getRandomInt(2, 5), c = getRandomInt(1, 4), N = a + b + c;
    if (N < 7 || N > 12 || a === b && b === c) return null;
    const diff = getRandomChoice([true, true, false]), tot = cnC(N, 2), same = cnC(a, 2) + cnC(b, 2) + cnC(c, 2), dif = a * b + a * c + b * c;
    const num = diff ? dif : same;
    const text = `外側から中の見えない袋の中に、白いボールが ${a} 個、赤いボールが ${b} 個、黒いボールが ${c} 個、合計 ${N} 個のボールが入っている。この袋の中から、ボールを同時に 2 個取り出したとき、その 2 個のボールの色が${diff ? '異なる' : '同じになる'}確率として、正しいのはどれか。`;
    const steps = [
        `${N} 個のボールから 2 個を同時に取り出す方法は ${N}C2＝${N}×${N - 1} ÷ 2＝${tot} 通り（取り出す順番は関係ない）`,
        diff ? `色が異なるのは、(白,赤)、(白,黒)、(赤,黒) のいずれか。白と赤：${a}×${b}＝${a * b} 通り、白と黒：${a}×${c}＝${a * c} 通り、赤と黒：${b}×${c}＝${b * c} 通り。合計 ${dif} 通り`
            : `色が同じなのは、(白,白)、(赤,赤)、(黒,黒) のいずれか。白：${a}C2＝${cnC(a, 2)} 通り、赤：${b}C2＝${cnC(b, 2)} 通り、黒：${c}C2＝${cnC(c, 2)} 通り。合計 ${same} 通り`,
        `確率 ＝ ${num} ÷ ${tot} ＝ ${pbEq(num, tot)}`,
        diff ? `〔別解〕色が異なる確率 ＝ 1－色が同じ確率。同じ色になる取り出し方は ${same} 通りなので、1－${pbRaw(same, tot)}＝${pbFr(tot - same, tot)}` : `〔別解〕色が同じ確率 ＝ 1－色が異なる確率。異なる色になる取り出し方は ${dif} 通りなので、1－${pbRaw(dif, tot)}＝${pbFr(tot - dif, tot)}`
    ];
    const ex = [[diff ? same : dif, tot], [num, N * N], [num, cnP(N, 2)], [num + a, tot], [num, tot * 2], [2 * num, cnP(N, 2)]];
    return pbQ('組合せ', text, num, tot, ex, steps);
}

// ============ Lv.4 数え上げB（連続して表が出るまで） ============
function pbCoin() {
    const n = getRandomInt(4, 8), side = getRandomChoice(['表', '表', '裏']), other = side === '表' ? '裏' : '表';
    const A = [1, 2]; for (let i = 2; i <= n; i++) A.push(A[i - 1] + A[i - 2]);
    const cnt = A[n - 3], tot = Math.pow(2, n);
    const text = `1 枚の硬貨を、${side}が続けて 2 回出るまで投げ続ける。${n} 回目で初めて${side}が続いて出る確率はいくらか。`;
    const steps = [
        `${n} 回目で初めて${side}が続くので、${n - 1} 回目と ${n} 回目が${side}。${n - 2} 回目は${other}でなければならない（${side}だと ${n - 1} 回目で先に続いてしまう）。つまり最後の 3 回は「${other}${side}${side}」`,
        `残りの最初の ${n - 3} 回は、${side}が続かない（${side}${side} が出ない）ようになっていればよい。m 回の投げ方で${side}が続かないものの数を a(m) とすると、a(0)＝1、a(1)＝2（${side}・${other}）で、m≧2 のときは「最後が${other}なら、その前の m−1 回は a(m−1) 通り」「最後が${side}なら、その前は${other}で、さらにその前の m−2 回は a(m−2) 通り」なので、a(m)＝a(m−1)＋a(m−2)`,
        `a(0)から順に求めると ${A.slice(0, n - 2).join('、')}。よって、最初の ${n - 3} 回の投げ方は a(${n - 3})＝${A[n - 3]} 通り`,
        `${n} 回投げたときの全パターンは 2^${n}＝${tot} 通り。確率 ＝ ${cnt} ÷ ${tot} ＝ ${pbEq(cnt, tot)}`
    ];
    const ex = [[A[n - 2], tot], [A[n - 1], tot], [A[n - 4] || 1, tot], [cnt, tot / 2], [1, Math.pow(2, n - 3)], [cnt, tot * 2], [n - 1, tot]];
    return pbQ('数え上げB', text, cnt, tot, ex, steps);
}

// ============ Lv.5 順列B（指定の人が上位に入る） ============
function pbRank() {
    const k = getRandomChoice([2, 3, 3]), N = getRandomInt(8, 12), m = getRandomInt(k, 5), L = 'ABC'.slice(0, k).split('');
    const num = cnP(m, k), den = cnP(N, k);
    const text = `${cnJoin(L)} の ${k} 人を含む ${N} 人の選手によってマラソンが行われる。この競技において、${cnJoin(L)} が ${k} 人とも ${m} 位までに入る確率はいくらか。ただし、選手の能力等については考慮しないものとする。`;
    const steps = [
        `${cnJoin(L)} の ${k} 人の順位の決まり方を考える。${k} 人それぞれに、${N} 人分の順位から別々の順位が 1 つずつ決まるので、全部で ${pbProd(N, k)}＝${pbFmt(den)} 通り`,
        `${k} 人とも ${m} 位までに入るのは、${m} 個の順位から別々の順位を ${k} 人に決める場合で、${pbProd(m, k)}＝${pbFmt(num)} 通り`,
        `確率 ＝ ${pbFmt(num)} ÷ ${pbFmt(den)} ＝ ${pbEq(num, den)}`,
        `〔別解〕順位を決める ${k} 人の「順位の組」（順番は考えない）で数えると、${N}C${k} 通りのうち ${m}C${k} 通りが ${m} 位以内。${pbEq(cnC(m, k), cnC(N, k))} で同じ値になる`
    ];
    const ex = [[1, cnF(N)], [cnF(k) * cnF(N - k), cnF(N)], [num, Math.pow(N, k)], [num, cnC(N, k)], [cnC(m, k), den], [k, N], [m, N], [cnP(m, k) * 2, den]];
    return pbQ('順列B', text, num, den, ex.filter(([a, b]) => Number.isInteger(a) && Number.isInteger(b)), steps);
}
const pbProd = (n, r) => Array.from({ length: r }, (_, i) => n - i).join('×');

// ============ Lv.6 順列C（同じ図柄が連続） ============
function pbShapes() {
    const a = getRandomChoice([1, 1, 2]), b = getRandomChoice([2, 2, 3]), c = getRandomChoice([2, 2, 3]), n = a + b + c;
    if (n > 7) return null;
    const tot = cnF(n) / (cnF(a) * cnF(b) * cnF(c)), good = cnF(a + 2) / cnF(a);
    const text = `○、△、□の図柄の描かれたカードがそれぞれ、${a} 枚、${b} 枚、${c} 枚ある。いま、この ${n} 枚のカードを無作為に 1 枚ずつ取り、1 列に並べるとき、△が ${b} 枚連続して並び、かつ、□も ${c} 枚連続して並ぶ確率はいくらか。`;
    const steps = [
        `図柄の並び方（同じ図柄のカードは区別しない）は、全部で ${n}!÷(${[a, b, c].map(x => x + '!').join('×')})＝${pbFmt(cnF(n))}÷${cnF(a) * cnF(b) * cnF(c)}＝${tot} 通り。どの並び方も同じ確率で起こる`,
        `△の ${b} 枚をひとまとまり「△${b > 2 ? '△△' : '△'}」、□の ${c} 枚をひとまとまり「□${c > 2 ? '□□' : '□'}」と考えると、${a === 1 ? '○ 1 枚と 2 つのまとまり' : `○ ${a} 枚と 2 つのまとまり`}の合計 ${a + 2} 個の並べ方になる`,
        `${a + 2} 個の並べ方は ${a === 1 ? `${a + 2}!＝${cnF(3)}` : `${a + 2}!÷${a}!＝${good}`} 通り${a > 1 ? '（○ は同じ図柄なので区別しない）' : ''}`,
        `確率 ＝ ${good} ÷ ${tot} ＝ ${pbEq(good, tot)}`
    ];
    const ex = [[good * 2, tot], [good, cnF(n)], [cnF(a + 2), tot], [good, tot + 5], [1, a + b + c], [good * 2, cnF(n) / 2], [good + 1, tot]];
    return pbQ('順列C', text, good, tot, ex.filter(([x, y]) => Number.isInteger(x) && Number.isInteger(y)), steps);
}
