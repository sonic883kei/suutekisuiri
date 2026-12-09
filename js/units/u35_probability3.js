/**
 * u35_probability3.js  —  ㉟ 確率（反復試行・条件付確率・期待値）（場合の数・確率 第5単元）
 *   Lv.1 反復試行   … 1回の成功確率 k/m で、n回中ちょうどr回成功する確率（2010 刑務官）
 *   Lv.2 乗法定理   … 袋から玉を取り出し、同じ色の玉を加えて戻したあと、もう1回取り出す（2021 警視庁警察官Ⅲ類 第2回）
 *   Lv.3 原因の確率 … 通学方法の調査（％）から、条件付き確率を求める（2015 裁判所一般職）
 *   Lv.4 期待値     … くじの賞金の期待値（2015 裁判所一般職）
 * 答えは分数（既約）／Lv.4 は円。tests/run.js（checkU35）が問題文から全パターンの列挙・総当たりで解き直して照合する。
 * 共通部品は u31（cnC, cnF, cnFmt）・u33（pbRed, pbFr, pbRaw, pbEq, pbQ）。
 */
UnitRegistry.register({
    id: 'u35', name: '㉟ 確率（反復試行・条件付確率・期待値）', chap: 4, section: '場合の数・確率',
    generate(level) {
        const fns = [ptRepeat, ptMult, ptCause, ptExpect];
        const lv = Number.isInteger(parseInt(level)) && parseInt(level) >= 1 && parseInt(level) <= fns.length ? parseInt(level) : getRandomInt(1, fns.length);
        for (let i = 0; i < 40; i++) { const q = fns[lv - 1](); if (q) return q; }
        throw new Error('反復試行・条件付確率・期待値: 問題を作れませんでした');
    }
});

const PT_UNIT = '㉟ 確率（反復試行・条件付確率・期待値）';
const ptPow = (b, e) => Math.pow(b, e);

// ============ Lv.1 反復試行 ============
function ptRepeat() {
    const [k, m] = getRandomChoice([[1, 2], [1, 3], [1, 3], [1, 4], [2, 3], [3, 4], [1, 5], [2, 5]]);
    const n = getRandomInt(4, 6), r = getRandomInt(2, n), q = m - k;
    const ctx = getRandomChoice([
        { who: 'A がサッカーのシュート練習を行う。A は、', ok: 'ゴールを決める', act: '蹴って', ball: 'ボールを蹴る' },
        { who: 'A がバスケットボールのフリースロー練習を行う。A は、', ok: 'シュートを決める', act: '投げて', ball: 'ボールを投げる' },
        { who: 'A が的当てゲームに挑戦する。A は、', ok: '的に当てる', act: '投げて', ball: '玉を投げる' }
    ]);
    const num = cnC(n, r) * ptPow(k, r) * ptPow(q, n - r), den = ptPow(m, n);
    const text = `${ctx.who}平均すると ${m} 回に ${k} 回の割合で${ctx.ok}ことが分かっている。このとき、A が ${n} 回${ctx.act} ${r} 回${ctx.ok}確率はいくらか。ただし、1 回ごとの${ctx.ball}行為はそれぞれ独立である。`;
    const steps = [
        `1 回ごとに${ctx.ok}確率は ${pbFr(k, m)}、${ctx.ok}ことができない確率は 1－${pbFr(k, m)}＝${pbFr(q, m)}。各回は独立なので、確率は掛け算で求められる`,
        `${n} 回のうち ${r} 回${ctx.ok}ので、${ctx.ok}回の選び方（${n} 回のうちどの ${r} 回か）は ${n}C${r}＝${cnC(n, r)} 通り`,
        `その 1 通りの確率は、${ctx.ok}回が ${r} 回、決められない回が ${n - r} 回なので、(${pbFr(k, m)})^${r}${n - r > 0 ? `×(${pbFr(q, m)})^${n - r}` : ''}＝${pbEq(ptPow(k, r) * ptPow(q, n - r), den)}`,
        `これが ${cnC(n, r)} 通りあるので、${cnC(n, r)}×${pbFr(ptPow(k, r) * ptPow(q, n - r), den)}＝${pbEq(num, den)}（反復試行の確率 nCr×p^r×(1−p)^(n−r)）`
    ];
    const ex = [[ptPow(k, r) * ptPow(q, n - r), den], [cnC(n, r) * ptPow(q, r) * ptPow(k, n - r), den], [cnC(n, r) * ptPow(k, r), den], [num * 2, den], [r < n ? cnC(n, r + 1) * ptPow(k, r + 1) * ptPow(q, n - r - 1) : 0, den], [r > 0 ? cnC(n, r - 1) * ptPow(k, r - 1) * ptPow(q, n - r + 1) : 0, den], [num * 3, den * 2]];
    return pbQ('反復試行', text, num, den, ex, steps, null, PT_UNIT, true);
}

