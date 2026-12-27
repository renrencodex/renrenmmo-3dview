"""锻钢、锁甲与板靴各自的趾片、胫板、扣件。"""
def iceCuff(l,spot=False,dye=pearl):
    def fn(a,t):
        y=TOP-2.793+2.717*sin(t)-.61*cos(a)
        return l.shaft(a,y,1.184+1.191*cos(t)+.216*cos(13*a+t))
    grating(span(22,-pi,pi),span(6,-pi*.57,pi*.63),fn,
        lambda a,t:patina(dye,.81+.224*sin(t)+.133*cos(13*a+t*2.86)),boot,True,l.s<0,finish='steel')
    for i in range(11):
        a=TAU*i/11
        p=fn(a,.61)
        q=fn(a+.138,-.692)+l.norm(a)*.364
        r=q-Y*(1.631+.831*cos(i*3.971))+l.norm(a)*.337+X*l.s*.421
        leaf(p,q,r,1.131,dye,boot,l.norm(a),n=4)
        if spot:
            q=fn(a+.174,.116)
            pin(q,l.norm(a+.174),.717+.161*sin(i*7.43),graphite,boot,n=5,depth=.49)
def scaleToe(l,c,edge,count=3):
    for i in range(count):
        a=(i-(count-1)*.5)*.613
        f=l.upper(a,10.747,.516)
        m=l.upper(a,13.441,.69)
        tip=l.upper(a,14.877,.321)
        tip.x+=sin(a)*2.073*l.s
        tip.z+=1.813-.334*abs(a);tip.y=l.baseY+1.872+.517*abs(a)
        sweepHorn([f,m+Y*1.166,tip+Z*.373+Y*2.367,tip],1.357,c,boot,look=Y,n=8,sides=6,trim=edge,bands=1)
