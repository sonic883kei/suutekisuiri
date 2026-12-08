/**
 * u32_combination.js  —  ㉜ 場合の数（順列と組合せ）（場合の数・確率 第2単元）
 *   Lv.1 組合せ              … n人からr人を選ぶ組合せ（2006 警視庁警察官Ⅲ類 第2回）
 *   Lv.2 組合せ（グループ別）  … 年齢別などのグループごとに人数を決めて選ぶ組合せ（2012 刑務官）
 *   Lv.3 余事象              … 「少なくとも1人（女性／男性）を含む」選び方（2014 大阪府行政・警察行政）
 *   Lv.4 図形                … 2直線上の点から3点を選んでできる三角形の個数（2012 大阪府公立義務教育諸学校事務）
 *   Lv.5 順列と組合せ         … 数字カードから選んで並べて作る整数（偶数カードがちょうど1枚）。0のカードを含む／含まない（2013 海上保安学校 特別募集）
 *   Lv.6 仕切り法A           … 3〜4種類の果物を合計n個、どの果物も1個以上買う買い方
 *   Lv.7 仕切り法B           … 3〜4種類の果物からn個、含まれない果物があってもよい買い方
 * 答えは別の数え方（総当たり・パスカルの三角形・座標）で tests/run.js（checkU32）が解き直して照合する。
 * 共通部品は u29（soChoices）と u31（cnF, cnP, cnC, cnFmt, cnJoin, cnChoices）。
 */
UnitRegistry.register({
    id: 'u32', name: '㉜ 場合の数（順列と組合せ）', chap: 4, section: '場合の数・確率',
    generate(level) {
        const fns = [cbBasic, cbGroups, cbComplement, cbTriangle, cbCards, cbDivA, cbDivB];
        const lv = Number.isInteger(parseInt(level)) && parseInt(level) >= 1 && parseInt(level) <= fns.length ? parseInt(level) : getRandomInt(1, fns.length);
        return fns[lv - 1]();
    }
});

const CB_UNIT = '㉜ 場合の数（順列と組合せ）';
const CB_SUB = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉'];
const cbProd = (n, r) => Array.from({ length: r }, (_, i) => n - i).join('×');          // n×(n−1)×…（r個）
const cbCStr = (n, r) => `${n}C${r}`;
// nCr の計算式を文字列に（例：15×14×13×12×11 ÷ (5×4×3×2×1) ＝ 360,360 ÷ 120 ＝ 3,003）
function cbCalc(n, r) {
    const r2 = Math.min(r, n - r);
    if (r2 === 0) return `${cbCStr(n, r)}＝1`;
    if (r2 === 1) return `${cbCStr(n, r)}＝${n}`;
    return `${cbCStr(n, r)}＝${cbProd(n, r2)} ÷ (${cbProd(r2, r2)})＝${cnFmt(cnP(n, r2))} ÷ ${cnFmt(cnF(r2))}＝${cnFmt(cnC(n, r2))}`;
}
const cbDup = (arr, ans) => arr.filter(v => Number.isInteger(v) && v > 0 && v !== ans);

// ============ Lv.1 組合せ ============
function cbBasic() {
    const n = getRandomInt(8, 20), r = getRandomInt(2, Math.min(6, n - 3)), ans = cnC(n, r);
    if (ans < 20 || ans > 40000) return cbBasic();
    const who = getRandomChoice([['ある会社において、社員', 'イベントの担当者'], ['あるクラスの生徒', '文化祭の実行委員'], ['ある部活動の部員', '大会の出場選手'], ['ある町内会の会員', '清掃活動の当番']]);
    const text = `${who[0]} ${n} 人の中から、${who[1]}を ${r} 人選ぶことになった。その組み合わせは全部で何通りあるか。`;
    const cands = [cnP(n, r), cnC(n, r - 1), cnC(n, r + 1), cnC(n + 1, r), cnC(n - 1, r), cnC(n, r) * 2, cnP(n, r) / 2];
    const ch = cnChoices(ans, cbDup(cands, ans), Math.max(2, Math.round(ans / 8)), '通り');
    const r2 = Math.min(r, n - r);
    return {
        unit: CB_UNIT, title: '組合せ', text, prompt: '', correctAnswer: ans, customChoices: ch,
        steps: [
            `選ぶ順番は関係ない（選ばれた ${r} 人の組が同じなら同じ組合せ）ので、組合せ ${cbCStr(n, r)} を計算する`,
            `順に選ぶと ${cbProd(n, r)}＝${cnFmt(cnP(n, r))} 通りだが、同じ ${r} 人の組を ${r}!＝${cnFmt(cnF(r))} 通りの順番で重複して数えているので、${r}! で割る`,
            `${cbCalc(n, r)}${r2 !== r ? `（${cbCStr(n, r)}＝${cbCStr(n, n - r)} なので、選ばない ${n - r} 人を選ぶと考えて計算すると楽）` : ''}`,
            `答え：${cnFmt(ans)} 通り`
        ]
    };
}

