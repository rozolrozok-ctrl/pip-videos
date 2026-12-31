#!/usr/bin/env python3
"""Writes naleba/episode.json (the shot list). Edit this file, then run it again."""
import json, pathlib
here = pathlib.Path(__file__).resolve().parent; b = json.load(open(here.parent / 'permonik/episode.json'))
e = {k: b[k] for k in ('channel', 'video', 'voice', 'captions', 'mix')}
e.update(title='Nale Ba', output='naleba.mp4', style='drawn')
S = []
def sc(id, voice, set, cam=(), actors=(), opt=None, snd=(), light=None, lead=.1, tail=.28, **k):
    S.append(dict(id=id, voice=voice, set=set, options=opt or {}, camera=[dict(t=t, x=x, y=y, z=z) for t, x, y, z in cam], actors=list(actors), sound=list(snd), light=light, lead=lead, tail=tail, **k))
s = lambda t, at, g=1: dict(type=t, at=at if isinstance(at, list) else [at], gain=g)
bed = lambda t, g=1, **k: dict(type=t, gain=g, **k)
K = lambda t, **k: dict(t=t, **k)
you = lambda x, **k: dict(dict(who='you', x=x, y=1500), **k)
gran = lambda x, **k: dict(dict(who='gran', x=x, y=1490, s=1.12), **k)
cells = ['BANSHEE', 'GOLEM', 'ONI', 'NALE BA', 'GHOUL', 'BASILISK', 'WITCH']
wheel = dict(cells=cells, target=3, turns=15)
# light: amb = shadow colour, pts = [x, y, radius, colour, strength]
lamp = dict(amb='#6872af', pts=[[860, 490, 1150, '255,190,110', 1]])
def dim(a=.55, r=900, amb='#4d5792'): return dict(amb=amb, pts=[[860, 490, r, '255,180,100', a], [420, 880, 760, '255,205,165', .62, 0]])
night = dict(amb='#98acff', pts=[[1000, 960, 900, '255,170,80', .75, 1.5]])
storm = dict(amb='#98b2ef', pts=[])
moon = dict(amb='#c6d3ff', pts=[[540, 900, 800, '255,170,100', .35]])