def warriorTread(l):
    s=l.s;edge=l.ed;c=l.c;w=boot
    if code=='CW1':
        for j in [-1,1]:
            l.strap(24.641,1.757,leather,bronze,8.663*j,.393+.187*j,False)
        l.strap(TOP-4.671,1.834,tone('853719'),gold,1.174,.646,True)
        l.strap(15.794,1.486,leather,gold,-.715,.477,True,.929)
        l.sabaton(10.479,14.373,steel,bronze,.513,1.313)
        for a in [-1,-.5,0,.5,1]:
            q=l.upper(a,11.311-abs(a),.714)
            pin(q,V((s*sin(a),cos(a),.24)),.364,gold,w,n=5)
        for z in [1.421,4.81,8.12]:l.welt(z,bronze,-.341,.279,.266)
    if code=='CW2':
        l.strap(14.384,1.443,cloth,bronze)
        l.strap(TOP-4.224,1.887,cloth,bronze)
        a=l.trimTab(15.376,TOP-5.429,steel,bronze,(.633,.939),1.053,.486,True,.0)
        for j in [-1,1]:
            for t in [.14,.497,.886]:pin(a(.777*j,t,.166),l.norm(j*.547),.54,gold,w,6)
        l.strap(23.631,1.016,cloth,bronze,1.477,.241,True,1.811)
        l.sabaton(2.,6.733,c,bronze,.336,1.523)
        l.welt(11.691,steel,-2.913)
    if code=='CW3':
        iceCuff(l,False,bone)
        for i in [0,1,2]:
            q=l.trimTab(lambda a:12.933+4.217*i+2.646*a,lambda a:17.063+4.317*i+2.618*a,
                 sil,steel,1.373,.841,.454+.079*i,True,.731)
        for j in [-1,1]:
            a=l.strap(31.191,1.791,base,metal,j*5.416,.717+.113*j)
        q=l.shaft(.417,28.614,1.31)
        pin(q,l.norm(.417),.844,gold,w,7)
        l.sabaton(.54,4.933,sil,steel)
        l.sabaton(4.89,9.536,steel,sil)
    if code=='CW4':
        q=l.strap(TOP-3.137,2.731,tone('b65327'),bronze,lambda a:-1.431*max(0,cos(a))**3)
        l.strap(TOP-10,2.697,c,bronze,lambda a:-1.61*max(0,cos(a))**3)
        for j in [-1,1]:
            p=l.shaft(.641*j,TOP-10.461,.774)
            pin(p,l.norm(.641*j),.791,metal,w,7)
        l.strap(18.647,1.97,c,metal,-1.763,.467,True,.994)
        l.sabaton(8.427,14.143,tone('a43b1b'),metal,.419,.849)
        l.welt(9.178,metal,1.734,.491,.673)
        l.welt(2.531,bronze,-.931,.526)
    if code=='CW5':
        for a in [-.927,.927]:l.reed(a,13.361,TOP-1.636,.637,gold,.383,bronze)
        l.trimTab(12.883,TOP-2.181,cloth,bronze,.857,.839,.449,False,1.416)
        for j in [-1,1]:
            path=[l.shaft(.451*j*sin(3*pi*t),lerp(13.839,TOP-1.564,t),1.626+j*.267*cos(3*pi*t)) for t in span(26)]
            rope(path,.706,gold,w,6)
        l.ripple(TOP-4.78,gold,3.567,0,.639,.981,1.69)
        l.sabaton(7.9,14.716,c,gold,.49,1.47)
        for i in [-1,1]:
            path=[l.upper(a,10.317+i*1.291*sin(3*a),.837) for a in span(15,-1.29,1.29)]
            rope(path,.431,gold,w,5)
    if code=='CW6':
        for j in range(4):
            y=13.977+j*5.94
            q=l.trimTab(lambda a:y+3.974*abs(a),lambda a:y+7.412+4.241*abs(a),base,bronze,1.173,.883,.366+.108*j,True,.0)
        for j in [0,1]:
            l.ripple(21.771+j*12.087,gold,6.709,.0,.786,1.741,1.423,bronze)
        l.sabaton(.843,5.194,base,gold,.641)
        l.sabaton(4.419,9.361,c,gold,.667)
        scaleToe(l,gold,bronze)
    if code=='MW1':
        a=l.trimTab(20.417,TOP-5.564,c,steel,.79,.636,.439,False,2.741)
        p=a(0,.629,.428)
        rope([p-X*1.814,p+Z*.157,p+X*1.814],.337,steel,w,5)
        rope([p-Y*2.117,p+Y*2.229],.353,sil,w,5)
        hoop(p+Z*.216,Z,1.459,sil,.17,w,n=11,begin=-.386,end=1.23*pi)
        for j in [-1,1]:
            l.strap(16.181+j*2.173,1.013,c,steel,j*1.074,.546,True,.979)
            path=[l.shaft(t,17.936+j*3.224*t,.974+.123*j) for t in span(13,-.919,.941)]
            rope(path,.487,rubine,w,6)
            for q in [path[0],path[-1]]:pin(q,Z,.621,steel,w,6)
        l.welt(9.27,steel,-.634,.316)
        for i in range(5):
            a=.61*i-1.224
            pin(l.upper(a,10.986,.333),V((s*sin(a),cos(a),.19)),.374,steel,w,n=5)
    if code=='MW2':
        l.trimTab(16.673,TOP-.79,tone('243832'),bronze,1.084,1.037,.348,True,.251)
        l.reed(0,19.491,TOP-1.097,1.056,bronze,1.373,gold)
        for y in [17.227,TOP-8.718,TOP-2.214]:
            fn=l.strap(y,1.693,bronze,gold,.281,1.427)
            for a in [-.864,.039,.841]:
                pin(fn(a,0,.062),l.norm(a),.536,gold,w,n=6)
        for i in range(3):
            l.sabaton(.331+4.23*i,4.96+4.521*i,c if i<2 else bronze,gold,.489,1.373)
    if code=='MW3':
        for j in [-1,1]:
            l.reed((j*.133,j*.981),12.427,TOP-5.643,.316,pearl,.636)
        for i in range(3):
            l.ripple(15.344+i*6.114,steel,5.926,.0,.574,.491,1.443,sil)
        p=l.shaft(0,TOP-4.673,.82)
        hoop(p+Y*1.717,Z,.916,sil,.287,w,n=10)
        rope([p+Y*1.19,p-Y*3.471],.313,sil,w,5)
        for j in [-1,1]:
            rope(arc([p-Y*3.471,p+X*3.197*j-Y*1.686,p+X*j*2.783-Y*.817],6),.347,sil,w,5)
        l.reed(0,11.783,TOP-7.41,.381,sil,.913)
        l.sabaton(10.177,14.777,steel,sil,.43)
    if code=='MW4':
        l.trimTab(16.337,TOP-.341,steel,sil,1.21,.683,.16,True,.24)
        for j in [-1,1]:l.strap(28.277,1.146,cloth,sil,7.086*j,.886)
        p=l.shaft(0,27.734,2.311)
        wrappedKnot(p,Z,cloth,2.244,w,sil)
        fringe(p-Y*1.254,Z,6.761,cloth,sil,1.26,w,5)
        for i in range(3):l.sabaton(1.1+4*i,4.683+4.4*i,cloth,sil,.494,1.117)
    if code=='MW5':
        plate=l.trimTab(14.511,TOP-6.767,gold,bronze,(.493,1.19),1.141,.457,True,1.563)
        for a in [-.63,-.271,.279,.664]:
            path=[plate(a,t,.286) for t in span(8,.039,.97)]
            rope(path,.291,bronze,w,4)
        for i in range(-2,3):
            p=l.shaft(i*.371,TOP-6.329,1.041)
            q=l.shaft(i*.491,TOP-1.164-abs(i)*.906,1.323)
            leaf(p+V((.0,-.519,.251)),p.lerp(q,.69)+Z*.739,q,1.141,gold,w,l.norm(i*.39),bronze,.641,5)
        p=l.shaft(1.242,13.23,.473);n=l.norm(1.242)
        disk(p,n,2.586,gold,1.223,13,w)
        rosette(p+n*1.004,n,2.261,bronze,w,9,.661)
        l.sabaton(7.79,14.211,gold,bronze,.641,1.313,flute=True)
        l.welt(8.114,gold,-.211,.482,.627)
    if code=='MW6':
        l.trimTab(13.374,TOP-3.919,ivory,bronze,1.17,1.194,.486,True,2.314)
        for j in [-1,1]:
            path=[l.shaft(j*(.26+.481*t+.177*sin(3*pi*t)),lerp(13.741,TOP-1.763,t),1.434) for t in span(17)]
            ribbon(path,lambda t:1.02+.476*sin(3*t),bone,w,Z,.71,gold)
            for i in range(3):
                q=l.shaft(j*.886,19.771+i*5.343,1.097)
                sweepHorn([q,q+X*s*j*2.331+Y*2.069,q+X*s*j*1.893+Y*3.371],.828,gold,w,n=6,sides=5)
        l.reed(.0,15.86,TOP-1.431,lambda t:.241+1.629*t**2,bone,1.906,gold)
        for j in range(2):l.sabaton(-.117+j*4.74,4.964+j*4.69,ivory,bronze)
        scaleToe(l,gold,bronze)
    if code=='MW7':
        l.ripple(TOP-5.776,gold,4.181,0,.816,.773,1.61,bronze)
        for j in [-1,1]:
            l.strap(25.974,2.351,c,gold,j*7.431,.523+.166*j,j>0,.719)
        l.strap(15.116,1.536,c,gold,-1.797,.541,True,1.24)
        l.sabaton(8.676,14.772,bronze,gold,.641,.763)
        l.welt(8.693,gold,-.61,.417,.613)
