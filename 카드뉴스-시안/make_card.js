// 인스타 카드뉴스 블랙형 생성기 (1080x1350 PNG)
// 사용: node make_card.js spec.json 출력폴더 폰트폴더
// 폰트 준비: cd 폰트폴더 && npm pack pretendard@1.3.9 && tar xzf pretendard-1.3.9.tgz
// spec.json 예:
// {"account":"계정 이름","tag":"인간관계","itemTag":"멀리해야 할 사람",
//  "cover":["나이 들수록","조용히 멀리해야 할","사람 5가지"],"coverHighlight":1,
//  "coverSub":"3번은 대부분 모르고 지나칩니다 →",
//  "items":[["제목 1줄\n2줄","설명 1줄\n강조 2줄"], ...],
//  "end":["사람을 잃는 게 아니라","나를 지키는 겁니다."],
//  "cta":"흔들릴 때 다시 보려면 저장\n떠오르는 사람이 있다면 공유"}
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const [, , specPath, OUT0, FONT0] = process.argv;
const OUT = path.resolve(OUT0), FONT = path.resolve(FONT0);
const S = JSON.parse(fs.readFileSync(specPath, 'utf8'));
const st = path.join(FONT, 'package/dist/public/static');
const fontcss = [['Regular', 400], ['Medium', 500], ['SemiBold', 600], ['Bold', 700], ['ExtraBold', 800], ['Black', 900]]
  .map(([w, n]) => `@font-face{font-family:P;font-weight:${n};src:url(file://${st}/Pretendard-${w}.otf)}`).join('\n');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const br = s => esc(s).replace(/\n/g, '<br>');
const css = `*{word-break:keep-all}body{margin:0}
.c{width:1080px;height:1350px;box-sizing:border-box;background:#111;color:#fff;font-family:P;position:relative;padding:110px 100px}
.tag{display:inline-block;background:#ffd84d;color:#111;font-weight:800;font-size:36px;padding:12px 26px;border-radius:12px}
.cover h1{font-weight:900;font-size:106px;line-height:1.26;margin:90px 0 0;letter-spacing:-3px}
em{font-style:normal;color:#ffd84d}
.cover .sub{font-weight:600;font-size:44px;color:#bbb;margin-top:70px}
.num{width:130px;height:130px;border-radius:65px;background:#ffd84d;color:#111;font-weight:900;font-size:72px;display:flex;align-items:center;justify-content:center;margin-top:200px}
.ttl{font-weight:900;font-size:92px;line-height:1.28;margin-top:60px;letter-spacing:-2px}
.q{font-weight:500;font-size:52px;line-height:1.7;color:#cfcfcf;margin-top:90px}
.q b{color:#ffd84d;font-weight:700}
.end h2{font-weight:900;font-size:88px;line-height:1.35;margin-top:340px;letter-spacing:-2px}
.cta{font-weight:700;font-size:42px;color:#ffd84d;position:absolute;bottom:160px;left:100px;line-height:1.6}
.acc{font-weight:600;font-size:30px;color:#777;position:absolute;bottom:70px;left:100px}
.pg{font-size:30px;color:#777;position:absolute;bottom:70px;right:100px}`;
const N = S.items.length + 2;
const foot = i => `<div class="acc">${esc(S.account)}</div><div class="pg">${i}/${N}</div>`;
const quote = q => { const L = esc(q).split('\n'); const last = L.pop(); return (L.length ? L.join('<br>') + '<br>' : '') + `<b>${last}</b>`; };
const cards = [
  `<div class="c cover"><div class="tag">${esc(S.tag)}</div><h1>${S.cover.map((l, i) => i === S.coverHighlight ? `<em>${esc(l)}</em>` : esc(l)).join('<br>')}</h1><div class="sub">${esc(S.coverSub)}</div>${foot(1)}</div>`,
  ...S.items.map(([t, q], i) => `<div class="c"><div class="tag">${esc(S.itemTag)}</div><div class="num">${i + 1}</div><div class="ttl">${br(t)}</div><div class="q">${quote(q)}</div>${foot(i + 2)}</div>`),
  `<div class="c end"><div class="tag">마지막으로</div><h2>${esc(S.end[0])}<br><em>${esc(S.end[1])}</em></h2><div class="cta">${br(S.cta)}</div>${foot(N)}</div>`];
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
  const hp = path.join(OUT, '_tmp.html');
  for (let i = 0; i < cards.length; i++) {
    fs.writeFileSync(hp, `<html><head><meta charset="utf-8"><style>${fontcss}${css}</style></head><body>${cards[i]}</body></html>`);
    await p.goto('file://' + hp, { waitUntil: 'load' });
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
    const over = await p.evaluate(() => document.querySelector('.c').scrollHeight > 1350);
    if (over) console.log(`경고: ${i + 1}장 글자가 넘침`);
    await p.screenshot({ path: path.join(OUT, `card_${String(i + 1).padStart(2, '0')}.png`) });
  }
  fs.unlinkSync(hp);
  await b.close();
  console.log(`완료: ${cards.length}장`);
})();
