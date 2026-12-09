// 実行: node tests/run.js   （ブラウザ用の通常<script>をそのまま読み込んで検証する）
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const load = f => vm.runInThisContext(fs.readFileSync(path.join(root, f), 'utf8'), { filename: f });
load('js/core.js');
load('js/geom.js');
fs.readdirSync(path.join(root, 'js/units')).sort().forEach(f => load('js/units/' + f));
const R = vm.runInThisContext('({UnitRegistry, generateQuestion, generateChoices, initPRNG, Geom})');

const N = Number(process.argv[2] || 3000);
let totalBad = 0;
const near = (a, b) => Math.abs(a - b) < 1e-9;

// 濃度(u1)だけは問題文から数値を読み取り、独立した計算で答えを照合する
function checkU1(q) {
    const n = (q.text.match(/\d+(\.\d+)?/g) || []).map(Number);
    let exp;
    if (q.title === '混合の基本') { const [c1, w1, c2, w2] = n; exp = (w1 * c1 + w2 * c2) / (w1 + w2); }
    else if (q.title === '水の追加') { const [c1, w, c2] = n; exp = w * c1 / c2 - w; }
    else if (q.title === '食塩の追加') { const [c1, w, c2] = n; exp = (w * c2 / 100 - w * c1 / 100) / (1 - c2 / 100); }
    else if (q.title === '水の蒸発') { const [c1, w, c2] = n; exp = w - w * c1 / c2; }
    else {
        const [ca, wa, cb, wb] = n; exp = null;
        const f = x => ((wa - x) * ca / 100 + x * cb / 100) / wa - ((wb - x) * cb / 100 + x * ca / 100) / wb;
        for (let x = 1; x <= Math.min(wa, wb); x++) if (Math.abs(f(x)) < 1e-12) { exp = x; break; }
    }
    return exp !== null && near(q.correctAnswer, exp);
}

// 年齢算(u2): 問題文の数値だけから総当たりで解き直し、出題の答えと照合する
function checkU2(q) {
    const n = (q.text + q.prompt).match(/\d+/g).map(Number);
    if (q.title === '3人の年齢算') {
        const [, avg, g, m, f] = n;                       // 先頭の「3人」の3は除く
        const sols = [];
        let past = null;
        for (let y = 1; y <= 100; y++) if (g + y === m * y) past = y;
        if (past === null) return false;
        const d = f - m * past;                           // 父は母より d 歳年上
        for (let x = past + 1; x <= 100; x++) if (x + (x + g) + (x + g + d) === 3 * avg) sols.push(x);
        return sols.length === 1 && q.correctAnswer === sols[0];
    }
    if (q.title === '年齢算の基本') {
        const [a, p, m] = n;
        for (let x = 1; x <= 100; x++) if (p + x === m * (a + x)) return q.correctAnswer === x;
        return false;
    }
    if (q.title === '倍数関係の年齢算') {
        const [k, nn, m] = n;
        for (let c = 1; c <= 100; c++) if (k * c + nn === m * (c + nn)) return q.correctAnswer === k * c;
        return false;
    }
    const [a, b, d, nn, m] = n;            // 連立方程式型: 解の個数も数える(一意であること)
    const sols = [];
    for (let y = nn + 1; y <= 100; y++) for (let x = y; x <= 150; x++)
        if (a * x === b * y + d && x - nn === m * (y - nn)) sols.push(y);
    return sols.length === 1 && q.correctAnswer === sols[0];
}


// 売買損益(u3): 問題文の数値だけから総当たりで解き直して照合する
function checkU3(q) {
    const t = q.text + q.prompt, num = x => Number(String(x).replace(/,/g, ''));
    let m;
    if (q.title === '定価と原価の関係') {
        m = t.match(/定価の\s*(\d+)\s*(％|割)引き.*?原価の\s*(\d+)％の利益/s); if (!m) return false;
        const a = m[2] === '割' ? num(m[1]) * 10 : num(m[1]), b = num(m[3]), sols = [];
        for (let i = 1; i <= 500; i++) if ((100 + i) * (100 - a) === (100 + b) * 100) sols.push(i);
        return sols.length === 1 && q.correctAnswer === sols[0];
    }
    if (q.title === '個数を考慮した売買') {
        m = t.match(/1 個 (\d+) 円で何個か仕入れ、1 個 (\d+) 円で売り出したところ、(\d+) 個売れ残.*?([\d,]+) 円の利益/s); if (!m) return false;
        const [c, s, r, P] = [num(m[1]), num(m[2]), num(m[3]), num(m[4])], sols = [];
        for (let n = r + 1; n <= 2000; n++) if (s * (n - r) - c * n === P) sols.push(n);
        return sols.length === 1 && q.correctAnswer === sols[0];
    }
    if (q.title.startsWith('個数を考慮した売買（売上')) {
        m = t.match(/商品 (\d+) 個を、仕入れ価格の (\d+) 割増しで (\d+) 個、(\d+) 割増しで (\d+) 個売り、(\d+) 個を廃棄.*?利益は ?([\d,]+) 円.*?(\d+) 個すべてを仕入れ価格の (\d+) 割増し/s); if (!m) return false;
        const [n, p1, n1, p2, n2, w, P, n3, p3] = m.slice(1).map(num), sols = [];
        if (n3 !== n || n1 + n2 + w !== n) return false;
        for (let x = 1; x <= 5000; x++) if (x * (n1 * (10 + p1) + n2 * (10 + p2) - 10 * n) === 10 * P) sols.push(x);
        return sols.length === 1 && q.correctAnswer * 10 === sols[0] * n * p3;
    }
    // Lv.4: 商品100個を1個ずつ順に販売する様子を再現して売上を合計する
    m = t.match(/この商品の\s*(\d+)％が売れた時点から定価の\s*(\d+)\s*(％|割)引きで.*?この商品の\s*(\d+)％が売れずに/s); if (!m) return false;
    const a = num(m[1]), d = m[3] === '割' ? num(m[2]) * 10 : num(m[2]), u = num(m[4]);
    let sum = 0;
    for (let i = 1; i <= 100; i++) sum += i <= a ? 100 : (i <= 100 - u ? 100 - d : 0);
    return Number.isInteger(sum / 100) && q.correctAnswer === sum / 100;
}

// 平均(u4): 問題文の数値だけから総当たりで解き直して照合する
function checkU4(q, choices) {
    const t = q.text + q.prompt, num = x => Number(String(x).replace(/,/g, ''));
    let m;
    if (q.title === 'グループ内の平均・B') {
        m = t.match(/合計は\s*(\d+)\s*点.*?間には\s*(\d+)\s*点の差.*?平均点は\s*(\d+)\s*点.*?Dの得点の\s*(\d+)\s*倍より\s*(\d+)\s*点高く.*?Cの得点より\s*(\d+)\s*点高かった/s); if (!m) return false;
        const [S, g, m3, k, e, tt] = m.slice(1).map(num), sols = [];
        for (let D = 0; D <= 100; D++) for (let C = 0; C <= 100; C++) {
            const A = D + g, B = k * D + e, E = C + tt - D;
            if (E < 0 || A + B + C + D + E !== S || B + C + E !== 3 * m3) continue;
            if (Math.max(B, C, E) >= A || Math.min(B, C, E) <= D) continue;      // Aが最高点・Dが最低点
            sols.push({ A, B, C, D, E });
        }
        if (sols.length !== 1) return false;
        let correct = 0;
        for (const c of choices) {
            const mm = c.htmlText.match(/([A-E])の得点は\s*(\d+)\s*点/); if (!mm) return false;
            const same = sols[0][mm[1]] === num(mm[2]);
            if (same !== c.isCorrect) return false;
            if (c.isCorrect) correct++;
        }
        return correct === 1 && choices.length === 5;
    }
    if (q.title.startsWith('複数グループの平均・A（1人を除いた')) {
        m = t.match(/Aの身長は\s*(\d+)\s*cm.*?全員の身長の平均は\s*(\d+)\s*cm.*?平均は\s*(\d+)\s*cm.*?全員の体重の平均は\s*([\d.]+)\s*kg.*?平均は\s*([\d.]+)\s*kg/s); if (!m) return false;
        const [hA, hm, hp, w, wp] = m.slice(1).map(Number), ns = [];
        for (let n = 2; n <= 200; n++) if (hm * n === hp * (n - 1) + hA) ns.push(n);
        if (ns.length !== 1) return false;
        return Math.abs(w * ns[0] - wp * (ns[0] - 1) - q.correctAnswer) < 1e-9;
    }
    if (q.title.startsWith('複数グループの平均・A（合格者')) {
        m = t.match(/全受験者の平均点は\s*(\d+)\s*点.*?ちょうど\s*(\d+)\s*倍.*?割合が\s*(\d+)％/s); if (!m) return false;
        const [M, k, p] = m.slice(1).map(num); let hit = [];
        for (let x = 1; x <= 300; x++) if (Math.abs((p * x + (100 - p) * x / k) - 100 * M) < 1e-9) hit.push(x);
        return hit.length === 1 && hit[0] === q.correctAnswer;
    }
    m = t.match(/合格率が\s*(\d+)％、受験者全体の平均点が\s*(\d+)\s*点、不合格者の平均点は\s*(\d+)\s*点で、これは合格最低点より\s*(\d+)\s*点低い/s); if (!m) return false;
    const [p, M, F, d] = m.slice(1).map(num), P = (100 * M - (100 - p) * F) / p;
    return Number.isInteger(P) && P - (F + d) === q.correctAnswer;
}

// 一次方程式(u5): 問題文の数値だけから総当たりで解き直して照合する（分数は {{n/d}} 記号 → n/d に読み替え）
function checkU5(q) {
    const t = (q.text + q.prompt).replace(/\{\{(\d+)\/(\d+)\}\}/g, '$1/$2'), num = x => Number(String(x).replace(/,/g, ''));
    const yen = str => { if (/^\d+円$/.test(str)) return num(str.replace('円', '')); const m = str.match(/^(?:(\d+)万)?(?:(\d*)千)?円$/); if (!m) return NaN; return (m[1] ? num(m[1]) * 10000 : 0) + (str.includes('千') ? (m[2] === '' ? 1 : num(m[2])) * 1000 : 0); };
    let m;
    if (q.title === '[＝]の関係') {
        m = t.match(/合計額は(.+?)であり、Aは(.+?)を\s*(\d+)\s*か月ごとに.*?始めてから\s*(\d+)\s*か月目に.*?合計額が(.+?)になる/s); if (!m) return false;
        const S = yen(m[1]), per = yen(m[2]), mm = num(m[3]), T = num(m[4]), U = yen(m[5]), sols = [];
        if ([S, per, U].some(Number.isNaN) || T % mm !== 0) return false;
        for (let a = 0; a <= S; a += 1000) { const b = S - a; if (a + per * (T / mm) + (T + 1) * b === U) sols.push(a / 1000); }
        return sols.length === 1 && sols[0] === q.correctAnswer;
    }
    if (q.title === '相当算') {
        m = t.match(/仕入れた数の(\d+)\/(\d+)が売れた。翌日には\s*1 日目に売れた数の(\d+)\/(\d+)が売れたが、まだ\s*(\d+)/s); if (!m) return false;
        const [a, b, c, d, R] = m.slice(1).map(num), sols = [];
        for (let n = 1; n <= 3000; n++) {
            if ((n * a) % b) continue; const day1 = n * a / b; if ((day1 * c) % d) continue;
            if (n - day1 - day1 * c / d === R) sols.push(n);
        }
        return sols.length === 1 && sols[0] === q.correctAnswer;
    }
    if (q.title === '全体数の分割・A') {
        const dens = [...t.matchAll(/(\d+) 人に 1 人は/g)].map(x => num(x[1])); m = t.match(/合計で\s*(\d+)\s*人/); if (!m || dens.length < 3) return false;
        const T = num(m[1]), sols = [];
        for (let N = 1; N <= 5000; N++) if (dens.every(dn => N % dn === 0) && dens.reduce((s, dn) => s + N / dn, 0) === T) sols.push(N);
        return sols.length === 1 && sols[0] === q.correctAnswer;
    }
    m = t.match(/全ページ数の(\d+)\/(\d+)より\s*(\d+)\s*ページ多く読み、2 日目は.*?ページ数の(\d+)\/(\d+)より\s*(\d+)\s*ページ多く.*?ちょうど(\d+)\/(\d+)となった/s); if (!m) return false;
    const [p1, a, x, p2, b, y, u, c] = m.slice(1).map(num), sols = [];
    for (let N = 1; N <= 5000; N++) {
        if ((p1 * N) % a) continue; const rem1 = N - p1 * N / a - x; if (rem1 <= 0 || (p2 * rem1) % b) continue;
        const unread = rem1 - (p2 * rem1 / b + y); if (unread > 0 && unread * c === u * N) sols.push(N);
    }
    return sols.length === 1 && sols[0] === q.correctAnswer;
}

// 連立方程式(u6): 問題文の数値だけから総当たり・別解法で解き直して照合する
function checkU6(q, choices) {
    const t = (q.text + '\n' + q.prompt).replace(/\{\{(\d+)\/(\d+)\}\}/g, '$1/$2'), num = x => Number(String(x).replace(/,/g, ''));
    let m;
    if (q.title === '比例配分') {
        m = t.match(/([\d,]+) 万円の利益.*?AがBの ([\d.]+) 倍、BがCの ([\d.]+) 倍/s); if (!m) return false;
        const P = num(m[1]), k1 = num(m[2]), k2 = num(m[3]);
        return Number.isInteger(q.correctAnswer) && Math.abs(P * k1 * k2 / (k1 * k2 + k2 + 1) - q.correctAnswer) < 1e-6;
    }
    if (q.title === '計算の工夫') {
        m = t.match(/^(\S+?)と(\S+?)が合わせて\s*(\d+)\s*個、(\S+?)と(\S+?)が合わせて\s*(\d+)\s*個、(\S+?)と(\S+?)が合わせて\s*(\d+)\s*個/); const tg = t.match(/、(\S+?)の個数/);
        if (!m || !tg) return false;
        const n1 = m[1], n2 = m[2], n3 = m[5], [s1, s2, s3] = [m[3], m[6], m[9]].map(num), sols = [];
        for (let x = 0; x <= 80; x++) for (let y = 0; y <= 80; y++) for (let z = 0; z <= 80; z++) if (x + y === s1 && y + z === s2 && z + x === s3) sols.push({ [n1]: x, [n2]: y, [n3]: z });
        return sols.length === 1 && sols[0][tg[1]] === q.correctAnswer;
    }
    if (q.title === '変動前と変動後') {
        m = t.match(/女子が\s*(\d+)％減り男子が\s*(\d+)％増えた結果、全体として\s*(\d+)％の増加.*?男女合わせて\s*(\d+)\s*人/s); if (!m) return false;
        const [a, b, c, T] = m.slice(1).map(num), sols = [];
        for (let f = 0; f <= T; f++) if (f * (100 - a) + (T - f) * (100 + b) === T * (100 + c)) sols.push(f);
        return sols.length === 1 && Number.isInteger(sols[0] * (100 - a) / 100) && sols[0] * (100 - a) / 100 === q.correctAnswer;
    }
    if (q.title === '変動前と変動後（同数増加）') {
        m = t.match(/\s*(\d+) 年前には\s*([\d,]+)\s*人.*?A区が\s*(\d+)％、B区が\s*(\d+)％、C区が\s*(\d+)％.*?現在の([ABC])区/s); if (!m) return false;
        const T0 = num(m[2]), rs = [num(m[3]), num(m[4]), num(m[5])], ti = 'ABC'.indexOf(m[6]);
        const d = T0 / rs.reduce((s, r) => s + 100 / r, 0), ans = 100 * d / rs[ti] + d;
        let ok = 0; for (const c of choices) if (c.isCorrect) { ok++; if (!c.htmlText.includes(ans.toLocaleString())) return false; }
        return Math.abs(ans - q.correctAnswer) < 1e-6 && Math.abs(d - Math.round(d)) < 1e-6 && ok === 1 && choices.length === 5;   // 浮動小数点の誤差を許容
    }
    if (q.title === '3つの文字・B') {
        m = t.match(/(\d+) 点、(\d+) 点、(\d+) 点のエリアが.*?矢を\s*(\d+)\s*本射たところ.*?合計は\s*(\d+)\s*点.*?(\d+) 点のエリアに命中した矢の数は、(\d+) 点のエリアに命中した矢の数の(\d+)\/(\d+)であった.*?(\d+) 点のエリアに命中した矢の数と (\d+) 点のエリアに命中した矢の数の合計/s); if (!m) return false;
        const [p1, p2, p3, n, S, pz, px, u, v, qa, qb] = m.slice(1).map(num), sols = [];
        if (pz !== p3 || px !== p1) return false;
        for (let x = 1; x <= n; x++) for (let y = 1; y <= n - x; y++) { const z = n - x - y; if (z >= 1 && p1 * x + p2 * y + p3 * z === S && z * v === x * u) sols.push({ [p1]: x, [p2]: y, [p3]: z }); }
        return sols.length === 1 && sols[0][qa] + sols[0][qb] === q.correctAnswer;
    }
    const conds = [...t.matchAll(/Aグループのメンバーに\s*(\d+)\s*本ずつ、Bグループのメンバーに\s*(\d+)\s*本ずつ配ると、\s*(\d+)\s*本(足りなくなる|余る)/g)].map(x => [num(x[1]), num(x[2]), x[4] === '余る' ? num(x[3]) : -num(x[3])]);
    if (conds.length !== 3) return false;
    const sols = [];
    for (let a = 1; a <= 100; a++) for (let b = 1; b <= 100; b++) {
        const Ns = conds.map(([p, qq, s]) => p * a + qq * b + s);
        if (Ns[0] === Ns[1] && Ns[1] === Ns[2] && Ns[0] > 0) sols.push([a, b]);
    }
    return sols.length === 1 && sols[0][0] + sols[0][1] === q.correctAnswer;
}

// 不定方程式(u7): 問題文の数値だけから総当たりで解き直し、解が1組だけであることも確認する
function checkU7(q) {
    const t = (q.text + '\n' + q.prompt).replace(/\{\{(\d+)\/(\d+)\}\}/g, '$1/$2'), num = x => Number(String(x).replace(/,/g, ''));
    let m;
    if (q.title === '値の求め方') {
        m = t.match(/(\d+) 円玉、(\d+) 円玉、(\d+) 円玉をそれぞれ.*?([\d,]+) 円にしたい。硬貨の枚数が全部で\s*(\d+)\s*枚ある.*?(\d+) 円玉は何枚/s); if (!m) return false;
        const [v1, v2, v3, M, n, tv] = m.slice(1).map(num), sols = [];
        for (let x = 1; x <= n; x++) for (let y = 1; y <= n - x; y++) { const z = n - x - y; if (z >= 1 && v1 * x + v2 * y + v3 * z === M) sols.push([x, y, z]); }
        return sols.length === 1 && sols[0][[v1, v2, v3].indexOf(tv)] === q.correctAnswer;
    }
    if (q.title === '3文字1式・A') {
        m = t.match(/値段は、(\d+) 円、(\d+) 円、(\d+) 円である.*?合計金額が\s*([\d,]+)\s*円/s); const tg = t.match(/([ABC])定食を注文した人は何人か/); if (!m || !tg) return false;
        const [p1, p2, p3, M] = m.slice(1).map(num), sols = [];
        for (let a = 1; p1 * a < M; a++) for (let b = 1; p1 * a + p2 * b < M; b++) { const r = M - p1 * a - p2 * b; if (r > 0 && r % p3 === 0) sols.push([a, b, r / p3]); }
        return sols.length === 1 && sols[0]['ABC'.indexOf(tg[1])] === q.correctAnswer;
    }
    m = t.match(/赤色の棒の長さの\s*(\d+)\s*倍は、青色の棒の長さの\s*(\d+)\s*倍と等しい/); if (!m) return false;
    const [p, qq] = [num(m[1]), num(m[2])];
    let a, b, c, d, f = t.match(/青色の棒の長さの(\d+)\/(\d+)倍は、黄色の棒の長さの(\d+)\/(\d+)倍と等しい/);
    if (f) [a, b, c, d] = f.slice(1).map(num);
    else { f = t.match(/青色の棒の長さの\s*(\d+)\s*倍は、黄色の棒の長さの\s*(\d+)\s*倍と等しい/); if (!f) return false; [a, c] = [num(f[1]), num(f[2])]; b = 1; d = 1; }
    const sols = [];
    for (let R = 1; R < 100; R++) for (let B = 1; B < 100; B++) for (let Y = 1; Y < 100; Y++) if (p * R === qq * B && a * d * B === c * b * Y) sols.push(R + B + Y);
    return sols.length === 1 && sols[0] === q.correctAnswer;
}

// 不定方程式(u7): 問題文の数値だけから総当たりで解き直し、解が1組であることも確認する
function checkU7(q) {
    const t = (q.text + '\n' + q.prompt).replace(/\{\{(\d+)\/(\d+)\}\}/g, '$1/$2'), num = x => Number(String(x).replace(/,/g, ''));
    let m;
    if (q.title === '値の求め方') {
        m = t.match(/(\d+) 円玉、(\d+) 円玉、(\d+) 円玉.*?用いて\s*(\d+)\s*円にしたい.*?全部で\s*(\d+)\s*枚.*?(\d+) 円玉は何枚/s); if (!m) return false;
        const [d1, d2, d3, M, N, tg] = m.slice(1).map(num), sols = [];
        for (let x = 1; x <= N; x++) for (let y = 1; y <= N - x; y++) { const z = N - x - y; if (z >= 1 && d1 * x + d2 * y + d3 * z === M) sols.push({ [d1]: x, [d2]: y, [d3]: z }); }
        return sols.length === 1 && sols[0][tg] === q.correctAnswer;
    }
    if (q.title === '3文字1式・A') {
        m = t.match(/値段は、(\d+) 円、(\d+) 円、(\d+) 円.*?合計金額が\s*([\d,]+)\s*円.*?([ABC])定食を注文/s); if (!m) return false;
        const [p1, p2, p3, M] = m.slice(1, 5).map(num), ti = 'ABC'.indexOf(m[5]), sols = [];
        for (let a = 1; a * p1 < M; a++) for (let b = 1; a * p1 + b * p2 < M; b++) { const r = M - a * p1 - b * p2; if (r > 0 && r % p3 === 0) sols.push([a, b, r / p3]); }
        return sols.length === 1 && sols[0][ti] === q.correctAnswer;
    }
    m = t.match(/の棒の長さの\s*(\d+)\s*倍は、.+?の棒の長さの\s*(\d+)\s*倍と等しい.*?の棒の長さの1\/(\d+)倍は、.+?の棒の長さの1\/(\d+)倍と等しい/s); if (!m) return false;
    const [a, b, c, d] = m.slice(1).map(num), sols = [];
    for (let R = 1; R < 100; R++) for (let B = 1; B < 100; B++) for (let Y = 1; Y < 100; Y++) if (a * R === b * B && d * B === c * Y) sols.push(R + B + Y);
    return sols.length === 1 && sols[0] === q.correctAnswer;
}

// 旅人算(u8): 問題文の数値だけから、公式を使わない別の方法（時間を刻んだシミュレーション等）で解き直して照合する
function checkU8(q, choices) {
    const t = (q.text + '\n' + q.prompt), num = x => Number(String(x).replace(/,/g, ''));
    let m;
    if (q.title === '出会い算（時間を求める）') {
        m = t.match(/([\d.]+) km 離れた.*?分速\s*(\d+)\s*m.*?分速\s*(\d+)\s*m/s); if (!m) return false;
        const D = Math.round(num(m[1]) * 1000), vA = num(m[2]), vB = num(m[3]);
        for (let min = 1; min <= 200; min++) if (vA * min + vB * min === D) return min === q.correctAnswer;
        return false;
    }
    if (q.title === '出会い算（速さを求める）') {
        m = t.match(/([\d,]+) m 離れた場所から.*?(\d+) 分後に.*?分速\s*(\d+)\s*m/s); if (!m) return false;
        const D = num(m[1]), mins = num(m[2]), vA = num(m[3]);
        for (let vB = 1; vB <= 500; vB++) if ((vA + vB) * mins === D) return vB === q.correctAnswer;
        return false;
    }
    if (q.title === '追いかけ算') {
        m = t.match(/歩く速さは分速\s*(\d+)\s*m、.*?速さは分速\s*(\d+)\s*m である。.*?出発してから\s*(\d+)\s*分後/s); if (!m) return false;
        const [s1, s2, T] = m.slice(1).map(num); let ans = null;
        for (let k = 1; k <= 400; k++) { const tt = k / 2; if (s1 * (T + tt) === s2 * tt) { ans = [tt, s2 * tt]; break; } }   // 0.5分刻みで追いつく瞬間を探す
        if (!ans) return false;
        let hit = 0;
        for (const c of choices) { const mm = c.htmlText.match(/([\d.]+) 分 (\d+) m/); if (!mm) return false; const same = Number(mm[1]) === ans[0] && Number(mm[2]) === ans[1]; if (same !== c.isCorrect) return false; if (same) hit++; }
        return hit === 1 && choices.length === 5;
    }
    if (q.title === '周回問題（池の周り）') {
        m = t.match(/(\d+) m ある池.*?同じ方向へ進むと\s*(\d+)\s*分で.*?反対方向へ進むと\s*(\d+)\s*分で/s); if (!m) return false;
        const [L, t1, t2] = m.slice(1).map(num), sols = [];
        for (let a = 1; a <= 400; a++) for (let b = 1; b < a; b++) if ((a - b) * t1 === L && (a + b) * t2 === L) sols.push(b);
        return sols.length === 1 && sols[0] === q.correctAnswer;
    }
    if (q.title === '周回問題（すれ違う回数）') {
        m = t.match(/1 周\s*(\d+)\s*m.*?毎秒\s*(\d+)\s*m.*?毎秒\s*(\d+)\s*m.*?(\d+) 分間/s); if (!m) return false;
        const [L, vA, vB, T] = m.slice(1).map(num); let cnt = 0, prev = 0;
        for (let sec = 1; sec <= T * 60; sec++) {                 // 1秒ごとに、2人が出会った回数（相対距離がLの倍数を跨いだ回数）を数える
            const rel = (vA + vB) * sec, now = Math.floor(rel / L); if (now > prev) { cnt += now - prev; prev = now; }
        }
        return cnt === q.correctAnswer;
    }
    if (q.title === '追いかけ算（引き返して追いかける）') {
        m = t.match(/分速\s*(\d+)\s*m の速さで歩いて.*?(\d+) 分後に.*?分速\s*(\d+)\s*m で走って.*?分速\s*(\d+)\s*m で/s); if (!m) return false;
        const [w, T, r, b] = m.slice(1).map(num);
        // 15秒刻みで時刻を進めて位置を比べる（位置は整数mになる条件で出題される）
        const dt = 0.25; let t0 = 0, xb = 0, xs = 0, phase = 0;
        for (let k = 1; k <= 4 * 300; k++) {
            t0 = k * dt; xs = w * t0;
            if (t0 <= T) xb = w * t0;
            else if (phase === 0) { xb = w * T - r * (t0 - T); if (xb <= 0) { xb = 0; phase = 1; var tHome = T + (w * T) / r; } }
            if (phase === 1 && t0 > tHome) { xb = b * (t0 - tHome); if (xb >= xs) return Math.abs(xb - xs) < 1e-9 && xb === q.correctAnswer; }
            if (phase === 0 && t0 > T && xb <= 0) phase = 1;
        }
        return false;
    }
    m = t.match(/1 辺の長さが\s*(\d+)\s*cm の(.+?)の辺上.*?頂点 A から毎秒\s*(\d+)\s*cm.*?頂点 ([A-H]) から毎秒\s*(\d+)\s*cm/s); if (!m) return false;
    const s = num(m[1]), nTxt = m[2].match(/[A-H]+$/)[0].length, vP = num(m[3]), qi = 'ABCDEFGH'.indexOf(m[4]), vQ = num(m[5]), perim = nTxt * s;
    for (let k = 1; k <= 4 * 200; k++) { const tt = k / 4; if ((qi * s + (vQ - vP) * tt) % perim === 0) { let hit = 0; for (const c of choices) { const same = Math.abs(Number(c.htmlText.replace(/[^\d.]/g, '').replace(/^[^\d]*/, '').slice(0)) - 0) >= 0; if (c.isCorrect) { hit++; if (!c.htmlText.includes(` ${tt} 秒`)) return false; } } return tt === q.correctAnswer && hit === 1 && choices.length === 5; } }
    return false;
}

// 旅人算(u8): 問題文の数値だけから、別の解き方（位置の方程式・時間を進めるシミュレーション）で解き直して照合する
function checkU8(q, choices) {
    const t = (q.text + '\n' + q.prompt), num = x => Number(String(x).replace(/,/g, ''));
    let m;
    if (q.title === '出会い算（出会う時間）') {
        m = t.match(/([\d.]+)(km|m)離れた.*?分速\s*(\d+)\s*m.*?分速\s*(\d+)\s*m/s); if (!m) return false;
        const D = m[2] === 'km' ? Math.round(num(m[1]) * 1000) : num(m[1]), vA = num(m[3]), vB = num(m[4]);
        for (let k = 1; k <= 200; k++) if (vA * k + vB * k === D) return q.correctAnswer === k;     // k 分後に2台の進んだ距離の和が D になる
        return false;
    }
    if (q.title === '出会い算（速さを求める）') {
        m = t.match(/(\d+) m 離れた場所から.*?(\d+) 分後に.*?([AB])の速さが分速\s*(\d+)\s*m.*?([AB])の速さは分速何/s); if (!m) return false;
        const D = num(m[1]), k = num(m[2]), known = num(m[4]);
        for (let v = 1; v <= 500; v++) if ((known + v) * k === D) return q.correctAnswer === v;
        return false;
    }
    if (q.title === '追いかけ算（時間と距離）') {
        m = t.match(/(.)の歩く速さは分速\s*(\d+)\s*m、(.)が自転車で進む速さは分速\s*(\d+)\s*m.*?出発してから\s*(\d+)\s*分後/s); if (!m) return false;
        const vs = num(m[2]), va = num(m[4]), T0 = num(m[5]);
        let hit = null; for (let k = 1; k <= 200; k++) if (vs * (T0 + k) === va * k) { hit = k; break; }      // 姉の出発から k 分後の位置が一致
        if (hit === null) return false;
        let ok = 0;
        for (const c of choices) { const mm = c.htmlText.match(/(\d+(?:\.\d+)?) 分　(\d+) m/); if (!mm) return false; const same = num(mm[1]) === hit && num(mm[2]) === va * hit; if (same !== c.isCorrect) return false; if (c.isCorrect) ok++; }
        return ok === 1 && choices.length === 5 && q.correctAnswer === va * hit;
    }
    if (q.title === '周回問題（池の周り）') {
        m = t.match(/(\d+) m ある池.*?同じ方向へ進むと (\d+) 分でAがBに追い着き、反対方向へ進むと (\d+) 分で出会う.*?([AB])の歩く速さ/s); if (!m) return false;
        const L = num(m[1]), t1 = num(m[2]), t2 = num(m[3]), sols = [];
        for (let a = 1; a <= 400; a++) for (let b = 1; b < a; b++) if (a * t1 - b * t1 === L && (a + b) * t2 === L) sols.push({ A: a, B: b });
        return sols.length === 1 && sols[0][m[4]] === q.correctAnswer;
    }
    if (q.title === '周回問題（すれ違う回数）') {
        m = t.match(/1 周 (\d+) m.*?毎秒 (\d+) m、Bの走る速さが毎秒 (\d+) m.*?(\d+) 分間/s); if (!m) return false;
        const [L, vA, vB, T] = m.slice(1).map(num); let cnt = 0, prev = false;
        if (((vA + vB) * T * 60) % L === 0) return false;     // 終了時刻ちょうどに出会う(境界)問題は出さない
        for (let k = 1; k * L <= (vA + vB) * T * 60; k++) cnt++;
        return cnt === q.correctAnswer;
    }
    if (q.title === '追いかけ算（忘れ物を取りに戻る）') {
        m = t.match(/分速\s*(\d+)\s*m の速さで歩いて.*?(\d+) 分後に.*?分速\s*(\d+)\s*m で走って.*?分速\s*(\d+)\s*m で妹を追いかけた/s); if (!m) return false;
        const [v1, T0, vr, vb] = m.slice(1).map(num), tau0 = T0 + v1 * T0 / vr;         // 兄が自転車で出発する時刻
        const tau = vb * tau0 / (vb - v1);                                                // 妹の位置 v1×τ ＝ 兄の位置 vb×(τ－τ0)
        const dist = v1 * tau;
        return Math.abs(dist - Math.round(dist)) < 1e-9 && Math.round(dist) === q.correctAnswer;
    }
    // 多角形: 0.5秒刻みで2点を動かし、Qが初めてPに重なる時刻を探す
    m = t.match(/1 辺の長さが (\d+) cm の正.*?(ABC[A-F]*)がある.*?動点Pは頂点([A-F])から毎秒 (\d+) cm.*?動点Qは頂点([A-F])から毎秒 (\d+) cm/s); if (!m) return false;
    const s = num(m[1]), n = m[2].length, p0 = m[2].indexOf(m[3]), vP = num(m[4]), q0 = m[2].indexOf(m[5]), vQ = num(m[6]), per = n * s;
    let found = null; for (let k = 1; k <= 400; k++) { const tt = k * 0.5; if ((((p0 * s + vP * tt) - (q0 * s + vQ * tt)) % per + per) % per === 0) { found = tt; break; } }
    if (found === null) return false;
    let ok = 0; for (const c of choices) { const same = Math.abs(parseFloat(c.htmlText.replace(/^.\s*/, '')) - found) < 1e-9; if (same !== c.isCorrect) return false; if (c.isCorrect) ok++; }
    return ok === 1 && choices.length === 5 && q.correctAnswer === found;
}

