// usage: node story_render.js story.json outDir fontDir   (a1..aN.wav in cwd)
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const { execFileSync } = require('child_process');
const [, , planP, OUT0, FONT0] = process.argv; const OUT = path.resolve(OUT0), FONT = path.resolve(FONT0); fs.mkdirSync(OUT, { recursive: true });
const plan = JSON.parse(fs.readFileSync(planP, 'utf8')); const S = `${FONT}/package/dist/public/static`;
const dur = f => parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString());

// 오리지널 캐릭터: 단발머리 '나' (라벤더 니트)
function girl(face, phone) {
  const eyes = {
    blank: '<circle cx="-34" cy="6" r="9" fill="#2B2440"/><circle cx="34" cy="6" r="9" fill="#2B2440"/>',
    sad: '<path d="M-46 2 q12 10 24 0" stroke="#2B2440" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M22 2 q12 10 24 0" stroke="#2B2440" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M-50 -18 l22 -8" stroke="#2B2440" stroke-width="6" stroke-linecap="round"/><path d="M50 -18 l-22 -8" stroke="#2B2440" stroke-width="6" stroke-linecap="round"/>',
    cry: '<path d="M-46 4 q12 10 24 0" stroke="#2B2440" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M22 4 q12 10 24 0" stroke="#2B2440" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M-38 16 q-6 22 0 30 q6 -8 0 -30" fill="#8EC5FF"/><path d="M-50 -18 l22 -8" stroke="#2B2440" stroke-width="6" stroke-linecap="round"/><path d="M50 -18 l-22 -8" stroke="#2B2440" stroke-width="6" stroke-linecap="round"/>',
    calm: '<path d="M-46 6 h24" stroke="#2B2440" stroke-width="7" stroke-linecap="round"/><path d="M22 6 h24" stroke="#2B2440" stroke-width="7" stroke-linecap="round"/>',
    surprised: '<circle cx="-34" cy="4" r="12" fill="#2B2440"/><circle cx="34" cy="4" r="12" fill="#2B2440"/><circle cx="-30" cy="0" r="4" fill="#fff"/><circle cx="38" cy="0" r="4" fill="#fff"/>',
    smile: '<path d="M-46 8 q12 -12 24 0" stroke="#2B2440" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M22 8 q12 -12 24 0" stroke="#2B2440" stroke-width="7" fill="none" stroke-linecap="round"/>',
  }[face];
  const mouth = {
    blank: '<path d="M-14 52 h28" stroke="#2B2440" stroke-width="6" stroke-linecap="round"/>',
    sad: '<path d="M-16 58 q16 -14 32 0" stroke="#2B2440" stroke-width="6" fill="none" stroke-linecap="round"/>',
    cry: '<path d="M-18 60 q18 -18 36 0" stroke="#2B2440" stroke-width="6" fill="none" stroke-linecap="round"/>',
    calm: '<path d="M-12 52 q12 6 24 0" stroke="#2B2440" stroke-width="6" fill="none" stroke-linecap="round"/>',
    surprised: '<ellipse cx="0" cy="56" rx="12" ry="15" fill="#2B2440"/>',
    smile: '<path d="M-22 46 q22 26 44 0" stroke="#2B2440" stroke-width="6" fill="#E8707A" stroke-linecap="round"/>',
  }[face];
  const blush = face === 'smile' || face === 'surprised' ? '<ellipse cx="-62" cy="34" rx="16" ry="9" fill="#F4A3A8" opacity=".8"/><ellipse cx="62" cy="34" rx="16" ry="9" fill="#F4A3A8" opacity=".8"/>' : '';
  const arms = phone
    ? '<path d="M-150 200 q40 110 130 80" stroke="#B9A7E8" stroke-width="56" fill="none" stroke-linecap="round"/><path d="M150 200 q-40 110 -130 80" stroke="#B9A7E8" stroke-width="56" fill="none" stroke-linecap="round"/><rect x="-56" y="190" width="112" height="170" rx="18" fill="#2B2440"/><rect x="-46" y="202" width="92" height="140" rx="10" fill="#9FD3FF"/><circle cx="-32" cy="290" r="22" fill="#F6D2B8"/><circle cx="32" cy="290" r="22" fill="#F6D2B8"/>'
    : '<path d="M-150 200 q-20 120 10 200" stroke="#B9A7E8" stroke-width="56" fill="none" stroke-linecap="round"/><path d="M150 200 q20 120 -10 200" stroke="#B9A7E8" stroke-width="56" fill="none" stroke-linecap="round"/>';
  return `<svg width="560" height="760" viewBox="-280 -300 560 760">
  <path d="M-190 460 q0 -330 190 -330 q190 0 190 330 z" fill="#B9A7E8"/>
  <path d="M-70 140 q70 50 140 0 l0 -30 h-140z" fill="#F6D2B8"/>
  <path d="M-150 30 q-20 -230 150 -230 q170 0 150 230 q-10 70 -40 90 l-10 -150 h-200 l-10 150 q-30 -20 -40 -90z" fill="#3B2C2A"/>
  <ellipse cx="0" cy="0" rx="120" ry="128" fill="#F6D2B8"/>
  <path d="M-125 -20 q10 -110 125 -112 q115 2 125 112 q-60 -60 -125 -70 q-65 10 -125 70z" fill="#3B2C2A"/>
  ${eyes}${mouth}${blush}${arms}</svg>`;
}