// ============ Lv.2 組合せ（グループ別） ============
function cbGroups() {
    for (;;) {
        const ng = getRandomChoice([3, 4, 4]), names = ['50 歳代', '40 歳代', '30 歳代', '20 歳代'].slice(4 - ng);
        const cnt = names.map(() => getRandomInt(3, 7)), pk = cnt.map(c => getRandomChoice([1, 1, 2, 2, 3].filter(x => x <= c - 1)));
        const vals = cnt.map((c, i) => cnC(c, pk[i])), ans = vals.reduce((a, b) => a * b, 1), tot = cnt.reduce((a, b) => a + b, 0);
        if (ans < 300 || ans > 20000 || pk.every(x => x === 1)) continue;
        const text = `ある部署の社員数は ${tot} 人で、年齢別の内訳は${names.map((nm, i) => `${nm}が ${cnt[i]} 人`).join('、')}となっている。この部署で年末に旅行会を行うこととし、企画委員を${names.map((nm, i) => `${nm}から ${pk[i]} 人`).join('、')}選ぶことにした。このとき、委員として選ばれる社員の組合せは何通りあるか。`;
        const cands = [];
        pk.forEach((p, i) => { if (p >= 2) cands.push(ans * cnF(p)); cands.push(ans / vals[i] * cnP(cnt[i], p)); if (vals[i] > 1) cands.push(ans / vals[i]); });
        cands.push(ans * 2, ans / 2, ans * 3 / 2, ans * 3 / 4);
        const ch = cnChoices(ans, cbDup(cands, ans), Math.max(2, Math.round(ans / 5)), '通り');
        if (!ch) continue;
        return {
            unit: CB_UNIT, title: '組合せ（グループ別）', text, prompt: '', correctAnswer: ans, customChoices: ch,
            steps: [
                `選ぶ人数は、グループごとに決まっている。グループごとの選び方（組合せ）を求め、それらを掛け合わせる（積の法則）`,
                ...names.map((nm, i) => `${nm}：${cnCnt(cnt[i], pk[i])}`),
                `${vals.join('×')}＝${cnFmt(ans)} 通り`
            ]
        };
    }
}
function cnCnt(n, r) { return `${n} 人から ${r} 人を選ぶ ${cbCalc(n, r)} 通り`; }

// ============ Lv.3 余事象 ============
function cbComplement() {
    for (;;) {
        const a = getRandomInt(4, 8), b = getRandomInt(3, 6), r = getRandomInt(3, Math.min(6, a)), swap = getRandomChoice([false, false, true]);
        const major = swap ? '女性' : '男性', minor = swap ? '男性' : '女性';       // major が a 人、minor が b 人。「少なくとも minor を含む」
        const all = cnC(a + b, r), none = cnC(a, r), ans = all - none;
        if (ans < 20 || ans > 5000) continue;
        const text = `${major} ${a} 人、${minor} ${b} 人の中から ${r} 人を選ぶとき、少なくとも${minor} 1 人を含む選び方は何通りあるか。`;
        const cands = [all, none, b * cnC(a + b - 1, r - 1), b * cnC(a, r - 1), all - 1, cnC(b, 1) * cnC(a, r - 1) + cnC(b, 2) * cnC(a, r - 2), ans + none / 2];
        const ch = cnChoices(ans, cbDup(cands, ans), Math.max(2, Math.round(ans / 6)), '通り');
        return {
            unit: CB_UNIT, title: '余事象', text, prompt: '', correctAnswer: ans, customChoices: ch,
            steps: [
                `「少なくとも${minor} 1 人を含む」は、${minor}が 1 人、2 人、…と場合分けすると大変。そこで、全体から「${minor}を 1 人も含まない（${major}だけ）」場合を引く（余事象）`,
                `全体：${a + b} 人から ${r} 人を選ぶ ${cbCalc(a + b, r)}`,
                `${minor}を 1 人も含まない（${major} ${a} 人から ${r} 人を選ぶ）：${cbCalc(a, r)}`,
                `${cnFmt(all)}－${cnFmt(none)}＝${cnFmt(ans)} 通り`
            ]
        };
    }
}