// 通過算(u9): 問題文の数値だけから、別の解き方（総当たり・位置の式）で解き直して照合する
function checkU9(q) {
    const t = (q.text + '\n' + q.prompt), num = x => Number(String(x).replace(/,/g, ''));
    let m;
    if (q.title === '電車同士の通過') {
        m = t.match(/時速\s*(\d+)\s*km.*?時速\s*(\d+)\s*km.*?長さ\s*(\d+)\s*m の.*?(\d+)\s*秒かかった/s); if (!m) return false;
        const [v1, v2, L2, sec] = m.slice(1).map(num);
        for (let L1 = 1; L1 <= 2000; L1++) if ((L1 + L2) * 3600 === (v1 + v2) * 1000 * sec) return q.correctAnswer === L1;   // 進んだ距離の和 ＝ 列車の長さの和
        return false;
    }
    if (q.title === '動くもの（電車以外）の通過') {
        m = t.match(/毎分\s*(\d+)\s*m.*?(\d+)\s*分ごとに電車に追い越され、\s*(\d+)\s*分ごとに前方/s); if (!m) return false;
        const [w, T1, T2] = m.slice(1).map(num), sols = [];
        for (let v = w + 1; v <= 5000; v++) if ((v - w) * T1 === (v + w) * T2) sols.push(v);
        return sols.length === 1 && sols[0] === q.correctAnswer;
    }
    m = t.match(/長さ\s*(\d+)\s*m の列車Aと長さ\s*(\d+)\s*m の列車B.*?最後部がトンネルに入るまでに\s*(\d+)\s*秒.*?すれ違い終わるまでに\s*(\d+)\s*秒.*?列車Aは\s*(\d+)\s*秒後に、列車Bは\s*(\d+)\s*秒後/s); if (!m) return false;
    const [lenA, lenB, tA, tp, a, b] = m.slice(1).map(num), vA = lenA / tA, S = (lenA + lenB) / tp, vB = S - vA, sols = [];
    if (vB <= 0) return false;
    for (let T = 1; T <= 6000; T++) {
        const meet = T / S, endPass = meet + tp;                                       // 前部が出会う時刻 / すれ違い終わる時刻
        const okA = Math.abs(vA * (endPass + a) - T) < 1e-9, okB = Math.abs(vB * (endPass + b) - T) < 1e-9;   // 各列車の最前部が出口に着く時刻
        const rearsIn = vA * endPass >= lenA && vB * endPass >= lenB;
        if (okA && okB && rearsIn) sols.push(T);
    }
    return sols.length === 1 && sols[0] === q.correctAnswer;
}

// 流水算(u10): 問題文の数値だけから、別の解き方（連立の総当たり）で解き直して照合する
function checkU10(q, choices) {
    const t = (q.text + '\n' + q.prompt), num = x => Number(String(x).replace(/,/g, ''));
    const minutes = str => { const m = str.match(/^(?:(\d+)時間)?(?:(\d+)分)?$/); return m ? (m[1] ? num(m[1]) * 60 : 0) + (m[2] ? num(m[2]) : 0) : NaN; };
    let m;
    if (q.title === '流水算の基本') {
        m = t.match(/時速\s*(\d+)\s*km.*?川を\s*(\d+)\s*km 下るのに\s*(\d+)\s*時間.*?川を\s*(\d+)\s*時間こいで/s); if (!m) return false;
        const [s, D, t1, t2] = m.slice(1).map(num), sols = [];
        for (let c = 0; c <= s; c++) if ((s + c) * t1 === D) sols.push(c);                    // 下りの距離 ＝ (静水＋流れ)×時間
        return sols.length === 1 && (s - sols[0]) * t2 === q.correctAnswer;
    }
    if (q.title === '往復の時間差') {
        m = t.match(/行きに\s*(.+?)、戻りに\s*(.+?)かかった.*?時速\s*([\d.]+)\s*km/s); if (!m) return false;
        const td = minutes(m[1]), tu = minutes(m[2]), s10 = Math.round(num(m[3]) * 10), sols = [];
        if (Number.isNaN(td) || Number.isNaN(tu)) return false;
        for (let c10 = 1; c10 < s10; c10++) if ((s10 + c10) * td === (s10 - c10) * tu) sols.push(c10 / 10);   // 往復の距離が等しい
        let ok = 0; for (const c of choices) if (c.isCorrect) { ok++; if (Math.abs(parseFloat(c.htmlText.replace(/^.\s*/, '')) - sols[0]) > 1e-9) return false; }
        return sols.length === 1 && Math.abs(sols[0] - q.correctAnswer) < 1e-9 && ok === 1 && choices.length === 5;
    }
    if (q.title === '具体的な値が少ない流水算') {
        m = t.match(/毎分\s*(\d+)\s*m の川.*?下るのにかかる時間の\s*([\d.]+)\s*倍/s); if (!m) return false;
        const c = num(m[1]), k = num(m[2]), sols = [];
        for (let v = c + 1; v <= 2000; v++) if (Math.abs((v + c) - k * (v - c)) < 1e-9) sols.push(v);   // 下り速さ ＝ k × 上り速さ
        return sols.length === 1 && sols[0] === q.correctAnswer;
    }
    m = t.match(/(\d+) 分で始点から終点まで達する.*?毎分\s*(\d+)\s*m の速さ.*?始点からちょうど\s*(\d+) 分の (\d+) のところ/s); if (!m) return false;
    const [Tb, w, qq, p] = m.slice(1).map(num), sols = [];
    for (let L = 1; L <= 3000; L++) { const u = L / Tb; if (w - u > 0 && Math.abs((w + u) * (qq - p) - (w - u) * p) < 1e-9) sols.push(L); }   // 速さの比 ＝ 進んだ距離の比
    return sols.length === 1 && sols[0] === q.correctAnswer;
}

// 流水算(u10): 問題文の数値だけから、別の解き方（総当たり）で解き直して照合する
function checkU10(q) {
    const t = (q.text + '\n' + q.prompt).replace(/\{\{(\d+)\/(\d+)\}\}/g, '$1/$2'), num = x => Number(String(x).replace(/,/g, ''));
    const mins = s => { const m = s.match(/^(?:(\d+)時間)?(?:(\d+)分)?$/); return m ? (m[1] ? num(m[1]) * 60 : 0) + (m[2] ? num(m[2]) : 0) : NaN; };
    let m;
    if (q.title === '流水算の基本') {
        m = t.match(/時速\s*(\d+)\s*km の.*?川を\s*(\d+)\s*km 下るのに\s*(\d+)\s*時間.*?(\d+)\s*時間こいで/s); if (!m) return false;
        const [v, D, t1, t2] = m.slice(1).map(num), sols = [];
        for (let c = 1; c < v; c++) if ((v + c) * t1 === D) sols.push((v - c) * t2);
        return sols.length === 1 && sols[0] === q.correctAnswer;
    }
    if (q.title === '往復の時間差') {
        m = t.match(/行きに\s*(.+?)、戻りに\s*(.+?)かかった.*?時速\s*([\d.]+)\s*km/s); if (!m) return false;
        const td = mins(m[1]), tu = mins(m[2]), vT = Math.round(num(m[3]) * 10), sols = [];
        for (let cT = 1; cT < vT; cT++) if ((vT + cT) * td === (vT - cT) * tu) sols.push(cT);          // 距離 ＝ 速さ×時間 が往復で等しい
        return sols.length === 1 && Math.abs(sols[0] / 10 - q.correctAnswer) < 1e-9;
    }
    if (q.title === '具体的な値が少ない流水算') {
        m = t.match(/毎分\s*(\d+)\s*m の川.*?時間の\s*([\d.]+)\s*倍/s); if (!m) return false;
        const c = num(m[1]), k = num(m[2]), sols = [];
        for (let v = c + 1; v <= 3000; v++) if (Math.abs((v + c) * 1 - (v - c) * k) < 1e-9) sols.push(v);       // 下りの時間を 1 とすると 距離 ＝(v＋c)×1 ＝(v－c)×k
        return sols.length === 1 && sols[0] === q.correctAnswer;
    }
    m = t.match(/静止していると\s*(\d+)\s*分で.*?毎分\s*(\d+)\s*m の速さ.*?ちょうど\s*(\d+)\s*分の\s*(\d+)\s*のところ/s); if (!m) return false;
    const [T0, w, qq, p] = m.slice(1).map(num), sols = [];
    for (let L = 1; L <= 1000; L++) if ((w * T0 + L) * qq === 2 * w * T0 * p) sols.push(L);              // 出会う位置 ＝ (w＋u)/(2w) ＝ p/q（u ＝ L/T0）
    return sols.length === 1 && sols[0] === q.correctAnswer;
}

// 時計算(u11): 針の角度を 1/11 分（Lv.3 は 1/143 分）刻みで進めて解き直し、答えの帯分数・選択肢（見分け方）を確認する
function checkU11(q, choices) {
    const t = (q.text + '\n' + q.prompt);
    const parse = c => { const mm = c.htmlText.match(/(\d+)(?:\{\{(\d+)\/(\d+)\}\})?\s*分/); return mm ? { a: Number(mm[1]), r: mm[2] ? Number(mm[2]) : 0, den: mm[3] ? Number(mm[3]) : 0 } : null; };
    let m, exp;
    if (q.title === '指定された時刻（所要時間）・A') {
        m = t.match(/午[前後](\d+)時と午[前後]\d+時の間で(?:再び)?重なり合ってから、午[前後](\d+)時と午[前後]\d+時の間で/); if (!m) return false;
        const [h1, h2] = [Number(m[1]), Number(m[2])], find = h => { for (let T = 660 * h + 1; T < 660 * (h + 1); T++) if ((12 * T - T) % 7920 === 0) return T; return null; };   // T は 12時からの経過を 1/11 分で数えた値
        const T1 = find(h1), T2 = find(h2); if (T1 === null || T2 === null) return false;
        exp = { a: Math.floor((T2 - T1) / 11), r: (T2 - T1) % 11 };
    } else if (q.title === '指定された時刻・A') {
        m = t.match(/なす角度が\s*(\d+)° となる時刻は\s*(\d+)\s*時台には 2 回ある.*?(\d+) 回目/s); if (!m) return false;
        const th = Number(m[1]), h = Number(m[2]), ord = Number(m[3]), hits = [];
        for (let T = 660 * h + 1; T < 660 * (h + 1); T++) { const D = (12 * T - T) % 7920, ang = Math.min(D, 7920 - D); if (ang === 22 * th) hits.push(T); }   // 角度は 1/22 度単位
        if (hits.length !== 2) return false;
        exp = { a: Math.floor((hits[ord - 1] - 660 * h) / 11), r: (hits[ord - 1] - 660 * h) % 11 };
    } else {
        m = t.match(/(\d+) 時から (\d+) 時の間で/); if (!m) return false;
        const h = Number(m[1]), hits = [];
        for (let u = 1; u < 8580; u++) if ((13 * u + 8580 * h) % 102960 === 0) hits.push(u);        // u は 1/143 分単位。2針の角度の和が 360° の倍数
        if (hits.length !== 1) return false;
        exp = { a: Math.floor(hits[0] / 143), r: Math.round((hits[0] % 143) / 11) };
        if ((hits[0] % 143) % 11 !== 0) return false;
    }
    if (!q.mixed || q.mixed.a !== exp.a || q.mixed.r !== exp.r) return false;
    let ok = 0, ruleHits = 0;
    for (const c of choices) {
        const p = parse(c); if (!p) return false;
        const same = p.a === exp.a && p.r === exp.r; if (same !== c.isCorrect) return false;
        if (c.isCorrect) ok++;
        if (p.den === 11 && (p.a % 10) + p.r === 10) ruleHits++;
    }
    if (ok !== 1 || choices.length !== 5) return false;
    if (q.mixed.den === 11) {                                                                      // 分母11の型: 「1の位＋分子＝10」を満たす選択肢が正解だけ
        if (ruleHits !== 1 || (exp.a % 10) + exp.r !== 10) return false;
        if (!q.steps.some(s => s.includes('見分け方') && s.includes('＝ 10'))) return false;       // 解説に見分け方が表示されている
    } else if (!q.steps.some(s => s.includes('13') && s.includes('使えません'))) return false;     // 分母13の型は「使えない」旨を案内
    return true;
}

// その他の速さ(u12): 問題文の数値だけから、別の解き方（総当たり・時間の差）で解き直して照合する
function checkU12(q, choices) {
    const t = (q.text + '\n' + q.prompt), num = x => Number(String(x).replace(/,/g, ''));
    let m;
    if (q.title === '区間別に異なる速さ') {
        m = t.match(/往路は時速\s*([\d.]+)\s*km で歩き.*?復路は時速\s*([\d.]+)\s*km で歩いた.*?往復で\s*(\d+)\s*分/s); if (!m) return false;
        const s1 = num(m[1]) * 1000 / 60, s2 = num(m[2]) * 1000 / 60, T = num(m[3]), sols = [];
        for (let d = 10; d <= 20000; d += 10) if (Math.abs(d / s1 + d / s2 - T) < 1e-9) sols.push(d);
        return sols.length === 1 && sols[0] === q.correctAnswer;
    }
    if (q.title === '忘れ物による往復') {
        m = t.match(/分速\s*(\d+)\s*m で友人.*?出発して\s*(\d+)\s*分後.*?分速\s*(\d+)\s*m で自宅に戻り.*?分速\s*(\d+)\s*m でBの家.*?当初の予定より\s*(\d+)\s*分遅れて/s); if (!m) return false;
        const [v1, t0, v2, v3, dl] = m.slice(1).map(num), sols = [];
        for (let D = 100; D <= 40000; D += 100) { const plan = D / v1, actual = t0 + v1 * t0 / v2 + D / v3; if (Math.abs(actual - plan - dl) < 1e-9) sols.push(D); }   // 実際の時間 － 予定の時間 ＝ 遅れ
        return sols.length === 1 && Math.abs(sols[0] / 1000 - q.correctAnswer) < 1e-9;
    }
    m = t.match(/時速\s*(\d+)\s*km で走行すると出発時刻の\s*(\d+)\s*分前に着くが、時速\s*(\d+)\s*km で走行すると出発時刻に\s*(\d+)\s*分遅れ/s); if (!m) return false;
    const [vf, e1, vs, e2] = m.slice(1).map(num), sols = [];
    for (let D = 1; D <= 1000; D++) if (Math.abs(60 * D / vs - e2 - (60 * D / vf + e1)) < 1e-9) sols.push(D);   // 出発までの持ち時間が両ケースで等しい
    if (sols.length !== 1) return false;
    const tf = 60 * sols[0] / vf; let ok = 0;
    for (const c of choices) { const mm = c.htmlText.match(/(?:(\d+)時間)?(?:(\d+)分)?$/); const mins = (mm[1] ? num(mm[1]) * 60 : 0) + (mm[2] ? num(mm[2]) : 0); if ((mins === tf) !== c.isCorrect) return false; if (c.isCorrect) ok++; }
    return ok === 1 && choices.length === 5 && Math.abs(tf - q.correctAnswer) < 1e-9;
}

// 不等式(u13): 問題文の数値だけから、総当たり・場合分けで解き直して照合する
function checkU13(q, choices) {
    const t = (q.text + '\n' + q.prompt).replace(/\{\{(\d+)\/(\d+)\}\}/g, '$1/$2'), num = x => Number(String(x).replace(/,/g, ''));
    let m;
    if (q.title === '2項目の大小関係') {
        m = t.match(/1 名につき\s*(\d+)\s*円の.*?が、\s*(\d+)\s*名以上の団体ならば\s*(?:(\d+)\s*割引|(\d+)％引き)/s); if (!m) return false;
        const price = num(m[1]), n0 = num(m[2]), d = m[3] ? num(m[3]) * 10 : num(m[4]);
        let ans = null; for (let n = 1; n < n0; n++) if (price * n * 100 > price * n0 * (100 - d)) { ans = n; break; }    // 個別払いより団体料金の方が安い最少人数
        let ok = 0; for (const c of choices) { if ((c.value === ans) !== c.isCorrect) return false; if (c.isCorrect) ok++; }
        return ans === q.correctAnswer && ok === 1 && choices.length === 5;
    }
    if (q.title.startsWith('3項目の大小関係')) {
        m = t.match(/それぞれの子どもに\s*(\d+)\s*\S+ずつ配ると\s*(\d+)\s*\S+残り、\s*(\d+)\s*\S+ずつ配ると\s*(\d+)\s*\S+以上残り、\s*(\d+)\s*\S+ずつ配ると\s*(\d+)\s*\S+以上足りない/s); if (!m) return false;
        const [a, e, b, c, d, f] = m.slice(1).map(num), sols = [];
        for (let n = 1; n <= 500; n++) { const N = a * n + e; if (N - b * n >= c && d * n - N >= f) sols.push(n); }
        return sols.length === 1 && sols[0] === q.correctAnswer;
    }
    if (q.title === '勝敗ライン') {
        m = t.match(/(\d+) 人のクラスで (\d+) 人のクラス委員.*?(\d+) 人が立候補/s); if (!m) return false;
        const [N, mm, c] = m.slice(1).map(num); let ans = null;
        for (let x = 1; x <= N && ans === null; x++) { const maxOthers = Math.min(c - 1, Math.floor((N - x) / x)); if (maxOthers < mm) ans = x; }   // x 票以上を取りうる他の候補者の最大数が当選人数未満
        let ok = 0; for (const ch of choices) { if ((ch.value === ans) !== ch.isCorrect) return false; if (ch.isCorrect) ok++; }
        return ans === q.correctAnswer && ok === 1 && choices.length === 5;
    }
    if (q.title === '過不足算の不等式・B') {
        m = t.match(/それぞれ\s*(\d+)\s*枚の.*?ア　.*?1 人当たり\s*(\d+)\s*枚ずつ配ると\s*(\d+)\s*枚以上余り、1 人当たり\s*(\d+)\s*枚ずつ配ると\s*(\d+)\s*枚以上不足する.*?イ　.*?1 人当たり\s*(\d+)\s*枚ずつ配ると\s*(\d+)\s*枚以上余り、1 人当たり\s*(\d+)\s*枚ずつ配ると\s*(\d+)\s*枚以上不足する.*?差は\s*(\d+)\s*人/s); if (!m) return false;
        const [P, a1, r1, a1b, s1, a2, r2, a2b, s2, d] = m.slice(1).map(num), sols = [];
        if (a1b !== a1 + 1 || a2b !== a2 + 1) return false;
        for (let n = 1; n <= 400; n++) { if (P - a1 * n < r1 || a1b * n - P < s1) continue; for (let k = 1; k <= 400; k++) if (P - a2 * k >= r2 && a2b * k - P >= s2 && Math.abs(n - k) === d) sols.push(n + k); }
        return sols.length === 1 && sols[0] === q.correctAnswer;
    }
    m = t.match(/総額\s*([\d,]+)\s*円で.*?1 \S+ (\d+) 円で.*?販売予定数の\s*(\d+) 分の\s*(\d+)\s*が売れると、\s*([\d,]+)\s*円の利益.*?([\d,]+) 円以上の利益/s); if (!m) return false;
    const [C, P, b, a, pi, T2] = m.slice(1).map(num), Ns = [];
    for (let N = 2; N <= 5000; N += 2) if ((a * N) % b === 0 && (a * N / b) * P - C === pi) Ns.push(N);
    if (Ns.length !== 1) return false;
    const half = Ns[0] / 2; let pmin = null; for (let p = 1; p <= P && pmin === null; p++) if (half * P + half * p - C >= T2) pmin = p;
    return pmin === q.correctAnswer;
}

// 仕事算(u14): 問題文の数値だけから、別の解き方（総当たり・分数）で解き直して照合する
function checkU14(q, choices) {
    const t = (q.text + '\n' + q.prompt).replace(/\{\{(\d+)\/(\d+)\}\}/g, '$1/$2'), num = x => Number(String(x).replace(/,/g, ''));
    const dur = s => { const m = s.match(/^(?:(\d+)時間)?(?:(\d+)分)?$/); return m ? (m[1] ? num(m[1]) * 60 : 0) + (m[2] ? num(m[2]) : 0) : NaN; };
    const clock = s => { const m = s.match(/^(午[前後])(\d+)時(?:(\d+)分)?$/); return m ? (m[1] === '午後' ? 720 : 0) + num(m[2]) * 60 + (m[3] ? num(m[3]) : 0) : NaN; };
    let m;
    if (q.title === '仕事算の基本') {
        m = t.match(/Aだけで行うと\s*(\d+)\s*\S+、Bだけで行うと\s*(\d+)\s*\S+を要する/); if (!m) return false;
        const [x, y] = m.slice(1).map(num), sols = [];
        for (let d = 1; d <= 2000; d++) if (d * (x + y) === x * y) sols.push(d);                 // d/x ＋ d/y ＝ 1
        return sols.length === 1 && sols[0] === q.correctAnswer;
    }
    if (q.title === '3人以上の仕事算') {
        m = t.match(/3 人で.+?と\s*(\d+) 時間、AとCの 2 人で.+?と\s*(\d+) 時間、Cが 1 人で.+?と\s*(\d+) 時間/); if (!m) return false;
        const [t1, t2, t3] = m.slice(1).map(num), bc = 1 / t1 - 1 / t2 + 1 / t3;                 // B ＝ 1/t1 － 1/t2、C ＝ 1/t3
        return bc > 0 && Math.abs(1 / bc - q.correctAnswer) < 1e-9 && Number.isInteger(q.correctAnswer);
    }
    if (q.title === '仕事の交替') {
        m = t.match(/Aが 1 人で行うと\s*(\d+)\s*日かかり、Bが 1 人で行うと\s*(\d+)\s*日.*?(\d+)\s*日で終わった.*?([AB])が/s); if (!m) return false;
        const [x, y, T] = [num(m[1]), num(m[2]), num(m[3])], sols = [];
        for (let k = 1; k < T; k++) if (k * y + (T - k) * x === x * y) sols.push(k);                // k/x ＋ (T－k)/y ＝ 1
        return sols.length === 1 && (m[4] === 'A' ? sols[0] : T - sols[0]) === q.correctAnswer;
    }
    if (q.title === 'のべ算') {
        m = t.match(/ポンプ\s*(\d+)\s*台でくみ出すと\s*(.+?)かかる.*?プールの水を(午[前後]\d+時(?:\d+分)?)にポンプ\s*(\d+)\s*台で.*?途中から\s*(\d+)\s*台のポンプを追加.*?(午[前後]\d+時(?:\d+分)?)にくみ出し終わった/s); if (!m) return false;
        const N = num(m[1]), D = dur(m[2]), s0 = clock(m[3]), p0 = num(m[4]), mm = num(m[5]), e0 = clock(m[6]), E = e0 - s0, sols = [];
        for (let x = 1; x < E; x++) if (p0 * x + (p0 + mm) * (E - x) === N * D) sols.push(s0 + x);   // 追加するまでの x 分間は p0 台、残りは p0＋m 台
        if (sols.length !== 1) return false;
        let ok = 0; for (const c of choices) { const v = clock(c.htmlText.replace(/^.\s*/, '')); if (Number.isNaN(v) || (v === sols[0]) !== c.isCorrect) return false; if (c.isCorrect) ok++; }
        return ok === 1 && choices.length === 5 && sols[0] === q.correctAnswer;
    }
    m = t.match(/Aのポンプだけで\s*(\d+)\s*分間排水し、その後Bのポンプだけで\s*(\d+)\s*分間.*?同時に\s*(\d+)\s*分間排水し、その後Bのポンプだけで\s*(\d+)\s*分間.*?([AB])のポンプだけで排水して/s); if (!m) return false;
    const [a1, b1, a2, b2] = m.slice(1, 5).map(num), pn = (a2 + b2 - b1), qn = (a1 - a2);       // a : b ＝ (a2＋b2－b1) : (a1－a2)
    if (pn <= 0 || qn <= 0) return false;
    const g = Fr.gcd(pn, qn), x = pn / g, y = qn / g, W = a1 * x + b1 * y;
    if (W !== a2 * (x + y) + b2 * y) return false;
    const ans = m[5] === 'A' ? W / x : W / y;
    return Number.isInteger(ans) && ans === q.correctAnswer;
}

// ニュートン算(u15): 問題文の数値だけから、別の解き方（総当たり・秒ごとのシミュレーション）で解き直して照合する
function checkU15(q, choices) {
    const t = (q.text + '\n' + q.prompt), num = x => Number(String(x).replace(/,/g, ''));
    const secOf = s => { const m = s.match(/^(\d+)分(?:(\d+)秒)?$/); return m ? num(m[1]) * 60 + (m[2] ? num(m[2]) : 0) : NaN; };
    const timeChoicesOk = (ans) => { let ok = 0; for (const c of choices) { const v = secOf(c.htmlText.replace(/^.\s*/, '')); if (Number.isNaN(v) || (v === ans) !== c.isCorrect) return false; if (c.isCorrect) ok++; } return ok === 1 && choices.length === 5; };
    let m;
    if (q.title === 'ニュートン算の基本') {
        m = t.match(/(\d+) ℓ の水が入っている容器.*?ポンプAを 1 台用いれば\s*(\d+)\s*分.*?毎分\s*(\d+)\s*ℓ の割合.*?ポンプAを\s*(\d+)\s*台用いれば/s); if (!m) return false;
        const [W, t1, r, k] = m.slice(1).map(num); let p = null;
        for (let pp = 1; pp <= 5000; pp++) if (W + r * t1 === pp * t1) { p = pp; break; }          // 1台のポンプの毎分排水量
        if (p === null) return false;
        let sec = null; for (let s = 1; s <= 20000; s++) if ((k * p - r) * s >= 60 * W) { sec = s; break; }     // 水がなくなる最初の秒
        return sec === q.correctAnswer && timeChoicesOk(sec);
    }
    if (q.title === '不明な情報が2つの場合') {
        m = t.match(/毎分\s*(\d+)\s*人ずつ売っていくと\s*(\d+)\s*分で行列がなくなり、毎分\s*(\d+)\s*人ずつ売っていくと\s*(\d+)\s*分で/s); if (!m) return false;
        const [s1, t1, s2, t2] = m.slice(1).map(num), sols = [];
        for (let N = 0; N <= 5000; N++) for (let r = 0; r <= 300; r++) if (N + r * t1 === s1 * t1 && N + r * t2 === s2 * t2) sols.push(N);
        return sols.length === 1 && sols[0] === q.correctAnswer;
    }
    m = t.match(/ポンプ\s*(\d+)\s*台で排水すると\s*(\d+)\s*分で水が無くなり、ポンプ\s*(\d+)\s*台で排水すると\s*(\d+)\s*分で.*?ポンプ\s*(\d+)\s*台で排水したとき/s); if (!m) return false;
    const [n1, t1, n2, t2, n3] = m.slice(1).map(num), sols = [];
    for (let W = 1; W <= 2000; W++) for (let r = 0; r <= 60; r++) if (W + r * t1 === n1 * t1 && W + r * t2 === n2 * t2) sols.push([W, r]);   // p＝1（ポンプ1台の排水量を単位）
    if (sols.length !== 1) return false;
    const [W, r] = sols[0]; let sec = null; for (let s = 1; s <= 20000; s++) if ((n3 - r) * s >= 60 * W) { sec = s; break; }
    return sec === q.correctAnswer && timeChoicesOk(sec);
}