// ============ Lv.2 乗法定理（玉を加えて戻す） ============
function ptMult() {
    const a = getRandomInt(3, 9), b = getRandomInt(2, 5), kk = getRandomChoice([1, 1, 2]), N = a + b, kind = getRandomChoice(['both', 'both', 'order']);
    if (a === b) return null;
    const num = kind === 'both' ? 2 * a * b : a * b, den = N * (N + kk);
    const addTxt = kk === 1 ? 'その玉と同じ色の玉をもう 1 個加えて 2 個とも袋に戻した' : `その玉と同じ色の玉をもう ${kk} 個加えて ${kk + 1} 個とも袋に戻した`;
    const ask = kind === 'both' ? '白玉と赤玉が 1 回ずつ出る' : '1 回目に白玉、2 回目に赤玉が出る';
    const text = `同じ大きさの白玉 ${a} 個と赤玉 ${b} 個が入っている袋から 1 個取り出し、${addTxt}あとに、もう 1 回袋から玉を 1 個取り出す。このとき、${ask}確率として、最も妥当なのはどれか。`;
    const steps = [
        `1 回目に取り出した玉の色によって、2 回目の袋の中身が変わる。1 回目の結果ごとに確率をかけ算する（乗法定理）`,
        `〔白→赤〕1 回目が白玉の確率は ${pbFr(a, N)}。このとき袋の中は 白玉 ${a + kk} 個、赤玉 ${b} 個の合計 ${N + kk} 個になるので、2 回目が赤玉の確率は ${pbFr(b, N + kk)}。よって ${pbFr(a, N)}×${pbFr(b, N + kk)}＝${pbEq(a * b, den)}`,
        ...(kind === 'both' ? [
            `〔赤→白〕1 回目が赤玉の確率は ${pbFr(b, N)}。このとき袋の中は 白玉 ${a} 個、赤玉 ${b + kk} 個の合計 ${N + kk} 個になるので、2 回目が白玉の確率は ${pbFr(a, N + kk)}。よって ${pbFr(b, N)}×${pbFr(a, N + kk)}＝${pbEq(a * b, den)}`,
            `「白→赤」と「赤→白」は同時には起こらない（排反）ので足す：${pbFr(a * b, den)}＋${pbFr(a * b, den)}＝${pbEq(num, den)}`
        ] : [`答え：${pbFr(num, den)}`])
    ];
    const ex = [[a * b, N * N], [2 * a * b, N * N], [a * b, den], [2 * a * b, N * (N - 1)], [a + b, den], [2 * a * b, N * (N + kk) + 1]];
    return pbQ('乗法定理', text, num, den, ex, steps, null, PT_UNIT);
}