function bubbles(chat, time) {
  if (!chat) return '';
  const b = chat.map(c => {
    if (c.who === 'sys') return `<div class="sys">${c.t}</div>`;
    if (c.who === 'draft') return `<div class="b me draft">${c.t}<span class="x">전송 안 함</span></div>`;
    return `<div class="b ${c.who}">${c.who === 'you' ? '<span class="nm">민지</span>' : ''}${c.t}</div>`;
  }).join('');
  return `<div class="phone"><div class="top">${time || ''}</div>${b}</div>`;
}

const css = `@font-face{font-family:P;src:url('file://${S}/Pretendard-Black.otf');font-weight:900}@font-face{font-family:P;src:url('file://${S}/Pretendard-Bold.otf');font-weight:700}@font-face{font-family:P;src:url('file://${S}/Pretendard-Medium.otf');font-weight:500}
*{margin:0;padding:0;box-sizing:border-box}html,body{width:1080px;height:1920px;font-family:P;word-break:keep-all;overflow:hidden;background:#1E1B2E}
.bg{position:absolute;inset:0;background:radial-gradient(circle at 50% 62%,#3A3357 0,#1E1B2E 70%)}
.tag{position:absolute;left:56px;top:140px;color:#CFC6F2;font-size:32px;font-weight:700;letter-spacing:1px}
.ep{position:absolute;right:56px;top:140px;color:#8F86B5;font-size:30px;font-weight:700}
.title{position:absolute;left:56px;right:56px;top:200px;color:#fff;font-weight:900;font-size:64px;line-height:1.25}
.char{position:absolute;left:260px;top:1000px;transform:scale(.8);transform-origin:280px 0}
.phone{position:absolute;left:150px;right:150px;top:400px;background:#F4F1FB;border-radius:40px;padding:30px 34px 40px;display:flex;flex-direction:column;gap:22px;box-shadow:0 20px 60px rgba(0,0,0,.35)}
.top{text-align:center;color:#8F86B5;font-size:28px;font-weight:700}
.b{max-width:78%;padding:22px 28px;border-radius:30px;font-size:40px;font-weight:500;line-height:1.35;color:#2B2440}
.b.me{align-self:flex-end;background:#FFE9A8;border-bottom-right-radius:8px}
.b.you{align-self:flex-start;background:#fff;border-bottom-left-radius:8px}
.b .nm{display:block;font-size:28px;font-weight:700;color:#8F86B5;margin-bottom:6px}
.b.draft{background:#fff;border:4px dashed #E8707A;color:#6B6480;text-decoration:line-through}
.b.draft .x{display:block;text-decoration:none;font-size:28px;color:#E8707A;font-weight:700;margin-top:8px}
.sys{align-self:flex-end;color:#E8707A;font-size:30px;font-weight:700}
.think{position:absolute;left:120px;right:120px;top:520px;background:#F4F1FB;color:#2B2440;border-radius:60px;padding:50px 40px;text-align:center;font-size:56px;font-weight:900;line-height:1.3}
.think:after{content:"";position:absolute;left:50%;bottom:-60px;width:44px;height:44px;border-radius:50%;background:#F4F1FB;margin-left:-22px}
.sub{position:absolute;left:50px;right:50px;top:1640px;text-align:center;font-weight:900;font-size:68px;line-height:1.25;color:#fff;-webkit-text-stroke:12px #1E1B2E;paint-order:stroke fill}
.sub .y{color:#FFE9A8}
.foot{position:absolute;left:0;right:0;bottom:40px;text-align:center;color:#8F86B5;font-size:30px;font-weight:700}
.end{position:absolute;left:100px;right:100px;top:480px;text-align:center;color:#fff;font-size:60px;font-weight:900;line-height:1.4}
.end b{color:#FFE9A8}`;