// ============ Lv.4 図形（三角形の個数） ============
function cbTriangle() {
    const m = getRandomInt(4, 6), k = getRandomInt(3, 5), ans = cnC(m + k, 3) - cnC(m, 3) - cnC(k, 3);
    const items = [], P = [], Q = [];
    const yP = i => 1.5 + 0.1 * i, yQ = i => 0.6 - 0.1 * i;
    items.push({ k: 'seg', a: [0.2, yP(0.2)], b: [m + 0.8, yP(m + 0.8)] }, { k: 'seg', a: [0.5, yQ(0.2)], b: [k + 1.1, yQ(k + 1.1)] });
    for (let i = 1; i <= m; i++) { P.push([i, yP(i)]); items.push({ k: 'dot', p: [i, yP(i)], tag: 'P' }, { k: 'lab', p: [i, yP(i)], s: `P${CB_SUB[i]}`, dir: [0, 1] }); }
    for (let i = 1; i <= k; i++) { Q.push([i + 0.3, yQ(i + 0.3)]); items.push({ k: 'dot', p: [i + 0.3, yQ(i + 0.3)], tag: 'Q' }, { k: 'lab', p: [i + 0.3, yQ(i + 0.3)], s: `Q${CB_SUB[i]}`, dir: [0, 1] }); }
    const text = `次の図のように、点 P${CB_SUB[1]}〜P${CB_SUB[m]} の ${m} 個の点が一直線上にならび、点 Q${CB_SUB[1]}〜Q${CB_SUB[k]} の ${k} 個の点が別の直線上にならんでいる。これら ${m + k} 個の点から 3 個を選び、選んだ 3 点を直線で結んでできる三角形の個数として、正しいのはどれか。`;
    return {
        unit: CB_UNIT, title: '図形（三角形の個数）', text, prompt: '', figure: { type: 'geom', items, pad: 16 }, correctAnswer: ans, consecutive: true, step: 2, unitSuffix: '個', tight: true,
        steps: [
            `3 点を選んで三角形になるのは、3 点が一直線上にないとき。同じ直線上の 3 点を選んでも三角形にならないので、全体から引く`,
            `${m + k} 個の点から 3 個を選ぶ ${cbCalc(m + k, 3)}`,
            `3 点とも P の直線上にある選び方：${cbCalc(m, 3)}。3 点とも Q の直線上にある選び方：${cbCalc(k, 3)}`,
            `${cnFmt(cnC(m + k, 3))}－${cnC(m, 3)}－${cnC(k, 3)}＝${ans} 個`,
            `〔別解〕三角形は「P の直線上から 2 点・Q の直線上から 1 点」か「P から 1 点・Q から 2 点」のどちらか。${cbCStr(m, 2)}×${k}＋${m}×${cbCStr(k, 2)}＝${cnC(m, 2) * k}＋${m * cnC(k, 2)}＝${ans} 個`
        ]
    };
}

