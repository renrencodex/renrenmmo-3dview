"""The guild marks are hand-drawn as relief paths. Numbers are paired digits x,y on a 0..8 grid.
Each path is placed on a raised metal or stitched panel; no text, decals or camera-facing planes."""
SEALS={
# Mountain, twin towers, three feathers, split anvil, curled ram.
'CW1':'16 33 44 52 76|36 45 56',
'CW2':'17 12 32 34 54 52 72 77|37 35 55 57',
'CW3':'16 43 71 56 27 16|25 55|34 64',
'CW4':'12 32 44 52 72 75 55 46 47 37 36 25 15 12|43 34',
'CW5':'26 14 23 34 25 14 22 42 62 74 65 54 63 74 66|35 47 55',
# Shield, swan, gate, open tracery, sun wing, opposing dragon heads.
'CK1':'12 72 75 47 15 12|15 62',
'CK2':'26 15 24 55 74 66 47 26|46 53 42 31 22',
'CK3':'16 12 72 76|34 37|54 57|14 74',
'CK4':'26 24 33 41 53 64 66|26 45 66|41 45',
'CK5':'15 34 42 54 75|15 26 36 47 56 66 75|32 41 52',
'CK6':'17 32 24 35 16|77 52 64 55 76|34 43 54 45 34',
# First star, firefly, broken crystal, moon phase, orb of the dragon.
'CM1':'14 33 41 53 74 55 47 35 14|22 66|62 26',
'CM3':'42 23 14 26 44 66 74 63 42|44 47',
'CM4':'27 12 42 33 61 74 46 47 27|33 55 46',
'CM5':'52 31 13 15 37 56 35 33 52|63 74 65',
'CM6':'14 22 42 62 74 66 46 26 14|44 41 22|44 47 66',
# Leaf, tracking hook, owl, eagle, fangs.
'CR1':'47 25 24 13 32 41 52 73 64 65 47|44 46',
'CR2':'16 24 45 55 74 76 46 37 16|23 32|42 51|62 73',
'CR4':'11 34 54 71 66 47 26 11|23 25 34|65 63 54',
'CR5':'12 43 72 55 47 35 12|16 35 55 76',
'CR6':'12 24 32 26 16 12|72 64 52 66 76 72|32 42 52',
# Rank badges of the four military arms.
'MW1':'13 32 44 35 15 13|44 53 73 75 56 44',
'MW2':'12 25 34 54 65 72|15 27 67 75|35 36|55 56',
'MW3':'16 33 31 53 64 76|35 46 64',
'MW4':'22 62 74 55 35 14 22|35 27|55 67|42 41',
'MW5':'17 32 41 52 77 55 47 35 17|24 34|64 54',
'MW6':'12 32 44 52 72 65 46 25 12|44 47|33 24|53 64',
'MW7':'11 34 14 26 44 66 74 54 71|41 47',
'MK1':'16 12 72 76|14 74|32 36|54 57',
'MK2':'12 43 72 75 47 15 12|14 45 74',
'MK3':'16 35 25 14 33 41 53 74 65 55 76|35 47 55',
'MK4':'16 35 25 43 32 41 52 43 65 55 76|35 47 55',
'MK5':'17 26 33 42 53 66 77|35 55|46 47',
'MK6':'17 23 42 41 63 74 55 44 56 47|26 44',
'MM1':'12 72 76 16 12 44 72|16 34|76 54',
'MM2':'23 42 63 74 65 46 25 14 23|32 54 57|26 53',
'MM3':'22 62 26 66 22|17 77|11 71',
'MM4':'26 12 34 52 63 71 66 45 36|33 45',
'MM5':'16 43 76|15 24 34 55 65 74|43 41',
'MM6':'12 34 41 63 72 65 26 12|36 47 56|34 54',
'MM7':'14 42 74 46 14|33 44 53|41 42|46 47',
'MR1':'12 32 41 52 72 65 25 12|44 47|16 36|56 76',
'MR2':'15 22 42 64 56 35 33 52|26 47 75 73 62',
'MR3':'12 33 42 53 72 65 47 25 12|34 25|54 65',
'MR4':'11 43 71 65 55 47 35 25 11|15 34|54 75',
'MR5':'22 62 75 47 15 22|27 63|53 61 72 63',
'MR6':'12 32 25 47 65 52 72 66 47 26 12|44 42',
'MR7':'11 34 54 71 65 47 25 11|33 41 53|35 55'}
def workshopMark(p,n,r,dark,edge,w=HED,mode='metal'):
    n=V(n).normalized()
    u=Y.cross(n).normalized()
    if u.length<.7:u=X.copy()
    v=n.cross(u).normalized()
    surface=(.163 if mode=='metal' else .113)*r
    face=patina(dark,.73 if max(tone(dark))>.31 else .92)
    bevel=6 if role=='W' else 8 if role=='K' else 12 if role=='M' else 5
    disk(p,n,r,patina(edge,.84),surface,bevel,w,aspect=1.091,angle=pi/2)
    disk(p+n*surface*.597,n,r*.876,face,surface*.88,bevel,w,aspect=1.074,angle=pi/2)
    for j,path in enumerate(SEALS[code].split('|')):
        def pt(mark):
            return p+n*(surface*1.46+.007*j)+(u*(int(mark[0])-4)+v*(4-int(mark[1])))*r*.178
        pts=[pt(pulse) for pulse in path.split()]
        closed=pts[0]==pts[-1]
        rope(pts,.054*r,patina(edge,1.142),w,4,look=n,closed=closed,glint=.081,metallic=mode=='metal')
    if MIL:
        for x in [-1,1]:
            pin(p+u*x*r*.86+n*surface*.59,n,.086*r,edge,w,n=6,depth=.99)