(async () => {
  const br = await chromium.launch(); const pg = await br.newPage({ viewport: { width: 1080, height: 1920 } }); const parts = [];
  const N = plan.scenes.length;
  for (let i = 0; i < N; i++) {
    const s = plan.scenes[i], n = i + 1, a = path.resolve(`a${n}.wav`), d = dur(a);
    const sub = s.sub.split('\n').map((l, k, arr) => k == arr.length - 1 ? `<span class="y">${l}</span>` : l).join('<br>');
    const mid = s.end ? `<div class="end">서운함은<br><b>기대의 다른 얼굴</b><br><span style="font-size:44px;color:#CFC6F2">— 관계의 온도 36.5</span></div>`
      : s.chat ? bubbles(s.chat, s.time) : s.think ? `<div class="think">${s.think}</div>` : '';
    const html = `<html><head><style>${css}</style></head><body><div class="bg"></div>
      <div class="tag">각색된 이야기</div><div class="ep">${n}/${N}</div>
      <div class="title">생일날 단톡방이<br>조용했던 이유</div>
      ${mid}<div class="char">${girl(s.face, s.phone)}</div>
      <div class="sub">${sub}</div><div class="foot">@quiet.relation</div></body></html>`;
    const f = path.join(OUT, `sc${n}.html`); fs.writeFileSync(f, html);
    await pg.goto('file://' + f); await pg.evaluate(() => document.fonts.ready);
    const png = path.join(OUT, `sc${n}.png`); await pg.screenshot({ path: png });
    const o = path.join(OUT, `s${n}.mp4`), z = i % 2 ? `1.04-0.04*on/${Math.ceil(d * 30)}` : `1+0.04*on/${Math.ceil(d * 30)}`;
    execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-loop', '1', '-t', String(d), '-i', png, '-i', a,
      '-filter_complex', `[0:v]scale=2160:3840,zoompan=z='${z}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1080x1920:fps=30,format=yuv420p[v]`,
      '-map', '[v]', '-map', '1:a', '-t', String(d), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-c:a', 'aac', '-b:a', '160k', '-ar', '44100', o]); parts.push(o);
  }
  await br.close(); const lst = path.join(OUT, 'list.txt'); fs.writeFileSync(lst, parts.map(p => `file '${p}'`).join('\n'));
  const fin = path.join(OUT, `${plan.name}.mp4`); execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', fin]);
  console.log('done', fin, dur(fin).toFixed(1) + 's');
})();
