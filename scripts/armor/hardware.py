def chestMark():
    if role=='W':warriorBreast()
    elif role=='K':knightBreast()
    elif role=='M':mageBreast()
    elif role=='R':rangerBreast()

def waist():
    use('belt')
    b=Belt()
    b.band()
    if role=='W':warriorBuckle(b)
    elif role=='K':knightBuckle(b)
    elif role=='M':mageBuckle(b)
    else:hunterBuckle(b)
    waistwork(b)
def warriorBuckle(b):
    c=b.ed;w=b.w;p=b.p
    if code=='CW1':
        p=b.plaque(tone('d68929'),bronze,4.674,3.967)
        for j in [-1,1]:
            for t in [-1,1]:pin(p+X*j*3.477+Y*t*2.936-Z*.223,Z,.553,bronze,w,7)
        pts=[p+V((x,y,.069)) for x,y in [(-3.167,-1.666),(-1.224,1.093),(-.22,.141),(.939,1.813),(3.119,-1.637)]]
        ribbon(pts,.273,tone('593327'),w,Z,.341)
        b.keeperPair(.519,b.c)
        for i in range(3):b.studLoop(-.693-.189*i)
        b.pouch(.931,3.976,leather,1.32,tilt=.136)
    if code=='CW2':
        p=b.plaque(tone('553029'),metal,5.71,4.214)
        keepMark(p+Z*.179,Z,3.539,metal,w,True)
        for s in [-1,1]:
            b.keeper(s*.627,.093,.659)
            for j in [-1,1]:pin(p+X*s*4.367+Y*j*2.927-Z*.309,Z,.412,metal,w,6)
            for i in range(3):b.studLoop(s*(.844+.183*i))
    if code=='CW3':
        b.keeperPair(.91)
        for s in [-1,1]:
            for j in [-1,1]:
                b.arc(s*.127,s*1.24,(.719*j,-.649*j),.488,tone('609982'),.356)
        p=b.cab(tone('313d4a'),c,4.996)
        for j in [-1,0,1]:
            path=[p+X*u*3.941+Y*(j*1.874+.749*sin(u*pi)) for u in span(11,-.883,.883)]
            ribbon(path,lambda t:.241+.486*sin(t*pi),sil,w,Z,.646)
    if code=='CW4':
        b.keeperPair(.529,bronze)
        b.arc(-pi,pi,0,.348,bronze,.397,36)
        for s in [-1,1]:
            for j in [-1,1]:b.link(s*.369,j*.497,.547,c)
            pts=[p+X*s*x+Y*y+Z*.309 for x,y in [(0,.634),(2.041,3.883),(6.626,3.883),(1.847,-3.914),(0,-3.914)]]
            bevelPoly(pts,Z,tone('b54c1d'),1.561,w,c,.17,.371)
        b.drop(.683,14.693,tone('b13019'),1.596,bronze,.116,swallow=True)
        b.drop(.843,10.531,tone('d94912'),1.223,bronze,.183)
    if code=='CW5':
        for s in [-1,1]:
            b.keeper(s*.69,.096,.611,leather)
            b.link(s*.511,0,.714,c,.633)
            q=p+X*2.173*s+Z*.623
            n=V((s*.267,.132*s,1))
            hoop(q,n,3.731,c,.921,w,n=22)
            for j in [-1,1]:
                b.arc(s*.774,s*2.277,lambda t:.398*j*sin(3*pi*t),.479,c,.384,16)
    if code=='CW6':
        p=b.plaque(tone('7d0821'),c,6.713,4.978,6)
        dragonRelief(p+Y*.717+Z*.064,Z,3.33,c,bronze,w,1,True)
        gemcut(p-Y*4.484,Z,1.837,jewel,1.443,4,w,gold)
        for s in [-1,1]:
            b.keeper(s*.919,.067,.37)
            for a in [.634,.786,1.381]:
                b.link(s*a,.366,.499)
            b.arc(.316*s,1.687*s,lambda t:-.74+.231*abs(cos(t*4*pi)),.317,c,.29,16)
    if code=='MW1':
        b.keeperPair(.647,steel)
        p+=Z*.436
        path=[p+V((x,y,-.027*x*x)) for x,y in [(3.913,1.931),(-1.371,3.716),(-3.53,3.366),(-4.513,1.947),(-4.53,-1.831),(-3.51,-3.351),(-2,-3.637),(4.016,-1.517),(4.476,.694)]]
        rope(path,.969,steel,w,8)
        pin(p+X*4.327+Y*.383,Z,.829,c,w)
        rope([p+V((x,-2.896+.296*x,0)) for x in [-.91,3.367]],1.072,sil,w,8)
        q=b.at(.953,-.976,2.636);n=b.normal(.953)
        e,f,g=frame(n)
        b.keeper(.946,.098,.889,steel)
        ribbon([b.at(.946,.84,.266),b.at(.946,.43,1.16),q+f*4.167+g*.773,q+g*1.386],1.083,graphite,body,n,.652,steel)
        for i in [0,1,2]:
            hoop(q+g*(i*.711)+f*.674*i,n,2.782-.121*i,tone('a3291d'),.521,body,1.876,n=17)
        path=[q+e*x+g*(2.273-.071*x*x)+Y*.493 for x in span(8,-3.236,3.236)]
        ribbon(path,1.061,steel,body,n,.511,graphite)
        pin(path[4]+n*.49,n,.517,sil,body,6)
    if code=='MW2':
        p=b.cab(b.c,bronze,4.983)
        # Boar in profile with an upturned snout and a curved ivory tusk.
        ps=[p+V((x,y,.217)) for x,y in [(-3.176,-.55),(-2.16,1.131),(-3.041,2.197),(-1.171,1.813),(-.911,2.857),(1.151,1.467),(1.531,.499),(3.286,.229),(3.273,-.817),(1.719,-1.238),(.367,-1.091),(-.547,-2.117),(-.657,-1.553),(-2.241,-2.051)]]
        bevelPoly(ps,Z,metal,.873,w,bronze,.129,.474)
        pin(p+V((1.096,.663,.947)),Z,.336,pit,w,6)
        pin(p+V((2.893,-.368,.791)),Z,.219,leather,w,5)
        sweepHorn([p+V((.721,-.853,.833)),p+V((1.718,-1.276,1.427)),p+V((2.464,.157,1.188)),p+V((2.131,1.293,.891))],.436,ivory,w,n=7,sides=5)
        for s in [-1,1]:
            q=p+X*4.203*s-Z*.411
            sweepHorn([q-Y*.353,q+X*2.896*s-Y*1.731+Z*1.221,q+X*2.773*s+Y*3.321+Z*1.473,q+X*.941*s+Y*5.306+Z*.743],1.349,ivory,w,n=10,sides=7,bands=1,trim=c)
            b.link(s*.731,.367,.716)
            for i in [0,1]:
                b.arc(.289*s,1.416*s,lambda t:-.577-.56*i-.397*sin(pi*t),.449,c,.657,10)
    if code=='MW3':
        b.keeperPair(.663)
        hoop(p+Y*3.313+Z*.339,Z,1.191,sil,.399,w,n=12)
        rope([p+Y*2.451,p-Y*3.24],.551,sil,w,6)
        rope([p-X*3.311+Y*1.781,p+X*3.311+Y*1.781],.443,sil,w,6)
        for s in [-1,1]:
            q=p+X*4.831*s+Y*.227
            rope(arc([p-Y*3.417,p+X*3.46*s-Y*2.896,q],8),.587,sil,w,6)
            bevelPoly([q+Y*1.537,q-X*1.644*s-Y*.457,q+X*1.153*s-Y*1.05],Z,sil,.524,w,steel,.16,.417)
            b.link(s*.537,0,.516,sil)
        for i in [0,1]:
            b.drop(.826+i*.177,15.613-i*2.558,pearl,1.884,base,-.282+.38*i)
        wrappedKnot(b.at(.961,0,1.941),b.normal(.961),pearl,2.729,body,steel)
    if code=='MW4':
        for s in [-1,1]:
            q=p+X*2.713*s+Z*.563
            disk(q,Z,3.261,cloth,.814,15,w)
            hoop(q+Z*.411,Z,3.097,sil,.396,w,n=16)
            curlingStem(q+Y*.174+Z*.631,Z,2.634,sil,w,s)
            a=.651*s
            b.keeper(a,.061,.556,cloth,False)
            q=b.at(a,-.399,1.779)
            wrappedKnot(q,b.normal(a),cloth,2.011,body,sil)
            b.tail(a,sil,1.093,10.77,-.881)
    if code=='MW5':
        p=b.plaque(tone('c06c1c'),gold,5.416,4.553)
        disk(p,Z,3.964,bronze,.524,18,w)
        rosette(p+Z*.41,Z,3.844,gold,w,12,.572)
        pin(p+Z*1.041,Z,1.359,gold,w,9)
        for s in [-1,1]:
            b.keeper(s*.481,.143,.399,b.c)
            q=b.at(.844*s,.014,.54)
            n=b.normal(s*.844)
            disk(q,n,2.946,gold,.943,8,body)
            rosette(q+n*.823,n,2.511,bronze,body,8,.676)
    if code=='MW6':
        p=b.plaque(ink,c,6.364,5.644,diamond=True)
        gemcut(p,Z,4.562,jewel,1.062,6,w,c,angle=.949)
        for s in [-1,1]:
            path=[b.at(s*a,.167*sin(14*a),.817) for a in span(11,.274,1.674)]
            rope(path,.739,ivory,body,6)
            for a in [.344,.653,.941,1.348]:
                p=b.at(a*s,0,.936);n=b.normal(a*s)
                e,f,g=frame(n);e*=s
                for j in [-1,1]:
                    leaf(p-g*.157,p+f*j*2.677-e*.611+g*.776,p+f*j*3.611+e*.964,.821,ivory,body,n,gold,n=4)
    if code=='MW7':
        p=b.cab(bronze,c,5.276)
        for i in range(4):
            xy=[(0,.146),(.667,3.824),(3.591,2.157),(4.173,-.81),(1.463,.271),(.927,-.517)]
            pts=[p+Quaternion(Z,i*pi*.5)@V((x,y,.367)) for x,y in xy]
            bevelPoly(pts,Z,metal,.87,w,bronze,.126,.373)
        for s in [-1,1]:
            b.keeper(.616*s,.172,.446,gold)
            b.keeper(.616*s,.121,.776,b.c,False)
            b.tail(s*.397,gold,.914,11.729,-.833)
