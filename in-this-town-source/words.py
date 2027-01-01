import json
a=json.load(open('audio/align.json'));R=1.3
ch=a['characters'];s=a['character_start_times_seconds'];e=a['character_end_times_seconds']
W=[];cur=None
for c,x,y in zip(ch,s,e):
    if c.isspace():
        if cur: W.append(cur);cur=None
        continue
    if cur is None: cur={'w':'','s':x/R,'e':y/R}
    cur['w']+=c;cur['e']=y/R
if cur: W.append(cur)
for i,w in enumerate(W): w['s']=round(w['s'],3);w['e']=round(w['e'],3)
json.dump(W,open('audio/words.json','w'))
print(' '.join(f"{i}:{w['w']}@{w['s']:.2f}" for i,w in enumerate(W)))
