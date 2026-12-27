"""法师军帽，独立的仪轨、刻度、流苏与镶嵌。"""
def courier():
    felt=tone('524455');edge=tone('deb68b');wood=tone('925737');page=tone('ffddb0')
    hatLining(tone('524258'))
    rows=[(0,2.789,10.273,12.556,0,0),(.084,3.68,10.68,12.86,0,0),(.37,7.19,10.95,12.59,.04,-.719),
          (.58,10.718,11.673,13.16,.45,-1.03),(.871,15.138,13.924,15.22,1.19,-1.771),(1,16.24,14.912,16.16,1.29,-1.881)]
    fn=hatCore(felt,metal,rows,1.187,.24,.816,.091,56)
    def flare(a,t=0):
        k=(cos(a*2)**2)**2
        return fn(a,1,.34+1.51*k)+Y*(1.57*k-.821)*t
    # Firm crown and three turned-up corners.
    peak=hp(1.281,21.341,-3.38)
    def roof(a,u):return flare(a,1.).lerp(peak,u)+Y*(.48*cos(8*a)-.87)*sin(pi*u)
    grating(span(48,0,TAU),[-1,-.84,-.43,-.22,0,.16,.356,.571,.739,.886,.99],
       lambda a,u:roof(a,u) if u>=0 else fn(a,.882,.013).lerp(flare(a,1.),1+u),
       lambda a,u:enamel(patina(felt,1.13),u,a,-.088*cos(a*7.8)),loop=True,finish='quilt')
    for i in range(8):
        a=TAU*i/8
        p=roof(a,0)
        highlightPath([roof(a,u)+Y*.122 for u in span(10,0,.953)],edge,.284 if i%2==0 else .153)
        if i%2==0:
            disk(p,Y,1.31,wood,.336,10)
            pin(p+Y*.181,Y,1.196,edge,n=8)
            path=[fn(a,t,.49) for t in span(7,.514,.888)]+[p]
            ribbon(path,lambda t:1.092*t+.119,wood,HED,radial(a),.485,edge)
        else:
            path=[fn(a,t,.416) for t in span(7,.511,.978)]
            ribbon(path,lambda t:.76*t+.19,patina(felt,.82),HED,radial(a),.49)
    arcLine(lambda a:roof(a,.012),0,TAU,.344,edge,48,closed=True)
    disk(peak,Y,1.973,wood,.73,10)
    pin(peak+Y*.753,Y,1.323,rubine)
    for j in range(6):
        n=radial(j*pi/3)
        leaf(peak,peak+n*2.66+Y*.37,peak+n*4.319-Y*.97,1.051,edge,HED,Y,wood,.57,6)
    # A band wound diagonally over a fan-fold of cream paper. Variable pleat length,
    # high at the right temple and very long at the left ear.
    def incline(a):return .366+.186*sin(a+.113)+.041*cos(2*a-1.)
    def top(a):return fn(a,incline(a)+.037,.752)
    def streamer(a,t):return fn(a,incline(a)+.107*t,.991+.081*sin(t*pi))
    grating(span(56,0,TAU),[-1,-.751,-.431,.07,.49,.79,1],streamer,
            lambda a,t:enamel(felt,(t+1)*.5,a,-.151*bell(t,.6)),loop=True,finish='weave')
    for t in [-1,1]:arcLine(lambda a:streamer(a,t),0,TAU,.277 if t==-1 else .346,edge,56,closed=True)
    arcLine(lambda a:fn(a,.017,.101),0,TAU,.271,wood,48,closed=True)
    for j in range(32):
        a=(2.81+j*.191)%TAU
        rope([fn(a,.026,.292),fn(a+.087,.026,.283)],.108,edge,HED,4)
    def paper(u,t):
        a=.516-u*(2.58-.26*t)-t*.34
        phase=TAU*u*13
        pleat=(1-.1*t)*(.56*cos(phase)+.21*sin(phase)+.12*cos(phase*2))
        length=2.61+9.316*u**1.86+1.011*bell(u-.55,.192)
        p=fn(a,incline(a)+.042,1.54+pleat*(.27+.73*ease(.0,.29,t))+.47*t)
        return p+Y*(-t*length+.291*pleat-.371*t*sin(phase+.54))
    U=span(91)
    def tint(u,t):
        k=TAU*u*13
        h=.74+.2*cos(k+.683)+.123*sin(2*k+.587)+.16*t-.264*bell(t,.016)
        return patina(page,h)
    grating(U,[0,.051,.16,.43,.71,.887,.965,1],paper,tint)
    for j in [0,1]:
        arcLine(lambda u:paper(u,j),0,1,.174 if j else .261,edge,91)
    for j in range(14):
        u=j/13
        rope([paper(u,t) for t in span(6)],.115,ivory,HED,4)
    for u in (0,1):rope([paper(u,t) for t in span(7)],.157,edge,HED,5)
    rope([paper(u,.0)+radial(.516-u*2.58)*.38+Y*.044 for u in U],.346,edge,HED,6)
    a=.567;n=radial(a,.036);e,f,n=frame(n)
    anchor=top(a)+n*2.112
    # Two paper ribbons behind two forked wax-red tails, a black quill, and a pressed raven.
    for j in [-1,1]:
        for t in [0,1]:
            q=anchor-e*j*(.236+.192*t)-n*(.75+t*.47)
            v=e*j*(1.06+1.417*t)-f*(6.293-1.587*t)-n*(.797*t)
            ctr=arc([q,q+e*j*(1.16+t)-f*3,q+v],8)
            def tail(u,i):
                return ctr[i]+e*u*.917+n*(.21*u+.217*cos(u*pi)+.121*sin(i*1.16))-Y*.593*abs(u)*(i/8)**7
            grating([-1,-.66,0,.71,1],list(range(9)),tail,
                lambda u,i:patina(page if t else rubine,.821+.212*cos(4.31*u)-.18*cos(i)),rev=True,finish='weave')
            for h in (-1,1):rope([tail(h,i) for i in range(9)],.082,edge if t else tone('cd3618'),HED,4)
    dark=tone('352032')
    v=anchor-n*.671
    quill([v,v+V((4.715,11.871,.386)),v+V((13.912,17.731,-4.018)),v+V((21.76,18.331,-9.831))],
                3.271,dark,edge,HED,radial(.476),25,True,tone('804437'))
    # Inner flange for the seal above the firmly attached brass buckle.
    disk(anchor-n*1.393,n,2.71,wood,1.87,14)
    disk(anchor,n,3.19,tone('8b1424'),1.21,18)
    disk(anchor+n*.753,n,2.761,tone('a22027'),.594,20)
    rim=[]
    for i in range(48):
        a=TAU*i/48
        rim.append(anchor+n*.894+(e*cos(a)+f*sin(a))*(2.846+.277*sin(a*8)+.119*cos(a*3)))
    rope(rim,.396,rubine,HED,7,closed=True)
    rope(farc(anchor+n*1.211,e,f,2.133,2.133,0,TAU,27),.243,rubine,HED,6,closed=True)
    def at(x,y,h=0):return anchor+n*(1.407+h)+e*x+f*y
    pattern=[(-1.91,.331),(-1.46,.968),(-.682,1.134),(.099,1.526),
         (1.063,1.014),(1.64,.194),(1.67,-.893),(.871,-1.541),(.166,-.781),(-.246,-.312),
         (-.67,.056),(-1.11,.44)]
    bevelPoly([at(*q) for q in pattern],n,tone('cd251d'),.317,HED,tone('f64b24'),.14,.627,True)
    for i in range(3):
        path=[at(-.741+i*.26,.389+i*.179,.24),at(.631+i*.54,.16+i*.316,.33),at(.22+i*.561,-1.41+i*.47,.21)]
        leaf(*path,.181,tone('ed472b'),HED,n,None,.211,6)
    pin(at(-.889,.712,.293),n,.164,wood,n=6)
