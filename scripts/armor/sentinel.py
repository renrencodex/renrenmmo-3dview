"""骑士军衔。每档保留自己的侧影和操作件。"""
def shellCap():
    darkInner(tone('281b21'));neckApron()
    green=tone('27524a');copper=tone('db8d39')
    carapace(patina(green,.58))
    # Tile a ring of peaked copper-edged hexagons onto the curved dome.
    for j in range(2):
        for i in range(9):
            a=(i+.5*j)*TAU/9
            t=.25+.366*j
            def hexPoint(q,scale,lift):
                return capSurf(a+cos(q)*.392*scale,t+sin(q)*.237*scale,.24+lift)
            angles=span(6,pi/2,TAU+pi/2)
            path=[(.998,-.22),(.969,.097),(.888,.42),(.787,.29),(.758,.02),(.39,.31),(.043,.46)]
            def pt(u,k):return hexPoint(u,*path[k])
            def dye(u,k):
                colours=[patina(bronze,.57),patina(copper,.72),patina(copper,1.43),copper,patina(green,.62),patina(green,.83+.18*sin(5*u+j)),patina(green,1.11)]
                return colours[k]
            grating(angles,list(range(7)),pt,dye,loop=True,cap=True,finish='scales')
    disk(capSurf(0,.996),Y,6.79,copper,.97,10,aspect=1.18)
    disk(capSurf(0,.99)+Y*.67,Y,5.88,green,.95,10,aspect=1.18)
    pin(capSurf(0,.998)+Y*1.78,Y,2.56,copper,n=9)
    brigand(patina(green,.73),copper,3,start=.68,end=-14.73)
    def backband(a,t):
        return ringp(a,.84+2.359*t+.416*sin(a)**2,12.17-.47*t,14.39-.54*t)
    grating(span(26,1.26,TAU-1.26),[0,.26,.69,1],backband,lambda a,t:enamel(green,t,a),finish='steel')
    for t in [0,1]:arcLine(lambda a:backband(a,t),1.26,TAU-1.26,.396,copper,26)
    for j in range(9):
        a=1.321+j*.452
        pin(backband(a,.43)+radial(a)*.137,radial(a),.476,copper,n=6)
    def lower(a,t,d=0):
        q=abs(sin(a))
        y=-6.95+3.231*q+t*5.713
        return ringp(a,y,10.38+d+t*.57,13.83+d+.68*t,-1.74+cos(a)**9*2.91)
    def upper(a,t,d=0):
        p=lower(a,1,d)
        return (p+Y*(2.939-.72*abs(sin(a)))+Z*(.91*cos(a))).lerp(capSurf(a,.22,d+.47),t)
    grating(span(24,-1.5,1.5),[0,.5,1],lambda a,t:lower(a,1,-.23).lerp(upper(a,0,-.23),t),pit)
    for f in [lower,upper]:
        grating(span(28,-1.59,1.59),[0,.08,.22,.52,.73,.91,1],lambda a,t:f(a,t,.04),lambda a,t:enamel(green,t,a),finish='steel')
        for j in (0,1):
            arcLine(lambda a:f(a,j,.09),-1.59,1.59,.53,copper,28)
    ribbon([upper(u,0,.17) for u in span(24,-1.1,1.1)],lambda t:.246+.451*sin(pi*t),copper,HED,lambda t:radial(lerp(-1.1,1.1,t)),.614)
    for sign in [-1,1]:
        ps=[lower(sign*(.071+.851*t),.333-.117*sin(pi*t),.286) for t in span(11)]
        ribbon(ps,.307,copper,HED,radial(.438*sign),.266)
        for u in [.137,.842]:
            pin(lower(sign*u,.811,.091),radial(sign*u),.343,copper,n=6)
    p=capSurf(0,.279,1.21)
    for i in (-1,0,1):
        q=p+V((i*1.43,-.76*abs(i),-.21*abs(i)))
        hoop(q,Z,.87,copper,.24,HED,.86,6)
    temple(green,copper,2.61,green,position=hp(11.41,1.06,.72),fluted=True)
    for s in (-1,1):
        for i in [0,1]:
            path=[hp(s*12.66,.13,2.31),hp(s*(13.82+1.18*i),-4.33,2.51+i*2.04),hp(s*(14.87-1.18*i),-7.89-i*1.44,3.38+i*1.75)]
            braid(arc(path,18),.49,gold,copper,turns=3)
            fringe(path[-1],radial(s*1.09),6.26,copper,metal,.84,strands=6)