// 比と割合(u16): 問題文の数値だけから、別の解き方（総当たり・分数）で解き直して照合する
function checkU16(q, choices) {
    const t = (q.text + '\n' + q.prompt).replace(/\{\{(\d+)\/(\d+)\}\}/g, '$1/$2'), num = x => Number(String(x).replace(/,/g, ''));
    const one = () => { let ok = 0; for (const c of choices) if (c.isCorrect) ok++; return ok === 1 && choices.length === 5; };
    let m;
    if (q.title === '連比') {
        m = t.match(/AとBの金額の比は (\d+):(\d+)、BとCの金額の比は (\d+):(\d+) となり、Aは ([\d,]+) 円/); if (!m) return false;
        const [p, qq, r, s, a] = m.slice(1).map(num), A = p * r, B = qq * r, C = s * qq;                // B を qq×r にそろえる（A:B＝pr:qr、B:C＝qr:sq）
        const total = a * (A + B + C) / A;
        return Number.isInteger(total) && total === q.correctAnswer && one() && choices.some(c => c.isCorrect && c.value === total);
    }
    if (q.title === '比と割合で表された情報の整理') {
        m = t.match(/男性と女性の比は、(\d+):(\d+) である.*?事務職と技術職の社員の比は、(\d+):(\d+) であり.*?男性と女性の比は、(\d+):(\d+) である。社員の総数が (\d+) 人.*?事務職の(女性|男性)/s); if (!m) return false;
        const [mm, f, c, tt, tm, tf, T] = m.slice(1, 8).map(num), who = m[8];
        let found = null;                                                                           // 全体の男性数 male を総当たり: 各人数がすべて整数になる組み合わせ
        for (let male = 1; male < T; male++) { if (male * f !== (T - male) * mm) continue; found = male; }
        if (found === null) return false;
        const female = T - found, tech = T * tt / (c + tt), office = T - tech, techM = tech * tm / (tm + tf), techF = tech - techM;
        const ans = who === '女性' ? female - techF : found - techM;
        return [tech, office, techM, techF].every(Number.isInteger) && ans === q.correctAnswer;
    }
    if (q.title === '倍数算') {
        m = t.match(/1 回目が (\d+):(\d+) となり、2 回目が (\d+):(\d+) となった.*?の.*?は (\d+) 人(増加|減少)し、.*?は (\d+) 人(増加|減少)した/s); if (!m) return false;
        const [a, b, c, d] = m.slice(1, 5).map(num), d1 = (m[6] === '増加' ? 1 : -1) * num(m[5]), d2 = (m[8] === '増加' ? 1 : -1) * num(m[7]), sols = [];
        for (let A1 = 1; A1 <= 20000; A1++) { if ((A1 * b) % a !== 0) continue; const B1 = A1 * b / a; if ((A1 + d1) * d === c * (B1 + d2) && A1 + d1 > 0 && B1 + d2 > 0) sols.push(A1); }
        return sols.length === 1 && sols[0] === q.correctAnswer;
    }
    if (q.title === '項目別整理・B') {
        m = t.match(/(\d+) 名の生徒.*?回答した者は (\d+) 名で、そのうちの(\d+)\/(\d+)が女子であった.*?女子全体の(\d+)\/(\d+)を占めて/s); if (!m) return false;
        const [N, k, p1, q1, p2, q2] = m.slice(1).map(num), sols = [];
        for (let G = 1; G < N; G++) { const tg = G * p2 / q2; if (Number.isInteger(tg) && tg * q1 === k * p1) sols.push(G); }    // 旅行の女子 ＝ k×p1/q1 ＝ 女子全体×p2/q2
        if (sols.length !== 1) return false;
        const g = Fr.gcd(N - sols[0], N), exp = [(N - sols[0]) / g, N / g]; let ok = 0;
        for (const c of choices) { const mm = c.htmlText.match(/\{\{(\d+)\/(\d+)\}\}/); if (!mm) return false; const same = Number(mm[1]) === exp[0] && Number(mm[2]) === exp[1]; if (same !== c.isCorrect) return false; if (Fr.gcd(Number(mm[1]), Number(mm[2])) !== 1) return false; if (c.isCorrect) ok++; }
        return ok === 1 && choices.length === 5 && q.fraction.n === exp[0] && q.fraction.d === exp[1];
    }
    if (q.title === '4つの連比') {
        m = t.match(/A : B ＝ (\d+) : (\d+)、B : C ＝ (\d+) : (\d+)、C : D ＝ (\d+) : (\d+) である。DとAの差が (\d+) である。/); if (!m) return false;
        const [a, b, c, d, e, f, df] = m.slice(1).map(num), sols = [];
        for (let B = 1; B <= 3000; B++) { const A = a * B / b, C = d * B / c, D = f * C / e; if (![A, C, D].every(Number.isInteger)) continue; if (Math.abs(D - A) === df) sols.push([B, D]); }
        if (sols.length !== 1) return false;
        let ok = 0; const seen = new Set();
        for (const ch of choices) { const mm = ch.htmlText.match(/B＝(\d+)、D＝(\d+)/); if (!mm) return false; const key = mm[1] + ',' + mm[2]; if (seen.has(key)) return false; seen.add(key); const same = Number(mm[1]) === sols[0][0] && Number(mm[2]) === sols[0][1]; if (same !== ch.isCorrect) return false; if (same) ok++; }
        return ok === 1 && choices.length === 5 && q.correctAnswer === sols[0][0] * 10000 + sols[0][1];
    }
    m = t.match(/\S+ (\d+) \S+をすくい上げ、1 \S+ずつ印.*?再び\S+ (\d+) \S+をすくい上げ.*?、(\d+) \S+に印がついていた/s); if (!m) return false;
    const [a, b, c] = m.slice(1).map(num), est = a * b / c, vals = choices.map(x => x.value);
    const nearest = vals.reduce((best, v) => (Math.abs(v - est) < Math.abs(best - est) ? v : best), vals[0]);       // 推定値にいちばん近い選択肢
    return nearest === q.correctAnswer && one();
}

// 記数法(u17): 問題文の数値だけから、別の方法（parseInt / 総当たり）で解き直して照合する
function checkU17(q, choices) {
    const t = (q.text + '\n' + q.prompt).replace(/\{\{(\d+)\/(\d+)\}\}/g, '$1/$2'), num = x => Number(String(x).replace(/,/g, ''));
    const strip = c => c.htmlText.replace(/^.\s*/, '');
    const onlyOne = (okFn) => { let ok = 0; for (const c of choices) { const v = okFn(strip(c)); if (v === null || v !== c.isCorrect) return false; if (c.isCorrect) ok++; } return ok === 1 && choices.length === 5 && new Set(choices.map(strip)).size === 5; };
    let m;
    if (q.title === '？進法から？進法への変換') {
        m = t.match(/(\d+) 進法の (\d+) を (\d+) 進法で表す/); if (!m) return false;
        const b1 = num(m[1]), b2 = num(m[3]), v = parseInt(m[2], b1);
        return [...m[2]].every(d => Number(d) < b1) && v === q.correctAnswer && onlyOne(s => (/^[0-9]+$/.test(s) && [...s].every(d => Number(d) < b2)) ? parseInt(s, b2) === v : null);
    }
    if (q.title === '四則演算') {
        m = t.match(/(\d+) 進法で表された 2 つの数、(\d+) と (\d+) がある.*?その(積|和|差).*?を (\d+) 進法/s); if (!m) return false;
        const b1 = num(m[1]), b2 = num(m[5]), v1 = parseInt(m[2], b1), v2 = parseInt(m[3], b1), r = m[4] === '積' ? v1 * v2 : (m[4] === '和' ? v1 + v2 : v1 - v2);
        if (m[4] === '差' && v1 <= v2) return false;
        return r === q.correctAnswer && onlyOne(s => (/^[0-9]+$/.test(s) && [...s].every(d => Number(d) < b2)) ? parseInt(s, b2) === r : null);
    }
    if (q.title === '暗号') {
        const rows = [...t.matchAll(/^([○●]+)　(\d+|x)$/gm)].map(x => ({ bits: x[1], label: x[2], v: parseInt(x[1].replace(/●/g, '1').replace(/○/g, '0'), 2) }));
        if (rows.length !== 5 || rows.some(r => r.bits.length !== rows[0].bits.length)) return false;
        for (const r of rows) if (r.label !== 'x' && Number(r.label) !== r.v) return false;     // 例の行がすべて「●＝1」の2進法と一致する
        const xr = rows.find(r => r.label === 'x');
        return xr && xr.v === q.correctAnswer && [1, 2, 3].every(n => rows.some(r => r.label === String(n)));
    }
    m = t.match(/10 進法の (\d+) を n 進法で表すと (\d+) になった.*?n 進法で表された (\d+) を 10 進法/s); if (!m) return false;
    const V = num(m[1]), d1 = m[2], d2 = m[3], bases = [], maxD = Math.max(...[...d1].map(Number));
    for (let b = maxD + 1; b <= 40; b++) if (parseInt(d1, b) === V) bases.push(b);
    if (bases.length !== 1 || [...d2].some(d => Number(d) >= bases[0])) return false;
    const ans = parseInt(d2, bases[0]);
    return ans === q.correctAnswer && onlyOne(s => /^[0-9]+$/.test(s) ? Number(s) === ans : null);
}

// 約数・倍数(u18): 問題文の数値だけから、総当たりで解き直して照合する（解の一意性も確認）
function checkU18(q, choices) {
    const t = (q.text + '\n' + q.prompt), num = x => Number(String(x).replace(/,/g, ''));
    const gcd = (a, b) => (b ? gcd(b, a % b) : a), strip = c => c.htmlText.replace(/^.\s*/, '');
    const choiceOk = (ans) => { let ok = 0; for (const c of choices) { const v = parseInt(strip(c), 10); if (Number.isNaN(v) || (v === ans) !== c.isCorrect) return false; if (c.isCorrect) ok++; } return ok === 1 && choices.length === 5 && new Set(choices.map(strip)).size === 5; };
    let m;
    if (q.title === '最小公倍数') {
        m = t.match(/(\d+) で割っても (\d+) で割っても余りが (\d+) となる 3 けた.*?(\d+) で割ったときの余り/s); if (!m) return false;
        const [a, b, r, c] = m.slice(1).map(num), sols = [];
        for (let N = 100; N <= 999; N++) if (N % a === r && N % b === r) sols.push(N);
        return sols.length === 1 && sols[0] % c === q.correctAnswer && choiceOk(q.correctAnswer);
    }
    if (q.title === '最大公約数') {
        m = t.match(/(\d+)、(\d+)、(\d+) をある 2 桁の自然数で割ったら、どれも余りが (\d+) となった/); if (!m) return false;
        const [x1, x2, x3, r] = m.slice(1).map(num), sols = [];
        for (let M = 10; M <= 99; M++) if (M > r && [x1, x2, x3].every(x => x % M === r)) sols.push(M);
        return sols.length === 1 && sols[0] === q.correctAnswer;
    }
    if (q.title === '割る数と余り（1）') {
        m = t.match(/これを (\d+) で割ると (\d+) が余り、(\d+) で割ると (\d+) が余る/); if (!m) return false;
        const [a, ra, b, rb] = m.slice(1).map(num), sols = [];
        for (let N = 10; N <= 99; N++) if (N % a === ra && N % b === rb) sols.push(N);
        return sols.length === 1 && sols[0] % 10 === q.correctAnswer && choiceOk(q.correctAnswer);
    }
    if (q.title === '割る数と余り（2）') {
        m = t.match(/これを (\d+) で割ると (\d+) 余り、(\d+) で割ると (\d+) 余り、(\d+) で割ると (\d+) 余る.*?(\d+) で割ったときの余り/s); if (!m) return false;
        const [m1, r1, m2, r2, m3, r3, d] = m.slice(1).map(num), sols = [];
        for (let N = 10; N <= 99; N++) if (N % m1 === r1 && N % m2 === r2 && N % m3 === r3) sols.push(N);
        return sols.length >= 1 && new Set(sols.map(N => N % d)).size === 1 && sols[0] % d === q.correctAnswer && choiceOk(q.correctAnswer);
    }
    if (q.title === '素因数分解と約数の個数') {
        m = t.match(/(\d+) の約数について考える/); if (!m) return false;
        const N = num(m[1]); let cnt = 0; for (let d = 1; d <= N; d++) if (N % d === 0) cnt++;
        return cnt === q.correctAnswer && choiceOk(cnt);
    }
    if (q.title === '最小公倍数と最大公約数・B') {
        m = t.match(/最大公約数が (\d+) で、最小公倍数が (\d+) で、AはBより (\d+) 大きい/); if (!m) return false;
        const [g, L, diff] = m.slice(1).map(num), sols = [];
        for (let B = 1; B <= 2000; B++) { const A = B + diff; if (gcd(A, B) === g && A * B / g === L) sols.push(A + B); }
        return sols.length === 1 && sols[0] === q.correctAnswer && choiceOk(sols[0]);
    }
    m = t.match(/AB × (\d+) ＝ (\d+) × BA/); if (!m) return false;
    const [p, qq] = m.slice(1).map(num), sols = [];
    for (let A = 1; A <= 9; A++) for (let B = 1; B <= 9; B++) if ((10 * A + B) * p === qq * (10 * B + A)) sols.push([A, B, (10 * A + B) * p]);
    if (sols.length < 2) return false;
    const best = sols.reduce((mm, s) => (s[2] > mm[2] ? s : mm), sols[0]);
    return best[0] + best[1] === q.correctAnswer;
}

// 整数(u19): 問題文の数値だけから、総当たりで解き直して照合する（解の一意性も確認）
function checkU19(q, choices) {
    const t = (q.text + '\n' + q.prompt), num = x => Number(String(x).replace(/,/g, ''));
    const strip = c => c.htmlText.replace(/^.\s*/, '');
    const oneCorrect = () => { let ok = 0; for (const c of choices) if (c.isCorrect) ok++; return ok === 1 && choices.length === 5 && new Set(choices.map(strip)).size === 5; };
    let m;
    if (q.title === '計算式を満たす整数') {
        const line = t.split('\n').find(l => /＝ C$/.test(l)); if (!line) return false;
        const parts = line.split('＝').map(x => x.trim()), sols = [];
        const ev = (e, a, b, c) => Function('A', 'B', 'C', `return ${e.replace(/×/g, '*').replace(/－/g, '-')};`)(a, b, c);
        for (let a = 1; a <= 9; a++) for (let b = 1; b <= 9; b++) for (let c = 1; c <= 9; c++) { if (new Set([a, b, c]).size < 3) continue; if (parts.every(e => ev(e, a, b, c) === ev(parts[0], a, b, c))) sols.push(a + b + c); }
        return sols.length === 1 && sols[0] === q.correctAnswer;
    }
    if (q.title === '連続する整数') {
        m = t.match(/割った値が (\d+) となる.*?最も(大きい|小さい)数/s); if (!m) return false;
        const V = num(m[1]), sols = [];
        for (let n = 2; n <= 500; n++) if ((n - 1) * n * (n + 1) === V * 3 * n) sols.push(m[2] === '大きい' ? n + 1 : n - 1);
        return sols.length === 1 && sols[0] === q.correctAnswer;
    }
    if (q.title === '各桁の操作') {
        m = t.match(/(一の位|十の位)が (\d) である 2 桁の自然数Aと、(一の位|十の位)が (\d) である 2 桁の自然数Bがある.*?Aより (\d+) (小さく|大きく)なり.*?Bより (\d+) (小さく|大きく)なる/s); if (!m) return false;
        const fits = (n, pos, v) => (pos === '一の位' ? n % 10 === v : Math.floor(n / 10) === v), swap = n => (n % 10) * 10 + Math.floor(n / 10);
        const dA = (m[6] === '小さく' ? -1 : 1) * num(m[5]), dB = (m[8] === '小さく' ? -1 : 1) * num(m[7]), As = [], Bs = [];
        for (let n = 10; n <= 99; n++) { if (n % 10 === 0) continue; if (fits(n, m[1], num(m[2])) && swap(n) - n === dA) As.push(n); if (fits(n, m[3], num(m[4])) && swap(n) - n === dB) Bs.push(n); }
        return As.length === 1 && Bs.length === 1 && As[0] + Bs[0] === q.correctAnswer && oneCorrect() && choices.some(c => c.isCorrect && Number(strip(c)) === q.correctAnswer);
    }
    m = t.match(/「(\d)」のカードは([ABC])が持ち、また、([ABC])が持つカードの三つの数の積と、([ABC])が持つカードの三つの数の積は等しかった/); if (!m) return false;
    const g = num(m[1]), holder = m[2], pair = [m[3], m[4]], cards = [1, 2, 3, 4, 5, 6, 7, 8, 9], valid = [];
    const rec = (idx, hand) => { if (idx === 9) { if (hand.A.length === 3 && hand.B.length === 3 && hand.C.length === 3 && hand[holder].includes(g)) { const pr = a => a.reduce((x, y) => x * y, 1); if (pr(hand[pair[0]]) === pr(hand[pair[1]])) valid.push({ A: hand.A.slice(), B: hand.B.slice(), C: hand.C.slice() }); } return; } for (const X of 'ABC') if (hand[X].length < 3) { hand[X].push(cards[idx]); rec(idx + 1, hand); hand[X].pop(); } };
    rec(0, { A: [], B: [], C: [] });
    if (valid.length < 2) return false;
    let certainCount = 0, ok = 0;
    for (const c of choices) {
        const mm = strip(c).match(/「(\d)」のカードは([ABC])が持っている/); if (!mm) return false;
        const certain = valid.every(h => h[mm[2]].includes(Number(mm[1])));
        if (certain !== c.isCorrect) return false;
        if (certain) certainCount++; if (c.isCorrect) ok++;
    }
    return certainCount === 1 && ok === 1 && choices.length === 5;
}


// ⑳ 魔方陣: 3×3 は 9! 総当たり、4×4 は行の組合せDFSで全魔方陣(7040)を別途列挙して埋め込み表と一致を確認、三角形は 6! 総当たり
const U20 = {};
function u20Init() {
    if (U20.ok) return;
    const perm = (arr, f) => { const rec = (p, used) => { if (p.length === arr.length) return f(p); for (let i = 0; i < arr.length; i++) if (!used[i]) { used[i] = 1; p.push(arr[i]); rec(p, used); p.pop(); used[i] = 0; } }; rec([], []); };
    const L3 = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    const enum3 = a => { const out = []; perm([...Array(9).keys()].map(i => a + i), p => { const s = p[0] + p[1] + p[2]; if (L3.every(l => p[l[0]] + p[l[1]] + p[l[2]] === s)) out.push(p.slice()); }); return out; };
    U20.sq3_1 = enum3(1);
    const e13 = enum3(13), tr = U20.sq3_1.map(p => p.map(v => v + 12).join(','));
    U20.tr3ok = U20.sq3_1.length === 8 && e13.length === 8 && e13.every(p => tr.includes(p.join(',')));   // 平行移動しても同じ（a=13 は総当たりで直接確認）
    // 4×4 全列挙
    const rows = []; for (let a = 1; a <= 16; a++) for (let b = 1; b <= 16; b++) for (let c = 1; c <= 16; c++) { const d = 34 - a - b - c; if (d >= 1 && d <= 16 && new Set([a, b, c, d]).size === 4) rows.push([a, b, c, d]); }
    const all = [], mask = r => r.reduce((m, v) => m | (1 << v), 0);   // 1・2行目を選ぶ → 3行目の各列は 34−(上2つ)−4行目、と絞って全列挙
    for (const r1 of rows) { const m1 = mask(r1);
        for (const r2 of rows) { if (mask(r2) & m1) continue; const m12 = m1 | mask(r2), t = r1.map((v, j) => 34 - v - r2[j]), rest = [];
            for (let v = 1; v <= 16; v++) if (!(m12 & (1 << v))) rest.push(v);
            const x = [], y = [];
            const rc = (j, usedm) => {
                if (j === 4) { const sx = x.reduce((p, q) => p + q, 0), sy = y.reduce((p, q) => p + q, 0); if (sx !== 34 || sy !== 34) return; const g = [...r1, ...r2, ...x, ...y];
                    if (g[0] + g[5] + g[10] + g[15] === 34 && g[3] + g[6] + g[9] + g[12] === 34) all.push(g); return; }
                for (const v of rest) { if (usedm & (1 << v)) continue; const w = t[j] - v; if (w < 1 || w > 16 || w === v || !rest.includes(w) || (usedm & (1 << w))) continue; x.push(v); y.push(w); rc(j + 1, usedm | (1 << v) | (1 << w)); x.pop(); y.pop(); }
            };
            rc(0, 0); } }
    U20.sq4 = all;
    const mine = vm.runInThisContext('msMagic4All()').map(x => x.join(',')).sort(), ref = all.map(x => x.join(',')).sort();
    U20.tab4ok = all.length === 7040 && mine.length === 7040 && mine.every((x, i) => x === ref[i]);
    U20.ok = true;
    console.log(`  [u20 前提] 3×3魔方陣(1〜9)=${U20.sq3_1.length}個, 平行移動の一致=${U20.tr3ok}, 4×4魔方陣=${all.length}個, 埋め込み表との一致=${U20.tab4ok}`);
}
function checkU20(q, choices) {
    u20Init(); if (!U20.tr3ok || !U20.tab4ok) return false;
    const strip = c => Number(c.htmlText.replace(/^.\s*/, '').replace(/,/g, '')), t = q.text + '\n' + q.prompt;
    const one = () => choices.length === 5 && choices.filter(c => c.isCorrect).length === 1 && new Set(choices.map(c => c.value)).size === 5;
    const cell = v => (v === '' ? null : (typeof v === 'number' ? v : v));
    if (q.title === '3×3の魔方陣') {
        const m = t.match(/(\d+)〜(\d+) の連続する9個/); if (!m) return false; const a = Number(m[1]); if (Number(m[2]) !== a + 8) return false;
        const flat = q.figure.rows.flat(), xi = flat.indexOf('X'); if (xi < 0 || flat.filter(v => v === 'X').length !== 1) return false;
        const gv = flat.map(v => (typeof v === 'number' ? v : null)), nGiven = gv.filter(v => v !== null).length;
        if (!new RegExp(`図のように${nGiven}つの数`).test(t)) return false;
        const xs = new Set(); U20.sq3_1.forEach(p => { const sq = p.map(v => v + a - 1); if (gv.every((v, i) => v === null || sq[i] === v)) xs.add(sq[xi]); });
        const lo = Math.min(...gv.filter(v => v !== null)); if (lo < a || Math.max(...gv.filter(v => v !== null)) > a + 8) return false;
        return xs.size === 1 && xs.has(q.correctAnswer) && one() && choices.some(c => c.isCorrect && strip(c) === q.correctAnswer) && choices.every(c => c.value >= 1)
            && choices.map(c => c.value).sort((x, y) => x - y).every((v, i, arr) => i === 0 || v - arr[i - 1] === 1);
    }
    if (q.title === '4×4の魔方陣') {
        const flat = q.figure.rows.flat(), ai = flat.indexOf('A'), bi = flat.indexOf('B'); if (ai < 0 || bi < 0) return false;
        const gv = flat.map(v => (typeof v === 'number' ? v : null)), sums = new Set(); let cnt = 0;
        if (new Set(gv.filter(v => v !== null)).size !== gv.filter(v => v !== null).length) return false;
        for (const sq of U20.sq4) if (gv.every((v, i) => v === null || sq[i] === v)) { cnt++; sums.add(sq[ai] + sq[bi]); }
        return cnt >= 1 && sums.size === 1 && sums.has(q.correctAnswer) && one() && choices.some(c => c.isCorrect && strip(c) === q.correctAnswer)
            && choices.map(c => c.value).sort((x, y) => x - y).every((v, i, arr) => i === 0 || v - arr[i - 1] === 1);
    }
    // 魔辺三角形
    const m = t.match(/(\d+)〜(\d+) の連続する6個/); if (!m) return false; const a = Number(m[1]); if (Number(m[2]) !== a + 5) return false;
    const imp = /考えられないもの/.test(q.prompt); if (!imp && !/考えられるもの/.test(q.prompt)) return false;
    const feas = new Set(), vals = [0,1,2,3,4,5].map(i => a + i);
    const rec = (p, used) => { if (p.length === 6) { const s = p[0] + p[3] + p[1]; if (p[1] + p[4] + p[2] === s && p[2] + p[5] + p[0] === s) feas.add(s); return; } for (let i = 0; i < 6; i++) if (!(used >> i & 1)) rec([...p, vals[i]], used | 1 << i); };
    rec([], 0);
    if (!one() || q.figure.type !== 'tri') return false;
    for (const c of choices) { const v = strip(c), ok = imp ? !feas.has(v) : feas.has(v); if (ok !== c.isCorrect) return false; }
    return choices.find(c => c.isCorrect).value === q.correctAnswer && choices.map(c => c.value).every((v, i, arr) => i === 0 || v - arr[i - 1] === 1);
}

// ㉑ 覆面算: 図(q.figure)の文字と数字だけを読み取り、別方式（全組合せの総当たり）で答えを求めて照合する
const U21cache = {};
function checkU21(q, choices) {
    const fig = q.figure; if (!fig || fig.type !== 'calc') return false;
    const rows = fig.rows.map(r => r.cells.filter(c => c !== ''));
    const oneOk = choices.length === 5 && choices.filter(c => c.isCorrect).length === 1 && new Set(choices.map(c => c.value)).size === 5
        && choices.map(c => c.value).sort((x, y) => x - y).every((v, i, a) => i === 0 || v - a[i - 1] === 1) && choices.some(c => c.isCorrect && c.value === q.correctAnswer);
    const key = q.title + JSON.stringify(fig) + q.prompt;
    if (U21cache[key] !== undefined) return U21cache[key] === q.correctAnswer && oneOk;
    let ans = null;
    const num = (cells, m) => Number(cells.map(c => (/^[0-9]$/.test(c) ? c : m[c])).join(''));
    const fits = (cells, n, m) => { const s = String(n); return s.length === cells.length && cells.every((c, i) => /^[0-9]$/.test(c) ? c === s[i] : m[c] === Number(s[i])); };
    if (q.title === '加減の筆算') {
        const sols = [];
        for (let a = 1; a <= 9; a++) for (let b = 1; b <= 9; b++) for (let c = 1; c <= 9; c++) { if (new Set([a, b, c]).size < 3) continue; const m = { a, b, c }; if (num(rows[0], m) + num(rows[1], m) === num(rows[2], m)) sols.push(a + b + c); }
        if (sols.length === 1) ans = sols[0];
    } else if (q.title === '掛け算の筆算') {
        const sols = [];
        for (let A = 1; A <= 9; A++) for (let B = 1; B <= 9; B++) for (let C = 1; C <= 9; C++) {
            if (new Set([A, B, C]).size < 3) continue; const m = { A, B, C }, top = num(rows[0], m), mul = num(rows[1], m);
            if (fits(rows[2], top * (mul % 10), m) && fits(rows[3], top * Math.floor(mul / 10), m) && fits(rows[4], top * mul, m)) sols.push(A + B + C);
        }
        if (sols.length === 1) ans = sols[0];
    } else if (q.title === '掛け算の筆算・B') {
        const numerals = [...new Set(rows.flat().filter(c => /^[0-9]$/.test(c)).map(Number))], L = q.prompt.match(/^([A-Z]) に入る/)[1];
        if (numerals.length !== 2 || !new RegExp(`${numerals.join(' と ')}|${numerals.slice().reverse().join(' と ')} を除く`).test(q.text)) return false;
        const vals = new Set();
        for (let top = 100; top <= 999; top++) for (let mul = 10; mul <= 99; mul++) {
            const cs = [[rows[0], top], [rows[1], mul], [rows[2], top * (mul % 10)], [rows[3], top * Math.floor(mul / 10)], [rows[4], top * mul]], m = {}; let good = true;
            for (const [cells, n] of cs) { const s = String(n); if (s.length !== cells.length) { good = false; break; } for (let i = 0; i < cells.length && good; i++) { const c = cells[i], d = Number(s[i]); if (/^[0-9]$/.test(c)) { if (Number(c) !== d) good = false; } else { if (numerals.includes(d)) good = false; else if (m[c] === undefined) m[c] = d; else if (m[c] !== d) good = false; } } if (!good) break; }
            if (good && m[L] !== undefined) vals.add(m[L]);
        }
        if (vals.size === 1) ans = [...vals][0];
    } else return false;
    // 図の体裁: 各行の長さが揃っている・2行目の最後は空白
    const W = fig.rows[0].cells.length; if (!fig.rows.every(r => r.cells.length === W)) return false;
    if (q.title !== '加減の筆算' && fig.rows[3].cells[W - 1] !== '') return false;
    U21cache[key] = ans;
    return ans === q.correctAnswer && oneOk;
}

// ㉒ 数列・規則: 問題文から条件を読み取り、公式を使わず「実際に並べて足す／順に数える」方式で答えを求めて照合する
function checkU22(q, choices) {
    const t = q.text, strip = c => Number(c.htmlText.replace(/^.\s*/, '').replace(/,/g, ''));
    const oneOk = choices.length === 5 && choices.filter(c => c.isCorrect).length === 1 && new Set(choices.map(c => c.value)).size === 5 && choices.every(c => c.value > 0)
        && choices.every(c => strip(c) === c.value) && choices.some(c => c.isCorrect && c.value === q.correctAnswer);
    let m, ans;
    if (q.title === '等差数列の項') {
        m = t.match(/数列 ([\d、]+)……について、(?:第 (\d+) 項の数と)?第 (\d+) 項の数/); if (!m) return false;
        const sh = m[1].split('、').map(Number), d = sh[1] - sh[0]; if (!sh.every((v, i) => i === 0 || v - sh[i - 1] === d)) return false;
        const seq = [sh[0]]; for (let i = 1; i < 100; i++) seq.push(seq[i - 1] + d);
        ans = (m[2] ? seq[Number(m[2]) - 1] : 0) + seq[Number(m[3]) - 1];
        if (!!m[2] !== /和として/.test(t)) return false;
    } else if (q.title === '等差数列の和') {
        m = t.match(/^(\d+) 以下の正の整数のうち、(奇数|偶数|(\d+) の倍数|(\d+) で割ると (\d+) 余る数)を足し合わせた/); if (!m) return false;
        const N = Number(m[1]); ans = 0;
        for (let n = 1; n <= N; n++) { const ok = m[2] === '奇数' ? n % 2 === 1 : m[2] === '偶数' ? n % 2 === 0 : m[3] ? n % Number(m[3]) === 0 : n % Number(m[4]) === Number(m[5]); if (ok) ans += n; }
    } else if (q.title === '階差数列') {
        const line = t.split('\n')[1].replace('　……', ''), toks = line.split('、'), iA = toks.indexOf('（A）'), iB = toks.indexOf('（B）');
        if (iA < 5 || iB !== toks.length - 1) return false;
        const v = toks.map(x => (/^\d+$/.test(x) ? Number(x) : null)), df = [1, 2, 3, 4].map(i => v[i] - v[i - 1]), e = df[1] - df[0];
        if (!df.every((x, i) => i === 0 || x - df[i - 1] === e) || e <= 0) return false;
        const full = [v[0]]; for (let i = 1; i < toks.length; i++) full.push(full[i - 1] + df[0] + (i - 1) * e);
        for (let i = 0; i < toks.length; i++) if (v[i] !== null && v[i] !== full[i]) return false;     // 見えている数がすべて合う
        ans = full[iA] + full[iB];
    } else if (q.title === '集合（倍数の和）') {
        m = t.match(/^1 から (\d+) までの自然数のうち、(\d+) の倍数及び (\d+) の倍数の和/); if (!m) return false;
        ans = 0; for (let n = 1; n <= Number(m[1]); n++) if (n % Number(m[2]) === 0 || n % Number(m[3]) === 0) ans += n;
    } else if (q.title === '数字配列') {
        m = t.match(/左から (\d+) 列目、上から (\d+) 行目/); if (!m) return false;
        const c = Number(m[1]), r = Number(m[2]), grid = {};
        let n = 1; for (let k = 1; k <= 80 && grid[r + ',' + c] === undefined; k++) for (let col = 1; col <= k; col++) grid[(k - col + 1) + ',' + col] = n++;   // k 番目の斜めを左下→右上に
        ans = grid[r + ',' + c];
        const fig = q.figure.rows; for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) { const w = i + j + 1 <= 5 ? grid[(i + 1) + ',' + (j + 1)] : ''; if (grid[(i + 1) + ',' + (j + 1)] === undefined && w !== '') return false; if (i + j + 1 <= 5 && fig[i][j] !== w) return false; }
    } else return false;
    return ans === q.correctAnswer && oneOk;
}