def wizardHat():
    indigo=tone('252244');brass=tone('dd9032')
    hatLining(indigo,-4.56)
    hatCore(indigo,metal,[(0,2.34,10.41,12.12,0,0),(.36,7.31,10.62,12.84,0,0),(.69,11.16,8.88,10.41,0,-1.33),(1,14.87,1.67,2.44,0,-2.3)])
    brim=brimHat(indigo,brass,22.69,7.14,-3.69,-1.17,.69,.49,False,12)
    for t in [.38,.79]:
        arcLine(lambda a:brim(a,t,-.36),0,TAU,.23,metal,52,closed=True,look=Y)
        for j in range(12):
            a=j*pi/6
            pin(brim(a,t,-.38),-Y,.49,brass,n=6)
    # Circular sections follow a bent spine. The crown turns over at the very tip.
    stations=[(0,0,6.,-.96,12.27,13.84,0),(.18,-.62,11.72,-1.84,11.11,12.19,-.18),
              (.34,-1.46,17.8,-3.41,8.92,9.31,-.04),(.51,-1.43,24.88,-5.56,6.46,7.67,.33),
              (.66,1.17,30.61,-6.86,4.29,5.51,.88),(.76,5.11,32.53,-7.56,3.31,4.03,1.65),
              (.89,10.15,30.41,-8.96,2.33,2.79,2.16),(1,14.91,25.63,-9.31,.41,.74,2.44)]
    def cone(a,t,d=0):
        x,y,z,r,h,theta=curve(stations,t)
        q=d+.49*sin(12.61*t+3*a)*sin(pi*t)+.32*sin(7*a+6*t)*t
        return hp(x+sin(a)*(r+q)*cos(theta),y-sin(a)*(r+q)*sin(theta),z+(h+q)*cos(a))
    grating(span(34,0,TAU),sorted(set([v[0] for v in stations]+span(25))),lambda a,t:cone(a,t),
        lambda a,t:patina(indigo,.73+.16*sin(21*t+3*a)+.11*cos(8*a+14*t)),loop=True,cap=ink,finish='mantle')
    band=sweat(cone,bronze,gold,.06,.19,False)
    for i in range(23):
        a=i*TAU/23
        pin(band(a,.51,.36),radial(a),.64,gold,n=6)
    for t in [.251,.689,.82,.932]:
        arcLine(lambda a:cone(a,t,.09),0,TAU,.184,gold,34,closed=True)
    for j in range(6):
        paths=[]
        for t in span(25,.204,.696):
            a=j*TAU/6+t*1.41-.63
            paths.append(cone(a,t,.124))
        rope(paths,.111,brass,HED,4)
        for i in [3,9,16,22]:
            n=radial(j*TAU/6+i*.027-.32)
            rosette(paths[i],n,.88 if i!=9 else 1.39,metal,points=5,shape=.28)
    p=cone(0,.167,.823)
    disk(p,Z,3.71,brass,.75,16)
    disk(p+Z*.47,Z,3.06,indigo,.54,16)
    rosette(p+Z*.92,Z,2.92,gold,points=8,shape=.414,jewelColor=jewel)
    hoop(p+Z*.91,Z,3.36,gold,.22)
    p=cone(0,1)
    pin(p,Z,.821,gold)
    links([p-Y*1.21*i for i in range(6)],.16,metal)
    rosette(p-Y*8.82,Z,3.21,gold,points=8,shape=.344,jewelColor=jewel)