def knightBuckle(b):
    p=b.p;w=b.w;c=b.ed
    if code=='CK1':
        metalCatch(p+Z*.523,w,steel,c,4.021,3.49)
        b.keeper(.459,.126,.811,leather)
        for i in range(4):b.studLoop(-.436-.159*i)
    if code=='CK2':
        p=b.cab(tone('113165'),sil,4.137,1.051)
        path=arc([p-X*3.171-Y*3.36,p-X*4.93+Y*.716,p+X*3.814+Y*1.29,p-X*2.291+Y*6.311,p-X*3.827+Y*2.82],16)
        ribbon(path,lambda t:.413+.379*sin(t*pi),pearl,w,Z,.817,sil)
        q=path[-1]
        pin(q+Z*.166,Z,.794,sil,w,7)
        pin(q+Z*.719+Y*.249,Z,.212,night,w,5)
        leaf(q-Z*.121,q-X*1.132,q-X*1.813-Y*.689,.427,gold,w,Z,n=4)
        q=p-X*2.931-Y*2.883+Z*.411
        for j in range(4):
            r=p+X*(3.113+1.153*j)+Y*(3.667-1.561*j)-Z*(.17*j*j)
            leaf(q,p+Y*(.714-.841*j)+X*2.33+Z*.466,r,.863-.106*j,pearl,w,Z,steel,.436,n=8)
        for s in [-1,1]:
            b.keeper(s*.742)
            for j in range(2):
                b.arc(.636*s,1.281*s,lambda t:.276*sin(2*pi*t)+.297-j*.616,.251,sil,.31)
    if code in ('CK3','MK1'):
        dark0=ink if MIL else tone('153884')
        b.plaque(dark0,c,5.25,4.647)
        q=p+Z*1.561
        if not MIL:
            keepMark(q+Y*.417,Z,4.526,c,w,True)
            disk(q-Z*.261,Z,2.161,ink,.293,11,w)
        else:
            for i in range(-2,3):
                path=[q+X*1.567*i+Y*y for y in [3.116,-3.313,-4.197]]
                rope(path,[.456,.421,.061],gold,w,6)
            for j in [-1,1]:
                rope([q+X*3.911*v+Y*j*1.09+Z*.294 for v in [-1,1]],.43,gold,w,6)
            for i in [-1,0,1]:pin(q+X*2.239*i+Y*3.022,Z,.831,metal,w,6)
        for s in [-1,1]:
            for i in range(3):
                a=s*(.576+.222*i)
                q=b.at(a,0,.437)
                n=b.normal(a)
                if MIL:b.link(a,0,.692,c,.861)
                else:
                    for j in [-1,1]:
                        q=b.at(a,.357*j,.612)
                        disk(q,n,2.393,c if (i+j//2)%2 else steel,1.117,4,body,.92,.163,pi*.249)
    if code=='CK4':
        p=b.plaque(tone('8d1735'),gold,5.937,5.911,4)
        rosette(p,Z,4.891,gold,w,4,.281)
        gemcut(p+Z*.917,Z,1.996,jewel,1.319,4,w,bronze)
        b.keeperPair(.659)
        a=b.drop(.777,17.946,cloth,2.571,gold,.029,True)
        for j in [-1,1]:
            path=arc([a(0,.768,.319),a(j,.438,.319),a(0,.302,.317)],7)
            rope(path,.191,gold,body,4)
    if code=='CK5':
        p=b.cab(tone('b56418'),gold,5.139)
        rosette(p,Z,4.783,gold,w,12,.578)
        gemcut(p+Z*1.173,Z,2.347,jewel,1.,10,w,gold)
        for s in [-1,1]:
            b.keeper(s*.747,.097)
            for j in range(3):
                path=[b.at(s*lerp(.263,.641,t),-.411+(j*.613-.183)*t,.573) for t in span(6)]
                ribbon(path,.416,ivory,body,Z,.466,bronze)
            b.drop(.203*s,14.281,ivory,1.946,gold,.073*s,True,False,-.799)
    if code=='CK6':
        p=b.plaque(tone('112451'),gold,5.997,4.867)
        gemcut(p+Z*.779,Z,1.946,jewel,1.312,4,w,gold)
        for s in [-1,1]:
            q=p+X*s*3.171+Y*2.171-Z*.197
            dragonRelief(q,Z,2.191,gold,bronze,w,-s,True)
            t=p-X*3.147*s-Y*1.817+Z*.144*s
            path=arc([q-Y*1.16-X*.881*s,p+X*9.261*s-Y*.926,p-X*7.*s-Y*7.753,t-X*1.717*s+Y*2.111,t],14)
            rope(path,.557,gold,w,6)
            b.keeper(s*.727)
            b.arc(.59*s,1.24*s,lambda t:.369*cos(t*3*pi),.277,gold)
    if code=='MK2':
        p=b.cab(tone('4f291c'),metal,5.337,1.036,8,pi*.125)
        hoop(p,Z,3.78,gold,.349,w,n=8)
        for i in range(3):
            a=i*TAU/3+pi*.5
            q=p+X*cos(a)*1.636+Y*sin(a)*1.636
            disk(q,Z,1.561,bronze,1.067,6,w)
            pin(q+Z*.931,Z,.863,gold,w,7)
        for s in [-1,1]:
            q=b.at(s*.566,0,.751);n=b.normal(s*.566)
            hoop(q,n,2.876,metal,.723,body,n=4,up=(Y+s*X*.806).normalized())
            path=[b.at(s*t,0,.676) for t in [.317,.434,.548]]
            rope(path,.496,bronze,body,6)
            b.keeper(s*.913,.141,.413,leather)
    if code=='MK3':
        for s in [-1,1]:
            q=p+X*3.897*s+Z*.227
            disk(q,Z,3.796,steel,1.466,16,w)
            hoop(q+Z*.843,Z,3.438,sil,.328,w)
            curlingStem(q+Z*1.374+Y*.103,Z,3.196,pearl,w,s)
            a=s*.724
            b.drop(a,13.296,base,2.437,sil,.161*s)
            for j in range(3):
                v=(.653+j*.147)*s
                h=10.43+2.213*j
                path=arc([b.at(v,-.813,.686),b.at(v,-1.251,1.976),b.at(v,-1.671,2.236)-Y*(h-7.181)+Z*.821],6)
                rope(path,.183,sil,body,4)
                pin(path[-1],b.normal(v),.691,pearl,body,n=7,depth=1.38)
        for i in [-1,0,1]:pin(p+Y*i*1.764+Z*1.107,Z,.843,pearl,w,n=7)
    if code=='MK4':
        p=b.plaque(tone('8c5782'),metal,5.114,5.978,diamond=True)
        for s in [-1,1]:
            b.cord(s,.036,.141,.281,metal,.363,-1,7,.221,1.441,.917)
            for j in [-1,1]:
                q=p+X*s*2.711+Y*2.517*j
                leaf(q-X*s*1.783,q+X*s*1.389,q+X*1.376*s+Y*1.923*j,.696,metal,w,Z,n=5)
        disk(p+Z*.163+Y*1.022,Z,1.161,ink,.486,12,w)
        bevelPoly([p+V((x,y,.33)) for x,y in [(-.363,.916),(.331,.916),(1.031,-2.616),(-1.036,-2.616)]],Z,pit,.2,w)
        # The keys hang on the wearer's left.
        for i in range(3):
            a=.564+.197*i
            n=b.normal(a);q=b.at(a,-.946,1.429)
            b.keeper(a,.053)
            hoop(q,n,1.057,metal,.243,body,n=9,aspect=1.56)
            rope([q+n*.124-Y*.817,q+n*1.544-Y*1.621],.223,metal,body,5)
            hangingKey(q-Y*2.436+n*1.736,n,1.316-.094*i,metal,body(q),-.186+.144*i)
    if code=='MK5':
        for s in [-1,1]:
            a=s*.863
            for j in [-1,1]:
                b.arc(.216*s,1.389*s,lambda t:.283*sin(7*pi*t)*j,.589,rubine,.737,24)
            q=b.at(a,-1.013,1.679)
            hoop(q,b.normal(a),1.236,gold,.326,body,n=11,aspect=1.293)
            rope([q-Y,q-Y*1.681+radial(a)*1.734],.231,gold,body,5)
            gildBell(q-Y*3.277+radial(a)*1.676,b.normal(a),1.871,gold,body)
            b.tail(s*.341,gold,.827,9.174,-.8)
        green=tone('529654')
        p=b.plaque(green,gold,6.154,4.566,6)
        for s in [-1,1]:
            for j in [-1,1]:
                q=p+X*3.213*s+Y*1.531*j
                curlingStem(q,Z,1.632,green,w,s*j)
        rosette(p+Z*.41,Z,2.816,gold,w,4,.604,jewel)
    if code=='MK6':
        q=p+Z*.629
        hoop(q,Z,4.103,gold,.961,w,1.118,22,begin=pi*.721,end=2.283*pi)
        for s in [-1,1]:
            pin(p+X*2.693*s+Y*3.384+Z*.311,Z,1.226,metal,w,8)
            b.keeper(.761*s)
            b.tail(.796*s,gold,1.116,11.314,-.733)
            laurels(b,s,gold,.889,1.641)
            for i in range(3):b.studLoop(s*(.13+.25*i),rad=.393)
    if code=='MK7':
        p=b.cab(tone('830e17'),gold,5.106)
        path=[p-Y*3.247,p+Y*3.466]
        rope(path,.343,gold,w,6)
        pin(path[-1],Z,.491,c,w,7)
        rope([p+X*v+Y*(1.746-.034*v*v)+Z*.153 for v in span(8,-3.627,3.627)],.239,gold,w,5)
        for s in [-1,1]:
            q=p+X*2.591*s+Z*.226
            for j in [-1,1]:rope([q+Y*1.571,q+X*j*1.292-Y*1.651],.173,gold,w,4)
            path=[q+X*t*1.417+Y*(-2.229+.64*t*t) for t in span(8,-1,1)]
            ribbon(path,.413,gold,w,Z,.311)
            laurels(b,s,bronze,.331,1.118)
            for j in [0,1]:
                b.cord(s,-.828,.104,.93+j*.529,gold,.193,-1 if j else 0,9,.101,1.139,.969+j*.387)
        q=b.at(0,-2.036,1.667)
        chain=[p-Y*4.346,q+Y*2.047+Z*.371]
        links([chain[0],chain[1]],.256,metal,body)
        hoop(q+Y*1.449,Z,1.216,gold,.31,body,n=12)
        gemcut(q-Y*.816,Z,1.696,jewel,1.597,4,body,gold)
