"""兽面雕金。分离口沿、上下颌、眼窝、鼻翼和额上云纹，用浮雕叠在面具的骨架上。"""
def through(points,steps=3):
    """Catmull-Rom through the supplied carver's marks. Keep endpoints exact."""
    path=[V(p) for p in points]
    pts=[path[0]]+path+[path[-1]]
    out=[]
    for a,b,c,d in zip(pts,pts[1:],pts[2:],pts[3:]):
        for i in range(steps):
            t=i/steps
            out.append(b+(c-a+(2*a-5*b+4*c-d+(-a+3*b-3*c+d)*t)*t)*(.5*t))
    return out+[path[-1]]
def cabochon(center,normal,rx,ry,rz,c,tilt=0,box=1,n=16,rows=7,w=HED,glaze=.71):
    e,f,g=frame(normal);p=V(center)
    e,f=e*cos(tilt)+f*sin(tilt),-e*sin(tilt)+f*cos(tilt)
    def fn(a,t):
        b=t*2.983-1.498
        return p+powc(cos(b),box)*(e*rx*powc(cos(a),box)+f*ry*powc(sin(a),box))+g*rz*powc(sin(b),box)
    def dye(a,t):
        k=.51+.49*t+.13*sin(a)-.29*bell(t-.341,.14)+glaze*.44*bell(t-.773,.12)*max(0,sin(a-.69))**3
        return patina(c,k)
    grating(span(n,0,TAU),span(rows),fn,dye,w,True,cap=True)
def guardianArch(s,swirl,dye,edge):
    # Carved waves swing over the eyes. The second crest bends upward on the white procession mask.
    def point(x,y,z):return hp(x*s,y,z)
    q=1 if swirl else 0
    pts=[point(x,y+q*h,z) for x,y,z,h in [
      (2.69,.94,15.69,.21),(2.63,.31,15.88,0),(2.04,.083,16.04,0),(.98,.53,16.12,0),
      (1.09,1.48,16.21,.39),(2.39,2.36,15.79,.32),(4.31,2.19,15.47,.84),
      (6.06,2.76,14.51,.99),(8.17,3.03,12.97,1.21),(10.49,2.56,10.78,1.99),
      (11.57,3.92,9.38,2.87),(10.86,5.32,8.38,3.41),(9.87,4.84,8.96,3.28)]]
    if not swirl:
        for i,p in enumerate(pts):
            p.y-=.49+1.272*ease(2,9,i)
            p.z+=1.63*ease(0,6,i)-.31
    else:
        for i,p in enumerate(pts):
            p.y-=.674*ease(13,1,i)
            p.z+=1.13*ease(0,6,i)
    path=through(pts,3)
    def thick(t):
        return .16+.51*bell(t-.13,.131)+(1.27+.27*q)*bell(t-.59,.31)+.661*bell(t-.842,.11)
    rope(path,lambda t:(thick(t),thick(t)*.88),dye,HED,8,look=lambda t:radial(s*(.19+.52*t),.19))
    lead=[p+radial(s*(.19+.52*t),.36)*thick(t)*.86 for p,t in zip(path,span(len(path)-1))]
    rope(lead,lambda t:.071+.19*sin(pi*t),patina(edge,1.11),HED,4)
    if not swirl:
        for i in (0,1):
            p=point(2.73+i*2.17,1.74+.51*i,15.34-i*.53)
            leaf(p,p+V((s*2.79,1.45,-.28)),point(6.81+i*2.1,3.84+i*.16,10.21-i*.86),
                 1.19,edge,HED,radial(s*.52),depth=.93,n=6)