def admiral():
    blue=tone('33498e');edge=sil
    hatLining(blue,-5.21)
    hatCore(blue,edge,[(0,2.89,10.45,12.6,0,0),(.35,7.41,11.47,13.36,0,0),(.767,13.94,10.42,10.87,0,-1.41),(1,16.51,1.03,2.14,0,-2)])
    for s in (-1,1):
        # Front and rear turned-up leaves of the bicorne join at the tip of each ear.
        def p(u,t,d=0):
            k=abs(u)
            a=pi*(1-u)*.5
            x=(15.11+5.19*t)*u
            h0=3.86+.97*cos(5*u)+1.16*k**3
            h1=7.88+14.51*bell(u,.441)+3.74*k**6
            z=s*(sin(a)**.59*(13.88+.89*sin(pi*t))+d+1.15*bell(u,.73)*sin(pi*t)) -1.
            return hp(x,lerp(h0,h1,t),z)
        grating(span(44,-1,1),span(10),lambda u,t:p(u,t),
            lambda u,t:enamel(blue,t,u*pi,.17*bell(t-.61,.11)),rev=s<0,finish='weave')
        for t in [0,1,.891]:
            rope([p(u,t,.11) for u in span(44,-1,1)],.47 if t!=.891 else .16,edge,HED,6)
        for u in [-1,1]:
            rope([p(u,t,.11) for t in span(7)],.49,edge,HED,5)
        for side in [-1,1]:
            path=[p(u*side,.21+1.77*u**2,.19) for u in span(13,.066,.612)]
            ribbon(path,lambda t:.12+.47*sin(t*pi),edge,HED,Z*s,.31)
        g=V((0,HY+12.71,s*16.92-1.03))
        disk(g-s*Z*.84,Z*s,3.74,patina(blue,.71),.51,18,aspect=1.18)
        g+=Z*s*.93
        for side in (-1,1):
            path=[g+V((side*(3.23+(.72+.32*sin(3.09*t))*cos(pi*t)),(-3.62+7.24*t),.63*s)) for t in span(11)]
            rope(path,.234,sil,HED,5)
            pin(path[0],Z*s,.48,sil)
            pin(path[-1],Z*s,.48,sil)
            q=[g+V((side*(2.66+1.94*t),lerp(1.7,5.8,t),-s*1.3*t)) for t in span(7)]
            leaf(q[0],q[3]+Y*1.27,q[-1],.674,sil,HED,Z*s)
        # Hourglass frame, triangular chambers and a narrow throat of coloured sand.
        for j in (-1,1):
            disk(g+Y*j*3.16,Y,2.37,edge,.79,12,aspect=.51)
            start=len(B.pts)
            forglass=[(0,.249),(.21,.36),(.57,1.54),(.78,1.77),(1,1.36)]
            def sand(a,t):
                r=curve(forglass,t)[0]
                return g+Y*(j*t*2.94)+r*radial(a)
            grating(span(10,0,TAU),[k for k,r in forglass],sand,
                lambda a,t:patina(sky,1.21+.28*cos(3*a)+.33*t),loop=True,rev=j<0,cap=sky,finish='hide')
            B.glass.append((start,len(B.pts)))
            path=[g+X*(2.09*j)+Y*v for v in [-3.04,-.67,.67,3.04]]
            rope(path,.229,sil,HED,5)
        pin(g+Y*3.91,Z*s,.69,edge)
    p=hp(11.96,8.28,10.43)
    for i in range(3):
        path=[p,p+V((3.01*i-2.77,6.89,1.04)),p+V((6.*i-4.1,11.07-1.8*i,-3.84)),p+V((4.1*i-2.94,13.17-1.03*i,-6.72))]
        quill(path,1.67,sky,edge,n=9)
    for i in [0,1]:
        pearlLine(p+X*1.34,p+V((8.93,-6.06-i*2.96,-5.37)),p+V((6.87,1.4,-10.56)),pearl,.57,11)
    disk(p,radial(.74),2.51,blue,.81,14)
    hoop(p+Z*.52,radial(.74),2.43,edge,.34)
    pin(p+Z*.67,radial(.74),1.12,pearl)
    fringe(p-Y*1.59,radial(.68),6.61,sil,edge,1.02)

