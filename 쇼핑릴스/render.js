// usage: node render.js plan.json outDir fontDir   (audio a1..aN.wav in cwd)
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');const {execFileSync}=require('child_process');
const [, , planP, OUT0, FONT0]=process.argv;const OUT=path.resolve(OUT0),FONT=path.resolve(FONT0);fs.mkdirSync(OUT,{recursive:true});
const plan=JSON.parse(fs.readFileSync(planP,'utf8'));const IMGL=plan.scenes.some(x=>x.img||x.imgs);const S=`${FONT}/package/dist/public/static`;
const dur=f=>parseFloat(execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',f]).toString());
const css=`@font-face{font-family:P;src:url('file://${S}/Pretendard-Black.otf');font-weight:900}@font-face{font-family:P;src:url('file://${S}/Pretendard-Bold.otf');font-weight:700}
*{margin:0;padding:0;box-sizing:border-box}html,body{width:1080px;height:1920px;background:transparent;font-family:P;word-break:keep-all;overflow:hidden}
.tag{position:absolute;left:48px;top:150px;background:rgba(0,0,0,.55);color:#fff;font-size:30px;font-weight:700;padding:8px 18px;border-radius:10px}
.title{position:absolute;left:0;right:0;top:230px;text-align:center;font-weight:900;font-size:${plan.titleSize||86}px;line-height:1.18;color:#fff;-webkit-text-stroke:14px #000;paint-order:stroke fill}
.title .y{color:#ffe14d}
.sub{position:absolute;left:60px;right:60px;top:${IMGL?1430:1150}px;text-align:center;font-weight:900;font-size:${plan.subSize||74}px;line-height:1.25;color:#fff;-webkit-text-stroke:12px #000;paint-order:stroke fill}
.sub .y{color:#ffe14d}
.prod{position:absolute;left:0;right:0;top:${IMGL?1720:1440}px;text-align:center}.prod span{background:#ffe14d;color:#111;font-weight:900;font-size:40px;padding:12px 26px;border-radius:14px}
.ph{position:absolute;left:0;top:0;width:1080px;height:1920px;background:linear-gradient(#3a3f47,#23262b);display:flex;align-items:center;justify-content:center}
.ph div{color:#cfd3da;font-weight:700;font-size:44px;text-align:center;line-height:1.5;border:4px dashed #8a909a;border-radius:24px;padding:40px 50px;max-width:860px;margin-top:-120px}`;
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1080,height:1920}});const parts=[];
for(let i=0;i<plan.scenes.length;i++){const s=plan.scenes[i],n=i+1,a=path.resolve(`a${n}.wav`),d=dur(a);
 const sub=s.sub.split('\n').map((l,k,arr)=>k==arr.length-1?`<span class="y">${l}</span>`:l).join('<br>');
 const last=i==plan.scenes.length-1;
 const body=`<div class="tag">${plan.tag}</div><div class="title">${plan.title[0]}<br><span class="y">${plan.title[1]}</span></div><div class="sub">${sub}</div>${(i>=3)?`<div class="prod"><span>${plan.product}</span></div>`:''}`;
 const f=path.join(OUT,`ov${n}.html`);fs.writeFileSync(f,`<html><head><style>${css}</style></head><body>${body}</body></html>`);
 await pg.goto('file://'+f);await pg.evaluate(()=>document.fonts.ready);await pg.screenshot({path:path.join(OUT,`ov${n}.png`),omitBackground:true});
 let bg;
 if(s.imgs){const cut=plan.cut||1.3,k=Math.max(1,Math.round(d/cut)),segs=[];
  for(let j=0;j<k;j++){const sd=(d/k).toFixed(3),im=path.resolve(s.imgs[j%s.imgs.length]),zin=j%2==0,o=path.join(OUT,`seg${n}_${j}.mp4`);
   const z=zin?`(1+0.10*t/${sd})`:`(1.10-0.10*t/${sd})`;
   execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-loop','1','-t',sd,'-i',im,'-filter_complex',
    `[0:v]fps=30,split[a][b];[a]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=40:2,eq=brightness=-0.18[bg];[b]scale=1040:950:force_original_aspect_ratio=decrease,scale=w='trunc(iw*${z}/2)*2':h=-2:eval=frame[fg];[bg][fg]overlay=x=(W-w)/2:y=450+(950-h)/2,setsar=1,format=yuv420p[v]`,
    '-map','[v]','-t',sd,'-c:v','libx264','-preset','veryfast','-crf','20',o]);segs.push(o);}
  const sl=path.join(OUT,`segs${n}.txt`);fs.writeFileSync(sl,segs.map(p=>`file '${p}'`).join('\n'));
  const bgv=path.join(OUT,`bg${n}.mp4`);execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','concat','-safe','0','-i',sl,'-c','copy',bgv]);
  s.clip=bgv;s.start=0;}
 let vf=`[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1,fps=30[bg];[bg][1:v]overlay=0:0,format=yuv420p[v]`;
 if(s.img){bg=['-loop','1','-t',String(d),'-i',path.resolve(s.img)];vf=`[0:v]fps=30,split[a][b];[a]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=40:2,eq=brightness=-0.18[bg];[b]scale=1040:950:force_original_aspect_ratio=decrease,scale=w='trunc(iw*(1+0.06*t/${d.toFixed(2)})/2)*2':h=-2:eval=frame[fg];[bg][fg]overlay=x=(W-w)/2:y=450+(950-h)/2,setsar=1[c];[c][1:v]overlay=0:0,format=yuv420p[v]`;}
 else if(s.clip){bg=['-ss',String(s.start||0),'-t',String(d),'-i',path.resolve(s.clip)];}
 else{const ph=path.join(OUT,`ph${n}.html`);fs.writeFileSync(ph,`<html><head><style>${css}</style></head><body><div class="ph"><div>📹 장면 ${n}<br>${s.desc}</div></div></body></html>`);
  await pg.goto('file://'+ph);await pg.evaluate(()=>document.fonts.ready);await pg.screenshot({path:path.join(OUT,`ph${n}.png`)});
  bg=['-loop','1','-t',String(d),'-i',path.join(OUT,`ph${n}.png`)];}
 const o=path.join(OUT,`s${n}.mp4`);
 execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y',...bg,'-loop','1','-t',String(d),'-i',path.join(OUT,`ov${n}.png`),'-i',a,
  '-filter_complex',vf,
  '-map','[v]','-map','2:a','-t',String(d),'-c:v','libx264','-preset','veryfast','-crf','20','-c:a','aac','-b:a','160k','-ar','44100',o]);parts.push(o);}
await b.close();const lst=path.join(OUT,'list.txt');fs.writeFileSync(lst,parts.map(p=>`file '${p}'`).join('\n'));
const fin=path.join(OUT,`${plan.name}.mp4`);execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','concat','-safe','0','-i',lst,'-c','copy',fin]);
console.log('done',fin,dur(fin).toFixed(1)+'s');})();
