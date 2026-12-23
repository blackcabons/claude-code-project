import json,sys,base64,urllib.request,wave
text,out,voice=sys.argv[1],sys.argv[2],(sys.argv[3] if len(sys.argv)>3 else 'Kore')
for m in ['gemini-3.8-flash-tts','gemini-2.5-flash-preview-tts']:
    pl={"contents":[{"parts":[{"text":text}]}],"generationConfig":{"responseModalities":["AUDIO"],"speechConfig":{"voiceConfig":{"prebuiltVoiceConfig":{"voiceName":voice}}}}}
    req=urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent",data=json.dumps(pl).encode(),headers={"Content-Type":"application/json","x-goog-api-key":"dummy"})
    try:
        d=json.load(urllib.request.urlopen(req,timeout=120))
        part=d['candidates'][0]['content']['parts'][0]['inlineData']
        pcm=base64.b64decode(part['data']);rate=24000
        if 'rate=' in part.get('mimeType',''):rate=int(part['mimeType'].split('rate=')[1].split(';')[0])
        w=wave.open(out,'wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(rate);w.writeframes(pcm);w.close()
        print('ok',m,part.get('mimeType'),len(pcm)/2/rate,'s');break
    except Exception as e:print('fail',m,str(e)[:300], getattr(e,'read',lambda:b'')()[:300])