def twoMirrors():
    lavender=tone('9987c2');magenta=tone('a51c99');edge=tone('eedaf7')
    carapace(tone('47265e'),6,lavender,True)
    darkInner(ink)
    aventail(tone('652952'),lavender,2,True)
    # The inner surface closes the gap. Zigzag stations form eye vents and cheek planes.
    xs=[0,1.84,4.81,7.59,9.64,10.99,10.54]
    zs=[15.26,14.01,12.37,9.98,6.23,1.62,-2.47]
    lo=[-13.91,-11.79,-9.46,-7.37,-5.64,-4.39,-1.96]
    hi=[15.54,14.91,12.84,10.24,8.29,7.36,6.34]
    slit=[-.74,-.64,-.04,.91,2.21,2.63,2.8]
    width=[0,0,.89,.62,0,0,0]
    def pt(i,j,s,d=0):
        r=xs[i];h=slit[i]
        top=h+width[i];base=h-width[i]
        hs=[lo[i],lerp(lo[i],base,.46)+.61*(i%2),base,top,lerp(top,hi[i],.41)-1.26*(i%2),
            lerp(top,hi[i],.68)+.43*(i%2),hi[i]]
        q=[.819,.981,1,1,1.076,.966,.816][j]+.031*(i%2)
        if i==0:q=[.852,1.063,1.107,1.107,1.044,.918,.676][j]
        return hp(r*q*s,hs[j],-1.37+q*(1.37+zs[i]))+radial(s*i*.282)*d
    for s in [-1,1]:
        c=lavender if s<0 else magenta
        base=sil if s<0 else tone('de319b')
        for j in [0,1,3,4,5]:
            for i in range(6):
                pts=[pt(k,t,s) for k,t in [(i,j),(i+1,j),(i+1,j+1),(i,j+1)]]
                if (i+j)%2:pts=pts[1:]+pts[:1]
                n=radial(s*i*.3)
                p=sum(pts,V())*.25+n*(.429+.36*sin(i*2.12+j+.74))
                start=len(B.pts)
                ix=[B.pt(x,HED) for x in pts]+[B.pt(p,HED)]
                for k in range(4):
                    v=.91+.27*sin(j*21.7+i*14.07+k*1.297)+.161*cos(i*2.63-k*1.797)+.074*j
                    colors=[patina(c,v*.76),patina(c,v*1.16),patina(c,v+.15*sin(k*2))]
                    if (i*71+j*7+k)%17==0:colors[2]=pearl
                    B.face([ix[k],ix[(k+1)%4],ix[4]],colors,True,s<0)
                B.glass.append((start,len(B.pts)))
        for i in [0,2,4,6]:
            if i==0 and s<0:continue
            paths=[[0,1,2],[3,4,5,6]] if width[i]>0 else [[0,1,3,4,5,6]]
            for line in paths:
                rope([pt(i,j,s,.056) for j in line],.126 if i!=6 else .29,edge,HED,5)
        for j in [0,2,3,4,6]:
            path=[pt(i,j,s,.086) for i in (range(1,5) if j==2 else range(7))]
            rope(path,.119 if j==4 else .215,patina(edge,.86 if j==2 else 1.13),HED,5)
        path=[pt(i,2,s,-1.33)+Y*1.03 for i in range(5)]
        ribbon(path,1.71,pit,HED,lambda t:radial(s*t*1.22),.71)
        p=hp(10.62*s,1.86,3.71)
        n=radial(s*1.14)
        for j in range(3):
            root=p+V((1.21*j*s,1.91,-1.71*j))
            v=V((s*(8.43-j*2.11),18.71-j*3.16+(4.1 if s>0 else -1.61),-5.-j*1.84))
            iceSpike(root,v,n,4.29-.68*j,c if j!=1 else base,n=4)
            blade=V(n).cross(v).normalized()*3.97
            for u in [1,-1]:
                path=[root,root+v*.535+u*blade,root+v]
                rope(path,.17,edge,HED,5)
        pts=[p+n*.67+Y*4.91,p+n*.73+V((s*1.36,0,-3)),p+n*.67-Y*4.91,p+n*.73+V((-s*1.36,0,3))]
        bevelPoly(pts,n,ink,.86,edge=edge)
        gemcut(p+n*1.47,n,2.11,base,1.8,4,seat=edge)
        for j in range(3):
            p1=pt(5,j+3,s)
            p2=ringp(s*(pi-.126),2.71+j*2.76,10.69-.49*j,13.21-.51*j)
            path=arc([p1,hp(12.11*s,1.26+2.61*j,-9.72),hp(6.39*s,-1.59+2.63*j,-15.64),p2],10)
            ribbon(path,.84,c,HED,lambda t:radial(s*(1.47+t*1.53)),.38,edge)
    gemcut(hp(0,5.57,15.78),Z,1.81,magenta,2.26,4,seat=edge)