sc('spin', "One of these monsters has escaped. Who is coming for you tonight?", 'hall', opt=dict(wheel, stop='end-0.62'), snd=[bed('drone'), dict(type='wheelbed', to='end-0.62', gain=1.9, fade=[.03, .02], **{'from': 0}), bed('wheel', 1.7), s('powerdown', 'end-0.6', .7), s('tick', 'end-0.19', .6)], lead=.2, tail=.7, red=['escaped', 'tonight'], brand=True, caption_end=-.5)
sc('name', "Naalay Baa.", 'hall', opt=dict(wheel, reveal=True), snd=[bed('drone'), s('slam', 0, 1.25), s('groan', '@Baa:end-0.1', 1.25)], lead=.35, tail=1.5, brand=True, title=dict(white='NALE', red=' BA', sub="DON'T OPEN THE DOOR"), monster=True)
sc('place', "India. A small village.", 'street', [(0, 620, 800, 1.3), ('end', 540, 900, 1.05)], light=moon, snd=[s('whoosh', 0, .25), bed('crickets')], lead=.4)
sc('doors', "Every door has the same two words.", 'door', [(0, 540, 1180, 1.12), ('end', 540, 1060, 1.35)], light=night, snd=[bed('crickets')], red=['two', 'words'])
sc('mean', "They mean... “come tomorrow.”", 'door', [(0, 540, 1000, 1.75), ('end', 540, 960, 2.05)], light=night, snd=[bed('crickets', .7), s('hit', '@come-0.05', .3)], red=['come', 'tomorrow'], tail=.4)
sc('gran', "Your grandmother tells you why.", 'room', [(0, 470, 960, 1.18), ('end', 480, 940, 1.3)], [gran(330, face=0, mouth='flat', look=[.8, .3], L=[10, 6], R=[30, 60], keys=[K('@tells', mouth='talk', R=[36, 88]), K('@why', mouth='sad')]), you(750, s=.95, flip=True, mouth='flat', look=[.8, -.5], brow=-6)], dict(), light=lamp)
sc('walks', "Every night, a woman walks from house to house.", 'street', [(0, 560, 900, 1.12), ('end', 560, 900, 1.42)], opt=dict(walk=dict(z0=7.4, z1=3.1, x0=-.5, x1=.25)), light=dict(amb='#b1c1ff', pts=[]), snd=[bed('drone', .8), bed('crickets', .5)], red=['woman'], tail=.45)
sc('knocks', "She knocks...", 'door', [(0, 660, 1040, 1.5), ('end', 640, 1030, 1.65)], opt=dict(hand=True, knocks=['@knocks', '@knocks+0.36', '@knocks+0.72']), light=night, snd=[bed('drone', .7), s('doorknock', ['@knocks', '@knocks+0.36', '@knocks+0.72'], 1.1)], shake=[dict(t='@knocks', amount=6), dict(t='@knocks+0.36', amount=6), dict(t='@knocks+0.72', amount=8)], red=['knocks'], tail=.75)
sc('voice', "with the voice of someone you love.", 'room', [(0, 420, 860, 1.9), ('end', 430, 830, 2.15)], [you(430, y=1560, s=1.15, mouth='o', eyes=1.1, look=[.9, -.1], brow=-10, tilt=-5)], light=dim(.8), snd=[bed('drone', .7)], red=['love'])
sc('die', "If you open... you die.", 'room', [(0, 400, 850, 1.75), ('end', 400, 820, 2.35)], [gran(400, y=1560, s=1.2, mouth='flat', look=[0, .1], brow=9, noblink=True, keys=[K('@you#2', eyes=1.12)])], light=dict(amb='#524572', pts=[[640, 1250, 900, '255,130,70', 1], [400, 800, 700, '255,170,130', .45]]), snd=[bed('drone'), s('hit', '@die-0.05', .55)], red=['die'], tail=.5)
sc('trick', "But if she reads the words... she goes away.", 'door', [(0, 600, 1060, 1.08), ('end', 580, 1010, 1.25)], opt=dict(nale=dict(x=770, y=1770, s=1.02, eyes=1, part=.45, tilt=-4, tiltTo=-20)), light=night, snd=[bed('drone', .8), bed('crickets', .4)], red=['reads'])
sc('until', "Until tomorrow.", 'door', [(0, 770, 690, 1.9), ('end', 770, 670, 2.5)], opt=dict(nale=dict(x=770, y=1770, s=1.02, eyes=1.15, part=.75, tilt=-14, tiltTo=8)), light=dict(amb='#98acff', pts=[[1000, 960, 900, '255,170,80', .7, 1.5]]), snd=[bed('drone'), s('swell', 0, .5)], red=['tomorrow'], tail=.55)
sc('rain', "But tonight, it rains.", 'street', [(0, 540, 930, 1.25), ('end', 540, 880, 1.08)], opt=dict(rain=True), light=storm, snd=[bed('rain'), s('thunder', '@rains-0.1', 1)], flash=['@rains'], red=['rains'], tail=.6)
sc('wash', "And the words wash away.", 'door', [(0, 540, 960, 1.5), ('end', 540, 1040, 1.75)], opt=dict(rain=True, wash='@words'), light=storm, snd=[bed('rain')], red=['wash', 'away'], tail=.7)
sc('three', "Three knocks.", 'room', [(0, 560, 980, 1.05), ('end', 540, 1000, 1.25)], [], dict(rain=True, knocks=['@knocks:end+0.1', '@knocks:end+0.5', '@knocks:end+0.9'], under=True), light=dim(.5), snd=[bed('rainin'), s('doorknock', ['@knocks:end+0.1', '@knocks:end+0.5', '@knocks:end+0.9'], 1.6)], shake=[dict(t='@knocks:end+%.1f' % x, amount=a) for x, a in ((.1, 9), (.5, 10), (.9, 14))], red=['*'], tail=1.45)
sc('me', "“It's me,” says your grandmother. “Let me in.”", 'room', [(0, 560, 950, 1.12), ('end', 560, 940, 1.3)], [you(330, back=True, L=[14, 8], R=[14, 8], tilt=6)], dict(rain=True, under=True), light=dim(.6), snd=[bed('rainin')], red=["me", 'in'], tail=.35)
sc('reach', "You reach for the lock.", 'bolt', [(0, 520, 1000, 1.05), ('end', 500, 980, 1.25)], opt=dict(reach='@reach', pull='@lock:end'), light=dict(amb='#8a8ac9', pts=[[800, 500, 1100, '255,175,95', .8]]), snd=[bed('rainin'), s('boltslide', '@lock:end+0.05', .9)], red=['lock'], tail=.6)
sc('rule', "Then you remember.", 'room', [(0, 430, 850, 1.9), ('end', 430, 820, 2.5)], [you(430, y=1560, s=1.15, mouth='flat', look=[.7, .3], keys=[K('@remember', dur=.12, mouth='gasp', eyes=1.25, look=[0, 0], brow=-14)], sweat=1, tremble=.6)], dict(rain=True), light=dim(.8), snd=[bed('rainin'), s('hit', '@remember', .45)], tail=.45)
sc('please', "“Please! She is right behind me!”", 'room', [(0, 540, 1000, 1.2), ('end', 540, 1010, 1.42)], [you(300, y=1590, s=1.1, back=True, tremble=1.2, L=[12, 30], R=[12, 30])], dict(rain=True, knocks=['@Please:end', '@Please:end+0.2', '@right-0.1', '@behind', '@me', '@me:end+0.12', '@me:end+0.3', '@me:end+0.48'], under=True), light=dim(.55), snd=[bed('rainin'), s('doorknock', ['@Please:end', '@Please:end+0.2', '@right-0.1', '@behind', '@me', '@me:end+0.12', '@me:end+0.3', '@me:end+0.48'], 1.3)], shake=[dict(t=x, amount=11) for x in ('@Please:end', '@right-0.1', '@behind', '@me', '@me:end+0.12', '@me:end+0.3', '@me:end+0.48')], red=['behind', 'me'], tail=.75)
sc('dont', "You don't open.", 'room', [(0, 400, 900, 1.45), ('end', 400, 880, 1.6)], [you(400, y=1540, s=1.1, mouth='sad', eyes=.01, brow=-16, L=[150, 196], R=[150, 196], tremble=1.2, tilt=0)], dict(rain=True), light=dim(.6), snd=[bed('rainin'), s('scream', '@open:end+0.05', .8)], red=["don't"], tail=.95)
sc('stop', "The knocking stops.", 'room', [(0, 540, 1130, 1.3), ('end', 540, 1180, 1.65)], [], dict(rain=True, under=True, underEnd='@stops'), light=dim(.4), snd=[bed('rainin', .6)], tail=.9)
sc('safe', "You did it. You're safe.", 'room', [(0, 420, 880, 1.6), ('end', 420, 860, 1.8)], [you(420, y=1545, s=1.12, mouth='flat', eyes=1.1, sweat=1, look=[.6, 0], keys=[K('@did', mouth='smile', eyes=1, look=[0, 0], brow=-6), K('@safe', mouth='happy', tilt=6)])], dict(rain=True), light=dict(amb='#8184c4', pts=[[860, 490, 1200, '255,195,120', 1]]), snd=[bed('rainin', .5)], tail=.35)
sc('see', "Then you see your grandmother's bed.", 'room', [(0, 260, 900, 1.25), ('end', 170, 960, 1.15)], [you(480, flip=True, mouth='happy', look=[.7, .2], keys=[K('@see', mouth='flat', look=[.9, .5]), K("@grandmother's", mouth='o', eyes=1.15, brow=-12)])], dict(rain=True), light=dict(amb='#616dac', pts=[[860, 490, 1000, '255,185,105', .8], [80, 1150, 620, '150,175,240', .5]]), snd=[bed('rainin', .4), bed('drone', .6)])
sc('empty', "It's empty.", 'room', [(0, 90, 1230, 1.55), ('end', 80, 1230, 2.0)], [], dict(rain=True), light=dict(amb='#5a67ac', pts=[[80, 1100, 900, '190,205,255', .75]]), snd=[s('hit', '@empty', .7), bed('drone')], red=['*'], tail=.9)
sc('again', "And then... one more knock.", 'room', [(0, 560, 960, 1.1), ('end', 560, 980, 1.35)], [you(300, y=1560, s=1.05, mouth='gasp', eyes=1.2, look=[.9, 0], brow=-14, tremble=1, R=[20, 30])], dict(rain=True, under='@one', knocks=['@knock:end+0.15']), light=dim(.4), snd=[bed('drone'), s('doorknock', '@knock:end+0.15', 2)], shake=[dict(t='@knock:end+0.15', amount=18)], tail=.8)
sc('would', "Would you open the door?", 'room', [(0, 540, 960, 1.25), ('@open', 540, 880, 1.6), ('@door:end', 540, 790, 2.2), ('end-0.5', 540, 760, 2.7), ('end-0.12', 540, 655, 6.2), ('end', 540, 650, 6.6)], [], dict(rain=True, lamp=[1300, 300], open='@Would', openTo=.86, nale=dict(eyes=1.2, mouth=0, part=.85, tilt=-10, L=[14, 4], R=[14, 4], grip=True, grin='@door:end')), light=dict(amb='#cfdbff', pts=[[540, 900, 700, '190,205,255', .5]]), snd=[bed('drone'), s('creak', '@Would-0.05', 1), s('groan', '@door:end-0.05', .9), s('slam', 'end-0.12', .55)], flash=['@door:end'], red=['open'], tail=1.5)
e['video'] = dict(e['video'], end_hold=.35); e['scenes'] = S
json.dump(e, open(here / 'episode.json', 'w'), ensure_ascii=False, indent=1); print(len(S), 'shots,', sum(len(x['voice']) for x in S), 'characters')