def beastFace(c,trim,maskType=0):
    stage=bool(maskType)
    edge=tone('e5981e') if stage else tone('d57918')
    faceC=tone('ffe1ad') if stage else tone('da841a')
    ivoryWhite=tone('fff0cc')
    pitC=tone('190b19')
    clay=tone('6c2319')
    def basePoint(a,t,d=0):
        f=max(0,cos(a));u=abs(sin(a))
        x,y,z=curve([(0,6.56,-13.06,10.61),(.16,8.39,-11.4,11.01),(.32,9.51,-8.47,11.14),
            (.456,10.41,-6.16,12.83),(.55,11.13,-4.17,13.77),(.639,11.41,-2.88,13.27),
            (.72,11.17,-.69,13.16),(.854,11.62,2.21,13.89),(1,10.34,6.59,12.31)],t)
        r=1.32*bell(t-.576,.12)*f**11-.86*bell(u-.438,.177)*bell(t-.703,.1)
        h=y+u**1.48*(3.07*(1-t)+.28)
        return ringp(a,h,x+d,z+d+r,-1.427)
    def baseDye(a,t):
        return enamel(faceC,t,a,-.39*bell(t-.28,.18)-.28*bell(t-.647,.086)-.26*abs(sin(a))**5)
    grating(span(36,-1.58,1.58),span(21),basePoint,baseDye,finish='hammer')
    # The throat sits behind the teeth. Upper and lower lips project separately.
    def lip(a,top):
        k=abs(a)
        if top:
            y=-6.32+.89*cos(a*2.42)+.68*k**6-(.704 if not stage else 0)
            z=18.94-5.75*k**2.37
        else:
            y=-11.84+.716*cos(a*3.17)+2.43*k**5+(.613 if not stage else .194)+.761*bell(k,.329)
            z=16.66-5.74*k*k
        return hp(7.91*a,y,z)
    def throat(a,t):
        p=lip(a,False).lerp(lip(a,True),t)
        p.z-=.553+(2.16 if stage else 2.52)*(1-abs(a)**3)*sin(pi*t)**.72
        return p
    grating(span(24,-1,1),[0,.147,.334,.57,.79,.933,1],throat,
        lambda a,t:patina(pitC,.48+.27*t+.13*cos(7*a)))
    for j in (0,1):
        def bridge(a,t):
            p=lip(a,j)
            q=basePoint(a*(.932 if j else 1.),.638 if j else .016)
            return p.lerp(q,t)+Y*(.66 if j else -.61)*sin(pi*t)
        grating(span(24,-1,1),[0,.17,.51,.86,1],bridge,
            lambda a,t:patina(faceC,.64+.27*sin(pi*t)+.113*cos(6*a)),rev=not j)
        path=[lip(a,j) for a in span(24,-1,1)]
        rope(path,lambda t:(.684+.263*cos(t*5.97),.76 if j else .719),edge,HED,9)
        if not j:
            rope([p+V((0,-.866,-.53)) for p in path],lambda t:.41+.37*sin(pi*t),trim,HED,7)
    if not stage:
        for i in range(4):
            for j in (0,1):
                a=(i-1.5)*.134
                p=lip(a,j)+V((0,(-.737 if j else .787),-.491))
                cabochon(p,radial(a*.61),.533,.813,.699,gold,box=.641,n=8,rows=4)
    for s in (-1,1):
        def point(x,y,z):return hp(x*s,y,z)
        # Turn the lips back into the cheek. The side of the jaw has its own thickness.
        def sideJaw(u,t):
            p=lip(s,False).lerp(lip(s,True),t)
            v=lerp(.038,.475,t)
            r=basePoint(s*(1.106+.126*t),v)
            return p.lerp(r,u)+V((s*1.313,.09,.81))*sin(pi*u)
        grating(span(9),span(7),sideJaw,lambda u,t:patina(faceC,.47+.293*sin(2.31*u+.83*t)+.21*sin(4*pi*u)),rev=s<0)
        for j in [0,1]:
            rope([sideJaw(u,j) for u in span(9)],lambda t:.92*(1-.714*t),edge,HED,7)
            def turnBack(u,t):
                p=lip(s,j)
                q=basePoint(s*(.932 if j else 1.),.638 if j else .016)
                r=p.lerp(q,u)+Y*(.66 if j else -.61)*sin(pi*u)
                return r.lerp(sideJaw(u,j),t)
            grating(span(8,.021,1),[0,.46,1],turnBack,lambda u,t:patina(c,.56+.23*sin(pi*u)),rev=j==(s>0))
        rope([sideJaw(.0,t) for t in span(7)],.459,edge,HED,7)
        # Dished almond sockets open outwards. Irises are reserved for the white dragon.
        eye=point(4.71,-1.62,12.82)+(.27*Z if stage else V())
        n=radial(s*.482,.011)
        def atEye(a,t):
            co=cos(a);si=sin(a)
            rx=3.73 if stage else 3.42
            w,d=curve([(0,.00011,-.391),(.57,.474,-.19),(.729,.829,.11),(.772,.907,.22),
                (.831,.953,.49),(.894,1.024,.568),(.946,1.066,.191),(1,1.225,-1.49)],t)
            x=co*w*rx
            y=powc(si,.878)*w*(2.69 if stage else 1.912)+s*x*(.283 if stage else .322)
            z=d-.783*co**2*w
            e,f,g=frame(n)
            return eye+x*e+y*f+z*g
        def rim(a,t):
            dye=pitC if t<.775 else faceC if t>=.941 else edge
            return patina(dye,curve([(0,.521),(.72,.59),(.768,.35),(.827,.89),(.881,1.37),(.94,.83),(1,.43)],t)[0]-.112*sin(a))
        grating(span(24,0,TAU),[.0,.57,.729,.772,.831,.894,.946,1.],atEye,rim,loop=True,rev=True,cap=False)
        if stage:
            q=eye-n*.212
            cabochon(q,n,3.12,2.173,.69,ivoryWhite,s*.29,n=16,rows=6)
            q=q+n*.575-X*(s*.439)+Y*.43
            cabochon(q,n,1.86,1.77,.52,clay,n=16,rows=6)
            disk(q+n*.467,n,1.409,ink,.21,12)
            pin(q+n*.834-X*.29+Y*.603,n,.48,pearl,n=7)
            pin(q+n*.837+X*.26-Y*.49,n,.176,ivory,n=5)
        if stage:
            rope(through([point(1.064,-1.84,15.37),point(2.819,-.983,15.62),
                  point(5.178,.17,14.79),point(7.472,.84,12.066),point(9.241,.96,9.866)],3),
                lambda t:(.29+.489*sin(pi*t),.39+1.12*sin(pi*t)),edge,HED,8,look=Z)
        guardianArch(s,stage,gold if stage else trim,ivory if stage else gold)
        # Hollow cheek spirals, each tapering into the lower eyelid.
        p=point(8.57,-4.816,10.56)
        path=[point(5.03,-6.56,15.97),point(6.86,-5.72,14.93),point(8.26,-5.49,13.61),
              point(10.57,-4.42,11.77),point(11.11,-1.94,10.51),point(9.47,-1.026,10.94),
              point(8.743,-2.98,12.31),point(9.84,-3.11,12.09)]
        rope(through(path),lambda t:.377+.664*sin(pi*t)**.831,faceC if stage else gold,HED,8)
        # Rounded ivory or gilt tusks. White dragon has shorter, interlocking upper and lower canines.
        if stage:
            for j in (0,1):
                q=lip(s*.651,j)-Z*.239
                tip=point(4.87,-9.54,16.61)
                sweepHorn([q,q+V((s*.73,1.62-3.26*j,.34)),tip+Y*(j-.5)*.48],1.17,
                      ivoryWhite,n=9,sides=8,bulge=.078,tip=bone)
        else:
            q=lip(s*.62,False)+Y*.245+Z*.36
            sweepHorn([q,point(5.44,-9.93,17.073),point(5.07,-7.43,18.19),point(4.24,-5.68,18.81)],
                 1.16,gold,n=13,sides=9,bulge=.21,tip=ivory)
        if stage:
            cabochon(point(3.22,-4.65,16.02),radial(s*.282),3.23,1.66,1.993,faceC,s*-.211,n=13,rows=6)
        else:
            point0=point(7.39,-8.01,12.16)
            path=[point0,point(8.73,-6.93,10.27),point(9.06,-5.21,8.08),point(10.64,-4.63,6.91)]
            ribbon(arc(path,8),lambda t:1.92-.73*t,edge,HED,radial(s*.876),1.05,trim)
            rope(through([point(3.72,-5.811,18.63),point(4.79,-5.693,17.21),
                 point(6.51,-5.16,15.32),point(8.61,-5.54,12.26)]),.321,edge,HED,6)
    # Brow bridge, broad nose, two real recessed nostrils.
    cabochon(hp(0,-1.45,14.16),Z,1.68,3.08,2.2,faceC,box=.86,n=14)
    if not stage:
        for s in [-1,1]:
            cabochon(hp(s*2.42,-5.13,15.86),radial(s*.29),3.63,1.73,2.21,faceC,-s*.212,n=13,rows=5)
            path=through([hp(s*.377,-4.378,18.82),hp(s*2.73,-3.32,18.23),hp(s*3.87,-3.77,16.94),
                   hp(s*4.49,-4.71,16.53),hp(s*4.69,-5.73,16.73)],3)
            rope(path,lambda t:.23+.38*sin(t*pi),trim,HED,6)
    center=hp(0,-3.51,16.94)
    cabochon(center,Z,3.793,1.886,2.11,faceC,box=.591 if stage else .942,n=18)
    for s in (-1,1):
        n=radial(s*.446,-.163)
        p=center+V((s*1.886,-.34,1.728))
        cabochon(p,n,1.139,.847,.43,tone('361323'),s*.17,box=.46 if stage else .84,n=11,rows=4)
        e,f,g=frame(n)
        path=[p+.432*g+1.214*powc(cos(a),.67)*e+.863*powc(sin(a),.67)*f for a in span(15,-.3,pi+.24)]
        rope(path,.319,edge if stage else gold,HED,6)
    if not stage:
        cabochon(center+V((0,-.267,1.731)),Z,1.073,1.13,.76,gold,n=12)
        # A hammered quatrefoil at the front of the lowest eave.
        p=hp(0,6.131,16.19)
        for i in range(4):
            a=i*pi/2
            v=X*sin(a)+Y*cos(a)
            leaf(p,p+v*1.48+Z*1.01,p+v*2.47,.983,gold,HED,Z,bronze,.88,6)
        pin(p+Z*.53,Z,.677,gold,n=7)