def regaliaVeil(c,edge,low=-12.2,front=.797,pleats=9,many=False,sheer=False):
    def at(a,t,d=0):
        fade=sat((1-t)*1.23)
        alpha=front+.046+.17*t
        arg=lerp(alpha,TAU-alpha,a)
        u=abs(sin(arg))
        q=1.28*sin(pleats*a*TAU+.89*t)**3*(1.06-.51*t)
        m=sin(pi*a)
        r=10.86+4.97*fade**2+q+d
        h=lerp(low+.86*cos(pleats*a*TAU)+2.51*u+2.22*sin(a*pi*3),6.1,t)
        return ringp(arg,h,r,r+2.03,-2.16)
    def col(a,t):
        q=.774+.21*sin(a*TAU*pleats+.89*t)-.18*t+.05*sin(12*a+5*t)
        return patina(c,q)
    grating(span(pleats*6),[0,.021,.042,.07,.11,.16,.25,.34,.44,.57,.69,.82,.91,1],lambda a,t:at(a,t),col,finish='mantle')
    for v in [0,.097] if not many else [0]:
        rope([at(a,v,.167) for a in span(pleats*6)],.254 if not v else .129,edge,HED,5)
    for a in [0,1]:
        path=[at(a,t,.09) for t in span(14)]
        rope(path,.316,edge,HED,6)
    if not many:
        for j in range(pleats):
            a=(j+.27)/pleats
            p=at(a,.221,.23)
            rosette(p,radial(lerp(front,TAU-front,a)),.967,edge,points=4)
    return at