// ㉓ その他の数量: 問題文（と表）から数値を読み取り、別方式（総当たり・UTC換算・個別の部分集合探索）で答えを求めて照合する
function checkU23(q, choices) {
    const t = q.text, num = x => Number(String(x).replace(/,/g, '')), strip = c => c.htmlText.replace(/^.\s*/, '');
    const oneOk = choices.length === 5 && choices.filter(c => c.isCorrect).length === 1 && new Set(choices.map(c => c.value)).size === 5 && choices.every(c => c.value > 0) && choices.some(c => c.isCorrect && c.value === q.correctAnswer);
    let m, ans;
    if (q.title === '最大・最小') {
        m = t.match(/1 個 (\d+) 円で売ると、1 日に (\d+) 個売れる。.*?1 個の値段を (\d+) 円(上げる|下げる)ごとに、1 日の売り上げ個数は (\d+) 個ずつ(減る|増える)という/); if (!m) return false;
        const p = num(m[1]), n = num(m[2]), x = num(m[3]), up = m[4] === '上げる', y = num(m[5]); if ((m[6] === '減る') !== up) return false;
        ans = 0; for (let k = 0; k <= 2000; k++) { const pr = p + (up ? 1 : -1) * x * k, qt = n - (up ? 1 : -1) * y * k; if (pr > 0 && qt >= 0) ans = Math.max(ans, pr * qt); }
        return ans === q.correctAnswer && oneOk && choices.every(c => strip(c).endsWith('円') && num(strip(c).replace(/[^\d,]/g, '')) === c.value) && choices.map(c => c.value).sort((a, b) => a - b).every((v, i, a) => i === 0 || v - a[i - 1] === a[1] - a[0]);
    }
    if (q.title === '時差') {
        const tm = s => { const mm = s.match(/(午前|午後) (\d+) 時 (\d+) 分/); return (mm[1] === '午後' ? 12 : 0) * 60 + num(mm[2]) * 60 + num(mm[3]); };
        m = t.match(/成田発(午[前後] \d+ 時 \d+ 分)の便.*?、(.+?)には同日の(午[前後] \d+ 時 \d+ 分)に到着.*?、(.+?)発(午[前後] \d+ 時 \d+ 分)の便.*?、(.+?)には同日の(午[前後] \d+ 時 \d+ 分)に到着.*?、(.+?)は (\d+) 時間、(.+?)は (\d+) 時間遅れて/);
        if (!m) return false;
        const [d0, a1, d1, a2] = [m[1], m[3], m[5], m[7]].map(tm), L1 = num(m[9]), L2 = num(m[11]);
        const utc = (loc, L) => loc - (9 - L) * 60;                       // 現地時刻(日本より L 時間遅れ)→UTC（日本は UTC+9）
        ans = (utc(a1, L1) - (d0 - 9 * 60)) + (utc(a2, L2) - utc(d1, L1));
        return ans === q.correctAnswer && oneOk && choices.map(c => c.value).sort((a, b) => a - b).every((v, i, a) => i === 0 || v - a[i - 1] === 30)
            && choices.every(c => { const mm = strip(c).match(/^(\d+)時間(?:(\d+)分)?$/); return mm && num(mm[1]) * 60 + num(mm[2] || 0) === c.value; });
    }
    if (q.title === '表の理解') {
        const nq = num(t.match(/問題数は (\d+) 題/)[1]), pts = [...t.matchAll(/問 \d+ が (\d+) 点/g)].map(x => num(x[1])), wrongAsk = /「正答できなかった問題」/.test(t);
        const sc = q.figure.rows[0].slice(1), cn = q.figure.rows[1].slice(1);
        if (pts.length !== nq || cn.reduce((a, b) => a + b, 0) !== num(t.match(/^(\d+) 人の受験者/)[1])) return false;
        ans = 0;
        sc.forEach((s, i) => {
            const subs = []; for (let mask = 0; mask < (1 << nq); mask++) { let sum = 0, c = 0; for (let j = 0; j < nq; j++) if (mask >> j & 1) { sum += pts[j]; c++; } if (sum === s) subs.push(c); }
            if (subs.length !== 1) ans = NaN; else ans += (wrongAsk ? nq - subs[0] : subs[0]) * cn[i];
        });
        return ans === q.correctAnswer && oneOk && choices.every(c => strip(c) === c.value + '題');
    }
    // 両替
    m = t.match(/1 (\S+?)当たり (\d+) 円で.*?旅行先で (\d+) \S+を使った。.*?1 \S+当たり (\d+) 円で両替できた/); if (!m) return false;
    const r1 = num(m[2]), s = num(m[3]), r2 = num(m[4]);
    if (/円は 1 /.test(t) || /日本で ([\d,]+) 円を/.test(t)) {      // 円に戻った金額を求める型
        const X = num(t.match(/日本で ([\d,]+) 円を/)[1]); let found = []; for (let u = 1; u <= 100000; u++) if (u * r1 === X) found.push((u - s) * r2); if (found.length !== 1) return false; ans = found[0];
    } else {
        const Y = num(t.match(/ので ([\d,]+) 円になった/)[1]); let found = []; for (let u = s + 1; u <= 100000; u++) if ((u - s) * r2 === Y) found.push(u * r1); if (found.length !== 1) return false; ans = found[0];
    }
    return ans === q.correctAnswer && oneOk && choices.every(c => strip(c).endsWith('円') && num(strip(c).replace(/[^\d,]/g, '')) === c.value);
}


// ㉔ の Lv.5〜11: 図の座標から長さ・角度を実測して答えを照合する
function checkU24b(q, choices) {
    const G = R.Geom, num = Number, t = q.text, strip = c => c.htmlText.replace(/^.\s*/, '');
    const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;
    const len = (a, b) => G.len(G.sub(a, b)), ang = (v, a, b) => G.angle(v, a, b);
    const col = (a, b, c) => Math.abs(G.cross(G.sub(b, a), G.sub(c, a))) < 1e-6 * (1 + len(a, b) * len(a, c));
    const par = (a, b, c, d) => Math.abs(G.cross(G.sub(b, a), G.sub(d, c))) < 1e-6 * len(a, b) * len(c, d);
    const gcd = (a, b) => b ? gcd(b, a % b) : a;
    const oneOk = choices.length === 5 && choices.filter(c => c.isCorrect).length === 1 && new Set(choices.map(c => c.value)).size === 5 && choices.every(c => c.value > 0) && choices.some(c => c.isCorrect && c.value === q.correctAnswer);
    const consec = () => choices.map(c => c.value).sort((a, b) => a - b).every((v, i, a) => i === 0 || near(v - a[i - 1], a[1] - a[0], 1e-9));
    const labs = () => { const P = {}; ((q.figure && q.figure.items) || []).filter(i => i.k === 'lab').forEach(l => P[l.s] = l.p); return P; };
    const has = (P, ks) => ks.split('').every(k => P[k]);
    const evalS = str => Function('"use strict";return (' + str.replace(/−/g, '-').replace(/×/g, '*').replace(/√(\d+)/g, 'Math.sqrt($1)').replace(/(\d|\))\s*Math/g, '$1*Math') + ')')();
    const parseCh = c => { const s = strip(c).replace(/\s*m$/, ''), m = s.match(/^\{\{(.+?)\/(.+)\}\}$/); return m ? evalS(m[1]) / evalS(m[2]) : evalS(s); };
    const fracVal = c => { const s = strip(c).replace(/cm$/, ''), m = s.match(/^\{\{(\d+)\/(\d+)\}\}$/); return m ? { n: num(m[1]), d: num(m[2]), v: num(m[1]) / num(m[2]) } : { n: num(s), d: 1, v: num(s) }; };
    const texts = () => ((q.figure && q.figure.items) || []).filter(i => i.k === 'txt').map(i => i.s);
    let m;
    if (q.title === '有名三角形') {
        m = t.match(/結んだとき.*?角は (\d+)° であり.*?(\d+)m 進んだ地点では、(\d+)°/); if (!m) return false;
        const a = num(m[1]), d = num(m[2]), b = num(m[3]), rad = x => x * Math.PI / 180, h = d / (1 / Math.tan(rad(a)) - 1 / Math.tan(rad(b)));
        const vals = choices.map(c => { try { return parseCh(c); } catch (e) { return NaN; } });
        if (vals.some(v => !Number.isFinite(v))) return false;
        return oneOk && near(q.correctAnswer, h, 1e-9) && choices.every((c, i) => near(vals[i], c.value, 1e-9) && c.isCorrect === near(vals[i], h, 1e-9) && / m$/.test(strip(c)))
            && vals.every((v, i) => (i === 0 || v > vals[i - 1]) && vals.every((w, j) => i === j || Math.abs(v - w) / v > 0.01));
    }
    if (q.title === '三角形の相似①') {
        m = t.match(/AE：EC＝(\d+)：(\d+)、CE＝EF＝(\d+)cm であるとき、(ED|DF|CG)の長さ/); const P = labs(); if (!m || !has(P, 'ABCDEFG')) return false;
        const [mm, nn, c, tg] = [num(m[1]), num(m[2]), num(m[3]), m[4]];
        const ok = near(len(P.B, P.C), len(P.C, P.D)) && col(P.B, P.C, P.D) && par(P.C, P.G, P.D, P.F) && G.onSeg(P.E, P.A, P.C) && G.onSeg(P.E, P.F, P.D) && G.onSeg(P.G, P.A, P.B)
            && near(len(P.A, P.E) / len(P.E, P.C), mm / nn) && near(len(P.C, P.E), c) && near(len(P.E, P.F), c) && texts().length === 2 && texts().every(x => x === c + 'cm');
        const meas = tg === 'ED' ? len(P.E, P.D) : tg === 'DF' ? len(P.D, P.F) : len(P.C, P.G);
        return ok && near(meas, q.correctAnswer) && oneOk && consec() && choices.every(c => /^\d+cm$/.test(strip(c)));
    }
    if (q.title === '三平方の定理') {
        m = t.match(/長辺の長さが (\d+)cm、短辺の長さが (\d+)cm.*?AE ＝ (\d+)cm.*?、(AP|PB) の長さ/); const P = labs(); if (!m || !has(P, 'ABCDPEQ')) return false;
        const [W, H, a, tg] = [num(m[1]), num(m[2]), num(m[3]), m[4]];
        const d = G.unit(G.sub(P.Q, P.P)), v = G.sub(P.B, P.P), proj = G.add(P.P, G.mul(d, G.dot(v, d))), refl = G.sub(G.mul(proj, 2), P.B);   // B を折り目 PQ について折り返した点
        const ok = near(len(P.A, P.D), W) && near(len(P.A, P.B), H) && near(len(P.A, P.E), a) && W > H && G.onSeg(P.E, P.A, P.D) && G.onSeg(P.P, P.A, P.B) && G.onSeg(P.Q, P.B, P.C)
            && near(refl[0], P.E[0]) && near(refl[1], P.E[1]) && texts().join() === [W, a, H].map(x => x + 'cm').join();
        const meas = tg === 'AP' ? len(P.A, P.P) : len(P.P, P.B);
        return ok && near(meas, q.correctAnswer) && oneOk && consec() && choices.every(c => /^\d+cm$/.test(strip(c)));
    }
    if (q.title === 'チェバ・メネラウスの定理') {
        m = t.match(/AF：FC＝(\d+)：(\d+)、DC：CB＝(\d+)：(\d+)、(?:EB＝(\d+)cm とするとき、AE|AE＝(\d+)cm とするとき、EB) の長さ/); const P = labs(); if (!m || !has(P, 'ABCDEF')) return false;
        const [p, q2, r, s] = [1, 2, 3, 4].map(i => num(m[i])), askAE = m[5] !== undefined, given = num(m[5] || m[6]);
        const ok = gcd(p, q2) === 1 && gcd(r, s) === 1 && col(P.B, P.C, P.D) && G.onSeg(P.C, P.B, P.D) && G.onSeg(P.E, P.A, P.B) && G.onSeg(P.F, P.A, P.C) && col(P.E, P.F, P.D)
            && near(len(P.A, P.F) / len(P.F, P.C), p / q2) && near(len(P.D, P.C) / len(P.C, P.B), r / s);
        const rat = len(P.A, P.E) / len(P.E, P.B), exp = askAE ? given * rat : given / rat;
        return ok && near(exp, q.correctAnswer) && oneOk && choices.every(c => /^.\s\d+\.\d{1,2}cm$/.test(c.htmlText) && near(num(strip(c).replace('cm', '')), c.value, 1e-9))
            && choices.every((c, i, a) => i === 0 || c.value > a[i - 1].value) && choices.every(c => c.isCorrect === near(c.value, exp, 1e-9));
    }
    if (q.title === '角度・内角の和①') {
        const P = labs(); if (!has(P, 'ABCD')) return false;
        const mA = t.match(/∠BDC＝(\d+)° の三角形/), mD = t.match(/∠BAC＝(\d+)°/), kk = t.match(/∠ABD＝(\d)∠CBD/), k = kk ? num(kk[1]) : 1;
        if (!!mA === !!mD) return false;
        const aBD = ang(P.B, P.A, P.D), cBD = ang(P.B, P.C, P.D), aCD = ang(P.C, P.A, P.D), bCD = ang(P.C, P.B, P.D);
        const ok = near(aBD, k * cBD) && near(aCD, k * bCD) && near(aBD + cBD, ang(P.B, P.A, P.C)) && near(aCD + bCD, ang(P.C, P.A, P.B));      // D は三角形の内側
        const given = mA ? num(mA[1]) : num(mD[1]), gm = mA ? ang(P.D, P.B, P.C) : ang(P.A, P.B, P.C), ans = mA ? ang(P.A, P.B, P.C) : ang(P.D, P.B, P.C);
        const gi = q.figure.items.find(i => i.k === 'ang' && i.tag === 'given');
        return ok && near(gm, given) && near(ans, q.correctAnswer) && gi && gi.s === given + '°' && oneOk && consec() && choices.every(c => /^.\s\d+°$/.test(c.htmlText) && c.value < 180);
    }
    if (q.title === '角度・内角の和②') {
        const gi = q.figure.items.find(i => i.k === 'ang' && i.tag === 'given'); if (!gi || !/√3 ＝ 1\.732/.test(t)) return false;
        const th = num(gi.s.replace('°', '')), eye = gi.v, top = gi.b, h0 = num(t.match(/高さ ([\d.]+)m の位置/)[1]);
        let ok = near(ang(eye, gi.a, top), th) && near(eye[1], h0) && t.includes(th + '°') && near(gi.a[1], eye[1]);
        let x;
        if (/離れた/.test(t)) { const d = num(t.match(/から (\d+)m 離れた/)[1]); ok = ok && near(top[0] - eye[0], d); x = th === 30 ? d * 1.732 / 3 : d * 1.732; }
        else { const L = num(t.match(/上端までの距離は (\d+)m/)[1]); ok = ok && near(len(eye, top), L); x = th === 30 ? L / 2 : L * 1.732 / 2; }
        const v = h0 + x;
        return ok && Math.abs(top[1] - q.correctAnswer) <= 0.05 + 1e-9 && near(Math.round(v * 10) / 10, q.correctAnswer, 1e-9) && Math.abs(v * 10 - Math.floor(v * 10) - 0.5) >= 0.1 && oneOk && consec() && choices.every(c => /^.\s\d+\.\dm$/.test(c.htmlText));
    }
    if (q.title === '三角形の相似②') {
        m = t.match(/BE：EC＝(\d+)：(\d+) に分ける.*?線分 DE (の中点|を DF：FE＝(\d+)：(\d+) に分ける点)を F.*?BC の長さを (\d+)cm とした場合、線分 (GE|BG|GC) の長さ/); const P = labs(); if (!m || !has(P, 'ABCDEFG')) return false;
        const mm = num(m[1]), nn = num(m[2]), u = m[4] ? num(m[4]) : 1, v = m[5] ? num(m[5]) : 1, L = num(m[6]), tg = m[7];
        const ok = gcd(mm, nn) === 1 && near(len(P.B, P.C), L) && G.onSeg(P.E, P.B, P.C) && near(len(P.B, P.E) / len(P.E, P.C), mm / nn) && G.onSeg(P.D, P.A, P.B) && par(P.D, P.E, P.A, P.C)
            && G.onSeg(P.F, P.D, P.E) && near(len(P.D, P.F) / len(P.F, P.E), u / v) && G.onSeg(P.G, P.B, P.E) && col(P.A, P.F, P.G);
        const meas = tg === 'GE' ? len(P.G, P.E) : tg === 'BG' ? len(P.B, P.G) : len(P.G, P.C);
        const fv = choices.map(fracVal);
        return ok && near(meas, q.correctAnswer) && oneOk && fv.every((f, i) => f.d > 1 && gcd(f.n, f.d) === 1 && near(f.v, choices[i].value, 1e-9) && choices[i].isCorrect === near(f.v, meas, 1e-9) && (i === 0 || f.v < fv[i - 1].v));
    }
    return undefined;
}

// ㉔ 三角形と多角形: 図の座標から角度・長さを実測／列挙して照合する
function checkU24(q, choices) {
    const G = R.Geom, strip = c => c.htmlText.replace(/^.\s*/, '');
    const oneOk = choices.length === 5 && choices.filter(c => c.isCorrect).length === 1 && new Set(choices.map(c => c.value)).size === 5 && choices.every(c => c.value > 0) && choices.some(c => c.isCorrect && c.value === q.correctAnswer);
    const rb = checkU24b(q, choices); if (rb !== undefined) return rb;
    const t = q.text, num = Number;
    const consec = () => choices.map(c => c.value).sort((a, b) => a - b).every((v, i, a) => i === 0 || v - a[i - 1] === a[1] - a[0]);
    const ang = (v, a, b) => { const d = Math.abs(Math.atan2(a[1] - v[1], a[0] - v[0]) - Math.atan2(b[1] - v[1], b[0] - v[0])) * 180 / Math.PI; return d > 180 ? 360 - d : d; };
    const M = t.match.bind(t);
    if (q.title === '多角形の内角') {
        let m, ans;
        // 座標を作って実測
        const regular = n => { const P = [...Array(n).keys()].map(i => [Math.cos(2 * Math.PI * i / n), Math.sin(2 * Math.PI * i / n)]); return ang(P[0], P[n - 1], P[1]); };
        if ((m = M(/^正(\d+)角形の1つの内角/))) ans = Math.round(regular(num(m[1])));
        else if ((m = M(/^(\d+)角形の内角の和/))) { const n = num(m[1]); let s = 0; const P = [...Array(n).keys()].map(i => [Math.cos(2 * Math.PI * i / n), Math.sin(2 * Math.PI * i / n)]); for (let i = 0; i < n; i++) s += ang(P[i], P[(i + n - 1) % n], P[(i + 1) % n]); ans = Math.round(s); }
        else { m = M(/1つの(外|内)角が (\d+)° である正多角形/); if (!m) return false; const a = num(m[2]); ans = 0; for (let n = 3; n <= 400; n++) { const inn = Math.round(regular(n) * 1e6) / 1e6; if (Math.abs((m[1] === '内' ? inn : 180 - inn) - a) < 1e-6) { if (ans) return false; ans = n; } } }
        if (ans !== q.correctAnswer || !oneOk) return false;
        return consec() && choices.every(c => strip(c).endsWith(q.unitSuffix === '角形' ? '角形' : '°'));
    }
    if (q.title === '多角形の対角線') {
        const cnt = n => { let k = 0; for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) if (!(i === 0 && j === n - 1)) k++; return k; };
        let m, ans;
        if ((m = M(/^正(\d+)角形の対角線/))) ans = cnt(num(m[1]));
        else if ((m = M(/^対角線の本数が (\d+) 本/))) { ans = 0; for (let n = 3; n < 100; n++) if (cnt(n) === num(m[1])) { if (ans) return false; ans = n; } }
        else if ((m = M(/引ける対角線は (\d+) 本ある/))) ans = cnt(num(m[1]) + 3);
        else if ((m = M(/内角の和が (\d+)° である/))) { const n = num(m[1]) / 180 + 2; if (!Number.isInteger(n)) return false; ans = cnt(n); }
        else return false;
        return ans === q.correctAnswer && oneOk && (q.consecutive ? consec() : true) && choices.every(c => /^(\d+)(本|角形)$/.test(strip(c)) && num(strip(c).replace(/\D/g, '')) === c.value);
    }
    const it = q.figure && q.figure.items; if (!it) return false;
    if (q.title === '同位角と錯角') {
        const m = M(/^図のような正(\d+)角形と二本の平行線/); if (!m) return false; const n = num(m[1]);
        const poly = it.find(i => i.k === 'poly'), segs = it.filter(i => i.k === 'seg'), angs = it.filter(i => i.k === 'ang');
        if (!poly || poly.pts.length !== n || segs.length !== 2) return false;
        const P = poly.pts, e = [...P.keys()].map(i => G.len(G.sub(P[(i + 1) % n], P[i])));
        if (e.some(l => Math.abs(l - e[0]) > 1e-6)) return false;                                   // 正多角形（辺が等しい）
        const interior = ang(P[0], P[n - 1], P[1]); for (let i = 0; i < n; i++) if (Math.abs(ang(P[i], P[(i + n - 1) % n], P[(i + 1) % n]) - 180 * (n - 2) / n) > 1e-6) return false;
        void interior;
        if (segs.some(s => Math.abs(s.a[1] - s.b[1]) > 1e-9) || Math.abs(segs[0].a[1] - segs[1].a[1]) < 1e-6) return false;   // 平行（水平）
        const lo = segs[0].a[1] < segs[1].a[1] ? segs[0] : segs[1], hi = lo === segs[0] ? segs[1] : segs[0];
        const X = angs.find(a => a.tag === 'x'), Gv = angs.find(a => a.tag === 'given'); if (!X || !Gv) return false;
        if (!P.some(p => Math.abs(p[0] - X.v[0]) < 1e-9 && Math.abs(p[1] - X.v[1]) < 1e-9) || Math.abs(X.v[1] - lo.a[1]) > 1e-9) return false;   // 頂点が下の線上
        if (P.some(p => p[1] < lo.a[1] - 1e-9)) return false;                                        // 下の線より下に出ない
        if (Math.abs(Gv.v[1] - hi.a[1]) > 1e-9) return false;                                        // 与角の頂点は上の線上
        const onPoly = P.some((p, i) => { const q2 = P[(i + 1) % n], cr = (q2[0] - p[0]) * (Gv.v[1] - p[1]) - (q2[1] - p[1]) * (Gv.v[0] - p[0]); return Math.abs(cr) < 1e-6 && Gv.v[0] >= Math.min(p[0], q2[0]) - 1e-9 && Gv.v[0] <= Math.max(p[0], q2[0]) + 1e-9; });
        if (!onPoly) return false;
        const given = ang(Gv.v, Gv.a, Gv.b), xm = ang(X.v, X.a, X.b);
        const gTxt = num(Gv.s.replace('°', ''));
        if (Math.abs(given - gTxt) > 1e-6) return false;                                             // 図に書いた α が実測と一致
        // x を実測（x は下の線と、頂点から出る辺とのあいだの角で、多角形の外側）
        if (Math.abs(xm - q.correctAnswer) > 1e-6) return false;
        return oneOk && consec() && choices.every(c => strip(c) === c.value + '°');
    }
    if (q.title === '三角形の外角') {
        const poly = it.find(i => i.k === 'poly'), vs = it.filter(i => i.k === 'ang' && i.tag === 'v'), labs = it.filter(i => i.k === 'lab');
        if (!poly || vs.length !== poly.pts.length || labs.length !== vs.length) return false;
        const P = poly.pts, m = P.length; if (m < 5 || m > 7) return false;
        let sum = 0; vs.forEach(v => { sum += ang(v.v, v.a, v.b); });
        if (Math.abs(sum - q.correctAnswer) > 1e-6 && Math.abs(Math.round(sum) - q.correctAnswer) > 1e-6) { if (Math.abs(sum - q.correctAnswer) > 1e-6) return false; }
        const lt = [...t.matchAll(/∠([A-Z])/g)].map(x => x[1]); if (lt.length !== m || new Set(lt).size !== m) return false;
        if (lt.some((c, i) => c !== String.fromCharCode(65 + i)) || new Set(labs.map(l => l.s)).size !== m) return false;
        // 閉じた折れ線の向きの回転量が 720°
        let turn = 0; for (let i = 0; i < m; i++) { const a = P[i], b = P[(i + 1) % m], c = P[(i + 2) % m], d1 = Math.atan2(b[1] - a[1], b[0] - a[0]), d2 = Math.atan2(c[1] - b[1], c[0] - b[0]); let d = (d2 - d1) * 180 / Math.PI; while (d > 180) d -= 360; while (d <= -180) d += 360; turn += d; }
        if (Math.abs(Math.abs(turn) - 720) > 1e-6) return false;
        return oneOk && consec() && choices.every(c => strip(c) === c.value + '°');
    }
    return false;
}

