// usage: node card_reel.js subs.json imgDir outDir fontDir name  (a1..aN.wav in cwd, imgDir/s1..sN.png)
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');const {execFileSync}=require('child_process');
const [, , subsP, IMG0, OUT0, FONT0, NAME]=process.argv;const IMG=path.resolve(IMG0),OUT=path.resolve(OUT0),FONT=path.resolve(FONT0);fs.mkdirSync(OUT,{recursive:true});
const subs=JSON.parse(fs.readFileSync(subsP,'utf8'));const S=`${FONT}/package/dist/public/static`;
const dur=f=>parseFloat(execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',f]).toString());
const CX=80,CY=385,CW=920,CH=1150;
const css=`@font-face{font-family:P;src:url('file://${S}/Pretendard-Bold.otf');font-weight:700}@font-face{font-family:P;src:url('file://${S}/Pretendard-SemiBold.otf');font-weight:600}
*{margin:0;padding:0;box-sizing:border-box}html,body{width:1080px;height:1920px;background:transparent;font-family:P;word-break:keep-all;overflow:hidden}
.pill{position:absolute;left:0;right:0;top:${CY+26}px;text-align:center}.pill span{background:rgba(255,255,255,.82);color:#4A3B2C;font-size:30px;font-weight:700;padding:8px 22px;border-radius:30px}
.tag{position:absolute;left:${CX+24}px;top:${CY+30}px;color:#fff;font-size:24px;font-weight:600;opacity:.85;text-shadow:0 1px 6px rgba(0,0,0,.5)}
.box{position:absolute;left:${CX+40}px;right:${1080-CX-CW+40}px;bottom:${1920-CY-CH+70}px;background:rgba(255,250,243,.9);border-radius:28px;padding:30px 30px;text-align:center;color:#2E261F;font-size:44px;font-weight:700;line-height:1.42}
.id{position:absolute;left:0;right:0;top:${CY+CH-52}px;text-align:center;color:#fff;font-size:24px;font-weight:600;opacity:.9;text-shadow:0 1px 6px rgba(0,0,0,.6)}`;
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1080,height:1920}});
 const mask=path.join(OUT,'mask.png');await pg.setContent(`<html><body style="margin:0;width:${CW}px;height:${CH}px;background:transparent"><div style="width:${CW}px;height:${CH}px;border-radius:36px;background:#fff"></div></body></html>`);await pg.setViewportSize({width:CW,height:CH});await pg.screenshot({path:mask,omitBackground:true});await pg.setViewportSize({width:1080,height:1920});
 const parts=[];
 for(let i=0;i<subs.length;i++){const n=i+1,a=path.resolve(`a${n}.wav`),d=dur(a),img=path.join(IMG,`s${n}.png`);
  const html=`<html><head><style>${css}</style></head><body><div class="pill"><span>관계의 온도 36.5°</span></div>${i==0?'<div class="tag"></div>':''}<div class="box">${subs[i].replace(/\n/g,'<br>')}</div><div class="id">@quiet.relation</div></body></html>`;
  const f=path.join(OUT,`ov${n}.html`);fs.writeFileSync(f,html);await pg.goto('file://'+f);await pg.evaluate(()=>document.fonts.ready);await pg.screenshot({path:path.join(OUT,`ov${n}.png`),omitBackground:true});
  const fr=Math.ceil(d*30),z=i%2?`1.08-0.08*on/${fr}`:`1+0.08*on/${fr}`,o=path.join(OUT,`s${n}.mp4`);
  execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-loop','1','-t',String(d),'-i',img,'-loop','1','-t',String(d),'-i',mask,'-loop','1','-t',String(d),'-i',path.join(OUT,`ov${n}.png`),
   '-filter_complex',`[0:v]split[a][b];[a]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=30:3,eq=brightness=-0.12:saturation=0.9,fps=30[bg];[b]scale=${CW*2}:${CH*2}:force_original_aspect_ratio=increase,crop=${CW*2}:${CH*2},zoompan=z='${z}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=${CW}x${CH}:fps=30,format=rgba[fg];[1:v]format=gray,scale=${CW}:${CH}[m];[fg][m]alphamerge[card];[bg][card]overlay=${CX}:${CY}[c];[c][2:v]overlay=0:0,format=yuv420p,fade=t=in:st=0:d=0.25[v]`,
   '-map','[v]','-t',String(d),'-c:v','libx264','-preset','veryfast','-crf','19',o]);parts.push(o);}
 await b.close();const lst=path.join(OUT,'list.txt');fs.writeFileSync(lst,parts.map(p=>`file '${p}'`).join('\n'));
 const vid=path.join(OUT,'video.mp4');execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','concat','-safe','0','-i',lst,'-c','copy',vid]);
 // 소리: 장면별 wav를 한 번에 이어 붙이고(이음새 페이드), 음량 여유(-4dB)와 리미터로 찢어짐 방지, 한 번만 인코딩
 const ins=[],fl=[];subs.forEach((_,i)=>{ins.push('-i',path.resolve(`a${i+1}.wav`));const d=dur(path.resolve(`a${i+1}.wav`));fl.push(`[${i}:a]aresample=48000,volume=-4dB,afade=t=in:d=0.02,afade=t=out:st=${(d-0.03).toFixed(3)}:d=0.03[x${i}]`);});
 const aud=path.join(OUT,'audio.wav');execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y',...ins,'-filter_complex',fl.join(';')+';'+subs.map((_,i)=>`[x${i}]`).join('')+`concat=n=${subs.length}:v=0:a=1,alimiter=limit=0.89[a]`,'-map','[a]','-c:a','pcm_s16le',aud]);
 const fin=path.join(OUT,`${NAME}.mp4`);execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',vid,'-i',aud,'-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','192k','-shortest',fin]);console.log('done',fin,dur(fin).toFixed(1)+'s');})();