def scrollHat():
    red=tone('a72335');nightBlue=tone('2a1b47');goldLeaf=tone('f5aa31')
    regaliaVeil(red,goldLeaf,-17.41,.67,8)
    hatLining(nightBlue,-5.1)
    crown=hatCore(nightBlue,goldLeaf,[(0,2.56,11.21,12.8,0,0),(.11,4.41,11.74,13.01,0,0),(.31,7.21,10.65,12.34,0,0),
        (.68,12.21,11.21,13.67,0,-.63),(.934,15.81,13.06,14.62,0,-.5),(1,16.91,13.64,15.24,0,-.33)],square=.83)
    sweat(crown,red,metal,.048,.266)
    for i in range(7):
        a=i*TAU/7
        p=crown(a,.47,.48);g=radial(a)
        hoop(p,g,3.89,goldLeaf,.236,n=14)
        rosette(p+g*.38,g,3.97,goldLeaf,points=8 if i==0 else 4,shape=.29,jewelColor=rubine,ratio=1.21)
        path=[crown(a+.1+t*.65,.72+.059*cos(t*8.1+i),.331) for t in span(11)]
        rope(path,.106,metal,HED,4)
        for j in [0,5,11]:pin(path[j],radial(a+.35),.39,metal,n=5)
    # A wide lacquered tablet with clipped corners. A star chart is inset into the upper surface.
    pp=hp(0,17.24,.94)
    pts=[V((x,0,z)) for x,z in [(-13.77,-17.66),(-15.1,-16.33),(-15.1,18.41),(-13.65,19.81),(13.65,19.81),(15.1,18.41),(15.1,-16.33),(13.77,-17.66)]]
    bevelPoly([pp+p for p in pts],Y,red,1.98,edge=metal,bevel=.072)
    for k in [.848,.93]:
        rope([pp+p*k+Y*1.161 for p in pts]+[pp+pts[0]*k+Y*1.161],.14,goldLeaf,HED,5,look=Y,closed=True)
    p=pp+Y*1.33
    for j in [4,7.88,11.31]:hoop(p,Y,j,goldLeaf,.132,n=32)
    rosette(p+.147*Y,Y,9.22,goldLeaf,points=8,shape=.24,jewelColor=goldLeaf)
    for i in range(12):
        a=i*pi/6
        u=radial(a)
        path=[p+u*10.57,p+u*12.43]
        rope(path,.161,goldLeaf,HED,5)
        pin(p+u*11.32,Y,.42,ivory)
    for x in range(-5,6):
        p=pp+X*(x*2.62)-.71*Y+Z*19.11
        q=p-Y*(6.97+3.3*abs(x/5)**3+2.01*(1-abs(x/5)))
        rope([p,q],.134,bronze,HED,4)
        for i in range(5):
            t=(i+.32)/5.
            pin(p.lerp(q,t),Y,.587 if i!=3 else .41,goldLeaf if i!=2 else rubine,n=6,depth=1)
        pin(q,Y,.84,gold,n=7,depth=1.14)
    for s in [-1,1]:
        for j in range(2):
            a=s*(1.21+.43*j)
            p=crown(a,.19,.87)
            fringe(p,radial(a),9.11+4.12*j,red,goldLeaf,1.21)