// ㉕ 円: 図の座標から円・接線・角度・長さを実測して答えを照合する
function checkU25(q, choices) {
    const G = R.Geom, num = Number, t = q.text, strip = c => c.htmlText.replace(/^.\s*/, '');
    const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;
    const len = (a, b) => G.len(G.sub(a, b)), ang = (v, a, b) => G.angle(v, a, b), dot = (a, b) => a[0] * b[0] + a[1] * b[1];
    const par = (a, b, c, d) => Math.abs(G.cross(G.sub(b, a), G.sub(d, c))) < 1e-6 * len(a, b) * len(c, d);
    const col = (a, b, c) => Math.abs(G.cross(G.sub(b, a), G.sub(c, a))) < 1e-6 * (1 + len(a, b) * len(a, c));
    const side = (a, b, p) => Math.sign(G.cross(G.sub(b, a), G.sub(p, a)));
    const items = (q.figure && q.figure.items) || [], P = {}; items.filter(i => i.k === 'lab').forEach(l => P[l.s] = l.p);
    const has = ks => ks.split('').every(k => P[k]);
    const gcd = (a, b) => b ? gcd(b, a % b) : a;
    const oneOk = choices.length === 5 && choices.filter(c => c.isCorrect).length === 1 && new Set(choices.map(c => c.value)).size === 5 && choices.every(c => c.value > 0) && choices.some(c => c.isCorrect && c.value === q.correctAnswer);
    const consec = () => choices.map(c => c.value).sort((a, b) => a - b).every((v, i, a) => i === 0 || near(v - a[i - 1], a[1] - a[0], 1e-9));
    const circ = tag => items.find(i => i.k === 'circ' && i.tag === tag);
    const on = (p, c) => near(len(p, c.c), c.r, 1e-6);
    const angOf = name => ang(P[name[1]], P[name[0]], P[name[2]]);            // ∠XYZ ＝ 頂点 Y
    const surdVal = s => { const m = s.match(/^(\d*)√(\d+)$/); return m ? (m[1] ? num(m[1]) : 1) * Math.sqrt(num(m[2])) : num(s); };
    let m;
    if (q.title === '円周角・対角の和') {
        const c = circ('circle'); if (!c || !has('ABCDEF')) return false;
        if (!'ABCDE'.split('').every(k => on(P[k], c))) return false;
        const poly = items.find(i => i.k === 'poly'); if (!poly || poly.pts.length !== 4) return false;
        const sg = [0, 1, 2, 3].map(i => Math.sign(G.cross(G.sub(poly.pts[(i + 1) % 4], poly.pts[i]), G.sub(poly.pts[(i + 2) % 4], poly.pts[(i + 1) % 4]))));
        const ok = sg.every(v => v === sg[0]) && par(P.A, P.D, P.B, P.C) && near(len(P.A, P.B), len(P.C, P.D)) && near(ang(P.A, P.B, P.E), ang(P.A, P.E, P.D)) && near(ang(P.A, P.B, P.E) + ang(P.A, P.E, P.D), ang(P.A, P.B, P.D))
            && col(P.D, P.C, P.F) && dot(G.sub(P.C, P.D), G.sub(P.F, P.C)) > 0 && side(P.D, P.C, P.E) === side(P.D, P.C, P.A) && side(P.B, P.C, P.E) !== side(P.B, P.C, P.D);
        const mA = t.match(/∠ABC が (\d+)° のとき、∠ECF/), mB = t.match(/∠ECF が (\d+)° のとき、∠ABC/); if (!!mA === !!mB) return false;
        const given = num((mA || mB)[1]), gm = mA ? angOf('ABC') : angOf('ECF'), ans = mA ? angOf('ECF') : angOf('ABC');
        const gi = items.find(i => i.k === 'ang' && i.tag === 'given');
        return ok && near(gm, given) && near(ans, q.correctAnswer) && (mA ? !gi : gi && gi.s === given + '°') && oneOk && consec() && choices.every(c => /^.\s\d+°$/.test(c.htmlText));
    }
    if (q.title === '接弦定理') {
        const c = circ('circle'); if (!c || !has('PABC')) return false;
        const ok = ['A', 'B', 'C'].every(k => on(P[k], c)) && len(P.P, c.c) > c.r + 1e-6 && near(dot(G.sub(P.A, c.c), G.sub(P.A, P.P)), 0) && near(dot(G.sub(P.B, c.c), G.sub(P.B, P.P)), 0);
        const arcs = items.filter(i => i.k === 'ang'), given = arcs.filter(i => i.tag === 'given'), asked = arcs.filter(i => i.tag === 'x');
        if (asked.length !== 1 || !given.length) return false;
        if (!given.every(g => g.s === Math.round(ang(g.v, g.a, g.b)) + '°' && near(ang(g.v, g.a, g.b), Math.round(ang(g.v, g.a, g.b))))) return false;
        const meas = ang(asked[0].v, asked[0].a, asked[0].b), kd = t.match(/∠(APB|CAB|ACB) の大きさとして/); if (!kd) return false;
        const nameOf = it => ['P', 'A', 'B', 'C'].find(k => near(len(P[k], it.v), 0));
        const gv = {}; given.forEach(g => gv[nameOf(g)] = ang(g.v, g.a, g.b));
        let exp;
        if (kd[1] === 'APB') { if (gv.A === undefined || gv.B === undefined) return false; exp = 2 * (gv.A + gv.B) - 180; }
        else if (kd[1] === 'CAB') { if (gv.B === undefined || gv.P === undefined) return false; exp = 180 - (180 - gv.P) / 2 - gv.B; }
        else { if (gv.P === undefined) return false; exp = 90 - gv.P / 2; }
        return ok && ang(P.C, P.A, P.B) < 90 && near(meas, exp) && near(meas, q.correctAnswer) && nameOf(asked[0]) === { APB: 'P', CAB: 'A', ACB: 'C' }[kd[1]] && oneOk && consec() && choices.every(c => /^.\s\d+°$/.test(c.htmlText));
    }
    if (q.title === '内接円') {
        const poly = items.find(i => i.k === 'poly'), rt = items.find(i => i.k === 'rt'), txts = items.filter(i => i.k === 'txt'); if (!poly || poly.pts.length !== 3 || !rt) return false;
        const V = poly.pts, sideLen = [len(V[0], V[1]), len(V[1], V[2]), len(V[2], V[0])];
        if (!sideLen.every(x => near(x, Math.round(x), 1e-6))) return false;
        if (!near(dot(G.sub(V[1], rt.v), G.sub(V[2], rt.v)) * 0 + dot(G.sub(rt.a, rt.v), G.sub(rt.b, rt.v)), 0)) return false;
        if (txts.length < 2 || txts.length > 3) return false;
        for (const x of txts) {
            const val = num(x.s.replace('cm', '')), mids = [0, 1, 2].map(i => G.lerp(V[i], V[(i + 1) % 3], 0.5)), k = [0, 1, 2].reduce((b, i) => len(mids[i], x.p) < len(mids[b], x.p) ? i : b, 0);
            if (!near(val, sideLen[k])) return false;
        }
        const Area = Math.abs(G.cross(G.sub(V[1], V[0]), G.sub(V[2], V[0]))) / 2, r = 2 * Area / (sideLen[0] + sideLen[1] + sideLen[2]);
        const vals = choices.map(c => num(strip(c).replace('cm', '')));
        return near(r, q.correctAnswer) && oneOk && choices.every((c, i) => /^.\s\d+\.\dcm$/.test(c.htmlText) && near(vals[i], c.value, 1e-9) && c.isCorrect === near(c.value, r, 1e-9)) && vals.every((v, i) => i === 0 || v > vals[i - 1]);
    }
    if (q.title === '円と接線①') {
        const cp = circ('P'), cq = circ('Q'), ln = items.find(i => i.k === 'seg' && i.tag === 'line'); if (!cp || !cq || !ln || !has('PQAB')) return false;
        const mr = t.match(/半径 (\d+)(?:cm)? の円 P と半径 (\d+)(?:cm)? の円 Q/); if (!mr || num(mr[1]) !== cp.r || num(mr[2]) !== cq.r) return false;
        const y0 = ln.a[1]; if (!near(ln.a[1], ln.b[1])) return false;
        const touch = /接している/.test(t), ext = /同じ側/.test(t), intl = /間を通る/.test(t); if (touch + ext + intl !== 1) return false;
        const sP = Math.sign(cp.c[1] - y0), sQ = Math.sign(cq.c[1] - y0);
        const ok = near(Math.abs(cp.c[1] - y0), cp.r) && near(Math.abs(cq.c[1] - y0), cq.r) && near(len(P.A, cp.c), cp.r) && near(len(P.B, cq.c), cq.r) && near(P.A[1], y0) && near(P.B[1], y0) && (intl ? sP !== sQ : sP === sQ);
        const AB = len(P.A, P.B), d = len(cp.c, cq.c);
        if (touch && !near(d, cp.r + cq.r)) return false;
        if (!touch) { const md = t.match(/中心間の距離は (\d+)cm/); if (!md || !near(d, num(md[1]))); if (!md || !near(d, num(md[1]))) return false; if (!(d > cp.r + cq.r)) return false; }
        if (!(ok && near(AB, q.correctAnswer))) return false;
        if (touch) {
            const fs = choices.map(c => strip(c)); if (!fs.every(x => /^(\d*)√(\d+)$|^\d+$/.test(x))) return false;
            const vals = fs.map(surdVal), key = fs.map(x => { const mm = x.match(/^(\d*)√(\d+)$/); return mm ? [mm[1] ? num(mm[1]) : 1, num(mm[2])] : [num(x), 1]; });
            return oneOk && vals.every((v, i) => near(v, choices[i].value, 1e-9) && choices[i].isCorrect === near(v, AB, 1e-9)) && key.every((k, i) => i === 0 || k[0] > key[i - 1][0] || (k[0] === key[i - 1][0] && k[1] > key[i - 1][1]));
        }
        return oneOk && consec() && choices.every(c => /^\d+cm$/.test(strip(c)));
    }
    if (q.title === '円周角') {
        const c = circ('circle'); const mn = t.match(/円周を (\d+) 等分する点 A〜(\w) がある/); if (!c || !mn) return false;
        const n = num(mn[1]); if (mn[2] !== String.fromCharCode(64 + n)) return false;
        const pa = [...Array(n).keys()].map(i => { const p = P[String.fromCharCode(65 + i)]; return p ? Math.atan2(p[1] - c.c[1], p[0] - c.c[0]) * 180 / Math.PI : NaN; });
        if (pa.some(x => !Number.isFinite(x))) return false;
        const step = ((pa[1] - pa[0]) % 360 + 360) % 360, dir = near(step, 360 / n, 1e-6) ? 1 : near(step, 360 - 360 / n, 1e-6) ? -1 : 0; if (!dir) return false;
        for (let i = 0; i < n; i++) { if (!near(len(P[String.fromCharCode(65 + i)], c.c), c.r)) return false; const dd = (((pa[(i + 1) % n] - pa[i]) * dir) % 360 + 360) % 360; if (!near(dd, 360 / n, 1e-6)) return false; }
        let ans;
        if ((m = t.match(/弦 (\w\w) と弦 (\w\w) の交点を (\w) とするとき、∠(\w)(\w)(\w) の大きさ/))) {
            const [c1, c2, iN, u, mid, w] = [m[1], m[2], m[3], m[4], m[5], m[6]]; if (mid !== iN || !P[iN] || (n <= 8) !== (iN === 'I') || (n > 8 && iN !== 'P')) return false;
            const Ii = tpInterCheck(P[c1[0]], P[c1[1]], P[c2[0]], P[c2[1]]); if (!near(len(Ii, P[iN]), 0, 1e-6)) return false;
            if (!(c1.includes(u) && c2.includes(w)) && !(c2.includes(u) && c1.includes(w))) return false;
            if (!G.onSeg(P[iN], P[c1[0]], P[c1[1]]) || !G.onSeg(P[iN], P[c2[0]], P[c2[1]])) return false;      // 弦が円の内側で交わる
            ans = ang(P[iN], P[u], P[w]);
        } else if ((m = t.match(/∠(\w)(\w)(\w) の大きさはいくつか/))) ans = ang(P[m[2]], P[m[1]], P[m[3]]);
        else return false;
        const ax = items.find(i => i.k === 'ang' && i.tag === 'x'); if (!ax || !near(ang(ax.v, ax.a, ax.b), ans)) return false;
        return near(ans, q.correctAnswer, 1e-6) && oneOk && consec() && choices.every(c => /^.\s\d+(\.\d)?°$/.test(c.htmlText) && c.value < 180);
    }
    if (q.title === '内心') {
        const poly = items.find(i => i.k === 'poly'); if (!poly || !has('ABCI')) return false;
        const dl = (p, a, b) => Math.abs(G.cross(G.sub(b, a), G.sub(p, a))) / len(a, b), d1 = dl(P.I, P.B, P.C), d2 = dl(P.I, P.C, P.A), d3 = dl(P.I, P.A, P.B);
        const inside = side(P.A, P.B, P.I) === side(P.A, P.B, P.C) && side(P.B, P.C, P.I) === side(P.B, P.C, P.A) && side(P.C, P.A, P.I) === side(P.C, P.A, P.B);
        if (!(near(d1, d2) && near(d2, d3) && inside)) return false;
        let given, ans;
        if ((m = t.match(/∠(\w)I(\w)＝(\d+)° のとき、∠(\w\w\w) は何度か/))) { given = [angOf(m[1] + 'I' + m[2]), num(m[3])]; ans = angOf(m[4]); if (![m[1], m[2]].every(x => 'ABC'.includes(x))) return false; }
        else if ((m = t.match(/∠(\w\w\w)＝(\d+)° のとき、∠(\w)I(\w) は何度か/))) { given = [angOf(m[1]), num(m[2])]; ans = angOf(m[3] + 'I' + m[4]); }
        else return false;
        const segs = items.filter(i => i.k === 'seg').length;
        return segs === 2 && near(given[0], given[1]) && near(ans, q.correctAnswer) && oneOk && choices.every((c, i, a) => /^.\s\d+°$/.test(c.htmlText) && (i === 0 || c.value > a[i - 1].value) && c.value < 180);
    }
    if (q.title === '円と接線②') {
        const cA = circ('A'), cB = circ('B'), cC = circ('C'), l = items.find(i => i.tag === 'l'), mm = items.find(i => i.tag === 'm'), nn = items.find(i => i.tag === 'n');
        const mr = t.match(/A の半径は (\d+)cm、B の半径は (\d+)cm、C の半径は (\d+)cm/); if (!cA || !cB || !cC || !l || !mm || !nn || !mr) return false;
        if (![cA.r, cB.r, cC.r].every((r, i) => r === num(mr[i + 1]))) return false;
        const y0 = l.a[1], ok = [cA, cB, cC].every(c => near(c.c[1] - y0, c.r)) && near(len(cA.c, cB.c), cA.r + cB.r) && near(len(cB.c, cC.c), cB.r + cC.r) && len(cA.c, cC.c) >= cA.r + cC.r - 1e-9
            && near(cA.c[0] - mm.a[0], cA.r) && near(nn.a[0] - cC.c[0], cC.r) && near(mm.a[0], mm.b[0]) && near(nn.a[0], nn.b[0]) && near(l.a[1], l.b[1]);
        const X = nn.a[0] - mm.a[0], K = cA.r + cC.r, fs = choices.map(c => strip(c).replace(/ cm$/, ''));
        const key = [], vals = fs.map(x => { const q2 = x.match(/^(\d+) \+ (\d*)√(\d+)$/); if (!q2 || num(q2[1]) !== K) return NaN; key.push([q2[2] ? num(q2[2]) : 1, num(q2[3])]); return K + (q2[2] ? num(q2[2]) : 1) * Math.sqrt(num(q2[3])); });
        return ok && near(X, q.correctAnswer) && oneOk && vals.every((v, i) => near(v, choices[i].value, 1e-9) && choices[i].isCorrect === near(v, X, 1e-9)) && key.every((k, i) => i === 0 || k[0] > key[i - 1][0] || (k[0] === key[i - 1][0] && k[1] < key[i - 1][1]));
    }
    return false;
}
function tpInterCheck(p1, p2, p3, p4) { const G = R.Geom, d1 = G.sub(p2, p1), d2 = G.sub(p4, p3), tt = G.cross(G.sub(p3, p1), d2) / G.cross(d1, d2); return G.add(p1, G.mul(d1, tt)); }

// ㉗ 面積（円・扇形）: 図の座標（円弧は多角形で近似）から面積・長さ・接する条件を実測して照合する
let u27Count = 0;
function checkU27(q, choices) {
    const G = R.Geom, num = Number, t = q.text, p = q.prompt;
    const near = (a, b, e = 1e-6) => Math.abs(a - b) < e, rel = (a, b, e) => Math.abs(a - b) <= e * Math.max(1, Math.abs(b));
    const len = (a, b) => G.len(G.sub(a, b)), gcd = (a, b) => b ? gcd(b, a % b) : a, strip = c => c.htmlText.replace(/^.\s*/, '');
    const area = pts => Math.abs(pts.reduce((s, a, i) => s + G.cross(a, pts[(i + 1) % pts.length]), 0)) / 2;
    const items = (q.figure && q.figure.items) || [], P = {}; items.filter(i => i.k === 'lab').forEach(l => P[l.s] = l.p);
    const has = ks => ks.split('').every(k => P[k]);
    const tag = g => items.find(i => i.tag === g), all = g => items.filter(i => i.tag === g);
    const oneOk = choices.length === 5 && choices.filter(c => c.isCorrect).length === 1 && new Set(choices.map(c => Math.round(c.value * 1e6))).size === 5 && choices.some(c => c.isCorrect && near(c.value, q.correctAnswer, 1e-9)) && choices.every(c => c.value > 0);
    const asc = () => choices.every((c, i, a) => i === 0 || c.value > a[i - 1].value);
    const distSeg = (pt, a, b) => { const ab = G.sub(b, a), tt = Math.max(0, Math.min(1, G.dot(G.sub(pt, a), ab) / G.dot(ab, ab))); return len(pt, G.add(a, G.mul(ab, tt))); };
    const distLine = (pt, a, b) => Math.abs(G.cross(G.sub(b, a), G.sub(pt, a))) / len(a, b);
    const hatchArea = h => area(h.pts) - (h.holes || []).reduce((s, r) => s + area(r), 0);
    const redOk = s => [...s.matchAll(/\{\{(\d*)(?:π|√\d+)?\/(\d+)\}\}/g)].every(m => gcd(num(m[1] || 1), num(m[2])) === 1);
    if (!Array.isArray(q.steps) || q.steps.length < 2 || !choices.every(c => redOk(c.htmlText))) return false;
    let mm;
    const cor = () => choices.find(c => c.isCorrect);
    if (q.title === '面積の加減') {
        const h = tag('hatch'); if (!h) return false;
        const parseE = c => { let m = strip(c).match(/^(\d+) − (\d*)π$/); if (m) return num(m[1]) - (m[2] === '' ? 1 : num(m[2])) * Math.PI; m = strip(c).match(/^(\d*)π − (\d+)$/); return m ? (m[1] === '' ? 1 : num(m[1])) * Math.PI - num(m[2]) : NaN; };
        let ok = true;
        if ((mm = t.match(/半径 (\d+) の2つの円 O₁、O₂/))) {
            const r = num(mm[1]), c1 = tag('c1'), c2 = tag('c2'), l = tag('l'); if (!c1 || !c2 || !l) return false;
            ok = c1.r === r && c2.r === r && near(len(c1.c, c2.c), 2 * r) && near(l.a[1], l.b[1]) && near(c1.c[1] - l.a[1], r) && near(c2.c[1] - l.a[1], r);
        } else if ((mm = t.match(/1辺の長さが (\d+) の正方形 ABCD がある/))) {
            const a = num(mm[1]); if (!has('ABCD')) return false; const arcs = all('arc');
            ok = arcs.length === 2 && near(len(P.A, P.B), a) && near(len(P.B, P.C), a) && near(len(P.C, P.D), a) && near(len(P.A, P.C), a * Math.SQRT2)
                && arcs.every(ar => ar.r === a && (near(len(ar.c, P.A), 0) || near(len(ar.c, P.C), 0)) && ar.pts.every(pt => near(len(pt, ar.c), a, 1e-9))) && !near(len(arcs[0].c, arcs[1].c), 0);
        } else if ((mm = t.match(/1辺の長さが (\d+) の正方形の4つの頂点を、それぞれ中心として、半径 (\d+) の円弧/))) {
            const a = num(mm[1]), r = num(mm[2]), sq = tag('sq'), arcs = all('arc');
            ok = r * 2 === a && sq && arcs.length === 4 && sq.pts.every(v => arcs.filter(ar => near(len(ar.c, v), 0)).length === 1) && arcs.every(ar => ar.r === r && ar.pts.every(pt => near(len(pt, ar.c), r, 1e-9)));
        } else return false;
        const v = parseE(cor()); if (!Number.isFinite(v)) return false;
        return ok && rel(hatchArea(h), v, 5e-4) && near(v, q.correctAnswer, 1e-9) && oneOk && choices.every(c => Number.isFinite(parseE(c)) && near(parseE(c), c.value, 1e-9));
    }
    if (q.title === '内接円') {
        const h = tag('hatch'), C = tag('C'); if (!h || !C || !h.holes || h.holes.length !== 1) return false;
        const piC = c => { let m = strip(c).match(/^(\d*)πcm²$/); if (m) return m[1] === '' ? 1 : num(m[1]); m = strip(c).match(/^\{\{(\d+)\/2\}\}πcm²$/); return m ? num(m[1]) / 2 : NaN; };
        const hole = h.holes[0], pts = h.pts;
        let ok = hole.every(pt => near(len(pt, C.c), C.r, 1e-9));
        const sem = /半円/.test(t); let Rr;
        if (!sem) {
            const O = pts[0], A = pts[1], B = pts[pts.length - 1]; Rr = len(O, A);
            ok = ok && near(len(O, B), Rr) && near(G.angle(O, A, B), 60, 1e-6) && pts.slice(2, -1).every(pt => near(len(pt, O), Rr, 1e-9)) && near(len(O, C.c) + C.r, Rr, 1e-9) && near(distLine(C.c, O, A), C.r, 1e-9) && near(distLine(C.c, O, B), C.r, 1e-9);
            if (!/中心角が? 60°/.test(t)) return false;
        } else {
            const A = pts[0], B = pts[1], O = G.lerp(A, B, 0.5); Rr = len(A, B) / 2;
            ok = ok && pts.slice(2).every(pt => near(len(pt, O), Rr, 1e-9) && pt[1] < O[1] + 1e-9) && near(distLine(C.c, A, B), C.r, 1e-9) && near(len(O, C.c) + C.r, Rr, 1e-9) && near(Math.abs(C.c[0] - O[0]), 0, 1e-9);
        }
        if ((mm = t.match(/半径 (\d+)cm の円 C が内接/))) ok = ok && near(C.r, num(mm[1]));
        else if ((mm = t.match(/半径 (\d+)cm、中心角 60° の扇形/))) ok = ok && near(Rr, num(mm[1]));
        else if ((mm = t.match(/半円 O の内部に半径 (\d+)cm の円 C/))) ok = ok && near(C.r, num(mm[1]));
        else if ((mm = t.match(/半径 (\d+)cm の半円 O の内部に円 C/))) ok = ok && near(Rr, num(mm[1]));
        else return false;
        const v = piC(cor());
        return ok && rel(hatchArea(h) / Math.PI, v, 2e-3) && near(v, q.correctAnswer, 1e-9) && oneOk && asc() && choices.every(c => near(piC(c), c.value, 1e-9) && Number.isInteger(piC(c) * 2));
    }
    if (q.title === '通過領域（回転）') {
        if (!has('ABC')) return false; mm = t.match(/AB ＝ (\d+)、AC ＝ (\d+)、BC ＝ (\d+) の三角形/); if (!mm) return false;
        if (!near(len(P.A, P.B), num(mm[1])) || !near(len(P.A, P.C), num(mm[2])) || !near(len(P.B, P.C), num(mm[3]))) return false;
        const mx = Math.max(len(P.A, P.B), len(P.A, P.C)), mn = distSeg(P.A, P.B, P.C), exp = mx * mx - mn * mn;
        const co = c => { const m = strip(c).match(/^(\d+)π$/); return m ? num(m[1]) : NaN; };
        return near(exp, num(strip(cor()).replace('π', '')), 1e-7) && near(exp, q.correctAnswer, 1e-7) && oneOk && asc() && choices.every(c => near(co(c), c.value, 1e-9)) && /辺 BC が通過/.test(t);
    }
    if (q.title === '通過領域（ひも）') {
        const f = tag('fence'), rope = tag('rope'); if (!f) return false;
        mm = t.match(/1辺が (\d+)m の(正三角形|正方形|正六角形)の柵 (\w+) があり、A から (\d+)m 離れた点 (\w) に長さ (\d+)m の綱/); if (!mm) return false;
        const s = num(mm[1]), n = { 正三角形: 3, 正方形: 4, 正六角形: 6 }[mm[2]], names = mm[3], d = num(mm[4]), pn = mm[5], L = num(mm[6]);
        const V = f.pts; if (V.length !== n || names !== 'ABCDEF'.slice(0, n)) return false;
        const Dp = P[pn], A = P.A, B = P.B; if (!Dp || !has(names) || (pn !== 'D' && pn !== 'P') || (n === 3) !== (pn === 'D')) return false;
        if (!V.every((v, i) => near(len(v, V[(i + 1) % n]), s))) return false;
        const exts = V.map((v, i) => { const a = G.sub(v, V[(i + n - 1) % n]), b = G.sub(V[(i + 1) % n], v); return Math.atan2(Math.abs(G.cross(a, b)), G.dot(a, b)); });
        if (!exts.every(e => near(e, 2 * Math.PI / n, 1e-9))) return false;
        if (!(near(len(A, V[0]), 0) && near(len(B, V[1]), 0) || near(len(A, V[0]), 0))) return false;
        if (!G.onSeg(Dp, A, B) || !near(len(A, Dp), d) || !rope || !near(len(rope.a, Dp), 0)) return false;
        // 図の座標から、周にそって両方向にまわりこむ扇形を数え上げる
        const ccw = G.cross(G.sub(V[1], V[0]), G.sub(V[2], V[1])) > 0, idxA = 0, step = ccw ? 1 : -1;
        let tot = Math.PI * L * L / 2;
        const walk = (startIdx, dir, first) => { let rem = L - first, k = startIdx; for (let c = 0; c < n && rem > 1e-9; c++) { tot += 0.5 * rem * rem * exts[k]; const nx = (k + dir + n) % n; rem -= len(V[k], V[nx]); k = nx; } };
        walk(idxA, -step, d); walk(1, step, s - d);
        if (!near(tot / Math.PI, q.correctAnswer, 1e-9)) return false;
        const m1 = L + L <= n * s + 1e-9; if (!m1 || L <= Math.max(d, s - d)) return false;
        const co = c => { const m = strip(c).match(/^([\d.]+)πm²$/); return m ? num(m[1]) : NaN; };
        if (!(oneOk && asc() && choices.every(c => near(co(c), c.value, 1e-9)))) return false;
        // 抜き取りで、図の座標から「柵をよけた最短距離が L 以下」の点を格子で数える（別方法）
        if (++u27Count % 15 === 0) {
            const poly = ccw ? V : V.slice().reverse(), h = 0.12;
            const inside = (a, b) => { let t0 = 0, t1 = 1; const dd = G.sub(b, a); for (let i = 0; i < n; i++) { const e0 = poly[i], e1 = poly[(i + 1) % n], ed = G.sub(e1, e0), nn = [-ed[1], ed[0]]; const num2 = G.dot(nn, G.sub(a, e0)), den = G.dot(nn, dd); if (Math.abs(den) < 1e-12) { if (num2 <= 1e-9) return false; continue; } const tt = -num2 / den; if (den > 0) t0 = Math.max(t0, tt); else t1 = Math.min(t1, tt); if (t0 >= t1 - 1e-9) return false; } return t1 - t0 > 1e-7; };
            const per = poly.map((v, i) => len(v, poly[(i + 1) % n])), P0 = per.reduce((x, y) => x + y, 0);
            const arcPos = pt => { for (let i = 0; i < n; i++) if (G.onSeg(pt, poly[i], poly[(i + 1) % n], 1e-9)) return per.slice(0, i).reduce((x, y) => x + y, 0) + len(poly[i], pt); return 0; };
            const sD = arcPos(Dp), vpos = poly.map((v, i) => per.slice(0, i).reduce((x, y) => x + y, 0));
            const geo = pt => {
                if (!inside(Dp, pt) && true) { let ok0 = true; if (ok0 && !inside(Dp, pt)) return len(Dp, pt); }
                let best = Infinity;
                poly.forEach((v, i) => { if (inside(v, pt) || (inside(pt, v))) return; const fwd = (vpos[i] - sD + P0) % P0, bwd = (P0 - fwd) % P0, bd = Math.min(fwd, bwd), sh = len(v, pt); if (!inside(v, pt)) best = Math.min(best, bd + sh); });
                return best;
            };
            let cnt = 0; const cx = Dp[0], cy = Dp[1];
            for (let x = cx - L; x <= cx + L; x += h) for (let y = cy - L; y <= cy + L; y += h) {
                const pt = [x + h / 2, y + h / 2]; if (len(pt, Dp) > L) continue;
                const ins = poly.every((v, i) => G.cross(G.sub(poly[(i + 1) % n], v), G.sub(pt, v)) > 1e-12); if (ins) continue;
                if (geo(pt) <= L) cnt++;
            }
            const est = cnt * h * h; if (Math.abs(est - tot) > 0.2 * Math.PI + 0.01 * tot) { console.log('u27 ひも格子 不一致', est, tot, s, d, L, n); return false; }
        }
        return true;
    }
    if (q.title === '円と接線') {
        const O = tag('O'), tan = tag('tan'); if (!O || !tan || !has('ABCDO')) return false;
        mm = t.match(/半径 (\d+) の円 O の直径 AB の延長上に BC ＝ (\d+) となる/); if (!mm) return false; const r = num(mm[1]), m = num(mm[2]);
        const onC = pt => near(len(pt, O.c), r, 1e-9);
        let ok = O.r === r && onC(P.A) && onC(P.B) && onC(P.D) && near(len(P.O, O.c), 0) && near(len(P.A, P.B), 2 * r) && G.onSeg(P.O, P.A, P.B) && near(len(P.B, P.C), m) && G.onSeg(P.B, P.A, P.C)
            && near(G.dot(G.sub(P.D, O.c), G.sub(P.D, P.C)), 0, 1e-9) && distLine(P.C, tan.a, tan.b) < 1e-9 && distLine(P.D, tan.a, tan.b) < 1e-9;
        const tg = (p.match(/△(ACD|BCD|OCD)/) || [])[1]; if (!tg) return false;
        const ar = G.cross(G.sub(P[tg[1]], P[tg[0]]), G.sub(P[tg[2]], P[tg[0]])); const S = Math.abs(ar) / 2;
        const pv = c => { const s2 = strip(c); let x;
            if ((x = s2.match(/^\{\{(\d*)√(\d+)\/(\d+)\}\}$/))) return (x[1] === '' ? 1 : num(x[1])) * Math.sqrt(num(x[2])) / num(x[3]);
            if ((x = s2.match(/^(\d*)√(\d+)$/))) return (x[1] === '' ? 1 : num(x[1])) * Math.sqrt(num(x[2]));
            if ((x = s2.match(/^\{\{(\d+)\/(\d+)\}\}$/))) return num(x[1]) / num(x[2]);
            return /^\d+$/.test(s2) ? num(s2) : NaN; };
        const sqfree = c => { const x = strip(c).match(/√(\d+)/); if (!x) return true; const k = num(x[1]); for (let f = 2; f * f <= k; f++) if (k % (f * f) === 0) return false; return k > 1; };
        return ok && near(pv(cor()), S, 1e-9) && near(S, q.correctAnswer, 1e-9) && oneOk && asc() && choices.every(c => near(pv(c), c.value, 1e-9) && sqfree(c));
    }
    if (q.title === '外接円') {
        const h = tag('hatch'), c = tag('circ'), pl = tag('poly'); if (!h || !c || !pl || !h.holes) return false;
        const V = pl.pts, n = V.length, side = len(V[0], V[1]);
        const sp = { 3: '正三角形', 4: '正方形', 6: '正六角形' }[n]; if (!sp || !t.includes(sp)) return false;
        if (!V.every((v, i) => near(len(v, c.c), c.r, 1e-9) && near(len(v, V[(i + 1) % n]), side, 1e-9))) return false;
        if (!h.pts.every(pt => near(len(pt, c.c), c.r, 1e-9))) return false;
        const numeric = /一辺の長さ (\d+)cm の/.test(t), a = numeric ? num(t.match(/一辺の長さ (\d+)cm の/)[1]) : 1, lt = tag('a');
        if (!lt || lt.s !== (numeric ? `${a}cm` : 'a')) return false;
        const piP = s => { let x; if (s === 'π') return 1; if ((x = s.match(/^(\d+)π$/))) return num(x[1]); if ((x = s.match(/^\{\{(\d*)π\/(\d+)\}\}$/))) return (x[1] === '' ? 1 : num(x[1])) / num(x[2]); return NaN; };
        const secP = s => { let x; if ((x = s.match(/^\{\{(\d*)(?:√(\d+))?\/(\d+)\}\}$/))) return (x[1] === '' ? 1 : num(x[1])) * (x[2] ? Math.sqrt(num(x[2])) : 1) / num(x[3]); if ((x = s.match(/^(\d*)√(\d+)$/))) return (x[1] === '' ? 1 : num(x[1])) * Math.sqrt(num(x[2])); return /^\d+$/.test(s) ? num(s) : NaN; };
        const ev = cc => { const s2 = strip(cc); let x;
            if (numeric) { if ((x = s2.match(/^(\d*)π − (\d*)(?:√(\d+))?$/))) return (x[1] === '' ? 1 : num(x[1])) * Math.PI - (x[2] === '' ? 1 : num(x[2])) * (x[3] ? Math.sqrt(num(x[3])) : 1); return NaN; }
            if ((x = s2.match(/^\((.+) − (.+)\) a²$/))) return piP(x[1]) * Math.PI - secP(x[2]); return NaN; };
        const exp = hatchArea(h) / (side * side) * a * a, v = ev(cor());
        return rel(exp, v, 3e-4) && near(v, q.correctAnswer, 1e-9) && oneOk && choices.every(cc => near(ev(cc), cc.value, 1e-9));
    }
    return false;
}