def heraldTone():
    c=metal
    if max(c)<.2:c=colorMix(c,sil,.33)
    return c
def signatureHead():
    # Every design has a different stamp; all the geometry specified here is local to the head.
    if code not in SEALS:return
    if item.get('_bespoke')!=code:raise RuntimeError('missing crown treatment '+code)
def flange(c,ribs):
    if code not in SEALS or code in ('MW4','MK5'):return
    item['_bespoke']=code
    edge=heraldTone()
    bodyTint=patina(c,.77)
    typeID=seq if not MIL else seq+7
    # A chased panel on each temple between the skull ribs. Two silhouettes of longitudinal
    # flutes, crenellations, scallops, open fleurons and wing folds echo the order's crest.
    a0={'CK1':1.33,'CK2':1.33,'CK3':1.204,'CK4':1.046,'CK5':1.527,'CK6':1.533,
        'CW1':1.229,'CW2':1.34,'CW3':1.322,'CW4':1.221,'CW5':1.728,
        'MW1':1.176,'MW2':1.171,'MW3':1.659,'MW5':1.322,'MW6':1.632,'MW7':1.376,
        'MK1':1.187,'MK2':1.684,'MK3':1.331,'MK4':1.267,'MK6':1.297,
        'MR3':1.433,'MR4':1.551,'MR5':1.262,'MR7':1.773,
        'MM4':1.246,'MM6':1.433,'MM7':1.676}[code]
    h=.478 if code not in ('CK3','MK4') else .535
    if code in ('CW2','MK1'):h=.56
    wing=code in ('CK2','CK5','MR4','MR5','CW3','MW3','MK3')
    shield=code in ('CK3','MK4','CK1','MW1','MK1','MK2','CW1','CW2')
    thorn=code in ('CK4','CK6','MK6','MR3','MW5','MW6','MW7','CW4','CW5','MW2','MR7')
    for s in [-1,1]:
        def cap(a,t,d=0):
            return capSurf(s*(a0+a),t,d+.07)
        n=radial(s*a0,.328)
        if wing or thorn:
            for j in range(3):
                start=cap(-.142+j*.074,h-.073,.244)
                end=cap(.427+j*.183,h+.292-j*.119,.239)
                mid=cap(.148+j*.152,h+.176-.094*j,.657)
                leaf(start,mid,end,(.566 if wing else .708)-.057*j,
                     patina(c,1.243-.113*j),HED,radial((a0+.3)*s,.381),edge,.295,8)
                if wing:
                    rope([start+n*.17,mid+n*.173,end+n*.021],.088,edge,HED,4)
                if thorn and j==1:
                    gemcut(mid+n*.196,n,.461,jewel,1.24,4,HED,edge,simple=True)
        elif shield:
            for j in range(2):
                baseH=h-.118+j*.245
                pts=[cap(a,baseH-.031*cos(13*a),.161) for a in span(15,-.36,.556)]
                ribbon(pts,lambda t:.09+.211*sin(t*pi),edge,HED,radial(s*a0,.337),.137)
            for k in (-1,1):
                q=cap(k*.263,h,.134)
                pin(q,radial(s*(a0+k*.263),.314),.368,edge,n=8)
        else:
            for d in (-1,1):
                def swirl(t):return cap(.056+.702*t,h+d*(.104*sin(2.117*pi*t)+.033),.205+.126*sin(pi*t))
                rope([swirl(t) for t in span(22)],lambda t:.064+.093*sin(t*pi),edge,HED,5)
            gemcut(cap(.748,h,.294),radial(s*(a0+.748),.29),.796,jewel,1.071,6,HED,edge)
        p=cap(-.023,h,.287 if wing or thorn else .218)
        workshopMark(p,n,1.694 if MIL or seq>=4 else 1.413,c,edge)
        # Small reversed bead on the rear rim, with the same gilding as the visor.
        a=(2.61-.08*(seq%4))*s
        def line(t):
            return capSurf(a+s*(t*.241+.061*sin(pi*t)),.284+t*.336,.239)
        path=[line(t) for t in span(13)]
        ribbon(path,lambda t:.047+.137*sin(pi*t)**.91,patina(edge,.83),HED,radial(a,.218),.149)
        pin(path[0],radial(a,.116),.254,edge,n=6)