def shellFan():
    blue=tone('1347a7');trim=tone('e0ad78');mirror=tone('d2d1f9')
    darkInner(night)
    carapace(mirror,12,trim)
    ctr=hp(0,.4,-4.37)
    # Deeply fluted nacre fan with scalloped rim. Reversal of the tint on the rear.
    for i in range(13):
        a=.284*(i-6)
        height=24.41-5.39*(abs(i-6)/6)**1.33
        def pt(u,t,d=0):
            alpha=a+.146*u*(1-.109*t)
            r=lerp(8.81,height,t)+3.49*t**4*sqrt(max(0,1-u*u))
            return ctr+V((r*sin(alpha),r*cos(alpha),d+3.41*(1-t)-1.74*sin(t*pi)*(1-u*u)))
        def tint(u,t):
            return patina(mirror if abs(u)>.78 else blue,.62+.47*t+.23*abs(u)**3+.29*bell(u-.19,.36))
        grating([-1,-.89,-.71,-.533,-.21,.02,.293,.542,.72,.91,1],[0,.2,.53,.73,.87,1],lambda u,t:pt(u,t),tint)
        for side in (-1,1):
            arcLine(lambda t:pt(side,t),0,1,.469,mirror,10)
        arcLine(lambda u:pt(u,1),-1,1,.52,trim,12)
        pin(pt(.0,1,.469),Z,.836,pearl,n=8)
        pin(pt(.909,.969,.364),Z,.597,trim,n=6)
        for q in (-1,1):pin(pt(q*.91,.911,.34),Z,.361,pearl,n=6)
        rope([pt(0,t,-.15) for t in span(8,.14,.992)],lambda t:.247*(1-.81*t),trim,HED,5)
        pin(pt(.0,1,-.292),-Z,.611,pearl,n=6)
        # A silver lining follows the inside of each scallop.
        path=[pt(.717,t,.217) for t in span(8,.44,.95)]+[pt(u,.959,.122) for u in span(10,.714,-.714)]+[pt(-.717,t,.217) for t in span(8,.95,.44)]
        rope(path,.147,mirror,HED,4)
        if i%2==0:
            path=[pt(0,t,.113) for t in span(9,.296,.943)]
            ribbon(path,lambda t:.127+(1.337 if i==6 else .673)*sin(t*pi)**.69*(.55+.83*t),mirror,HED,Z,.617,trim)
    def veil(a,t,d=0):
        r=lerp(8.71,10.92,t)+1.17*sin(pi*t)+d
        y=lerp(-12.79+4.44*abs(sin(a))+1.01*cos(12*a),-1.014+1.61*abs(sin(a)),t)
        return ringp(a,y,r,r+2.57+.61*cos(12*a)*sin(pi*t),-1.17+lerp(1.51,2.95,t)*cos(a)**5)
    grating(span(60,-1.56,1.56),span(12),lambda a,t:veil(a,t),lambda a,t:enamel(colorMix(mirror,tone("ffcf91"),.39*bell(t-.344,.18)*sin(6*a)**2),t,a,-.211*cos(a*12)),finish='steel')
    for j in [0,1]:
        arcLine(lambda a:veil(a,j,.23),-1.56,1.56,.36,trim,59)
    for a in span(12,-1.57,1.57):
        ribbon([veil(a,t,.21) for t in span(9)],lambda t:.22+.19*(1-t),trim,HED,radial(a),.26)
    # The cobalt lens and the fine gold upper and lower rails all curve on the same arc.
    def glass(a,t,d=0):
        k=max(cos(a),0)
        p=veil(a,1,d)
        return p+radial(a)*(.561+.541*sin(t*pi)-.437*t)+Y*(t*2.936-.086+.28*abs(sin(a))*t)
    start=len(B.pts)
    grating(span(52,-1.137,1.137),[0,.102,.25,.46,.643,.81,.944,1],
        lambda a,t:glass(a,t),lambda a,t:patina(tone('1049c1'),.571+.391*t+.94*bell(a-.121*t-.033,.076)+.413*bell(a+.678-.18*t,.146)))
    B.glass.append((start,len(B.pts)))
    for t in [0,1]:arcLine(lambda a:glass(a,t),-1.137,1.137,.391,trim,46)
    for a in (-1.137,1.137):arcLine(lambda t:glass(a,t),0,1,.381,trim,11)
    grating(span(46,-1.147,1.147),[0,.22,.47,.81,1],lambda a,t:glass(a,1).lerp(capSurf(a,.299,.246),t),
        lambda a,t:enamel(mirror,t,a))
    coronet(mirror,2.08,trim,0,.28,.27)
    for i in range(13):
        a=(i-6)*.224
        p=capSurf(a,.283,.547)
        n=radial(a,.394)
        disk(p,n,.977,trim,.49,10)
        cabochon(p+n*.36,n,.846,.846,.836,pearl,n=9,rows=5)
    temple(blue,trim,3.317,pearl,fluted=True)
    for s in (-1,1):cabochon(hp(s*12.52,.42,.473),radial(s*1.463),1.881,1.881,1.636,pearl,n=13,rows=6)
    def rear(u,t,d=0):
        a=1.08+u*(TAU-2.16)
        r=lerp(15.14,10.42,t)+d+.767*abs(sin(11*u*pi))*sin(pi*t)
        return ringp(a,-15.12+16.33*t-2.06*sin(11*u*pi)**2*(1-t)**5,r,r+1.6)
    grating(66,7,lambda u,t:rear(u,t),lambda u,t:patina(blue,.81+.17*cos(22*u*pi)+.08*t),finish='damask')
    for u in span(11):
        ribbon([rear(u,t,.23) for t in span(8)],lambda t:.36-.19*t,mirror,HED,radial(1.08+u*(TAU-2.16)),.31)
        pin(rear(u,.009,.331),radial(1.08+u*(TAU-2.16)),.813,pearl,n=7)
    arcLine(lambda u:rear(u,.005,.11),0,1,.42,trim,66)
    arcLine(lambda u:rear(u,.086,.11),0,1,.177,mirror,66)