// ㉖ 面積（三角形）: 図の座標から長さ・角・面積を実測して、答え・選択肢と照合する
function checkU26(q, choices) {
    const G = R.Geom, num = Number, t = q.text, p = q.prompt, strip = c => c.htmlText.replace(/^.\s*/, '');
    const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;
    const len = (a, b) => G.len(G.sub(a, b)), gcd = (a, b) => b ? gcd(b, a % b) : a;
    const area = pts => Math.abs(pts.reduce((s, a, i) => s + G.cross(a, pts[(i + 1) % pts.length]), 0)) / 2;
    const items = (q.figure && q.figure.items) || [], P = {}; items.filter(i => i.k === 'lab').forEach(l => P[l.s] = l.p);
    const has = ks => ks.split('').every(k => P[k]);
    const oneOk = choices.length === 5 && choices.filter(c => c.isCorrect).length === 1 && new Set(choices.map(c => c.value)).size === 5 && choices.some(c => c.isCorrect && near(c.value, q.correctAnswer, 1e-9));
    const asc = () => choices.every((c, i, a) => i === 0 || c.value > a[i - 1].value);
    const consec = () => choices.map(c => c.value).every((v, i, a) => i === 0 || near(v - a[i - 1], a[1] - a[0], 1e-9));
    const lbl = tag => { const it = items.find(i => i.k === 'txt' && i.tag === tag); return it ? num(it.s.replace('cm', '')) : null; };
    const surdVal = s => { let m = s.match(/^\{\{(\d*)√(\d+)\/(\d+)\}\}$/); if (m) return (m[1] ? num(m[1]) : 1) * Math.sqrt(num(m[2])) / num(m[3]); m = s.match(/^\{\{(\d+)\/(\d+)\}\}$/); if (m) return num(m[1]) / num(m[2]); m = s.match(/^(\d*)√(\d+)$/); return m ? (m[1] ? num(m[1]) : 1) * Math.sqrt(num(m[2])) : (/^\d+$/.test(s) ? num(s) : NaN); };
    const ratioOf = c => { const m = strip(c).match(/^(\d+)：(\d+)$/); return m ? [num(m[1]), num(m[2])] : null; };
    const fracOf = c => { const m = strip(c).match(/^\{\{(\d+)\/(\d+)\}\}$/); return m ? [num(m[1]), num(m[2])] : null; };
    const correct = () => choices.find(c => c.isCorrect);
    if (!Array.isArray(q.steps) || q.steps.length < 2) return false;
    let mm;
    if (q.title === '面積の加減') {
        const o = items.find(i => i.tag === 'outline'), h = items.find(i => i.tag === 'hatch'); if (!o || !h || o.pts.length !== 4) return false;
        const [Q, V, T, L] = o.pts, M = h.pts[1], two = h.pts.length === 4, rts = items.filter(i => i.k === 'rt');
        const dotv = (v, a, b) => G.dot(G.sub(a, v), G.sub(b, v));
        let ok = near(dotv(Q, V, L), 0, 1e-6) && near(dotv(T, L, V), 0, 1e-6) && rts.length === 2 && rts.every(r => near(r.v[0], Q[0]) && near(r.v[1], Q[1]) || near(r.v[0], T[0]) && near(r.v[1], T[1]));
        ok = ok && near(len(Q, L), lbl('LQ')) && near(len(T, V), lbl('TV')) && near(len(L, M), lbl('LM')) && G.onSeg(M, L, T) && near(len(h.pts[0], L), 0) && near(len(h.pts[2], V), 0);
        if (two) { const W = h.pts[3]; ok = ok && G.onSeg(W, Q, V) && near(len(W, V), lbl('WV')); } else ok = ok && lbl('WV') === null;
        return ok && near(area(h.pts), q.correctAnswer) && Number.isInteger(q.correctAnswer) && oneOk && consec() && asc() && choices.every(c => /^.\s\d+cm²$/.test(c.htmlText));
    }
    if (q.title === '三角形の高さ') {
        if (!has('ABC')) return false;
        const sides = [...t.matchAll(/(AB|BC|AC)＝(\d+)/g)].map(x => [x[1], num(x[2])]), an = t.match(/∠(\w)＝(\d+)°/); if (sides.length !== 2 || !an) return false;
        const v = an[1], th = num(an[2]), others = 'ABC'.split('').filter(x => x !== v);
        if (!sides.every(s => s[0].includes(v))) return false;                    // 2辺は角の頂点をはさむ辺
        if (!near(G.angle(P[v], P[others[0]], P[others[1]]), th, 1e-6)) return false;
        if (!sides.every(s => near(len(P[s[0][0]], P[s[0][1]]), s[1]))) return false;
        const S = Math.abs(G.cross(G.sub(P.B, P.A), G.sub(P.C, P.A))) / 2, gi = items.find(i => i.k === 'ang' && i.tag === 'given');
        const vals = choices.map(c => surdVal(strip(c)));
        return near(S, q.correctAnswer, 1e-7) && gi && gi.s === th + '°' && oneOk && asc() && vals.every((x, i) => near(x, choices[i].value, 1e-9)) && choices.every(c => c.isCorrect === near(c.value, S, 1e-7)) && [30, 45, 60, 120, 135, 150].includes(th);
    }
    if (q.title === '面積比（相似比）') {
        if (!has('ABCDE')) return false;
        const mm = t.match(/AB＝(\d+)cm、BC＝(\d+)cm/); if (!mm) return false; const c = num(mm[1]), a = num(mm[2]);
        if (!near(len(P.A, P.B), c) || !near(len(P.B, P.C), a) || gcd(c, a) !== 1) return false;
        const ok = G.onSeg(P.D, P.A, P.C) && G.onSeg(P.E, P.A, P.B) && near(G.angle(P.B, P.A, P.D), G.angle(P.B, P.D, P.C), 1e-6) && near(G.cross(G.sub(P.D, P.E), G.sub(P.C, P.B)), 0, 1e-6);
        const whole = /三角形 ABC の面積と三角形 AED/.test(p), trap = /三角形 AED の面積と四角形 EBCD/.test(p); if (whole === trap) return false;
        const sABC = area([P.A, P.B, P.C]), sAED = area([P.A, P.E, P.D]), exp = whole ? sABC / sAED : sAED / (sABC - sAED);
        const rs = choices.map(ratioOf); if (rs.some(r => !r || gcd(r[0], r[1]) !== 1)) return false;
        return ok && near(exp, q.correctAnswer, 1e-9) && oneOk && rs.every((r, i) => near(r[0] / r[1], choices[i].value, 1e-12) && (i === 0 || r[0] > rs[i - 1][0] || (r[0] === rs[i - 1][0] && r[1] > rs[i - 1][1]))) && choices.every(c => c.isCorrect === near(c.value, exp, 1e-9));
    }
    if (q.title === '面積比（面積公式）') {
        if (!has('ABCDEF')) return false;
        mm = t.match(/それぞれ (\d+)：(\d+) に内分する/); if (!mm) return false; const mA = num(mm[1]), nA = num(mm[2]), s = mA + nA; if (gcd(mA, nA) !== 1 || mA === nA) return false;
        const eq = near(len(P.A, P.B), len(P.B, P.C), 1e-9) && near(len(P.B, P.C), len(P.C, P.A), 1e-9);
        const ok = eq && near(len(P.A, P.D) / len(P.A, P.B), mA / s, 1e-9) && near(len(P.B, P.E) / len(P.B, P.C), mA / s, 1e-9) && near(len(P.C, P.F) / len(P.C, P.A), mA / s, 1e-9) && G.onSeg(P.D, P.A, P.B) && G.onSeg(P.E, P.B, P.C) && G.onSeg(P.F, P.C, P.A);
        const sA = area([P.A, P.B, P.C]), sD = area([P.D, P.E, P.F]), dots = items.filter(i => i.k === 'dot').length;
        if (dots !== 3 * (s - 1)) return false;
        if (/何%か/.test(t)) return ok && near(100 * sD / sA, q.correctAnswer, 1e-7) && oneOk && consec() && asc() && choices.every(c => /^.\s\d+(\.\d{1,2})?%$/.test(c.htmlText) && c.value > 0 && c.value < 100) && near(q.correctAnswer * 100, Math.round(q.correctAnswer * 100), 1e-7);
        if ((mm = t.match(/面積が (\d+)cm² のとき/))) { const S = num(mm[1]), ans = S * sD / sA; return ok && near(ans, q.correctAnswer, 1e-7) && Number.isInteger(Math.round(ans * 1e6) / 1e6) && oneOk && asc() && choices.every(c => /^.\s\d+cm²$/.test(c.htmlText) && c.value > 0 && c.value < S); }
        if (/面積の比を最も簡単/.test(t)) { const rs = choices.map(ratioOf); if (rs.some(r => !r || gcd(r[0], r[1]) !== 1)) return false; const x = sA / sD; return ok && near(x, q.correctAnswer, 1e-9) && oneOk && rs.every((r, i) => near(r[0] / r[1], choices[i].value, 1e-12) && (i === 0 || r[0] > rs[i - 1][0] || (r[0] === rs[i - 1][0] && r[1] > rs[i - 1][1]))) && choices.every(c => c.isCorrect === near(c.value, x, 1e-9)); }
        return false;
    }
    if (q.title === '面積比（相似）・B') {
        const tris = items.filter(i => i.tag === 'tri').sort((a, b) => a.lv - b.lv), hs = items.filter(i => i.tag === 'hatch'); if (tris.length < 4 || !hs.length) return false;
        const n = tris.length - 1, base = area(tris[0].pts);
        const isMid = (pt, tri) => [0, 1, 2].some(i => near(len(pt, G.lerp(tri[i], tri[(i + 1) % 3], 0.5)), 0, 1e-9));
        if (!tris.every((tr, j) => j === 0 || tr.pts.every(pt => isMid(pt, tris[j - 1].pts)))) return false;
        if (!near(Math.abs(len(tris[0].pts[0], tris[0].pts[1]) - len(tris[0].pts[1], tris[0].pts[2])), 0, 1e-9)) return false;
        const inside = (pt, tri) => { const s = [0, 1, 2].map(i => Math.sign(G.cross(G.sub(tri[(i + 1) % 3], tri[i]), G.sub(pt, tri[i])))); return s.every(v => v === s[0]) && s[0] !== 0; };
        const lev = h => { const c = [h.pts.reduce((a, b) => a + b[0], 0) / h.pts.length, h.pts.reduce((a, b) => a + b[1], 0) / h.pts.length]; let L = -1; tris.forEach((tr, j) => { if (inside(c, tr.pts)) L = j; }); return L; };
        const levs = hs.map(lev), set = [...new Set(levs)].sort((a, b) => a - b);
        if (set.some(x => x < 0) || !set.every(x => x % 2 === set[0] % 2) || set.length < 2) return false;
        const par = set[0] % 2, cnt = j => j === n ? 1 : 3;
        for (let j = 0; j <= n; j++) { const c = levs.filter(x => x === j).length; if (j % 2 === par ? c !== cnt(j) : c !== 0) return false; }      // 1つおきの層だけがすべて斜線
        for (let i = 0; i < hs.length; i++) for (let k = 0; k < hs.length; k++) if (i !== k) { const c = [hs[i].pts.reduce((a, b) => a + b[0], 0) / 3, hs[i].pts.reduce((a, b) => a + b[1], 0) / 3]; if (inside(c, hs[k].pts)) return false; }
        const sh = hs.reduce((s, h) => s + area(h.pts), 0) / base, white = /斜線のない部分/.test(t), exp = white ? 1 - sh : sh;
        const fs = choices.map(fracOf); if (fs.some(f => !f || gcd(f[0], f[1]) !== 1)) return false;
        return near(exp, q.correctAnswer, 1e-12) && oneOk && asc() && fs.every((f, i) => near(f[0] / f[1], choices[i].value, 1e-12)) && choices.every(c => c.isCorrect === near(c.value, exp, 1e-12)) && exp > 0 && exp < 1;
    }
    if (q.title === '面積比（面積公式）・B') {
        if (!has('ABCDE')) return false;
        const rr = [...t.matchAll(/(\d+)：(\d+) に内分する点を/g)].map(x => [num(x[1]), num(x[2])]); if (rr.length !== 2 || rr.some(r => gcd(r[0], r[1]) !== 1)) return false;
        let ok = true;
        if ((mm = t.match(/AB＝AC＝(\d+)cm、BC＝(\d+)cm の二等辺/))) ok = near(len(P.A, P.B), num(mm[1])) && near(len(P.A, P.C), num(mm[1])) && near(len(P.B, P.C), num(mm[2]));
        else if ((mm = t.match(/∠A＝90°、AB＝(\d+)cm、AC＝(\d+)cm/))) ok = near(len(P.A, P.B), num(mm[1])) && near(len(P.A, P.C), num(mm[2])) && near(G.dot(G.sub(P.B, P.A), G.sub(P.C, P.A)), 0, 1e-6) && items.some(i => i.k === 'rt');
        else return false;
        const s1 = rr[0][0] + rr[0][1], s2 = rr[1][0] + rr[1][1];
        ok = ok && G.onSeg(P.D, P.A, P.B) && G.onSeg(P.E, P.A, P.C) && near(len(P.A, P.D) / len(P.A, P.B), rr[0][0] / s1, 1e-9) && near(len(P.A, P.E) / len(P.A, P.C), rr[1][0] / s2, 1e-9);
        const dots = items.filter(i => i.k === 'dot').length; if (dots !== s1 - 1 + s2 - 1) return false;
        const tg = (p.match(/^(△ADE|△BDE|△CDE|四角形 DBCE)/) || [])[1]; if (!tg) return false;
        const poly = { '△ADE': [P.A, P.D, P.E], '△BDE': [P.B, P.D, P.E], '△CDE': [P.C, P.D, P.E], '四角形 DBCE': [P.D, P.B, P.C, P.E] }[tg], exp = area(poly);
        return ok && near(exp, q.correctAnswer, 1e-7) && Number.isInteger(Math.round(exp * 1e6) / 1e6) && oneOk && asc() && choices.every(c => /^.\s\d+cm²$/.test(c.htmlText) && c.value > 0) && choices.every(c => c.isCorrect === near(c.value, exp, 1e-7));
    }
    return false;
}

// ㉘ 面積（その他）: 図の座標から面積・比を実測し、問題文の数値だけから独立に解き直して照合する
const u28Pos = {};
function checkU28(q, choices) {
    const G = R.Geom, num = Number, t = q.text, items = (q.figure && q.figure.items) || [];
    const near = (a, b, e = 1e-6) => Math.abs(a - b) < e, gcd = (a, b) => b ? gcd(b, a % b) : a;
    const area = pts => Math.abs(pts.reduce((s, a, i) => s + G.cross(a, pts[(i + 1) % pts.length]), 0)) / 2;
    const tag = g => items.find(i => i.tag === g), all = g => items.filter(i => i.tag === g);
    const strip = c => c.htmlText.replace(/^.\s*/, '');
    const cor = choices.find(c => c.isCorrect);
    if (choices.length !== 5 || choices.filter(c => c.isCorrect).length !== 1 || new Set(choices.map(c => Math.round(c.value * 1e6))).size !== 5) return false;
    if (!near(cor.value, q.correctAnswer * (q.title === '面積比C' && q.unitSuffix ? 1 : 1), 1e-6)) return false;
    const isRatio = choices.every(c => /^.\s*\d+：\d+$/.test(c.htmlText));
    if (!isRatio && !choices.every((c, i, a) => i === 0 || c.value > a[i - 1].value)) return false;
    if (isRatio) { const ks = choices.map(c => { const m = strip(c).match(/(\d+)：(\d+)/); return +m[1] * 1000 + +m[2]; }); if (!ks.every((k, i) => i === 0 || k > ks[i - 1])) return false; }
    if (!Array.isArray(q.steps) || q.steps.length < 2) return false;
    if (![...choices.map(c => c.htmlText), t, q.prompt, ...q.steps].every(s => [...s.matchAll(/\{\{(\d*)(?:√\d+)?\/(\d+)\}\}/g)].every(m => gcd(num(m[1] || 1), num(m[2])) === 1))) return false;
    const key = q.title; u28Pos[key] = u28Pos[key] || [0, 0, 0, 0, 0]; u28Pos[key][choices.indexOf(cor)]++;
    const ratioOf = c => { const m = strip(c).match(/^(\d+)：(\d+)$/); return m ? [num(m[1]), num(m[2])] : null; };
    if (q.title === '面積の加減') {
        const T = [tag('t1'), tag('t2')]; if (!T[0] || !T[1]) return false;
        const A = T[0].pts, B = T[1].pts;
        if (!all('v').length || !all('v').every(d => Number.isInteger(d.p[0]) && Number.isInteger(d.p[1]))) return false;
        const inTri = (p, tr) => { const s = tr.map((a, i) => G.cross(G.sub(tr[(i + 1) % 3], a), G.sub(p, a))); return s.every(v => v >= -1e-12) || s.every(v => v <= 1e-12); };
        let cnt = 0; const N = 40;
        for (let i = 0; i < 7 * N; i++) for (let j = 0; j < 7 * N; j++) { const p = [(i + .5) / N, (j + .5) / N]; if (inTri(p, A) || inTri(p, B)) cnt++; }
        const est = cnt / (N * N);
        if (Math.abs(est - q.correctAnswer) > 0.3) return false;
        return choices.every(c => /^\d+cm²$/.test(strip(c)));
    }
    if (q.title === '面積比A') {
        const rect = tag('rect').pts, n = num(t.match(/(\d+) 等分/)[1]), W = Math.max(...rect.map(p => p[0])) - Math.min(...rect.map(p => p[0])), H = Math.max(...rect.map(p => p[1])) - Math.min(...rect.map(p => p[1]));
        if (all('strip').length !== n - 1) return false;
        const diag = tag('diag'), B = rect[1], D = rect[3];
        if (!(near(G.len(G.sub(diag.a, B)), 0) || near(G.len(G.sub(diag.b, B)), 0))) return false;
        const a = tag('ア'), b = tag('イ');
        const x0 = Math.min(...rect.map(p => p[0])), y0 = Math.min(...rect.map(p => p[1]));
        const ok = pts => pts.every(p => { const fx = (p[0] - x0) / (W / n), onStrip = near(fx, Math.round(fx), 1e-6); const onDiag = near(G.cross(G.sub(D, B), G.sub(p, B)), 0, 1e-6); const onBound = near(p[1], y0) || near(p[1], y0 + H) || near(p[0], x0) || near(p[0], x0 + W); return onStrip && (onDiag || onBound); });
        if (!ok(a.pts) || !ok(b.pts)) return false;
        const r = area(a.pts) / area(b.pts);
        if (!near(r, q.correctAnswer, 1e-9)) return false;
        const shapeN = (s) => t.includes(s + 'ア') ? [s, 'ア'] : null;
        const wa = t.match(/(三角形|台形)ア/), wi = t.match(/(三角形|台形)イ/); if (!wa || !wi) return false;
        if ((wa[1] === '三角形') !== (a.pts.length === 3) || (wi[1] === '三角形') !== (b.pts.length === 3)) return false;
        const rc = ratioOf(cor); if (!rc || gcd(rc[0], rc[1]) !== 1 || !near(rc[0] / rc[1], r, 1e-9)) return false;
        return choices.every(c => ratioOf(c));
    }
    if (q.title === '四角形の辺の長さ') {
        const d = num((t.match(/より (\d+)cm 長い/) || [0, 0])[1]), k = num((t.match(/の (\d+) 倍/) || [0, 0])[1]), e = num(t.match(/それぞれ (\d+)cm ずつ/)[1]), dl = num(t.match(/(\d+)cm² (増え|減っ)/)[1]), sg = /長く/.test(t) ? 1 : -1;
        if (/増え/.test(t) !== (sg === 1)) return false;
        const sols = [];
        for (let w = 1; w <= 200; w++) { const l = d ? w + d : k * w, w2 = w + sg * e, l2 = l + sg * e; if (w2 <= 0 || l2 <= 0) continue; if (sg * (w2 * l2 - w * l) === dl) sols.push(w * l); }
        return sols.length === 1 && sols[0] === q.correctAnswer && choices.every(c => /^\d+cm²$/.test(strip(c)));
    }
    if (q.title === '面積比B') {
        const A = tag('A').pts, B = tag('B').pts, C = tag('C').pts, a = A[1][0] - A[0][0], b = B[1][0] - B[0][0], S = A[0][0] + a + b;
        if (!near(area(A), a * a) || !near(area(B), b * b) || !near(area(C) + area(A) + area(B), (a + b) ** 2)) return false;
        const m = t.match(/C の面積は (?:A|B) の面積の (.+?) 倍/); const Ka = (m && m[1]);
        if (/A の1辺の長さは (\d+)m/.test(t) && num(t.match(/A の1辺の長さは (\d+)m/)[1]) !== a) return false;
        const fr = s => { const f = s.match(/^\{\{(\d+)\/(\d+)\}\}$/); return f ? num(f[1]) / num(f[2]) : num(s); };
        const val = c => { const mm = strip(c).match(/^(.+?)倍$/); return mm ? fr(mm[1]) : NaN; };
        if (/B の1辺の長さは何 m/.test(t)) { if (!near(q.correctAnswer, b)) return false; if (!near(area(C), num(Ka) * a * a)) return false; return true; }
        if (/C の面積は A の面積の/.test(t.split('。')[0] + t.split('。')[1] ? t : t)) { if (/A の面積は?の/.test('')) return false; }
        if (/C の面積は A の面積の \d+ 倍/.test(t)) { if (!near(area(C) / area(A), num(Ka))) return false; if (!/C の面積は B の面積の何倍か/.test(t)) return false; return near(area(C) / area(B), q.correctAnswer) && near(val(cor), area(C) / area(B)) && choices.every(c => !isNaN(val(c))); }
        if (/C の面積は B の面積の/.test(t) && /A の面積の何倍か/.test(t)) { if (!near(area(C) / area(B), fr(Ka))) return false; return near(area(C) / area(A), q.correctAnswer) && near(val(cor), area(C) / area(A)) && choices.every(c => !isNaN(val(c))); }
        return false;
    }
    if (q.title === '面積比C') {
        const s = num(t.match(/1辺の長さが (\d+)cm/)[1]), v = num(t.match(/毎秒 (\d+)cm/)[1]), V = tag('hex').pts, GH = tag('ghi').pts;
        for (let i = 0; i < 6; i++) if (!near(G.len(G.sub(V[i], V[(i + 1) % 6])), s, 1e-9)) return false;
        const sgn = V.reduce((z, a, i) => z + G.cross(a, V[(i + 1) % 6]), 0); if (sgn >= 0) return false;       // 時計回り（y上向き）
        const mid = (i) => G.lerp(V[i], V[(i + 1) % 6], .5); [1, 3, 5].forEach((i, j) => { if (G.len(G.sub(mid(i), GH[j])) > 1e-9) return; });
        for (let j = 0; j < 3; j++) if (G.len(G.sub(mid(2 * j + 1), GH[j])) > 1e-9) return false;
        const at = d => { d = ((d % (6 * s)) + 6 * s) % (6 * s); const k = Math.floor(d / s + 1e-12), f = d - k * s; return G.lerp(V[k % 6], V[(k + 1) % 6], f / s); };
        const clip = (S, Cc) => { const ccw = P => G.cross(G.sub(P[1], P[0]), G.sub(P[2], P[0])) > 0 ? P : [P[0], P[2], P[1]]; let out = ccw(S); const C2 = ccw(Cc);
            for (let i = 0; i < 3; i++) { const a = C2[i], b = C2[(i + 1) % 3], side = p => G.cross(G.sub(b, a), G.sub(p, a)); const inp = out; out = [];
                inp.forEach((p, j) => { const q2 = inp[(j + 1) % inp.length], sp = side(p), sq = side(q2); if (sp >= -1e-12) out.push(p); if ((sp > 1e-12 && sq < -1e-12) || (sp < -1e-12 && sq > 1e-12)) out.push(G.lerp(p, q2, sp / (sp - sq))); }); if (!out.length) return 0; }
            return out.length < 3 ? 0 : area(out); };
        const ov = tt => clip([0, 2, 4].map(i => at(s * i + v * tt)), GH);
        const ts = [...t.matchAll(/(\d+) 秒後/g)].map(m => num(m[1])), hexA = 3 * Math.sqrt(3) / 2 * s * s;
        if (/（\d+ 秒後：\d+ 秒後）/.test(t)) { const [t1, t2] = [num(t.match(/（(\d+) 秒後：/)[1]), num(t.match(/：(\d+) 秒後）/)[1])]; const r = ov(t1) / ov(t2); const rc = ratioOf(cor); return near(r, q.correctAnswer, 1e-9) && rc && gcd(rc[0], rc[1]) === 1 && near(rc[0] / rc[1], r, 1e-9) && choices.every(c => ratioOf(c)); }
        const t1 = ts[0];
        if (/正六角形 ABCDEF の面積の比/.test(t)) { const r = ov(t1) / hexA; const rc = ratioOf(cor); return near(r, q.correctAnswer, 1e-9) && rc && gcd(rc[0], rc[1]) === 1 && near(rc[0] / rc[1], r, 1e-9) && choices.every(c => ratioOf(c)); }
        return near(ov(t1), q.correctAnswer, 1e-9);
    }
    return false;
}

// ㉙ 立体: 問題文の数値と図の座標だけから、別の方法（総当たり・体積の積分的計算・数値最小化）で解き直して照合する
const u29Pos = {};
function checkU29(q, choices) {
    const G = R.Geom, num = Number, t = q.text, items = (q.figure && q.figure.items) || [], near = (a, b, e = 1e-6) => Math.abs(a - b) < e;
    const tag = g => items.find(i => i.tag === g), all = g => items.filter(i => i.tag === g);
    const cor = choices.find(c => c.isCorrect), strip = c => c.htmlText.replace(/^.\s*/, '');
    if (choices.length !== 5 || choices.filter(c => c.isCorrect).length !== 1 || new Set(choices.map(c => Math.round(c.value * 1e6))).size !== 5) return false;
    if (!near(cor.value, q.correctAnswer, 1e-9) || !choices.every((c, i, a) => i === 0 || c.value > a[i - 1].value)) return false;
    if (!Array.isArray(q.steps) || q.steps.length < 3) return false;
    u29Pos[q.title] = u29Pos[q.title] || [0, 0, 0, 0, 0]; u29Pos[q.title][choices.indexOf(cor)]++;
    const cm = (v, u) => num(v) * (u === 'm' ? 100 : 1);
    if (q.title === '体積') {
        const m = t.match(/半径 (\d+)(m|cm)、深さ (\d+)(m|cm) の円柱.*?深さ (\d+)cm のところ.*?半径 (\d+)cm の鉄の球/); if (!m) return false;
        const Rr = cm(m[1], m[2]), Hh = cm(m[3], m[4]), h = num(m[5]), r = num(m[6]);
        const rim = tag('rim'), wt = tag('water'); if (!near(rim.rx, Rr) || !near(rim.c[1], Hh) || !near(wt.c[1], h) || !near(wt.rx, Rr)) return false;
        const spare = Math.PI * Rr * Rr * (Hh - h), ball = 4 / 3 * Math.PI * r ** 3; let n = 0, used = 0;
        while (used + ball <= spare) { used += ball; n++; }
        return n + 1 === q.correctAnswer && choices.every(c => /^\d+ 個$/.test(strip(c)));
    }
    if (q.title === '表面積') {
        const ext = (g, k) => { const v = tag(g).pts.map(p => p[k]); return Math.max(...v) - Math.min(...v); };
        const w1 = ext('lowFront', 0), h1 = ext('lowFront', 1), d1 = ext('lowRight', 0) / 0.43, w2 = ext('upFront', 0), h2 = ext('upFront', 1), d2 = ext('upRight', 0) / 0.43;
        if (![w1, h1, d1, w2, h2, d2].every(v => near(v, Math.round(v), 1e-6))) return false;
        const [W1, H1, D1, W2, H2, D2] = [w1, h1, d1, w2, h2, d2].map(Math.round);
        const Pj = (x, y, z) => [x + 0.43 * y, z + 0.28 * y], cc = (g, exp) => tag(g).pts.length === exp.length && exp.every((e, i) => near(tag(g).pts[i][0], e[0], 1e-9) && near(tag(g).pts[i][1], e[1], 1e-9));
        if (!cc('lowFront', [Pj(0, 0, 0), Pj(W1, 0, 0), Pj(W1, 0, H1), Pj(0, 0, H1)]) || !cc('lowRight', [Pj(W1, 0, 0), Pj(W1, D1, 0), Pj(W1, D1, H1), Pj(W1, 0, H1)])) return false;
        if (!cc('upFront', [Pj(0, D1 - D2, H1), Pj(W2, D1 - D2, H1), Pj(W2, D1 - D2, H1 + H2), Pj(0, D1 - D2, H1 + H2)]) || !cc('upRight', [Pj(W2, D1 - D2, H1), Pj(W2, D1, H1), Pj(W2, D1, H1 + H2), Pj(W2, D1 - D2, H1 + H2)])) return false;
        if (!cc('lowTop', [Pj(0, 0, H1), Pj(W1, 0, H1), Pj(W1, D1, H1), Pj(W2, D1, H1), Pj(W2, D1 - D2, H1), Pj(0, D1 - D2, H1)]) || !cc('upTop', [Pj(0, D1 - D2, H1 + H2), Pj(W2, D1 - D2, H1 + H2), Pj(W2, D1, H1 + H2), Pj(0, D1, H1 + H2)])) return false;
        if (!near(ext('lowRight', 1), H1 + 0.28 * D1, 1e-6) || !near(ext('upRight', 1), H2 + 0.28 * D2, 1e-6)) return false;
        const uf = tag('upFront').pts[0]; if (!near(uf[0], 0.43 * (D1 - D2), 1e-6) || !near(uf[1], H1 + 0.28 * (D1 - D2), 1e-6)) return false;     // 上の直方体は左奥にそろえて置く
        const occ = (x, y, z) => (x >= 0 && x < W1 && y >= 0 && y < D1 && z >= 0 && z < H1) || (x >= 0 && x < W2 && y >= D1 - D2 && y < D1 && z >= H1 && z < H1 + H2);
        let area = 0; const lim = [W1 + 1, D1 + 1, H1 + H2 + 1];
        for (let x = -1; x <= lim[0]; x++) for (let y = -1; y <= lim[1]; y++) for (let z = -1; z <= lim[2]; z++) if (occ(x, y, z)) [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].forEach(d => { if (!occ(x + d[0], y + d[1], z + d[2])) area++; });
        const labs = all('dim').map(l => num(l.s)).sort((a, b) => a - b), want = [W1, H1, D1, W2, H2, D2].sort((a, b) => a - b);
        return area === q.correctAnswer && labs.join() === want.join();
    }
    if (q.title === '体積比') {
        const m = t.match(/(\d) つの平面.*?高さの等しい(.+?)に分けた。このとき(.+?)の体積が (\d+)cm³ であったとすると、(.+?)の体積はいくらか/); if (!m) return false;
        const names = m[2].split('、'), n = names.length, idx = nm => names.indexOf(nm) + 1; if (n !== num(m[1]) + 1) return false;
        const Hc = items.find(i => i.k === 'seg').a[1], cone = i => { const e = tag('pl' + i); return Math.PI / 3 * e.rx ** 2 * (Hc - e.c[1]); };
        for (let i = 1; i <= n; i++) if (!near(tag('pl' + i).c[1], Hc * (1 - i / n), 1e-9)) return false;       // 高さの等分
        for (let i = 1; i <= n; i++) if (!near(tag('pl' + i).rx / (Hc - tag('pl' + i).c[1]), tag('pl1').rx / (Hc - tag('pl1').c[1]), 1e-9) || !near(tag('pl' + i).ry, 0.28 * tag('pl' + i).rx, 1e-9)) return false;     // 円錐の断面（相似）
        const vol = i => cone(i) - (i > 1 ? cone(i - 1) : 0), g = idx(m[3]), a = idx(m[5]); if (g < 1 || a < 1 || g === a) return false;
        const ans = num(m[4]) * vol(a) / vol(g);
        return near(ans, q.correctAnswer, 1e-6) && Number.isInteger(Math.round(ans)) && choices.every(c => /^\d+cm³$/.test(strip(c)));
    }
    if (q.title === '展開図（円錐）A') {
        const l = num(t.match(/半径OAが (\d+)cm/)[1]), sh = tag('shade').pts, circ = items.find(i => i.k === 'circ'); if (!near(circ.r, l)) return false;
        if (!near(sh[0][0], 0, 1e-9) || !near(sh[0][1], 0, 1e-9) || !sh.slice(1).every(p => near(Math.hypot(p[0], p[1]), l, 1e-6))) return false;
        let sweep = 0; for (let i = 1; i < sh.length - 1; i++) { let d = Math.atan2(sh[i + 1][1], sh[i + 1][0]) - Math.atan2(sh[i][1], sh[i][0]); while (d < -Math.PI) d += 2 * Math.PI; while (d > Math.PI) d -= 2 * Math.PI; sweep += d; }
        const alFig = 360 - sweep * 180 / Math.PI, rFig = tag('cb').rx, hFig = G.len(G.sub(tag('ch').a, tag('ch').b));
        if (!near(l * alFig / 360, rFig, 1e-6) || !near(Math.hypot(rFig, hFig), l, 1e-6)) return false;        // 弧の長さ ＝ 底面の円周、母線 ＝ √(r²＋h²)
        let m;
        if ((m = t.match(/円錐の高さOPが (\d+)cm/))) { const h = num(m[1]), al = 360 * Math.sqrt(l * l - h * h) / l; return near(al, q.correctAnswer, 1e-6) && near(alFig, al, 1e-6) && near(hFig, h, 1e-6); }
        if ((m = t.match(/半径APが (\d+)cm/))) { const r = num(m[1]), al = 360 * r / l; return near(al, q.correctAnswer, 1e-6) && near(alFig, al, 1e-6) && near(rFig, r, 1e-6); }
        if ((m = t.match(/角度αが (\d+)° であった/))) { const al = num(m[1]), r = l * al / 360, h = Math.sqrt(l * l - r * r); return near(h, q.correctAnswer, 1e-6) && near(alFig, al, 1e-6) && near(hFig, h, 1e-6) && Number.isInteger(Math.round(h)); }
        return false;
    }
    if (q.title === '展開図（円錐以外）') {
        const m = t.match(/横 (\d+)cm、奥行き (\d+)cm、高さ (\d+)cm/); if (!m) return false;
        const [w, d, h] = m.slice(1).map(num), P = (x, y, z) => [x - 0.43 * y, z + 0.28 * y], s = tag('string').pts;
        const same = (a, b) => near(a[0], b[0], 1e-6) && near(a[1], b[1], 1e-6);
        const f = u => Math.hypot(w - u, d) + Math.hypot(u, h); let lo = 0, hi = w;            // 辺BC上の点 BX ＝ u の関数として最小を数値的に探す（3 分探索）
        for (let i = 0; i < 200; i++) { const a = lo + (hi - lo) / 3, b = hi - (hi - lo) / 3; if (f(a) < f(b)) hi = b; else lo = a; }
        const bx = (lo + hi) / 2, L = f(bx), other = [Math.hypot(w + h, d), Math.hypot(w + d, h)];
        if (!(L < other[0] - 1e-9 && L < other[1] - 1e-9)) return false;                          // ほかの面を通る経路より短い
        if (!same(s[0], P(w, d, h)) || !same(s[2], P(0, 0, 0)) || !near(s[1][1], P(0, 0, h)[1]) || !near(s[1][0] - P(0, 0, h)[0], bx, 1e-4)) return false;
        const dims = all('dim').map(l => num(l.s.replace('cm', ''))).sort((a, b) => a - b); if (dims.join() !== [w, d, h].sort((a, b) => a - b).join()) return false;
        if (/頂点Bから何cm/.test(t)) return near(bx, q.correctAnswer, 1e-4);
        if (/頂点Cから何cm/.test(t)) return near(w - bx, q.correctAnswer, 1e-4);
        if (/ひもの長さ/.test(t)) return near(L, q.correctAnswer, 1e-6);
        return false;
    }
    if (q.title === '展開図（円錐）B') {
        const m = t.match(/半径が (\d+)cm、母線の長さが (\d+)cm/); if (!m) return false;
        const r = num(m[1]), l = num(m[2]), th = 360 * r / l * Math.PI / 180, pm = t.match(/OP ＝ (\d+)cm/), p = pm ? num(pm[1]) : l;
        const A = [l, 0], E = [p * Math.cos(th), p * Math.sin(th)], len = Math.hypot(A[0] - E[0], A[1] - E[1]);   // 展開図（扇形）上の A と 1 周後の点の距離
        if (th >= Math.PI) return false;
        if (!near(len, q.correctAnswer, 1e-9)) return false;
        const segs = all('thread'), Hc = Math.sqrt(l * l - r * r), ap = items.find(i => i.k === 'seg' && i.a[0] === 0 && near(i.a[1], Hc, 1e-9));
        if (!ap || !near(tag('cb').rx, r) || !near(segs[0].a[0], -r, 1e-9) || !near(segs[0].a[1], 0, 1e-9)) return false;
        const last = segs[segs.length - 1].b, ex = -p * r / l; if (!near(last[0], ex, 1e-6) || !near(last[1], Hc - p * Hc / l, 1e-6)) return false;    // 糸の終点（A か 母線上の P）
        const val = c => { const h = strip(c).replace(/ /g, ''); let mm; if ((mm = h.match(/^(?:\{\{(\d+)\/(\d+)\}\}|(\d*))(?:√(\d+))?cm$/))) { const co = mm[1] ? num(mm[1]) / num(mm[2]) : (mm[3] === '' || mm[3] === undefined ? 1 : num(mm[3])); return co * (mm[4] ? Math.sqrt(num(mm[4])) : 1); } return NaN; };
        return choices.every(c => near(val(c), c.value, 1e-6));
    }
    return false;
}