def silkLion():
    amber=tone('f5a032');cream=tone('f4ddbc');gild=tone('e48b1f')
    jade=tone('53c5a7');crimson=tone('c72623')
    darkInner()
    carapace(cream,7,gild,True)
    regaliaVeil(cream,gild,-16.71,.56,11,True)
    beastFace(cream,amber,1)
    def fold(a,t):
        return ringp(a,4.36+t*4.07+.63*cos(4*a),13.41-3.51*t,15.23-3.48*t,-1.86)
    grating(span(36,.581,TAU-.581),[0,.216,.611,.891,1],fold,lambda a,t:enamel(amber,t,a),finish='steel')
    for t in [0,.782,1]:
        arcLine(lambda a:fold(a,t),.581,TAU-.581,.258,gild if t!=.782 else ivory,36)
    for i in range(11):
        a=.63+i*.497
        pin(fold(a,.48)+radial(a)*.219,radial(a,.81),.591,amber,n=6)
    for s in (-1,1):
        # cloud eyebrows taper up into the two crests
        for i in range(3):
            p=hp((1.81+1.83*i)*s,2.39+i*2.1,12.96-1.95*i)
            qs=[p,p+V((s*3.81,4.29,-1.87)),p+V((s*5.87,2.69,-2.34)),p+V((s*9.76,6.87-i*.26,-4.26)),
                p+V((s*10.97,10.14+i*.26,-5.96))]
            path=arc(qs,16)
            n=radial(s*.57,.22)
            rope(path,lambda t:(1.91-.19*i)*(.43+.86*sin(pi*t)**.72)*(1-.81*t**5),amber if i==0 else cream,HED,9,look=n)
            path=[q+n*(1.96-.39*i)*(.53+.69*sin(pi*t)**.72)*(1-.81*t**5)+Y*.34 for t,q in zip(span(16),path)]
            rope(path,lambda t:.07+.46*sin(pi*t)**.86,cream if i==0 else gild,HED,6)
        # ear of brushed silk, gilt whisker travelling over its cheek
        p=hp(s*10.37,-3.04,3.27);n=radial(s*1.207)
        for i in range(4):
            center=p+n*1.63+V((.81*cos(i*1.47)*s,2.18*cos(i*1.57),3.14*sin(i*1.57)))
            pin(center,n,3.63 if i else 4.36,cream,n=11,depth=.817)
            e,f,g=frame(n)
            curls=[center+g*(3.16-.67*t)+2.86*t*(e*cos(8.17*t)+f*sin(8.17*t)) for t in span(18,.091,1)]
            rope(curls,lambda t:.41+.18*t,bone,HED,6)
        path=arc([hp(s*3.1,-6.94,16.1),hp(s*7.9,-.86,14.81),hp(s*10.92,-10.03,11.46),hp(s*13.63,-5.24,8.66)],12)
        e=path[-1];ps=path+[e+V((s*r*cos(a),.72+r*sin(a),-.26*r)) for r,a in [(1.91,-.23),(1.79,.47),(1.57,1.15),(1.48,1.87),(1.31,2.62),(1,3.32),(.79,4.19),(.65,5.2)]]
        rope(ps,lambda t:.33+.32*(1-t),amber,HED,7)
        p=hp(s*11.57,-7.34,8.81)
        wrappedKnot(p,radial(s*.738),crimson,2.46,center=amber)
        pin(p-Y*2.36,Z,1.07,jade)
        fringe(p-Y*3.,radial(s*.62),8.95,crimson,amber,2.01,strands=6)
        for j in range(3):
            a=s*(.21+j*.207)
            b=capSurf(a,.69,-.86)
            pin(b+radial(a,.82)*1.52,radial(a,.82),1.81,gild,n=8)
            h=[b,b+V((2.91*s,3.51,-2.27)),b+V((4.34*s,4.07,-4.56)),b+V((4.94*s,8.51-1.32*j,-8.78))]
            sweepHorn(h,1.51-j*.09,cream,n=11,sides=7,trim=amber,tip=amber)
    p=hp(0,7.86,12.79)
    n=V((0,.31,1)).normalized()
    for j in (-1,1):wrappedKnot(p+X*j*2.86-Y*.59,n,crimson,2.38,center=amber)
    disk(p,n,3.19,gild,.918,16)
    gemcut(p+n*.81,n,2.92,jade,1,11,seat=amber)
    for j in [-1,1]:pin(p+n*1.22+Y*j*3.29,n,.79,crimson)
def mysticEye(p,n,r,colour,edge,w=HED):
    e,f,z=frame(n)
    disk(p,n,r*.83,ink,r*.34,12,w,.64)
    for s in (-1,1):
        curve=[p+z*r*.16+e*(r*t)+f*s*r*.59*(1-t*t) for t in span(12,-1,1)]
        ribbon(curve,lambda t:r*(.03+.071*sin(t*pi)),edge,w,z,r*.128)
        for i in [-1,1]:
            q=p+e*i*r*.56+f*s*r*.455
            leaf(q,q+f*s*.163*r,q+e*i*.206*r+f*s*.338*r,.065*r,edge,w,z,n=4)
    gemcut(p+n*(.19*r),z,.491*r,colour,1.23,8,w,edge)
    pin(p+n*(.563*r),n,r*.149,ink,w,n=7)
    pin(p+n*(.699*r)+f*r*.102-e*r*.05,n,r*.071,pearl,w,n=5)