// ============ Lv.3 原因の確率（条件付き確率） ============
function ptCause() {
    const names = shuffleArray(['電車', 'バス', '自転車']).slice(0, 2), [X, Y] = names;
    const a = 5 * getRandomInt(8, 18), b = 5 * getRandomInt(8, 18), lo = Math.max(2, (a + b - 100) / 5), hi = Math.min(a, b) / 5;
    if (a > 90 || b > 90 || lo > hi) return null;
    const both = 5 * getRandomInt(Math.ceil(lo), Math.floor(hi)), neither = 100 - (a + b - both), useNeither = getRandomChoice([false, false, true]), givenX = getRandomChoice([true, true, false]);
    if (both < 10 || neither < 0 || (useNeither && neither < 5)) return null;
    const den = givenX ? a : b, A = givenX ? X : Y, B = givenX ? Y : X, num = both;
    const [rn, rd] = pbRed(num, den);
    if (rd < 3 || rd === 100) return null;
    const info = useNeither ? `どちらも利用していない生徒は全体の ${neither}%` : `どちらも利用している生徒は全体の ${both}%`;
    const text = `ある学校で通学方法の調査を行ったところ、${X}を利用している生徒は全体の ${a}%、${Y}を利用している生徒は全体の ${b}%、${info}であることが分かった。${A}を利用している生徒の中から 1 人選んだとき、その生徒が${B}も利用している確率はいくらか。`;
    const steps = [`全体を 100 人として考える。${X}を利用している生徒が ${a} 人、${Y}を利用している生徒が ${b} 人`];
    if (useNeither) steps.push(`どちらも利用していない生徒が ${neither} 人なので、どちらかは利用している生徒は 100－${neither}＝${100 - neither} 人。${X}と${Y}の両方を利用している生徒は、${a}＋${b}－${100 - neither}＝${both} 人（集合の重なり：${X}の人数＋${Y}の人数－どちらかを利用する人数）`);
    else steps.push(`${X}と${Y}の両方を利用している生徒は ${both} 人`);
    steps.push(`求めるのは、${A}を利用している ${den} 人の中で、${B}も利用している人（${both} 人）の割合。${A}を利用している人を全体と考える（条件付き確率）`);
    steps.push(`${both}÷${den}＝${pbEq(both, den)}`);
    const ex = [[both, 100], [both, den === a ? b : a], [both, a + b - both], [a * b, 10000], [den - both, den], [both, a + b], [den === a ? b : a, 100]];
    return pbQ('原因の確率', text, num, den, ex.filter(([x, y]) => x < y), steps, null, PT_UNIT);
}

// ============ Lv.4 期待値（くじ） ============
function ptExpect() {
    const N = getRandomChoice([100, 100, 100, 200, 50]), T = getRandomChoice([2, 3, 3]);
    const p1 = getRandomChoice([5000, 10000, 10000, 20000, 30000, 50000]);
    const t = [{ nm: '1 等', y: p1, c: 1 }];
    t.push({ nm: '2 等', y: getRandomChoice([1000, 2000, 2000, 3000, 5000]), c: getRandomChoice([2, 3, 4, 5, 5, 8, 10]) * (N / 100 >= 1 ? N / 100 : 1) });
    if (T === 3) t.push({ nm: '3 等', y: getRandomChoice([100, 200, 300, 300, 500]), c: getRandomChoice([10, 15, 20, 25, 30]) * (N / 100 >= 1 ? N / 100 : 0.5) });
    if (t.some(x => !Number.isInteger(x.c)) || t.reduce((s, x) => s + x.c, 0) >= N / 2) return null;
    const sum = t.reduce((s, x) => s + x.y * x.c, 0), ans = sum / N;
    if (!Number.isInteger(ans) || ans % 25 !== 0 || ans < 100 || ans > 900) return null;
    const text = `全部で ${N} 本のくじがあり、そのうち当たりくじは ${t.map(x => `${x.nm} ${x.y}円が ${x.c} 本`).join('、')}であり、残りははずれである。このくじを 1 本引くときの賞金の期待値として、正しいのはどれか。`;
    const steps = [
        `期待値は、（賞金）×（その賞金が出る確率）を全部の場合について足したもの。はずれの賞金は 0 円なので、当たりだけを計算すればよい`,
        ...t.map(x => `${x.nm}：${x.y}円×${pbFr(x.c, N)}＝${cnFmt(x.y * x.c / N)}円`),
        `${t.map(x => cnFmt(x.y * x.c / N)).join('＋')}＝${cnFmt(ans)} 円`,
        `〔別解〕賞金の総額 ${t.map(x => `${x.y}×${x.c}`).join('＋')}＝${cnFmt(sum)} 円を、くじの本数 ${N} 本で割っても同じ（${cnFmt(sum)}÷${N}＝${cnFmt(ans)} 円）`
    ];
    return { unit: PT_UNIT, title: '期待値', text, prompt: '', correctAnswer: ans, consecutive: true, step: 50, unitSuffix: '円', steps };
}