// ㉚ 立体（切断・回転体・その他）: 問題文の数値と図の座標から、別の方法で解き直して照合する
const u30Pos = {}, u30Shape = {};
function checkU30(q, choices) {
    const G = R.Geom, num = Number, t = q.text, items = (q.figure && q.figure.items) || [], near = (a, b, e = 1e-6) => Math.abs(a - b) < e;
    const tag = g => items.find(i => i.tag === g), all = g => items.filter(i => i.tag === g), sitems = (q.stepFigure && q.stepFigure.items) || [];
    const cor = choices.find(c => c.isCorrect), strip = c => c.htmlText.replace(/^.\s*/, '');
    if (choices.length !== 5 || choices.filter(c => c.isCorrect).length !== 1 || new Set(choices.map(c => Math.round(c.value * 1e6))).size !== 5) return false;
    if (!near(cor.value, q.correctAnswer, 1e-9) || !Array.isArray(q.steps) || q.steps.length < 2) return false;
    u30Pos[q.title] = u30Pos[q.title] || [0, 0, 0, 0, 0]; u30Pos[q.title][choices.indexOf(cor)]++;
    const LET = 'ABCDEFGH', V = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], vp = n => V[LET.indexOf(n)];
    const proj = p => [10 * p[0] + 0.43 * 10 * p[1], 10 * p[2] + 0.28 * 10 * p[1]], sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len3 = a => Math.hypot(a[0], a[1], a[2]);
    const edgePt = (e, tt) => { const a = vp(e[0]), b = vp(e[1]); return [0, 1, 2].map(k => a[k] + (b[k] - a[k]) * tt); };
    const pairOf = (p, pr) => p.some(x => G.len(G.sub(x, pr)) < 1e-6);
    if (q.title === '立体の切断' && /三角錐/.test(t)) {
        const m = t.match(/頂点([A-H])から出る 3 辺(.+?)上に、(.+?)をとり.*?体積の何倍か。(.*)$/); if (!m) return false;
        const Vn = m[1], edges = m[2].split('、'), names = m[3].split('、').map(s => s.replace(/^(頂点|点)/, '')), defTxt = m[4], tt = [];
        if (edges.length !== 3 || names.length !== 3) return false;
        for (let i = 0; i < 3; i++) {
            if (edges[i][0] !== Vn) return false; const other = edges[i][1];
            if (m[3].split('、')[i].startsWith('頂点')) { if (names[i] !== other) return false; tt.push(1); continue; }
            const dm = defTxt.match(new RegExp(`点${names[i]}は辺${edges[i]}の(中点|([A-H])に近い方の 3 等分点)`)); if (!dm) return false;
            tt.push(dm[1] === '中点' ? 0.5 : (dm[2] === Vn ? 1 / 3 : 2 / 3));
        }
        const P0 = vp(Vn), pts = edges.map((e, i) => edgePt([Vn, e[1]], tt[i])), vol = Math.abs(dot3(sub3(pts[0], P0), cross3(sub3(pts[1], P0), sub3(pts[2], P0)))) / 6;
        const dots = all('pt'); if (dots.length !== 3 || !pts.every(p => dots.some(d => G.len(G.sub(d.p, proj(p))) < 1e-6))) return false;
        const cutp = tag('cut').pts; if (!pts.every(p => cutp.some(c => G.len(G.sub(c, proj(p))) < 1e-6))) return false;
        const val = c => { const mm = strip(c).match(/^(?:\{\{(\d+)\/(\d+)\}\}|(\d+))倍$/); return mm ? (mm[1] ? num(mm[1]) / num(mm[2]) : num(mm[3])) : NaN; };
        return near(vol, q.correctAnswer, 1e-9) && choices.every(c => near(val(c), c.value, 1e-9));
    }
    if (q.title === '立体の切断') {
        // 点の復元
        const defs = {}; for (const m of t.matchAll(/点([P-W])は辺([A-H]{2})(の中点|を 1:2 に分ける点（[A-H]に近い側）|を 2:1 に分ける点（[A-H]に近い側）)/g)) defs[m[1]] = edgePt([m[2][0], m[2][1]], m[3] === 'の中点' ? 0.5 : m[3].includes('1:2') ? 1 / 3 : 2 / 3);
        const lm = t.match(/([^。]*)の 3 点を通る平面/); if (!lm) return false;
        const pts = lm[1].replace(/^.*。/, '').split('、').map(s => { const mm = s.match(/^(頂点|点)([A-W])$/); if (!mm) return null; return mm[1] === '頂点' ? vp(mm[2]) : defs[mm[2]]; });
        if (pts.length !== 3 || pts.some(p => !p)) return false;
        const dots = all('pt'); if (dots.length !== 3 || !pts.every(p => dots.some(d => G.len(G.sub(d.p, proj(p))) < 1e-6))) return false;
        // 独立な切り口の計算: 6つの面それぞれで「平面 ∩ 面（正方形）」の線分を求める
        const nrm = cross3(sub3(pts[1], pts[0]), sub3(pts[2], pts[0])), nl = len3(nrm); if (nl < 1e-9) return false; const nn = nrm.map(v => v / nl), dd = dot3(nn, pts[0]), poly = [];
        const addp = p => { if (!poly.some(x => len3(sub3(x, p)) < 1e-7)) poly.push(p); };
        for (let ax = 0; ax < 3; ax++) for (const val of [0, 1]) {
            const u = (ax + 1) % 3, w = (ax + 2) % 3;                                  // 面内の 2 軸
            const cand = [];
            for (const uu of [0, 1]) { if (Math.abs(nn[w]) > 1e-9) { const ww = (dd - nn[ax] * val - nn[u] * uu) / nn[w]; if (ww > -1e-9 && ww < 1 + 1e-9) { const p = [0, 0, 0]; p[ax] = val; p[u] = uu; p[w] = Math.min(1, Math.max(0, ww)); cand.push(p); } } }
            for (const ww of [0, 1]) { if (Math.abs(nn[u]) > 1e-9) { const uu = (dd - nn[ax] * val - nn[w] * ww) / nn[u]; if (uu > -1e-9 && uu < 1 + 1e-9) { const p = [0, 0, 0]; p[ax] = val; p[w] = ww; p[u] = Math.min(1, Math.max(0, uu)); cand.push(p); } } }
            cand.forEach(addp);
        }
        if (poly.length < 3) return false;
        const cen = [0, 1, 2].map(k => poly.reduce((s, p) => s + p[k], 0) / poly.length), e1 = sub3(poly[0], cen), e2 = cross3(nn, e1);
        poly.sort((a, b) => Math.atan2(dot3(sub3(a, cen), e2), dot3(sub3(a, cen), e1)) - Math.atan2(dot3(sub3(b, cen), e2), dot3(sub3(b, cen), e1)));
        const n = poly.length, side = poly.map((p, i) => sub3(poly[(i + 1) % n], p)), L = side.map(len3);
        const angle = i => Math.acos(-dot3(side[(i + n - 1) % n], side[i]) / (L[(i + n - 1) % n] * L[i])) * 180 / Math.PI;
        let shape = null;
        if (n === 5) shape = '五角形'; else if (n === 6) shape = '六角形';
        else if (n === 3) shape = L.every(l => near(l, L[0], 1e-7)) ? '正三角形' : null;
        else if (n === 4) {
            const parl = (i, j) => len3(cross3(side[i], side[j])) < 1e-7 * L[i] * L[j], a = [0, 1, 2, 3].map(angle);
            const rect = a.every(x => near(x, 90, 1e-5)), rhomb = L.every(l => near(l, L[0], 1e-7));
            if (parl(0, 2) && parl(1, 3)) shape = rect ? (rhomb ? null : '長方形') : (rhomb ? 'ひし形' : null);
            else if (parl(0, 2) !== parl(1, 3)) shape = '台形';
        }
        const names = ['正三角形', '長方形', 'ひし形', '台形', '五角形', '六角形'];
        if (!shape) return false;
        u30Shape[shape] = (u30Shape[shape] || 0) + 1;
        if (names.indexOf(shape) + 1 !== q.correctAnswer || strip(cor) !== shape) return false;
        if (choices.some(c => !names.includes(strip(c)))) return false;
        const cut = sitems.find(i => i.tag === 'cut'); if (!cut || cut.pts.length !== n || !poly.every(p => cut.pts.some(c => G.len(G.sub(c, proj(p))) < 1e-6))) return false;
        // 切断後の図: 切り口の辺は、見える面（前・右・上）にあれば実線、そうでなければ破線
        const ce = sitems.filter(i => i.tag === 'cutedge'); if (ce.length !== n) return false;
        for (let i = 0; i < n; i++) { const pa = proj(poly[i]), pb = proj(poly[(i + 1) % n]), e = ce.find(x => (G.len(G.sub(x.a, pa)) < 1e-6 && G.len(G.sub(x.b, pb)) < 1e-6) || (G.len(G.sub(x.a, pb)) < 1e-6 && G.len(G.sub(x.b, pa)) < 1e-6)); if (!e) return false;
            const onFace = [[1, 0], [0, 1], [2, 1], [0, 0]].map(([ax, val]) => Math.abs(poly[i][ax] - val) < 1e-9 && Math.abs(poly[(i + 1) % n][ax] - val) < 1e-9);
            const vis = (Math.abs(poly[i][1]) < 1e-9 && Math.abs(poly[(i + 1) % n][1]) < 1e-9) || (Math.abs(poly[i][0] - 1) < 1e-9 && Math.abs(poly[(i + 1) % n][0] - 1) < 1e-9) || (Math.abs(poly[i][2] - 1) < 1e-9 && Math.abs(poly[(i + 1) % n][2] - 1) < 1e-9);
            if (!!e.dash === vis) return false; }
        return true;
    }
    if (q.title === '回転体') {
        const fig = tag('fig').pts, N = 4000;
        const volRev = (A, B, fig) => {          // 多角形を直線ABのまわりに回した体積（円板・ワッシャー法）。多角形は軸の片側にあるものとする
            const u = G.unit(G.sub(B, A)), nv = [-u[1], u[0]], S = fig.map(p => G.dot(G.sub(p, A), u)), Rr = fig.map(p => Math.abs(G.dot(G.sub(p, A), nv)));
            const s0 = Math.min(...S), s1 = Math.max(...S); let V2 = 0;
            for (let i = 0; i < N; i++) {
                const s = s0 + (i + 0.5) * (s1 - s0) / N, xs = [];
                for (let k = 0; k < fig.length; k++) { const a = k, b = (k + 1) % fig.length; if ((S[a] - s) * (S[b] - s) < 0 || (S[a] === s)) { const f = (s - S[a]) / (S[b] - S[a]); xs.push(Rr[a] + (Rr[b] - Rr[a]) * f); } }
                if (xs.length >= 2) { const lo = Math.min(...xs), hi = Math.max(...xs); V2 += (hi * hi - lo * lo) * (s1 - s0) / N; }
            }
            return V2;       // ÷π した体積
        };
        const sideOf = (pa, pb) => G.len(G.sub(pa, pb)); let axis, vv;
        if (/正三角形ABC/.test(t)) { const a = num(t.match(/1 辺が (\d+)cm の正三角形/)[1]); if (![0, 1, 2].every(i => near(sideOf(fig[i], fig[(i + 1) % 3]), a, 1e-9))) return false; axis = [fig[0], fig[2]]; }
        else if (/直角三角形ABC/.test(t)) {
            const m = t.match(/AB ＝ (\d+)cm、BC ＝ (\d+)cm、AC ＝ (\d+)cm.*?を、(辺AB|辺BC|辺AC)を軸/); if (!m) return false;
            const [p, qq, c] = [m[1], m[2], m[3]].map(num); if (!near(sideOf(fig[0], fig[1]), p) || !near(sideOf(fig[1], fig[2]), qq) || !near(sideOf(fig[0], fig[2]), c) || p * p + qq * qq !== c * c) return false;
            axis = m[4] === '辺AB' ? [fig[0], fig[1]] : m[4] === '辺BC' ? [fig[1], fig[2]] : [fig[0], fig[2]];
        } else if (/正方形ABCD/.test(t)) { const a = num(t.match(/1 辺が (\d+)cm の正方形/)[1]); if (![0, 1, 2, 3].every(i => near(sideOf(fig[i], fig[(i + 1) % 4]), a, 1e-9))) return false; axis = [fig[0], fig[2]]; }
        else if (/台形ABCD/.test(t)) {
            const m = t.match(/AD ＝ (\d+)cm、BC ＝ (\d+)cm、AB ＝ (\d+)cm/); if (!m) return false; const [r, Rr, h] = m.slice(1).map(num);
            if (!near(sideOf(fig[0], fig[1]), r) || !near(sideOf(fig[2], fig[3]), Rr) || !near(sideOf(fig[0], fig[3]), h)) return false; axis = [fig[0], fig[3]];
        } else return false;
        vv = volRev(axis[0], axis[1], /正方形ABCD/.test(t) ? [fig[0], fig[1], fig[2]] : fig);       // 正方形は軸の片側の三角形ABCを回せば同じ立体
        const parse = c => { const h = strip(c).replace(/\s*cm³$/, '').replace(/π$/, ''); let mm; if ((mm = h.match(/^\{\{(.+?)\/(\d+)\}\}$/))) { const top = mm[1], dn = num(mm[2]); return rad(top) / dn; } return rad(h); };
        const rad = s => { const mm = s.match(/^(\d*)(?:√(\d+))?$/); return (mm[1] === '' ? 1 : num(mm[1])) * (mm[2] ? Math.sqrt(num(mm[2])) : 1); };
        if (Math.abs(vv - q.correctAnswer / Math.PI) / vv > 2e-4) return false;
        const maxR = Math.max(...sitems.filter(i => i.k === 'ell').map(i => i.rx)); const u = G.unit(G.sub(axis[1], axis[0])), nv = [-u[1], u[0]], rr = Math.max(...fig.map(p => Math.abs(G.dot(G.sub(p, axis[0]), nv))));
        if (!near(maxR, rr, 1e-9)) return false;
        return choices.every(c => near(parse(c) * Math.PI, c.value, 1e-6));
    }
    if (q.title === 'その他（立体）') {
        const m = t.match(/半径が (\d+)cm、高さが (\d+)cm/); if (!m) return false; const [r, h] = m.slice(1).map(num);
        const m1 = tag('mid1'), m2 = tag('mid2'), a1 = tag('axisA'), a2 = tag('axisB');
        if (!near(a2.a[0] - a1.a[0], r) || !near(m1.rx, r * 0.5) || !near(m2.rx, r * 0.5) || !near(m1.c[1], h / 2) || !near(m2.c[0] - m1.c[0], r)) return false;     // 高さの中央の断面の半径は底面の半分
        const pts = []; for (const c of [m1, m2]) for (let i = 0; i < 20000; i++) { const a = 2 * Math.PI * i / 20000; pts.push([c.c[0] + c.rx * Math.cos(a), c.c[1] / 1e9 + c.rx * Math.sin(a)]); }
        pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); const lo = [], up = [];
        for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
        for (const p of pts.slice().reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
        const hull = lo.slice(0, -1).concat(up.slice(0, -1)); let per = 0; hull.forEach((p, i) => { const q2 = hull[(i + 1) % hull.length]; per += Math.hypot(p[0] - q2[0], p[1] - q2[1]); });
        if (Math.abs(per - q.correctAnswer) > 2e-3) return false;
        const val = c => { const mm = strip(c).match(/^(\d+)π(?:＋(\d+))? cm$/); return mm ? num(mm[1]) * Math.PI + (mm[2] ? num(mm[2]) : 0) : NaN; };
        return choices.every(c => near(val(c), c.value, 1e-9));
    }
    return false;
}


// 場合の数（数え上げと順列）(u31): 問題文・図の数値だけから、別の数え方（総当たり・位置の数え上げ）で解き直して照合する
const u31Pos = {};
function checkU31(q, ch) {
    const num = x => Number(x), ans = q.correctAnswer, F = n => (n <= 1 ? 1 : n * F(n - 1));
    const ci = ch.findIndex(c => c.isCorrect);
    if (ch.length !== 5 || ci < 0 || ch[ci].value !== ans) return false;
    if (!ch.every((c, i) => i === 0 || c.value > ch[i - 1].value)) return false;          // 小さい順・重複なし
    u31Pos[ci + 1] = (u31Pos[ci + 1] || 0) + 1;
    const t = q.text;
    if (q.title === 'サイコロの目') {
        const m = t.match(/1 から (\d+) までの数字が、小さいサイコロには (\d+) から (\d+) まで/), op = t.match(/出た数字の(和|差|積)/)[1], k = num(t.match(/が(\d+)の倍数/)[1]);
        const bigHi = num(m[1]), sl = num(m[2]), sh = num(m[3]);
        const f = (a, b) => (op === '和' ? a + b : op === '差' ? Math.abs(a - b) : a * b);
        let c = 0; for (let a = 1; a <= bigHi; a++) for (let b = sl; b <= sh; b++) if (f(a, b) % k === 0) c++;
        if (c !== ans) return false;
        const circ = q.stepFigure.items.filter(x => x.k === 'circ'), txt = q.stepFigure.items.filter(x => x.k === 'txt');
        if (circ.length !== c) return false;
        const at = (x, y) => txt.find(o => o.p[0] === x && o.p[1] === y);
        return circ.every(o => { const a = num(at(0, o.c[1]).s), b = num(at(o.c[0], bigHi + 1).s), v = num(at(o.c[0], o.c[1]).s); return f(a, b) === v && v % k === 0; })
            && txt.filter(o => o.p[0] >= 1 && o.p[1] <= bigHi).every(o => { const a = num(at(0, o.p[1]).s), b = num(at(o.p[0], bigHi + 1).s); return f(a, b) === num(o.s); });
    }
    if (q.title === '整数作成A') {
        const cards = t.match(/^([\d、]+) の/)[1].split('、').map(num); let c = 0;
        cards.forEach((a, i) => cards.forEach((b, j) => cards.forEach((d, k) => { if (i !== j && j !== k && i !== k && a !== 0 && d % 2 === 1) c++; })));
        return c === ans;
    }
    if (q.title === '順列（並べ替え）') {
        if (/人の中から/.test(t)) { const [, n, r] = t.match(/^(\d+) 人の中から (\d+) 人/).map(num); let v = 1; for (let i = 0; i < r; i++) v *= n - i; return v === ans; }
        return F(num(t.match(/が (\d+) 人/)[1])) === ans;
    }
    if (q.title === '順列（隣り合う・両端）') {
        const n = num(t.match(/の (\d+) 人が横/)[1]), L = t.match(/^([A-Z、]+) の/)[1].split('、'), mm = t.match(/、(\S) と (\S) が(隣り合う|両端に立つ)/);
        if (L.length !== n) return false;
        const ia = L.indexOf(mm[1]), ib = L.indexOf(mm[2]); if (ia < 0 || ib < 0 || ia === ib) return false;
        let c = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j && (mm[3] === '隣り合う' ? Math.abs(i - j) === 1 : (i === 0 && j === n - 1) || (j === 0 && i === n - 1))) c++;
        return c * F(n - 2) === ans;
    }
    if (q.title === '順列（同じものを含む順列）') {
        const cnt = [...t.matchAll(/玉が (\d+) 個/g)].map(x => num(x[1])), n = cnt.reduce((a, b) => a + b, 0);
        const boxes = q.figure.items.filter(x => x.k === 'poly' && x.tag === 'box').length, last = t.match(/A〜(\S) の箱/)[1];
        if (boxes !== n || last !== 'ABCDEFGHIJ'[n - 1] || num(t.match(/これら (\d+) 個/)[1]) !== n) return false;
        let c = 0; const rem = cnt.slice();
        (function rec(d) { if (d === n) { c++; return; } for (let i = 0; i < rem.length; i++) if (rem[i] > 0) { rem[i]--; rec(d + 1); rem[i]++; } })(0);
        return c === ans;
    }
    if (q.title === '整数作成B') {
        const cards = t.match(/^([\d、]+) の数字/)[1].split('、').map(num), lim = num(t.match(/(\d+) 以上/)[1]); let c = 0;
        const pick = (arr, d) => { if (d === 4) { const v = arr[0] * 1000 + arr[1] * 100 + arr[2] * 10 + arr[3]; if (v >= lim && v % 5 === 0) c++; return; } cards.forEach((x, i) => { if (!arr.idx.includes(i)) { arr.idx.push(i); arr[d] = x; pick(arr, d + 1); arr.idx.pop(); } }); };
        const arr = []; arr.idx = []; pick(arr, 0);
        return c === ans && num(t.match(/これら (\d+) 枚/)[1]) === cards.length;
    }
    if (q.title === '順列B') {
        const cells = q.figure.items.filter(x => x.k === 'poly' && x.tag === 'cell').map(x => ({ r: -Math.max(...x.pts.map(p => p[1])), c: Math.min(...x.pts.map(p => p[0])) }));
        const m0 = t.match(/(\d+) 人が (\d+) 人ずつ (\d+) 列/), n = num(m0[1]);
        if (cells.length !== n || num(m0[2]) * num(m0[3]) !== n || new Set(cells.map(c => c.r)).size !== num(m0[3]) || cells.filter(c => c.r === 0).length !== num(m0[2])) return false;
        if (!/A と B の 2 人が隣り合い、かつ、C と D の 2 人も隣り合う/.test(t) || !/同じ列の中で左右/.test(t)) return false;
        const adj = (x, y) => x.r === y.r && Math.abs(x.c - y.c) === 1; let c = 0;
        cells.forEach((a, i) => cells.forEach((b, j) => { if (i !== j && adj(a, b)) cells.forEach((cc, k) => cells.forEach((d, l) => { if (k !== i && k !== j && l !== i && l !== j && k !== l && adj(cc, d)) c++; })); }));
        return c * F(n - 4) === ans;
    }
    return false;
}


// 場合の数（順列と組合せ）(u32): 問題文・図の数値だけから、パスカルの三角形・総当たり・座標で解き直して照合する
const u32Pos = {};
function checkU32(q, ch) {
    const num = x => Number(x), ans = q.correctAnswer, t = q.text;
    const ci = ch.findIndex(c => c.isCorrect);
    if (ch.length !== 5 || ci < 0 || ch[ci].value !== ans || !ch.every((c, i) => i === 0 || c.value > ch[i - 1].value)) return false;
    u32Pos[ci + 1] = (u32Pos[ci + 1] || 0) + 1;
    const pas = (n, r) => { const T = [[1]]; for (let i = 1; i <= n; i++) { T[i] = [1]; for (let j = 1; j <= i; j++) T[i][j] = (T[i - 1][j - 1] || 0) + (T[i - 1][j] || 0); } return r < 0 || r > n ? 0 : T[n][r]; };
    if (q.title === '組合せ') { const m = t.match(/(\d+) 人の中から、\S+を (\d+) 人選ぶ/); return pas(num(m[1]), num(m[2])) === ans; }
    if (q.title === '組合せ（グループ別）') {
        const cnt = [...t.matchAll(/歳代が (\d+) 人/g)].map(x => num(x[1])), pk = [...t.split('選ぶことにした')[0].matchAll(/歳代から (\d+) 人/g)].map(x => num(x[1]));
        if (cnt.length !== pk.length || num(t.match(/社員数は (\d+) 人/)[1]) !== cnt.reduce((a, b) => a + b, 0)) return false;
        return cnt.reduce((p, c, i) => p * pas(c, pk[i]), 1) === ans;
    }
    if (q.title === '余事象') {
        const m = t.match(/^(男性|女性) (\d+) 人、(男性|女性) (\d+) 人の中から (\d+) 人を選ぶとき、少なくとも(男性|女性) 1 人を含む/), a = num(m[2]), b = num(m[4]), r = num(m[5]);
        if (m[1] === m[3] || m[6] !== m[3]) return false;
        let c = 0; for (let mask = 0; mask < (1 << (a + b)); mask++) { let pc = 0, w = 0; for (let i = 0; i < a + b; i++) if (mask >> i & 1) { pc++; if (i >= a) w++; } if (pc === r && w >= 1) c++; }
        return c === ans;
    }
    if (q.title === '図形（三角形の個数）') {
        const pts = q.figure.items.filter(x => x.k === 'dot').map(x => x.p), m = num(t.match(/P₁〜P(.) の/)[1].replace(/./, ch2 => '₀₁₂₃₄₅₆₇₈₉'.indexOf(ch2)));
        const mm = t.match(/の (\d+) 個の点が一直線上にならび、点 Q₁〜Q. の (\d+) 個/);
        if (pts.length !== num(mm[1]) + num(mm[2]) || m !== num(mm[1]) || num(t.match(/これら (\d+) 個の点/)[1]) !== pts.length) return false;
        let c = 0; for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) for (let k = j + 1; k < pts.length; k++) {
            const cr = (pts[j][0] - pts[i][0]) * (pts[k][1] - pts[i][1]) - (pts[j][1] - pts[i][1]) * (pts[k][0] - pts[i][0]); if (Math.abs(cr) > 1e-9) c++; }
        return c === ans;
    }
    if (q.title === '順列と組合せ') {
        const m = t.match(/^(\d)〜(\d) の異なる数字が一つずつ記載された (\d+) 枚のカードから (\d+) 枚選んだ後/), lo = num(m[1]), hi = num(m[2]), r = num(m[4]);
        if (num(m[3]) !== hi - lo + 1 || (lo === 0) !== /0 から始まるものは/.test(t)) return false;
        let c = 0; const used = []; (function rec(d, ev, v) { if (d === r) { if (ev === 1) c++; return; } for (let x = lo; x <= hi; x++) { if (used[x] || (d === 0 && x === 0)) continue; used[x] = true; rec(d + 1, ev + (x % 2 === 0 ? 1 : 0), v); used[x] = false; } })(0, 0, 0);
        return c === ans;
    }
    if (q.title === '仕切り法A（1個以上）' || q.title === '仕切り法B（0個もあり）') {
        const m = t.match(/の (\d+) 種類の果物/), k = num(m[1]), n = num((t.match(/合計 (\d+) 個/) || t.match(/ある。(\d+) 個の果物/))[1]), lo = q.title.startsWith('仕切り法A') ? 1 : 0;
        if (lo === 1 !== /どの果物も 1 個以上/.test(t)) return false;
        let c = 0; (function rec(i, left) { if (i === k - 1) { if (left >= lo) c++; return; } for (let x = lo; x <= left; x++) rec(i + 1, left - x); })(0, n);
        return c === ans;
    }
    return false;
}