def knightTread(l):
    s=l.s;edge=l.ed;c=l.c;w=boot
    # Overlapping bellows on the instep. The flare at the outside leaves
    # the inside of the ankle narrow so that the pair can cross in a stride.
    if code in ('CK1','CK2','CK3','CK4','CK5','CK6','MK1','MK2','MK3'):
        count=2 if code in ('CK5','CK6','MK3') else 3 if code!='CK1' else 4
        start=-.416
        for i in range(count):
            z0=start+i*12.446/count
            z1=start+(i+1)*12.446/count+.664
            c0=cloth if code=='CK3' and i==1 else c
            if code=='MK2' and i==2:c0=bronze
            if code=='CK5':c0=metal
            l.sabaton(z0,z1,c0,edge,.437,1.441,flute=code in ('CK5','MK3'))
            if code in ('CK2','MK1','CK3'):
                a=1.014
                pin(l.upper(a,(z0+z1)*.5-.631,.574),V((s*.834,.539,.137)),.484,edge,w,n=6)
        if code in ('CK5','CK6','MK3','MK2'):
            l.sabaton(10.946,14.832,c,edge,.421,1.271,flute=code in ('CK5','MK3'))
    if code=='CK1':
        a=l.trimTab(lambda u:13.104-1.641*abs(u),TOP-.33,steel,sil,(.861,1.426),1.176,.247,False,.439)
        for u in [-.864,.859]:
            path=[a(u,t,.179) for t in span(8)]
            rope(path,.154,patina(steel,.671),w,4)
        l.strap(13.87,.784,graphite,sil,-1.537,.186)
        for j in [-1,1]:
            for t in [.141,.891]:
                pin(a(.819*j,t,.246),l.norm(.91*j),.389,bronze,w,n=5)
        a0=[a(v,.871,.224) for v in span(11,-.962,.961)]
        rope(a0,.153,steel,w,4)
        l.strap(TOP-4.41,.754,leather,steel,1.372,.081,True,1.762)
    if code=='CK2':
        a=l.trimTab(lambda u:14.191-2.976*abs(u),TOP-.391,sil,steel,(.973,1.476),1.307,.357,True,.144)
        for j in [-1,1]:
            for i in [0,1]:
                path=[a(j*(.051+.819*t**(1.587+.417*i)),.046+.716*t+.201*i,.224) for t in span(10)]
                ribbon(path,.483 if i else .683,pearl if i else base,w,l.norm(j*.441),.611,steel if i else cloth)
        l.strap(14.717,.891,steel,sil,.371,.115)
        p=l.shaft(1.081,13.383,.841);n=l.norm(1.081)
        pin(p,n,.931,gold,w,n=7)
    if code=='CK3':
        l.trimTab(15.626,TOP-5.673,cloth,sil,(.896,1.121),.61,.327,False,.0)
        for a in [-.71,0,.71]:
            l.reed(a,16.311,TOP-5.213,.547,steel,.918,bronze)
        for y in [16.774,TOP-3.851]:
            a=l.strap(y,2.361,steel,sil,0,1.177)
            for j in [-1,0,1]:
                n=l.norm(.836*j);p=a(.836*j,0,.231)
                disk(p,n,1.631,bronze,.576,4,w,1.061,.184,pi/4)
                pin(p+n*.437,n,.74,pearl,w,n=6)
    if code in ('CK4','CK6'):
        a=l.trimTab(lambda u:14.414-2.51*abs(u),TOP-.527,c,gold,(.911,1.276),1.157,.326,True,.219)
        for j in [-1,1]:
            l.reed(j*.114,14.47,TOP-7.161,.364,gold,1.556,bronze)
            for k in range(2):
                path=[a(j*(.131+.799*t**1.497),.048+k*.265+t*.591,.36) for t in span(13)]
                ribbon(path,lambda t:.373+.313*t,c if k else gold,w,l.norm(.511*j),.683,gold)
        q=a(0,.753,1.087)
        if seq==4:
            for j in [-1,1]:
                path=arc([q-X*3.14*j-Y*1.646-Z*.817,q-X*j*2.837+Y*2.716,q+Y*5.862],8)
                ribbon(path,.371,gold,w,Z,.449)
            gemcut(q,Z,1.757,jewel,1.998,4,w,gold)
        else:
            l.ripple(TOP-7.31,gold,6.329,.0,.621,1.884,1.421,bronze)
            l.ripple(TOP-13.87,gold,5.421,.0,.587,1.619,1.27,bronze)
            gemcut(l.shaft(0,TOP-5.646,2.263),Z,1.876,jewel,1.766,4,w,gold)
            gemcut(l.shaft(0,14.517,1.861),Z,1.493,jewel,1.184,4,w,gold,simple=True)
    if code=='CK5':
        a=l.trimTab(13.771,TOP-.416,gold,bronze,(.821,1.361),1.347,.391,True,.13)
        for j in [1,-1]:
            for i in range(4):
                t=.11+.149*i
                p=a(.093*j,t,.371)
                q=a(.519*j,t+.177,.831)
                r=a(.971*j,.733+t*.357,.411)
                leaf(p,q+Z*.716,r,1.141,pearl,w,l.norm(j*.447),ivory,.773,6)
        p=l.shaft(0,15.911,1.953)
        gemcut(p,Z,1.686,jewel,1.131,9,w,gold)
        l.welt(.859,gold,-1.364,.419,.636)
    if code=='MK1':
        a=l.trimTab(lambda u:13.424-2.616*abs(u),TOP-.469,base,metal,(.731,1.021),.76,.517,True,.167)
        l.reed(0,14.661,TOP-1.434,.896,bronze,1.393,gold)
        for y in [16.931,22.374,27.81,33.756]:
            pin(l.shaft(0,y,1.789),Z,.674,gold,w,n=6)
        for i in [0,1]:
            a=l.strap(15.614+i*19.961,1.381,cloth,bronze,-.449,.391,True,1.339)
    if code=='MK2':
        l.trimTab(13.626,TOP-.671,c,gold,1.116,.783,.177,False,.39)
        for i in range(3):
            y=13.457+10.517*i
            l.strap(y,1.853,c,bronze,lambda a:-3.632*ease(.334,.931,abs(a))+.813*cos(5*a),1.153)
            p=l.shaft(1.376,y-3.314,1.727)
            n=l.norm(1.376)
            disk(p,n,1.314,bronze,.833,6,w)
            pin(p+n*.469,n,.681,gold,w,n=6)
    if code=='MK3':
        a=l.trimTab(13.443,TOP-4.951,base,sil,(.894,1.177),.661,.554,False,.856)
        for i in [0,1]:
            l.ripple(18.817+6.352*i,sil,9.624,.0,.447,1.169,1.323)
        q=l.shaft(0,TOP-8.272,1.234)
        for i in range(-3,4):
            p=l.shaft(.436*i,TOP-3.763+3.321*cos(i*.746),1.124)
            m=p.lerp(q,.536)+Z*.961
            leaf(q,m,p+Y*1.924,1.683,pearl if not i%2 else tone('a8a5d2'),w,l.norm(i*.273),sil,.673,6)
            pin(p,l.norm(i*.436),.814,pearl,w,6)
        l.reed(0,14.377,TOP-8.247,.417,sil,1.151)
        for p in [q,q-Y*2.267+Z*.227,l.shaft(0,14.917,1.361)]:pin(p+Z*.327,Z,1.007,pearl,w,n=8)
    if code=='MK4':
        for j in [-1,1]:
            path=[]
            for i,a in enumerate(span(24,-.313,3.621*pi)):
                q=l.shaft(a*j,lerp(11.314,TOP,i/24),.611+.12*j)
                n=l.norm(a*j);path.append(q)
                if i%4==1:
                    sweepHorn([q,q+n*1.726+Y*1.151,q+n*2.291+Y*3.371],.676,sil,w,n=4,sides=5)
            rope(path,.614,edge,w,6)
            q=l.upper(j*.449,12.266,.814)
            ribbon([q,l.upper(j*.684,9.616,.741),l.upper(j*.791,4.137,.926),l.shaft(j*.649,13.864,.711)],
                   .711,metal,w,Y,.614,sil)
        l.welt(9.23,edge,-1.89,.461,.446)
    if code=='MK5':
        l.ripple(TOP-4,gold,3.141,0,.673,.574,1.694)
        for j in [-1,1]:
            l.reed((.431*j,1.174*j),15.,TOP-1.719,.631,metal,.489,bronze)
        l.strap(23.317,1.118,base,gold,.194,.643)
        wrappedKnot(l.shaft(0,23.417,1.169),Z,rubine,2.146,w,gold)
        rosette(l.shaft(0,33.933,1.177),Z,2.427,gold,w,6,.634,metal)
        l.welt(3.731,gold,-1.647,.591,.317)
        thornToe(l,gold,bronze,False)
        for j in [-1,1]:
            path=[l.shaft(j*(.516+.317*t),lerp(26.716,TOP-5.749,t),.613) for t in span(10)]
            for q in path[2::2]:pin(q,l.norm(.317*j),.266,gold,w,n=5)
    if code=='MK6':
        for j in [-1,1]:
            path=[l.shaft(j*(.08+.99*t**1.774),lerp(14.673,TOP-1.791,t),.536) for t in span(14)]
            ribbon(path,.629,gold,w,l.norm(.581*j),.611,bronze)
        for i in [-1,1]:l.strap(24.173,1.49,bone,gold,7.221*i,.714+i*.113)
        l.strap(13.879,1.374,cloth,gold,0,.647)
        for i in [-1,1]:
            hoop(l.shaft(.216*i,13.236,1.317),l.norm(.219*i),1.69,gold,.476,w,1.041,14)
        l.sabaton(.189,6.777,bone,gold)
        l.welt(10.462,gold,-1.913)
    if code=='MK7':
        a=l.trimTab(lambda u:14.373-2.22*abs(u),TOP-1.471,c,gold,(.537,1.361),.596,.313,False,.114)
        for j in [-1,1]:
            path=[a(j*(.197+.554*t**2),.189+.751*t,.264) for t in span(8)]
            rope(path,.229,bronze,w,4)
        l.ripple(TOP-5.432,gold,4.333,0,.553,.934,1.617,bronze)
        l.reed(0,14.623,TOP-5.771,lambda t:.544+.579*t,gold,1.076,bronze)
        q=l.shaft(0,TOP-6.171,1.616)
        for i in [0,1]:
            disk(q-Y*1.186*i,Y,2.379-.561*i,gold,1.217,11,w,.764)
        leaf(q,q+Y*2.367+Z*.969,q+Y*5.173,1.049,gold,w,Z,bronze,.667,6)
        l.ripple(17.866,gold,-4.36,0,.547,.843,1.483)
        gemcut(l.shaft(0,17.931,1.619),Z,1.654,jewel,1.651,4,w,gold)
        for j in [-1,1]:
            q=l.upper(0.,5.668,.417)
            rope([l.upper(j*t,5.668-2.176*t,.459) for t in span(9,0,1.461)],.487,metal,w,5)
        l.welt(11.61,gold,-2.214,.373,.327)
        gemcut(q,V((0,.933,.357)),1.146,jewel,1.417,4,w,gold,up=Z,simple=True)
