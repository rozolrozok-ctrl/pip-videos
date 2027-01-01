# opens two gaps in the narration: a beat of shock, and the radio answering from the backpack
import json,subprocess,numpy as np,wave
SR=48000;R=1.3;W=json.load(open('audio/words.json'));A=json.load(open('audio/align.json'))
v=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','audio/voice0.wav','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32)
def quiet(a,b):
    i0,i1=int(a*SR),int(b*SR);k=int(.03*SR);e=[np.sqrt(np.mean(v[i:i+k]**2)) for i in range(i0,i1-k,240)];return (i0+240*int(np.argmin(e))+k//2)/SR,min(e)
G=[(185,.45),(201,1.75)];cuts=[]
for i,g in G:
    c,e=quiet(W[i]['e']-.05,W[i+1]['s']);cuts.append((c,g));print(W[i]['w'],W[i]['e'],'->',W[i+1]['s'],'cut',round(c,3),'rms',round(float(e),5))
sh=lambda t:t+sum(g for c,g in cuts if t>=c)
out=[];p=0
for c,g in cuts:
    i=int(c*SR);x=v[p:i].copy();f=240;x[-f:]*=np.linspace(1,0,f);out+= [x,np.zeros(int(g*SR),np.float32)];p=i
x=v[p:].copy();x[:240]*=np.linspace(0,1,240);out.append(x);o=np.concatenate(out)
w=wave.open('audio/voice.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(o,-1,1)*32767).astype('<i2').tobytes());w.close()
W2=[dict(w=q['w'],s=round(sh(q['s']),3),e=round(sh(q['s'])+q['e']-q['s'],3)) for q in W];json.dump(W2,open('audio/w.json','w'))
json.dump([[c,round(sh(s/R),3),round(sh(s/R)+(e-s)/R,3)] for c,s,e in zip(A['characters'],A['character_start_times_seconds'],A['character_end_times_seconds'])],open('audio/lip.json','w'))
# the phrase replayed through her walkie-talkie
a,b=W[199]['s']-.03,W[201]['e']+.06;y=v[int(a*SR):int(b*SR)].astype(float);json.dump(dict(reply=round(cuts[1][0]+G[0][1]+.34,3),len=round(b-a,3),end=round(len(o)/SR,3)),open('audio/meta.json','w'));print(open('audio/meta.json').read())
print(W2[199],W2[201],W2[202],W2[-1])