// 確率（順列と組合せ）(u33): 問題文の数値だけから、全パターンの列挙（総当たり）で確率を求めて照合する
const u33Pos = {};
function checkU33(q, ch) {
    const num = x => Number(x), t = q.text, ans = q.correctAnswer;
    const ci = ch.findIndex(c => c.isCorrect);
    if (ch.length !== 5 || ci < 0 || Math.abs(ch[ci].value - ans) > 1e-12 || !ch.every((c, i) => i === 0 || c.value > ch[i - 1].value + 1e-12)) return false;
    if (!ch.every(c => c.value > 0 && c.value < 1)) return false;
    // 選択肢の分数表記が既約か、表示値と value が一致するか
    for (const c of ch) { const m = c.htmlText.match(/\{\{(\d+)\/(\d+)\}\}/); if (!m) return false; const g = (a, b) => (b ? g(b, a % b) : a); if (g(+m[1], +m[2]) !== 1 || Math.abs(+m[1] / +m[2] - c.value) > 1e-12) return false; }
    u33Pos[ci + 1] = (u33Pos[ci + 1] || 0) + 1;
    const exp = (c, tot) => Math.abs(c / tot - ans) < 1e-12;
    if (q.title === '数え上げ') {
        const op = t.match(/目の(和|積)が (\d+) (になる|以上になる)/), k = num(op[2]); let c = 0;
        for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) { const v = op[1] === '和' ? a + b : a * b; if (op[3] === 'になる' ? v === k : v >= k) c++; }
        return exp(c, 36);
    }
    if (q.title === '順列') {
        const n = num(t.match(/中が見えない袋の中に (\d+) 枚/)[1]); if (num(t.match(/1 から (\d+) までの/)[1]) !== n) return false;
        let c = 0, tot = 0; const used = [], seq = [];
        (function rec(d) { if (d === n) { tot++; if (seq.every((x, i) => i === 0 || (x % 2) !== (seq[i - 1] % 2))) c++; return; } for (let x = 1; x <= n; x++) if (!used[x]) { used[x] = true; seq.push(x); rec(d + 1); seq.pop(); used[x] = false; } })(0);
        return exp(c, tot);
    }
    if (q.title === '組合せ') {
        const m = t.match(/白いボールが (\d+) 個、赤いボールが (\d+) 個、黒いボールが (\d+) 個、合計 (\d+) 個/), balls = [];
        [1, 2, 3].forEach(i => { for (let j = 0; j < num(m[i]); j++) balls.push(i); }); if (balls.length !== num(m[4])) return false;
        const diff = /色が異なる/.test(t); let c = 0, tot = 0;
        for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) { tot++; if ((balls[i] !== balls[j]) === diff) c++; }
        return exp(c, tot);
    }
    if (q.title === '数え上げB') {
        const m = t.match(/(表|裏)が続けて 2 回出るまで投げ続ける。(\d+) 回目で初めて(表|裏)が続いて/), n = num(m[2]); if (m[1] !== m[3]) return false;
        let c = 0; for (let mask = 0; mask < (1 << n); mask++) { const bits = []; for (let i = 0; i < n; i++) bits.push(mask >> i & 1); let first = -1; for (let i = 1; i < n; i++) if (bits[i] && bits[i - 1]) { first = i + 1; break; } if (first === n) c++; }
        return exp(c, 1 << n);
    }
    if (q.title === '順列B') {
        const m = t.match(/^([A-C、]+) の (\d) 人を含む (\d+) 人の選手.*が (\d) 人とも (\d+) 位までに入る/), k = num(m[2]), N = num(m[3]), top = num(m[5]);
        if (m[1].split('、').length !== k || num(m[4]) !== k) return false;
        let c = 0, tot = 0; const pos = [];
        (function rec(d) { if (d === k) { tot++; if (pos.every(p => p < top)) c++; return; } for (let p = 0; p < N; p++) if (!pos.includes(p)) { pos.push(p); rec(d + 1); pos.pop(); } })(0);
        return exp(c, tot);
    }
    if (q.title === '順列C') {
        const m = t.match(/それぞれ、(\d+) 枚、(\d+) 枚、(\d+) 枚ある。いま、この (\d+) 枚/), cnt = [num(m[1]), num(m[2]), num(m[3])], n = num(m[4]);
        if (cnt.reduce((a, b) => a + b, 0) !== n || num(t.match(/△が (\d+) 枚連続/)[1]) !== cnt[1] || num(t.match(/□も (\d+) 枚連続/)[1]) !== cnt[2]) return false;
        let c = 0, tot = 0; const rem = cnt.slice(), seq = [];
        (function rec(d) { if (d === n) { tot++; const run = x => { const idx = seq.map((v, k) => (v === x ? k : -1)).filter(k => k >= 0); return idx[idx.length - 1] - idx[0] + 1 === idx.length; }; if (run(1) && run(2)) c++; return; } for (let i = 0; i < 3; i++) if (rem[i] > 0) { rem[i]--; seq.push(i); rec(d + 1); seq.pop(); rem[i]++; } })(0);
        return exp(c, tot);
    }
    return false;
}


// 確率（排反事象と独立試行）(u34): 問題文の数値だけから、全パターンの列挙で確率を求めて照合する
const u34Pos = {};
function checkU34(q, ch) {
    const num = x => Number(x), t = q.text, ans = q.correctAnswer;
    const ci = ch.findIndex(c => c.isCorrect);
    if (ch.length !== 5 || ci < 0 || Math.abs(ch[ci].value - ans) > 1e-12 || !ch.every((c, i) => i === 0 || c.value > ch[i - 1].value + 1e-12) || !ch.every(c => c.value > 0 && c.value < 1)) return false;
    const isDec = q.title === '樹形図形式';
    for (const c of ch) {
        if (isDec) { const m = c.htmlText.match(/(\d\.\d+)\s*$/); if (!m || Math.abs(+m[1] - c.value) > 1e-9) return false; }
        else { const m = c.htmlText.match(/\{\{(\d+)\/(\d+)\}\}/); if (!m) return false; const g = (a, b) => (b ? g(b, a % b) : a); if (g(+m[1], +m[2]) !== 1 || Math.abs(+m[1] / +m[2] - c.value) > 1e-12) return false; }
    }
    u34Pos[ci + 1] = (u34Pos[ci + 1] || 0) + 1;
    const exp = (c, tot) => Math.abs(c / tot - ans) < 1e-12;
    const seqs = len => { let a = ['']; for (let i = 0; i < len; i++) a = a.flatMap(s => [s + 'H', s + 'T']); return a; };
    if (q.title === '排反事象と独立試行') {
        const m = t.match(/カードを (\d+) 枚持って.*ゲーム回数 (\d+) 回以内/), s0 = num(m[1]), T = num(m[2]); let c = 0;
        const gm = t.match(/表が出たらカードを (\d+) 枚もらい、裏が出たらカードを (\d+) 枚失う/), g = num(gm[1]), l = num(gm[2]);
        seqs(T).forEach(sq => { let k = s0; for (const ch2 of sq) { k += ch2 === 'H' ? g : -l; if (k <= 0) { c++; break; } } });
        return exp(c, 1 << T);
    }
    if (q.title === 'じゃんけん') {
        const n = num(t.match(/^(\d) 人がじゃんけん/)[1]); let D = 0, E = 0;                       // 1 回分の手の出し方を全部数える
        for (let x = 0; x < Math.pow(3, n); x++) { const set = new Set(); let y = x; for (let i = 0; i < n; i++) { set.add(y % 3); y = Math.floor(y / 3); } if (set.size === 2) D++; else E++; }
        const tot = D + E; let kind, k = 1;
        if (/ちょうど (\d) 回目で初めて勝負がつく/.test(t)) { kind = 'at'; k = num(t.match(/ちょうど (\d) 回目/)[1]); }
        else if (/(\d) 回以内に勝負がつく/.test(t)) { kind = 'within'; k = num(t.match(/(\d) 回以内/)[1]); }
        else if (/(\d) 回続けてあいこ/.test(t)) { kind = 'draw'; k = num(t.match(/(\d) 回続けてあいこ/)[1]); }
        else if (/1 回であいこになる/.test(t)) { kind = 'draw'; k = 1; }
        else if (/1 回で勝負がつく/.test(t)) kind = 'one'; else return false;
        // k 回ぶんの「勝負がついた／あいこ」の並びを全部たどる（重みは各回の出し方の数）
        let win = 0, lose = 0;     // win: 条件を満たす重み、全体は tot^k
        for (let mask = 0; mask < (1 << k); mask++) {
            let w = 1, firstD = -1; const cat = []; for (let i = 0; i < k; i++) { const d = mask >> i & 1; cat.push(d); w *= d ? D : E; if (d && firstD < 0) firstD = i; }
            const ok = kind === 'one' ? cat[0] === 1 : kind === 'at' ? firstD === k - 1 : kind === 'within' ? firstD >= 0 : cat.every(d => d === 0);
            if (ok) win += w;
        }
        return exp(win, Math.pow(tot, k));
    }
    if (q.title === '樹形図形式') {
        const names = t.match(/^([A-D、]+)の情報伝達者/)[1].split('、'), s = names.length - 1, p = num(t.match(/そのまま流す確率は (0\.\d)/)[1]), same = /が○という情報を受ける確率/.test(t);
        if (!new RegExp(`${names[0]}が○という情報を受け取ったとき、${names[s]}が(○|×)`).test(t)) return false;
        let tot = 0; for (let mask = 0; mask < (1 << s); mask++) { let st = 0, w = 1; for (let i = 0; i < s; i++) { const keep = !(mask >> i & 1); w *= keep ? p : 1 - p; if (!keep) st = 1 - st; } if ((st === 0) === same) tot += w; }
        return Math.abs(tot - ans) < 1e-9;
    }
    if (q.title === '余事象') {
        const m = t.match(/^(\d+) 本のくじの中に、(\d+) 本の当たりくじが入っている。このくじを (\d+) 本引く/), N = num(m[1]), H = num(m[2]), r = num(m[3]); let c = 0, tot = 0;
        for (let mask = 0; mask < (1 << N); mask++) { let pc = 0, h = 0; for (let i = 0; i < N; i++) if (mask >> i & 1) { pc++; if (i < H) h++; } if (pc === r) { tot++; if (h >= 1) c++; } }
        return exp(c, tot);
    }
    if (q.title === '排反事象と独立試行B') {
        const run = num(t.match(/(\d) 回連続して表、あるいは/)[1]); let kind, T;
        if (/(\d) 回以内で終了する/.test(t)) { kind = 'within'; T = num(t.match(/(\d) 回以内/)[1]); }
        else if (/ちょうど (\d) 回目で終了する/.test(t)) { kind = 'exact'; T = num(t.match(/ちょうど (\d) 回目/)[1]); }
        else if (/(\d) 回投げ終えた時点で/.test(t)) { kind = 'notEnd'; T = num(t.match(/(\d) 回投げ終えた/)[1]); } else return false;
        let c = 0; seqs(T).forEach(sq => { let end = 0, cnt = 1; for (let i = 1; i < sq.length; i++) { cnt = sq[i] === sq[i - 1] ? cnt + 1 : 1; if (cnt >= run) { end = i + 1; break; } } if (kind === 'within' ? end > 0 : kind === 'exact' ? end === T : end === 0) c++; });
        return exp(c, 1 << T);
    }
    return false;
}


// 確率（反復試行・条件付確率・期待値）(u35): 問題文の数値だけから、総当たり（全パターンの列挙）で求めて照合する
const u35Pos = {};
function checkU35(q, ch) {
    const num = x => Number(x), t = q.text, ans = q.correctAnswer;
    const ci = ch.findIndex(c => c.isCorrect);
    if (ch.length !== 5 || ci < 0 || Math.abs(ch[ci].value - ans) > 1e-12 || !ch.every((c, i) => i === 0 || c.value > ch[i - 1].value + 1e-12)) return false;
    u35Pos[ci + 1] = (u35Pos[ci + 1] || 0) + 1;
    if (q.title !== '期待値') {
        if (!ch.every(c => c.value > 0 && c.value < 1)) return false;
        for (const c of ch) { const m = c.htmlText.match(/\{\{(\d+)\/(\d+)\}\}/); if (!m) return false; const g = (a, b) => (b ? g(b, a % b) : a); if (g(+m[1], +m[2]) !== 1 || Math.abs(+m[1] / +m[2] - c.value) > 1e-12) return false; }
    }
    const exp = (c, tot) => Math.abs(c / tot - ans) < 1e-12;
    if (q.title === '反復試行') {
        const m = t.match(/(\d+) 回に (\d+) 回の割合.*A が (\d+) 回.* (\d+) 回(?:ゴールを決める|シュートを決める|的に当てる)確率/), M = num(m[1]), K = num(m[2]), n = num(m[3]), r = num(m[4]);
        let c = 0;     // 1回ごとの結果を M 通り（成功 K 通り・失敗 M−K 通り）に分けて、n 回ぶんをすべて数える
        const total = Math.pow(M, n); for (let x = 0; x < total; x++) { let y = x, ok = 0; for (let i = 0; i < n; i++) { if (y % M < K) ok++; y = Math.floor(y / M); } if (ok === r) c++; }
        return exp(c, total);
    }
    if (q.title === '乗法定理') {
        const m = t.match(/白玉 (\d+) 個と赤玉 (\d+) 個.*もう (\d+) 個加えて/), a = num(m[1]), b = num(m[2]), kk = num(m[3]);
        const both = /白玉と赤玉が 1 回ずつ/.test(t);
        // 通分して確率を厳密に比較：Σ(w1·w2)/((a+b)(a+b+kk))
        let sum = 0; for (const f of ['W', 'R']) for (const g of ['W', 'R']) { const W = a + (f === 'W' ? kk : 0), R = b + (f === 'R' ? kk : 0); if (both ? f !== g : (f === 'W' && g === 'R')) sum += (f === 'W' ? a : b) * (g === 'W' ? W : R); }
        return exp(sum, (a + b) * (a + b + kk));
    }
    if (q.title === '原因の確率') {
        const m = t.match(/^ある学校で通学方法の調査を行ったところ、(\S+?)を利用している生徒は全体の (\d+)%、(\S+?)を利用している生徒は全体の (\d+)%、(どちらも利用している|どちらも利用していない)生徒は全体の (\d+)%であることが分かった。(\S+?)を利用している生徒の中から 1 人選んだとき、その生徒が(\S+?)も利用している確率/);
        const [X, a, Y, b, kind, v, A, B] = [m[1], num(m[2]), m[3], num(m[4]), m[5], num(m[6]), m[7], m[8]];
        if (!((A === X && B === Y) || (A === Y && B === X))) return false;
        let both; // 100 人の集合で人数を数える（どちらも利用／どちらも利用していない から重なりを求める）
        if (kind === 'どちらも利用している') both = v; else both = a + b - (100 - v);
        let inA = 0, inBoth = 0; for (let i = 0; i < 100; i++) { const hasX = i < a, hasY = i >= a - both && i < a - both + b; if ((A === X ? hasX : hasY)) { inA++; if (hasX && hasY) inBoth++; } }
        if (inA !== (A === X ? a : b)) return false;
        return exp(inBoth, inA);
    }
    if (q.title === '期待値') {
        const N = num(t.match(/^全部で (\d+) 本のくじ/)[1]); let sum = 0, cnt = 0;
        for (const m of t.matchAll(/(\d) 等 (\d+)円が (\d+) 本/g)) { sum += num(m[2]) * num(m[3]); cnt += num(m[3]); }
        if (cnt >= N || cnt === 0) return false;
        return Math.abs(sum / N - ans) < 1e-9 && ch.every((c, i) => c.value === ans + (i - ci) * 50) && ch.every(c => c.value > 0);
    }
    return false;
}

console.log(`単元数: ${R.UnitRegistry.list().length} / 各単元 ${N} 回生成\n`);
for (const u of R.UnitRegistry.list()) {
    if (process.env.ONLY && !process.env.ONLY.split(',').includes(u.id)) continue;
    const issues = {};
    const note = (k, ex) => { issues[k] = issues[k] || { n: 0, ex }; issues[k].n++; };
    const seen = new Set();
    for (let i = 0; i < N; i++) {
        let q;
        try { q = R.generateQuestion(u.id); } catch (e) { note('例外:' + e.message, ''); continue; }
        if (typeof q.text !== 'string' || !q.text || typeof q.prompt !== 'string') note('text/prompt欠落', q.title);
        if (!Array.isArray(q.steps) || q.steps.length === 0) note('steps欠落', q.title);
        if (!Number.isFinite(q.correctAnswer)) note('答えが数値でない', `${q.title}: ${q.correctAnswer}`);
        else {
            if (!q.decimals && !q.mixed && !q.fraction && !Number.isInteger(q.correctAnswer * (q.allowHalf ? 2 : 1))) note('答えが整数でない（0.5刻みの問題は allowHalf を指定）', `${q.title}: ${q.text} → ${q.correctAnswer}`);
            if (q.correctAnswer < 0 || (q.correctAnswer === 0 && !q.allowZero)) note('答えが0以下', `${q.title}: ${q.text} → ${q.correctAnswer}`);
        }
        if (/NaN|undefined|Infinity/.test(JSON.stringify(q))) note('NaN/undefined混入', `${q.title}: ${q.text}`);
        const ch = R.generateChoices(q);
        if (ch.length !== 5 || ch.filter(c => c.isCorrect).length !== 1) note('選択肢が5個/正解1つでない', q.title);
        seen.add(q.text + q.prompt);
        if (u.id === 'u10' && !checkU10(q, ch)) note('u10: 別解法と不一致', q.title + ' ' + q.text.replace(/\n/g, ' / '));
        if (u.id === 'u28' && process.env.MUT28) {     // 変異テスト: 検査が壊れた問題を見逃さないか
            const m = process.env.MUT28, ci = ch.findIndex(c => c.isCorrect);
            if (m === 'flag') { ch[ci].isCorrect = false; ch[(ci + 1) % 5].isCorrect = true; }
            else if (m === 'fig') { if (!q.figure) continue; const pl = q.figure.items.filter(x => x.k === 'poly' && x.tag !== 'frame' && x.tag !== 'hex' && x.tag !== 'rect' && x.tag !== 'ghi' && x.tag !== 'outline'); if (!pl.length) continue; const pp = pl[0].pts[0]; pp[0] += 1; pp[1] += 0.5; }
            else if (m === 'text') { q.text = q.text.replace(/\d+/, x => String(+x + 1)); }
            if (m === 'text' || m === 'fig') { try { if (!checkU28(q, ch)) note('u28検出', q.title); else note('u28見逃し:' + q.title, q.text.slice(0, 60)); } catch (e) { note('u28検出', q.title); } continue; }
        }
        if (u.id === 'u35' && process.env.MUT35) {     // 変異テスト
            const m = process.env.MUT35, ci = ch.findIndex(c => c.isCorrect);
            if (m === 'flag') { ch[ci].isCorrect = false; ch[(ci + 1) % 5].isCorrect = true; }
            else if (m === 'text') { q.text = q.text.replace(/(\d+)(%| 回に| 回| 個| 本|円)/, (a, x, y) => (+x + (y === '%' ? 5 : 1)) + y); }
            else continue;
            if (m !== 'flag') { let bad = false; try { bad = !checkU35(q, ch); } catch (e2) { bad = true; } note(bad ? 'u35検出' : 'u35見逃し:' + q.title, q.text.slice(0, 50)); continue; }
        }
        if (u.id === 'u35' && !checkU35(q, ch)) note('u35: 総当たりと不一致', q.title + ' ' + q.text.replace(/\n/g, ' / '));
        if (u.id === 'u34' && process.env.MUT34) {     // 変異テスト
            const m = process.env.MUT34, ci = ch.findIndex(c => c.isCorrect);
            if (m === 'flag') { ch[ci].isCorrect = false; ch[(ci + 1) % 5].isCorrect = true; }
            else if (m === 'text') { q.text = q.text.replace(/(\d+\.?\d*) (枚|回以内|本|回目|人|回続け|回投げ終え)/, (a, x, y) => (Number.isInteger(+x) ? +x + 1 : x) + ' ' + y); if (q.title === '樹形図形式') q.text = q.text.replace('そのまま流す確率は 0.', 'そのまま流す確率は 0.1').replace(/0\.1(\d)/, (a, d) => '0.' + ((+d % 9) + 1)); }
            else continue;
            if (m !== 'flag') { let bad = false; try { bad = !checkU34(q, ch); } catch (e2) { bad = true; } note(bad ? 'u34検出' : 'u34見逃し:' + q.title, q.text.slice(0, 50)); continue; }
        }
        if (u.id === 'u34' && !checkU34(q, ch)) note('u34: 全列挙と不一致', q.title + ' ' + q.text.replace(/\n/g, ' / '));
        if (u.id === 'u33' && process.env.MUT33) {     // 変異テスト
            const m = process.env.MUT33, ci = ch.findIndex(c => c.isCorrect);
            if (m === 'flag') { ch[ci].isCorrect = false; ch[(ci + 1) % 5].isCorrect = true; }
            else if (m === 'text') { q.text = q.text.replace(/(\d+) (個|枚|人|回)/, (a, x, y) => (+x + 1) + ' ' + y); if (q.title === '数え上げ') q.text = q.text.replace(/が (\d+) /, (a, x) => 'が ' + (+x + 1) + ' '); }
            else continue;
            if (m !== 'flag') { let bad = false; try { bad = !checkU33(q, ch); } catch (e2) { bad = true; } note(bad ? 'u33検出' : 'u33見逃し:' + q.title, q.text.slice(0, 50)); continue; }
        }
        if (u.id === 'u33' && !checkU33(q, ch)) note('u33: 総当たりと不一致', q.title + ' ' + q.text.replace(/\n/g, ' / '));
        if (u.id === 'u32' && process.env.MUT32) {     // 変異テスト
            const m = process.env.MUT32, ci = ch.findIndex(c => c.isCorrect);
            if (m === 'flag') { ch[ci].isCorrect = false; ch[(ci + 1) % 5].isCorrect = true; }
            else if (m === 'fig') { if (!q.figure) continue; const d = q.figure.items.find(x => x.k === 'dot'); d.p = [d.p[0], d.p[1] + 0.3]; }
            else if (m === 'text') { q.text = q.text.replace(/(\d+) (人|個|枚)/, (a, x, y) => (+x + 1) + ' ' + y); }
            if (m !== 'flag') { let bad = false; try { bad = !checkU32(q, ch); } catch (e2) { bad = true; } note(bad ? 'u32検出' : 'u32見逃し:' + q.title, q.text.slice(0, 50)); continue; }
        }
        if (u.id === 'u32' && !checkU32(q, ch)) note('u32: 別の数え方と不一致', q.title + ' ' + q.text.replace(/\n/g, ' / '));
        if (u.id === 'u31' && process.env.MUT31) {     // 変異テスト
            const m = process.env.MUT31, ci = ch.findIndex(c => c.isCorrect);
            if (m === 'flag') { ch[ci].isCorrect = false; ch[(ci + 1) % 5].isCorrect = true; }
            else if (m === 'fig') { const fg = q.stepFigure || q.figure; if (!fg) continue; const c = fg.items.find(x => x.k === 'circ') || fg.items.find(x => x.tag === 'box' || x.tag === 'cell'); if (!c) continue; if (c.k === 'circ') c.c[0] += 1; else fg.items.splice(fg.items.indexOf(c), 1); }
            else if (m === 'text') { q.text = q.text.replace(/\d+/, x => String(+x + 1)); }
            if (m !== 'flag') { let bad = false; try { bad = !checkU31(q, ch); } catch (e2) { bad = true; } note(bad ? 'u31検出' : 'u31見逃し:' + q.title, q.text.slice(0, 50)); continue; }
        }
        if (u.id === 'u31' && !checkU31(q, ch)) note('u31: 別の数え方と不一致', q.title + ' ' + q.text.replace(/\n/g, ' / '));
        if (u.id === 'u30' && process.env.MUT30) {     // 変異テスト
            const m = process.env.MUT30, ci = ch.findIndex(c => c.isCorrect);
            if (m === 'flag') { ch[ci].isCorrect = false; ch[(ci + 1) % 5].isCorrect = true; }
            else if (m === 'fig') { const pl = (q.figure.items || []).filter(x => x.tag && x.pts); const e = (q.figure.items || []).filter(x => x.k === 'ell' && x.tag); if (q.stepFigure && Math.random() < 0.5) { const c = q.stepFigure.items.find(x => x.tag === 'cut'); if (c) { c.pts[0] = [c.pts[0][0] + 0.7, c.pts[0][1] + 0.4]; } } if (pl.length) pl[0].pts[0] = [pl[0].pts[0][0] + 0.7, pl[0].pts[0][1] + 0.4]; else if (e.length) e[0].rx += 0.8; else continue; }
            else if (m === 'text') { q.text = q.text.replace(/(\d+)(?=(cm|m|°| つ))/, x => String(+x + 1)); }
            if (m !== 'flag') { let bad = false; try { bad = !checkU30(q, ch); } catch (e2) { bad = true; } note(bad ? 'u30検出' : 'u30見逃し:' + q.title, q.text.slice(0, 50)); continue; }
        }
        if (u.id === 'u30' && !checkU30(q, ch)) note('u30: 図の実測と不一致', q.title + ' ' + q.text.replace(/\n/g, ' / '));
        if (u.id === 'u29' && process.env.MUT29) {     // 変異テスト
            const m = process.env.MUT29, ci = ch.findIndex(c => c.isCorrect);
            if (m === 'flag') { ch[ci].isCorrect = false; ch[(ci + 1) % 5].isCorrect = true; }
            else if (m === 'fig') { const pl = (q.figure.items || []).filter(x => x.tag && x.pts); const e = (q.figure.items || []).filter(x => x.k === 'ell' && x.tag); if (pl.length) pl[0].pts[0] = [pl[0].pts[0][0] + 0.7, pl[0].pts[0][1] + 0.4]; else if (e.length) e[0].rx += 0.8; else continue; }
            else if (m === 'text') { q.text = q.text.replace(/(\d+)(?=(cm|m|°| つ))/, x => String(+x + 1)); }
            if (m !== 'flag') { let bad = false; try { bad = !checkU29(q, ch); } catch (e2) { bad = true; } note(bad ? 'u29検出' : 'u29見逃し:' + q.title, q.text.slice(0, 50)); continue; }
        }
        if (u.id === 'u29' && !checkU29(q, ch)) note('u29: 図の実測と不一致', q.title + ' ' + q.text.replace(/\n/g, ' / '));
        if (u.id === 'u28' && !checkU28(q, ch)) note('u28: 図の実測と不一致', q.title + ' ' + q.text.replace(/\n/g, ' / '));
        if (u.id === 'u27' && !checkU27(q, ch)) note('u27: 図の実測と不一致', q.title + ' ' + q.text.replace(/\n/g, ' / '));
        if (u.id === 'u26' && !checkU26(q, ch)) note('u26: 図の実測と不一致', q.title + ' ' + q.text.replace(/\n/g, ' / '));
        if (u.id === 'u25' && !checkU25(q, ch)) note('u25: 図の実測と不一致', q.title + ' ' + q.text.replace(/\n/g, ' / '));
        if (u.id === 'u24' && !checkU24(q, ch)) note('u24: 図の実測・列挙と不一致', q.title + ' ' + q.text.replace(/\n/g, ' / '));
        if (u.id === 'u23' && !checkU23(q, ch)) note('u23: 独立計算と不一致', q.title + ' ' + q.text.replace(/\n/g, ' / '));
        if (u.id === 'u22' && !checkU22(q, ch)) note('u22: 独立計算と不一致', q.title + ' ' + q.text.replace(/\n/g, ' / '));
        if (u.id === 'u21' && !checkU21(q, ch)) note('u21: 総当たりと不一致', q.title + ' ' + (q.prompt));
        if (u.id === 'u20' && !checkU20(q, ch)) note('u20: 総当たりと不一致', q.title + ' ' + q.text.replace(/\n/g, ' / '));
        if (u.id === 'u19' && !checkU19(q, ch)) note('u19: 総当たりと不一致', q.title + ' ' + q.text.replace(/\n/g, ' / '));
        if (u.id === 'u18' && !checkU18(q, ch)) note('u18: 総当たりと不一致', q.title + ' ' + q.text.replace(/\n/g, ' / '));
        if (u.id === 'u17' && !checkU17(q, ch)) note('u17: 独立計算と不一致', q.title + ' ' + q.text.replace(/\n/g, ' / '));
        if (u.id === 'u16' && !checkU16(q, ch)) note('u16: 独立計算と不一致', q.title + ' ' + q.text.replace(/\n/g, ' / '));
        if (u.id === 'u15' && !checkU15(q, ch)) note('u15: 独立計算と不一致', q.title + ' ' + q.text.replace(/\n/g, ' / '));
        if (u.id === 'u14' && !checkU14(q, ch)) note('u14: 独立計算と不一致', q.title + ' ' + q.text.replace(/\n/g, ' / '));
        if (u.id === 'u13' && !checkU13(q, ch)) note('u13: 独立計算と不一致', q.title + ' ' + q.text.replace(/\n/g, ' / '));
        if (u.id === 'u12' && !checkU12(q, ch)) note('u12: 独立計算と不一致', q.title + ' ' + q.text.replace(/\n/g, ' / '));
        if (u.id === 'u11' && !checkU11(q, ch)) note('u11: 独立計算・選択肢・見分け方の不一致', q.title + ' ' + q.text.replace(/\n/g, ' / '));
        if (u.id === 'u10' && !checkU10(q)) note('u10: 独立計算と不一致', q.title + ' ' + q.text.replace(/\n/g, ' / '));
        if (u.id === 'u9' && !checkU9(q)) note('u9: 独立計算と不一致', q.title + ' ' + q.text.replace(/\n/g, ' / '));
        if (u.id === 'u8' && !checkU8(q, ch)) note('u8: 別解法と不一致', q.title + ' ' + q.text.replace(/\n/g, ' / '));
        if (u.id === 'u8' && !checkU8(q, ch)) note('u8: 独立計算と不一致', q.title + ' ' + q.text.replace(/\n/g, ' / '));
        if (u.id === 'u7' && !checkU7(q)) note('u7: 総当たりと不一致', q.title + ' ' + q.text.replace(/\n/g, ' / '));
        if (u.id === 'u7' && !checkU7(q)) note('u7: 総当たりと不一致', q.title + ' ' + q.text.replace(/\n/g, ' / '));
        if (u.id === 'u6' && !checkU6(q, ch)) note('u6: 総当たりと不一致', q.title + ' ' + q.text.replace(/\n/g, ' / '));
        if (u.id === 'u5' && !checkU5(q)) note('u5: 総当たりと不一致', q.title + ' ' + q.text);
        for (const mm of (q.text + q.prompt).matchAll(/\{\{(\d+)\/(\d+)\}\}/g)) { const g = (a, b) => b ? g(b, a % b) : a; if (g(+mm[1], +mm[2]) !== 1) note('問題文の分数が既約でない', mm[0]); }
        if (u.id === 'u4' && !checkU4(q, ch)) note('u4: 総当たりと不一致', q.title + ' ' + q.text);
        if (u.id === 'u3' && !checkU3(q)) note('u3: 総当たりと不一致', q.title + ' ' + q.text);
        if (u.id === 'u2' && !checkU2(q)) note('u2: 総当たりと不一致', q.text);
        if (u.id === 'u1' && !checkU1(q)) note('u1: 独立計算と不一致', q.text);
    }
    const keys = Object.keys(issues);
    totalBad += keys.length;
    console.log(`${keys.length ? 'NG' : 'OK'}  ${u.id.padEnd(3)} ${u.name}  (異なる問題文 ${seen.size}${seen.size < 100 ? ' ⚠少ない' : ''})`);
    keys.forEach(k => console.log(`      - ${k}  ×${issues[k].n}   例: ${String(issues[k].ex).slice(0, 90)}`));
}
if (Object.keys(u35Pos).length) console.log('u35 正解位置(①〜⑤):', JSON.stringify(u35Pos));
if (Object.keys(u34Pos).length) console.log('u34 正解位置(①〜⑤):', JSON.stringify(u34Pos));
if (Object.keys(u33Pos).length) console.log('u33 正解位置(①〜⑤):', JSON.stringify(u33Pos));
if (Object.keys(u32Pos).length) console.log('u32 正解位置(①〜⑤):', JSON.stringify(u32Pos));
if (Object.keys(u31Pos).length) console.log('u31 正解位置(①〜⑤):', JSON.stringify(u31Pos));
if (typeof u30Pos !== 'undefined' && Object.keys(u30Pos).length) { console.log('u30 正解位置:', JSON.stringify(u30Pos)); console.log('u30 切断面の形の出題数:', JSON.stringify(u30Shape)); }
if (typeof u29Pos !== 'undefined' && Object.keys(u29Pos).length) console.log('u29 正解位置(①〜⑤):', JSON.stringify(u29Pos));
if (u28Pos && Object.keys(u28Pos).length) console.log('u28 正解位置(①〜⑤):', JSON.stringify(u28Pos));
console.log(`\n問題のある単元(種類のべ): ${totalBad}`);
process.exit(totalBad ? 1 : 0);