def heavenly():
    plum=tone('3e2356');violet=tone('64276e');amber=tone('e1a135')
    hatLining(plum,-7.16)
    carapace(plum,8,amber)
    regaliaVeil(plum,amber,-17.21,.841,8,True)
    def brim(a,t,d=0):
        r=lerp(24.76,6.21,t)
        return ringp(a,6.48+8.45*t**.81+d+.43*sin(16*a)*sin(pi*t)**.76,r,r+.54)
    for s in [1,-1]:
        grating(span(64,0,TAU),[0,.051,.162,.26,.45,.62,.76,.891,1],lambda a,t:brim(a,t,.27*s),
          lambda a,t:enamel(violet if s<0 else plum,t,a,.121*sin(16*a)),loop=True,rev=s<0,finish='steel')
    for i in range(16):
        a=i*TAU/16
        path=[brim(a+.304*sin(t*1.68),t,.314) for t in span(9)]
        rope(path,lambda t:.113+.11*t,amber,HED,5)
        path=[brim(a,t,-.27) for t in span(8)]
        rope(path,.12,amber,HED,4)
        if i%2==0:
            pin(brim(a,.057,.43),radial(a,1.49),.774,gold,n=6)
    for t,r in [(0,.45),(.15,.145),(.639,.22),(1,.52)]:arcLine(lambda a:brim(a,t,.149),0,TAU,r,amber,64,closed=True)
    p=hp(0,15.178,-1.37)
    disk(p,Y,6.03,plum,.877,24)
    hoop(p+Y*.48,Y,6.53,amber,.64,n=28)
    hoop(p+Y*1.77,Y,8.69,amber,.68,n=32)
    for i in range(8):
        a=i*pi/4;u=radial(a)
        leaf(p+u*5.93,p+u*7.31+Y*2.19,p+u*10.67+Y*2.19,1.08,gold,HED,Y)
        if i%2==0:rosette(p+u*8.644+Y*1.94,u,2.28,metal,points=4,shape=.29)
    for s in [-1,1]:
        n=radial(s*1.37)
        p=ringp(s*1.37,3.77,14.68,15.73)
        gemcut(p,n,2.46,jewel,1.36,6,seat=metal)
        for i in range(2):
            a=s*(1.09+.57*i)
            q=brim(a,0)
            path=arc([p,p.lerp(q,.57)-Y*(10.-1.31*i),q],8)
            rope(path,.124,gold,HED,4)
            for pt in path:pin(pt,n,.423,metal,n=5)
            rosette(path[4]-Y*1.67,n,1.73,metal,points=4,shape=.28,ratio=1.31)
        q=ringp(s*1.14,1.94,12.51,13.19)
        fabricTail([q,q+V((s*1.49,-5.32,1.74)),q+V((-s*1.94,-11.81,3.49)),q+V((s*.86,-19.82,.42))],
                   1.77,violet,gold,radial(s*.81))
    mask=necker(plum,gold,True,-2.419,-18.69,2,fall=.52)
    for s in [-1,1]:
        for i in range(3):
            a=s*(.11+.218*i)
            rope([mask(a*(.88+.17*t),t,.26) for t in span(12)],.201 if not i else .106,gold if not i else violet,HED,5)
    rosette(mask(0,.196,.4),Z,1.447,metal,points=4,shape=.38,ratio=1.67,jewelColor=jewel)
    p=hp(0,4.51,12.91)
    for s in [-1,1]:
        path=arc([p+X*2.11*s,p+V((s*9.3,6.89,-2.64)),p+V((s*14.5,4.69,-10.79)),ringp(s*1.36,3.77,14.61,15.16)],15)
        ribbon(path,lambda t:.24+.9*sin(t*pi),amber,HED,lambda t:radial(s*t*1.32),.43)
    mysticEye(p,Z,4.69,jewel,metal)

def mageHat(k):[courier,wizardHat,admiral,twoMirrors,scrollHat,silkLion,heavenly][k-1]()