def stitchHood(fn):
    if code not in SEALS:return
    edge=heraldTone()
    item['_bespoke']=code
    for s in [-1,1]:
        if code in ('CM1','CM3','CM4','CM5'):
            # Four styles of magical embroidery following the curving hood, each with
            # a unique temporal medallion and a second inner stitch line at the hem.
            a=.231 if code in ('CM3','CM5') else .279
            b=.495 if code!='CM5' else .438
            n=radial(s*(.796+a*2.367))
            for side in (-1,1):
                def path(t):
                    angle=.051*sin(pi*t*2.004) if code=='CM3' else .036*sin(pi*t*3) if code=='CM5' else .017*sin(pi*t*2.5)
                    sweep=b+.274*t+side*angle
                    return fn(s*(a+.339*t),sweep,.252+.049*side)
                pts=[path(t) for t in span(16)]
                rope(pts,.099,edge,HED,4,metallic=False)
                if side==1:
                    for k in range(3):
                        t=(.6+k)*.265
                        v=path(t)+radial(s*(1.609+.586*t),.22)*.077
                        gemcut(v,radial(s*(1.609+.586*t),.22),.427,jewel,1.234,4,HED,edge,simple=True)
            p=fn(s*a,b,.319)
            workshopMark(p,n,1.661,base,edge,HED,'cloth')
            if code=='CM4':
                for k in range(3):
                    apex=fn(s*(a+.048*k),b-.071,.258)
                    iceSpike(apex,V((s*.17,-1.,-.08)).normalized()*(3.019-k*.39),Z,.419,jewel,HED,4)
            if code=='CM1':
                for k in range(5):
                    t=.326+.068*k
                    pin(fn(s*(a+.144),t,.218),radial(s*1.81),.25,edge,n=5)
        else:
            a=.339 if code in ('CR5','CR6') else .209
            b=.433 if code=='CR1' else .501
            n=radial(s*(.778+a*2.365),.042)
            for j in range(2):
                def l(t):
                    return fn(s*(a+.418*t+.025*sin(6.3*t)),b-.159*t-.064*sin(t*pi)+j*.026,.213)
                line=[l(t) for t in span(17)]
                if j==0:rope(line,.177,patina(base,.48),HED,5,metallic=False)
                else:seam(l,.076,edge,HED,12)
            for j in range(3):
                start=fn(s*(a+.083*j),b+.016,.297)
                mid=fn(s*(a+.079*j+.079),b+.076+.009*j,.513)
                end=fn(s*(a+.068*j+.16),b+.084+.042*j,.224)
                leaf(start,mid,end,.379+j*.148,patina(base,1.198-.154*j),HED,n,edge,.274,7)
            p=fn(s*a,b,.419)
            workshopMark(p,n,1.712,base,edge,HED,'cloth')
        def edgePath(t):
            return fn(s*(.092+.314*t),.073+.081*sin(t*pi),.224)
        rope([edgePath(t) for t in span(20)],.131,patina(cloth,.66),HED,4,metallic=False)
        seam(lambda t:edgePath(t)+radial(s*(.711+.748*t))*.112,.068,edge,HED,13)
