# usage: python3 img.py out.png "prompt" [ref1.png ref2.png ...]
import json,sys,base64,urllib.request
out,prompt,refs=sys.argv[1],sys.argv[2],sys.argv[3:]
parts=[{"inlineData":{"mimeType":"image/png","data":base64.b64encode(open(r,'rb').read()).decode()}} for r in refs]+[{"text":prompt}]
for m in ['gemini-3.1-flash-image','gemini-3.1-flash-image-preview','gemini-2.5-flash-image']:
    pl={"contents":[{"parts":parts}],"generationConfig":{"responseModalities":["IMAGE"],"imageConfig":{"aspectRatio":"4:5"}}}
    req=urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent",data=json.dumps(pl).encode(),headers={"Content-Type":"application/json","x-goog-api-key":"dummy"})
    try:
        d=json.load(urllib.request.urlopen(req,timeout=180))
        for p in d['candidates'][0]['content']['parts']:
            if 'inlineData' in p:
                open(out,'wb').write(base64.b64decode(p['inlineData']['data']));print('ok',m,out);sys.exit(0)
        print('noimg',m,json.dumps(d)[:300])
    except Exception as e: print('fail',m,str(e)[:200],getattr(e,'read',lambda:b'')()[:300])
sys.exit(1)