// ============ Lv.5 順列と組合せ（偶数のカードがちょうど1枚） ============
function cbCards() {
    for (;;) {
        const withZero = getRandomChoice([true, false]), top = getRandomChoice([7, 8, 9, 9]), r = getRandomChoice([4, 5, 5]);
        const lo = withZero ? 0 : 1, cards = []; for (let d = lo; d <= top; d++) cards.push(d);
        const odd = cards.filter(d => d % 2 === 1).length, evenNz = cards.filter(d => d % 2 === 0 && d !== 0).length;
        if (odd < r - 1) continue;
        const A = evenNz * cnC(odd, r - 1) * cnF(r);                                  // 偶数が 0 以外
        const B = withZero ? cnC(odd, r - 1) * (r - 1) * cnF(r - 1) : 0;              // 偶数が 0：先頭に 0 は置けない
        const ans = A + B, noLead = (evenNz + (withZero ? 1 : 0)) * cnC(odd, r - 1) * cnF(r);
        const text = `${lo}〜${top} の異なる数字が一つずつ記載された ${cards.length} 枚のカードから ${r} 枚選んだ後、左右に並べて ${r} 桁の数を作る。${withZero ? '（0 から始まるものは ' + r + ' 桁の数とは認めない。）' : ''}このとき、偶数が記載されたカードが 1 枚だけ並ぶような ${r} 桁の数はいくつあるか。`;
        const cands = [cnC(odd, r - 1) * (evenNz + (withZero ? 1 : 0)), noLead, evenNz * cnC(odd, r - 1) * cnF(r - 1), A, ans * 2, cnC(cards.length, r) * cnF(r) / 5, noLead * 2, ans / 2, ans * 3 / 2, ans / 4 * 3];
        const ch = cnChoices(ans, cbDup(cands, ans), Math.max(10, Math.round(ans / 6 / 10) * 10), '');
        if (!ch) continue;
        const oddL = cards.filter(d => d % 2 === 1), evL = cards.filter(d => d % 2 === 0 && d !== 0);
        const steps = withZero ? [
            `偶数のカードは 0 を含めて ${evL.length + 1} 枚（${cnJoin([0, ...evL])}）、奇数のカードは ${odd} 枚（${cnJoin(oddL)}）。偶数がちょうど 1 枚なので、偶数を 1 枚、奇数を ${r - 1} 枚選ぶ。ただし 0 は先頭に置けないので、偶数が 0 か 0 以外かで場合分けする`,
            `〔偶数が 0 以外のとき〕偶数の選び方 ${evL.length} 通り × 奇数の選び方 ${cbCStr(odd, r - 1)}＝${cnC(odd, r - 1)} 通り。選んだ ${r} 枚を並べる ${r}!＝${cnFmt(cnF(r))} 通り（先頭が 0 になることはない）→ ${evL.length}×${cnC(odd, r - 1)}×${cnFmt(cnF(r))}＝${cnFmt(A)} 個`,
            `〔偶数が 0 のとき〕奇数の選び方 ${cbCStr(odd, r - 1)}＝${cnC(odd, r - 1)} 通り。先頭には 0 以外の ${r - 1} 枚のどれかを置き、残りの ${r - 1} 枚（0 を含む）を並べる ${r - 1}! 通り → ${cnC(odd, r - 1)}×${r - 1}×${cnF(r - 1)}＝${cnFmt(B)} 個`,
            `${cnFmt(A)}＋${cnFmt(B)}＝${cnFmt(ans)} 個`
        ] : [
            `偶数のカードは ${evL.length} 枚（${cnJoin(evL)}）、奇数のカードは ${odd} 枚（${cnJoin(oddL)}）。偶数がちょうど 1 枚なので、偶数を 1 枚、奇数を ${r - 1} 枚選ぶ`,
            `偶数の選び方は ${evL.length} 通り、奇数の選び方は ${cbCStr(odd, r - 1)}＝${cnC(odd, r - 1)} 通り`,
            `選んだ ${r} 枚を左右に並べる順列は ${r}!＝${cnFmt(cnF(r))} 通り`,
            `${evL.length}×${cnC(odd, r - 1)}×${cnFmt(cnF(r))}＝${cnFmt(ans)} 個`
        ];
        return { unit: CB_UNIT, title: '順列と組合せ', text, prompt: '', correctAnswer: ans, customChoices: ch, steps };
    }
}