def sewnHat(fn,c,edge):
    if code not in SEALS:return
    item['_bespoke']=code
    a,b={'MM1':(1.46,.431),'MM2':(1.71,.192),'MM3':(1.622,.44),'MM5':(1.404,.324),
         'MR1':(1.273,.319),'MR2':(1.18,.457),'MR6':(1.107,.311),'CR2':(1.279,.284)}[code]
    for s in (-1,1):
        pos=fn(s*a,b,.228)
        n=radial(s*a,.167)
        for k in range(2):
            def path(t):
                return fn(s*(a+.969*t),b+(.131+.16*k)*t-.121*sin(t*pi),.207+.051*k)
            rope([path(t) for t in span(19)],.136 if k==0 else .081,edge if k else patina(c,.55),HED,4,metallic=False)
            if not k:seam(lambda t:path(t)+radial(s*(a+.97*t),.074)*.128,.078,edge,HED,12)
        if code in ('MR1','MM1','MR6','CR2'):
            v=fn(s*(a+.597),b+.354,.378)
            leaf(pos,fn(s*(a+.211),b+.319,.592),v,.789,
                 patina(c,1.308),HED,n,edge,.311,9)
        workshopMark(pos,n,1.763,c,edge,HED,'cloth')
def moonTile(pt,j,c,edge):
    if code not in ('MW4','MK5'):return
    item['_bespoke']=code
    for s in (-1,1):
        for k in (-1,1):
            a=s*(pi/4+.219*k)
            u=radial(a,.779)
            pts=[pt(a+.117*t,.131+.694*t,.139) for t in span(12)]
            ribbon(pts,lambda t:.193-.081*t,patina(edge,.921),HED,u,.16)
            pin(pts[0],u,.294,edge,n=6)
        if not j:
            a=s*1.196
            workshopMark(pt(a,.376,.427),radial(a,1.039),1.907,c,edge)
def celestialClasp(at):
    if code!='CM6':return
    item['_bespoke']=code
    for s in [-1,1]:
        a=s*1.867
        u=radial(a,.097)
        p=at(a,.5,.538)
        for k in range(3):
            q=at(a+s*.279,.5,.921)+Y*(2.61-1.619*k)
            end=at(a+s*(.61+.179*k),.5,.41)+Y*(2.19-1.336*k)
            leaf(p,q,end,.546,gold,HED,u,rubine,.333,8)
        workshopMark(p+u*.29,u,1.672,rubine,gold)
        gemcut(p-Y*1.906,u,.613,jewel,1.371,5,HED,gold)
def matchingTab(b):
    if code not in SEALS:return
    sides=[1] if not MIL else [-1,1]
    for s in sides:
        angle=s*(1.94 if heavy else 2.098)
        n=b.normal(angle)
        p=b.at(angle,0,.237)
        for j in [-1,1]:
            def at(t):return b.at(angle+j*.112,t,.392)
            ribbon([at(t) for t in span(10,-.811,.819)],.231,patina(metal,.716),b.w,n,.211)
        workshopMark(p+n*.129,n,1.769 if heavy else 1.431,base,heraldTone(),b.w)