def thornGuard():
    wine=tone('602059');silver=tone('dbb19b');velvet=tone('ac4f98')
    darkInner(ink);carapace(wine,8,patina(wine,1.19))
    coronet(wine,2.85,silver,0,0,0)
    visor(wine,silver,.337,False,0,False)
    # A pair of criss-cross thorn vines, each woven through the other.
    for j in (0,1):
        def fn(a):
            k=sin(a*5.0+j*pi)
            return ringp(a,8.91+2.181*k,12.046+.59*cos(a*5+j*pi),14.247+.52*cos(a*5+j*pi))
        arcLine(fn,0,TAU,.643,silver,82,closed=True)
        for i in range(15):
            a=i*TAU/15+.1*j
            p=fn(a)
            sweepHorn([p,p+radial(a,.38)*1.62,p+radial(a,.39)*2.95+Y*(2.513 if i%2 else -2.311)],
                      1.107,silver,n=8,sides=7,tip=pearl)
    # Deep black slot under an overlapping heavy silk wrap.
    def slot(a,k,d=0):
        p=browPoint(a,.36,.92+d,2.811)
        p.y=HY+.69+.81*abs(sin(a))+k*2.814
        return p
    grating(span(24,-1.,1.),span(6,-1,1),slot,lambda a,k:patina(pit,.516+.131*k))
    for k in (-1,1):arcLine(lambda a:slot(a,k),-1.,1.,.231,silver,24)
    for a in (-1,1):arcLine(lambda k:slot(a,k),-1,1,.221,silver,7)
    for j in (-1,1):
        def sash(a,t):
            p=browPoint(a,.45,1.556+.236*j-1.189*ease(.774,1.238,abs(a)),2.81)
            y=HY+.096+1.146*j*sin(a)+1.413*t+.78*abs(sin(a))
            return V((p.x,y,p.z+.194*sin(t*pi*2+a)))+radial(a)*(.26+.286*cos(pi*t*1.8+j*a))
        grating(span(27,-1.38,1.38),span(14,-1,1),sash,lambda a,t:enamel(velvet,.59,a,.226*cos(6.81*t+j*a)),finish='weave')
        for k in [-1,1]:
            arcLine(lambda a:sash(a,k),-1.38,1.38,.17,patina(velvet,1.21),25)
        rope([sash(a,.214)-radial(a)*.079 for a in span(29,-1.38,1.38)],.131,patina(velvet,1.296),HED,5)
    for s in [-1,1]:
        path=[sash(s*.039*t+s*1.186,t)+radial(1.218*s)*.561 for t in span(9,-1.91,1.91)]
        ribbon(path,1.31,wine,HED,radial(1.22*s),.734,silver)
        for p in [path[2],path[-3]]:pin(p+radial(1.22*s)*.69,radial(1.22*s),.283,pearl,n=6)
    def falls(u,t):
        a=lerp(.82,TAU-.82,u)
        r=10.9+5.47*(1-t)**1.97+1.72*sin(u*TAU*8)*(.91-.9*t)+1.398*ease(.37,.77,t)
        return ringp(a,lerp(-17.13+3.71*abs(sin(7*pi*u)),4.14,t),r,r+1.86)
    grating(59,11,falls,lambda a,t:patina(wine,.82+.23*sin(8*a*TAU)+.13*cos(15*a*TAU)-.28*t**4),finish='mantle')
    arcLine(lambda t:falls(t,0),0,1,.27,silver,74)
    for i in (0,1):arcLine(lambda t:falls(i,t),0,1,.28,silver,11)
    for t in [.91,1.]:arcLine(lambda a:falls(a,t),0,1,.29,silver,59)
    for j in range(8):
        u=(j+.33)/8
        n=radial(.82+u*(TAU-1.64))
        path=[falls(u+.019*sin(t*2.57),t)+n*.13 for t in span(12,.031,.891)]
        ribbon(path,lambda t:.244+.971*(1.-t)**1.356,patina(wine,.86),HED,n,.433,patina(wine,1.115))
        rope(path,.133,silver,HED,4)
        for i in range(4):
            q=path[i]+n*.486
            rosette(q,n,.44,silver,HED,4,.382,ratio=1.41)
    arcLine(lambda u:falls(u,.071)+radial(.82+u*(TAU-1.64))*.161,0,1,.179,patina(velvet,1.32),74)
    for s in [-1,1]:
        path=[vPoint(s*(.091+.57*t),.04+.812*t,.19) for t in span(12)]
        rope(path,.331,silver,HED,6)
        for k in (3,6,9):
            p=path[k]
            for u in [-1,1]:
                leaf(p,p+Y*.709+Z*.384+X*s*u*.639,p+Y*1.979+X*s*(.239+u*.871)+Z*.26,.461,silver,HED,radial(s*.439),depth=.381,n=5)
        p=hp(s*11.441,1.831,8.26);n=radial(s*.85)
        disk(p,n,2.21,silver,.84,4,angle=pi/4)
        pin(p+n*.77,n,.57,base)
        links([p-Y*j*1.66 for j in range(4)],.44,silver)
        ribbon([p-Y*j*1.66-n*.143 for j in range(4)],.581,silver,HED,n,.42)
        q=p-Y*6.72
        hoop(q+Y*1.81,n,1.38,metal,.41,HED,1.39,14)
        disk(q,n,2.914,silver,1.457,5,aspect=1.24,angle=-pi/2)
        pin(q+n*1.236+Y*.34,n,.78,pit)
        for i in range(5):
            a=-pi/2+i*TAU/5
            pin(q+n*1.301+(frame(n)[0]*cos(a)+Y*sin(a)*1.23)*2.07,n,.251,bronze,n=5)
        rope([q+n*1.359+Y*.26,q+n*1.359-Y*1.271],[.33,.531],pit,HED,5)