// ============ Lv.6 仕切り法A（どの果物も1個以上） ============
const CB_FRUIT = ['柿', '梨', 'りんご', 'みかん', 'ぶどう', 'もも'];
function cbDivA() {
    const k = getRandomChoice([3, 3, 4]), n = getRandomInt(k + 3, k + 8), ans = cnC(n - 1, k - 1), fr = shuffleArray(CB_FRUIT.slice()).slice(0, k);
    const text = `${cnJoin(fr)}の ${k} 種類の果物を合計 ${n} 個買いたい。どの果物も 1 個以上買うものとした場合、買い方は何通りあるか。`;
    const cands = [cnC(n + k - 1, k - 1), cnC(n, k - 1), cnC(n - 1, k), cnC(n, k), cnC(n - 2, k - 1), cnC(n - 1, k - 1) + 1, cnP(n - 1, k - 1)];
    const ch = cnChoices(ans, cbDup(cands, ans), Math.max(2, Math.round(ans / 8)), '通り');
    return {
        unit: CB_UNIT, title: '仕切り法A（1個以上）', text, prompt: '', correctAnswer: ans, customChoices: ch,
        steps: [
            `買う ${n} 個の果物を ○ で表し、横 1 列に並べる。種類ごとに分けるための仕切り「｜」を ${k - 1} 本入れると、${k} 種類に分けられる（例：○○｜○｜○○… のように、仕切りで区切られた個数が左から順に ${fr[0]}、${fr[1]}、…の個数）`,
            `どの果物も 1 個以上買うので、仕切りは両端や、仕切りどうしが続く位置には入れられない。${n} 個の ○ の間（すきま）は ${n - 1} か所あり、そのうちの ${k - 1} か所に仕切りを入れる`,
            `${n - 1} か所から ${k - 1} か所を選ぶ ${cbCalc(n - 1, k - 1)}`,
            `答え：${ans} 通り`,
            `〔別解〕先に ${k} 種類を 1 個ずつ買っておくと、残り ${n - k} 個を 0 個もありで ${k} 種類に分ける問題になる。○ ${n - k} 個と仕切り ${k - 1} 本の合計 ${n - 1} か所から仕切りの位置 ${k - 1} か所を選ぶので、${cbCStr(n - 1, k - 1)}＝${ans} 通りで一致する`
        ]
    };
}

// ============ Lv.7 仕切り法B（0個もあり） ============
function cbDivB() {
    const k = getRandomChoice([3, 3, 4]), n = getRandomInt(3, k === 3 ? 8 : 6), ans = cnC(n + k - 1, k - 1), fr = shuffleArray(CB_FRUIT.slice()).slice(0, k);
    const text = `${cnJoin(fr)}の ${k} 種類の果物がある。${n} 個の果物を買うとき、何通りの買い方があるか。ただし、含まれない果物があってもよい。`;
    const cands = [cnC(n - 1, k - 1), cnC(n, k - 1), cnC(n + k - 1, k), cnC(n + k, k - 1), Math.pow(k, n), cnC(n + k - 2, k - 1), cnC(n + k - 1, k - 1) + 3, cnP(n + k - 1, k - 1) / 2];
    const ch = cnChoices(ans, cbDup(cands, ans), Math.max(2, Math.round(ans / 8)), '通り');
    return {
        unit: CB_UNIT, title: '仕切り法B（0個もあり）', text, prompt: '', correctAnswer: ans, customChoices: ch,
        steps: [
            `買う ${n} 個の果物を ○ で表し、種類ごとに分ける仕切り「｜」を ${k - 1} 本使う。○ ${n} 個と ｜ ${k - 1} 本を 1 列に並べたとき、仕切りで区切られた個数が左から順に ${fr.join('、')}の個数になる（含まれない果物は、仕切りが続く、または端にある場合）`,
            `並べる場所は合計 ${n}＋${k - 1}＝${n + k - 1} か所。そのうちの ${k - 1} か所を仕切りにすればよい`,
            `${n + k - 1} か所から ${k - 1} か所を選ぶ ${cbCalc(n + k - 1, k - 1)}`,
            `答え：${ans} 通り`
        ]
    };
}