def cavalry():
    cream=tone('f0e0bc');teal=tone('13606b')
    darkInner(ink);carapace(cream,8,metal)
    aventail(cream,metal,3,True,True)
    # Keep the eye open all the way to the hinge. The blue-black return is
    # recessed, so the colour stays dark even at a raking camera angle.
    def point(a,t,d=0):
        c=max(0.,cos(a));b=abs(sin(a))
        h=lerp(-14.78+6.46*b**1.28,-1.79+2.42*b**1.42,t)
        r=9.91+1.11*t+.55*sin(pi*t)
        prow=c**6.29*(3.98+8.41*t**2.69-1.41*sin(pi*t))
        return ringp(a,h,r+d,12.49+.75*t+d,-1.38+prow)
    def rise(a):return .73+2.51*abs(sin(a))**1.36
    def peak(a,t,d=0):
        b=point(a,1,d)
        return (b+Y*rise(a)+Z*.13).lerp(capSurf(a,.417,d+.42),t)+radial(a)*.412*sin(pi*t)
    def slit(a,t):
        return point(a,1,-.35)+Y*lerp(-.29,rise(a)+.33,t)-radial(a)*.68*sin(pi*t)
    series=span(44,-1.61,1.61)
    grating(series,[-.01,.17,.53,.89,1],slit,lambda a,t:patina(tone('160f28'),.36+.46*t))
    for j,f in enumerate([point,peak]):
        grating(series,span(12),lambda a,t:f(a,t),lambda a,t:enamel(cream,t,a,-.23*bell(t,.2)),finish='chased')
        for k in (0,1):
            arcLine(lambda a:f(a,k,.06),-1.61,1.61,.373 if j!=k else .41,metal,44)
            grating(series,[0,.21,1],lambda a,t:f(a,k,-.96*t),lambda a,t:patina(bronze,1.13-t),rev=bool(k))
    ribbon([peak(0,t,.093) for t in span(16)],lambda t:.99-.616*t,gold,HED,Y+Z*.57,.41,tone('ffe7aa'))
    ribbon([point(0,t,.068) for t in span(16)],lambda t:.238+.741*t**5,metal,HED,Z,.362)
    for s in [-1,1]:
        for i in [0,1]:
            path=[point(s*(.091+.766*t+.297*i),.072+.433*t+.311*sin(pi*t*.77)-i*(.056+.104*t),.263) for t in span(15)]
            ribbon(path,lambda t:.083+(.969-i*.37)*sin(pi*t)**.97,metal,HED,radial(s*1.077),.494)
        # Small raised blade over the hinge of the jaw.
        path=through([hp(s*x,h,d) for x,h,d in [(10.17,-2.23,7.16),(9.71,-.81,8.2),
                      (9.49,.687,8.64),(9.51,2.724,8.83),(9.671,4.07,8.618)]])
        ribbon(path,lambda t:.159+.837*sin(pi*t)**.8,metal,HED,radial(s*1.22),.62,tone('edbc65'))
        q=hp(s*11.611,-1.57,6.19)
        rope([hp(s*11.23,.11,.64),hp(s*11.89,-.37,3.551),q],.82,metal,HED,8)
        n=radial(s*.97)
        disk(q,n,1.415,metal,.97,11,aspect=1.09)
        pin(q+n*.54,n,.746,gold)
        hoop(q-Y*2.91+Z*.244,n,2.688,gold,.61,HED,1.087,20)
        for j in range(2):
            path=arc([hp(s*11.68,.75,.94),hp(s*(14.39+j*1.62),1.03,-3.24-j*3.29),
                      hp(s*(14.34-.21*j),-4.73-j*1.93,-4.41-j*5.4)],15)
            braid(path,.832,teal,patina(teal,.77) if not j else gold,turns=3)
            fringe(path[-1],radial(s*(1.746+.133*j)),11.21,teal,metal,1.58)
    temple(cream,metal,3.08,fluted=True)
    archedGorget(cream,metal,teal,.94,2)
    p=capSurf(0,1)
    disk(p,Y,5.01,gold,1.11,16,aspect=1.28)
    porcelainCrest(p+Y*.491,1.,cream,gold)
def sentinel(k):
    plate=tone('4b5469')
    if k==1:
        carapace(plate);crestRidge(patina(plate,.83),metal,.79)
        coronet(plate,2.47,metal,12)
        kettle(plate,metal,18.32,3.77,2.35,.31)
        for s in (-1,1):lappets(s,plate,metal,12.71,.22)
        archedGorget(plate,metal,None,.31,1)
    elif k==2:shellCap()
    elif k==3:shellFan()
    elif k==4:thornGuard()
    elif k==5:
        darkInner(tone('411c22'))
        carapace(tone('ac1416'),6,metal)
        pagodaStack(3,base,metal,False,1)
        brigand(tone('9c1b18'),metal,3,end=-14.62)
        beastFace(gold,metal)
        for s in (-1,1):
            p=hp(s*11.7,-3.67,8.12)
            wrappedKnot(p,radial(s*1.019),rubine,2.16,center=jewel)
            fringe(p-Y*.98,radial(s*1.11),9.24,rubine,metal,1.26)
            for j in range(2):
                q=hp(s*(14.73-.41*j),-11+j*4.07,4.19)
                rosette(q,radial(s*1.371),1.28,metal,points=4,shape=.51)
    elif k==6:cavalry()
