"""四款展品专用雕刻。每层鳞、眼眶、衔铁和托爪均在蒙皮之前生成。"""
redHot=tone('ef3a27')
gilt=tone('f9a131')
amber=tone('ffdc72')
carmin=tone('ad1022')
wine=tone('480e24')
velvet=tone('16132b')
frost=tone('d8edff')
def wyrmHorn(ctrl,r,w):
    # A spiralling, double-curved black horn. The cladding lips are integral to each flute.
    ps=arc(ctrl,40);frames=[]
    for i,p in enumerate(ps):
        d=(ps[min(i+1,40)]-ps[max(0,i-1)]).normalized()
        old=frames[-1][0] if frames else Z
        x=(old-d*old.dot(d)).normalized()
        frames.append((x,d.cross(x)))
    def outer(a,i,pad=0):
        t=i/40
        u,v=frames[i]
        h=r*(1-.992*t)**.748*(1+.11*sin(pi*t))
        fm=1+.063*cos(5*a+4*t)+.061*sin(16*pi*t+.712*sin(a))
        return ps[i]+(u*cos(a)*.87+v*sin(a))*(fm*h+pad)
    def color(a,i):
        t=i/40
        c=colorMix(tone('211625'),tone('39253a'),t)
        c=colorMix(c,redHot,ease(.691,.982,t))
        return patina(c,.85+.187*sin(a*4-1.447*t)+.233*bell(sin(a+1.71*t),.24)+.154*sin(16*pi*t))
    grating(span(16,0,TAU),list(range(41)),outer,color,w,True,cap=ink,finish='steel')
    for j in range(8):
        i=2+4*j
        def rim(a,k):
            # wrap a chevron band through a pair of samples
            u= .43+.23*cos(a*3+t0)
            return outer(a,i+k[0],k[1]).lerp(outer(a,i+1+k[0],k[1]),u)
        t0=j*.71
        c=gilt if j==0 or j==6 else tone('584159')
        stations=[(-1,-.26,.4),(0,.22,.77),(0,.38,1.29),(1,.24,.94),(1,-.38,.39)]
        grating(span(15,0,TAU),list(range(5)),lambda a,b:rim(a,stations[b]),
               lambda a,b:patina(c,stations[b][2]+.19*cos(4*a)),w,True)
    return ps
def wyrmFace(s,p,lid):
    # recessed ember, dark slit and sharp rim under the sculpted brow
    k=.50
    eye=lid(k,.467,-.437)
    g=radial(s*.62,.33);e,f,g=frame(g)
    a=e*s*.919+f*.364;a.normalize()
    b=V((-a.y*g.z+a.z*g.y,a.x*g.z-a.z*g.x,-a.x*g.y+a.y*g.x)).normalized()*s
    pts=[eye+a*t+b*h for t,h in [(-2.2,-.31),(-.59,.51),(.69,.54),(2.47,.36),(.57,-.45),(-.23,-.63)]]
    bevelPoly(pts,g,redHot,.26,HED,tone('ad261d'),.11,.61)
    gemcut(eye+g*.324,g,.41,amber,1.411,4,HED,simple=True)
    # bevelled jaw prongs curl around the dark inner lining
    q=p(.82,.052,.285)
    end=hp(s*6.79,-13.84,12.57)
    path=arc([q,hp(s*13.26,-5.47,11.36),hp(s*9.94,-9.79,12.179),end],17)
    ribbon(path,lambda t:1.577*(.031+(1-t)**.56),gilt,HED,radial(s*.78),1.22,bronze,fold=.86)
    sweepHorn([path[2],path[2]-Y*1.14+X*s*2.59,hp(s*13.89,-7.537,9.41)],1.038,gilt,n=9,sides=7,tip=amber)
    # flared nostril housings
    q=p(.151,.13,.27)
    n=radial(s*.687,.91)
    disk(q,n,.686,bronze,.55,9,HED,1.536)
    disk(q+n*.303,n,.493,pit,.117,9,HED,1.394)
    for j in range(2):
        a=.67+.136*j
        path=[p(a+.217*t,.664+.245*t-.071*j,.361) for t in span(8)]
        ribbon(path,lambda t:.77*(.031+sin(t*pi)**.663),carmin,HED,radial(s*.921,.67),.789,gilt)
def wyrmNeck(surf):
    # The articulated nape tiles fan out across the skull, with free points over the mail.
    for i in reversed(range(5)):
        def mantle(u,t,d=0):
            a=pi+u*(1.69+.26*t)
            h0=13.25-3.773*i
            h=h0-(6.03-1.676*abs(u))*t+1.728*abs(sin(u*3.17))-.66*u*u
            taper=1.-.17*(1-t)**2-.173*ease(.834,1,t)*bell(u,.294)
            r=(11.12+.98*sin(pi*t)+1.37*t-.14*i)*taper
            dz=(12.51+2.57*t-.23*i)*taper
            return ringp(a,h,r+d,dz+d,-1.71)
        g=lambda u:radial(pi+1.87*u,.179)
        us=span(30,-1,1)
        grating(us,[0,.19,.43,.65,.84,.96,1],mantle,
            lambda u,t:patina(carmin,.44+.51*t+.31*bell(u,.078)+.151*abs(sin(4*u))+.37*bell(t-.866,.18)),HED,rev=True,finish='lacquer')
        grating(us,[0,.36,1],lambda u,t:mantle(u,1,-t*.71)+Y*t*.49,lambda u,t:patina(wine,1.1-.55*t),HED)
        rope([mantle(u,1,.097) for u in us],.154,gilt,HED,5)
        for s in (-1,1):
            path=[mantle(s*t*.71,.955-.437*t,.199) for t in span(9)]
            ribbon(path,lambda t:.435-.392*t,gilt,HED,lambda t:g(s*t*.67),.286)
            q=hp(s*9.91,9.11-i*3.92,3.91)
            end=hp(s*(15.28-i*.21),12.48-i*5.98,-13.33)
            path=arc([q,hp(s*15.43,11.86-4.346*i,-.09),hp(s*15.18,11.44-4.73*i,-5.72),end],12)
            ribbon(path,lambda t:(3.331-.316*i)*(.05+sin(t*pi)**.77)*(1.38-.89*t),
                redHot if i==0 else carmin,HED,radial(s*1.596,.13),1.884,bronze)
            ribbon([path[j]+X*s*(.65+1.029*sin(j*pi/12)) for j in range(2,12)],lambda t:.115+.146*sin(pi*t),gilt,HED,radial(s*1.51),.21)
    for j in range(3):
        n=V((0,1,.51-.631*j)).normalized()
        p=hp(0,14.67-1.17*j,3.08-4.71*j)
        leaf(p,p+Y*3.228-Z*1.89,p+Y*(6.54-j*.52)-Z*(4.86+2.11*j),2.88,carmin,HED,n,gilt,1.166,8)
def wyrmMantle(a):
    # A moulded dragon head wraps the shoulder cap. Local front is turned out from the sternum.
    s=a.s;w=a.w
    G=V((s*.53,0,.848)).normalized();E=V((s*G.z,0,-.53))
    hub=a.at(.56,.484,.09)
    scale=.943 if F else 1.044
    def pt(x,y,z):return hub+(E*x+Y*y+G*z)*scale
    sec=[(-9.,6.2,3.71,1.59),(-5.,7.43,4.53,2.14),(-1.,6.87,4.39,1.81),
         (2.,5.527,3.18,1.67),(5.,3.087,2.28,1.31),(8.,2.16,1.77,.572),(9.52,1.38,1.131,-.388),(10.124,.366,.731,-1.36)]
    def cranium(t,z):
        rx,ry,y=curve(sec,z)
        k=ry*powc(cos(t),.728)
        return pt(rx*sin(t),y+k+.39*cos(t*4),z)
    grating(span(18,0,TAU),[q[0] for q in sec],cranium,lambda t,z:patina(carmin,.845+.28*cos(t)+.111*sin(t*4.)),w,True,rev=s>0,cap=wine,finish='scales')
    for side in [-1,1]:
        n=E*side*.81+G*.59
        q=pt(side*5.34,1.868,3.08)
        disk(q,n,1.53,pit,.844,8,w,.541,angle=.05)
        gemcut(q+n*.62,n,1.03,amber,.627,4,w,seat=bronze,simple=True)
        path=arc([pt(1.36*side,2.14,8.34),pt(5.14*side,3.654,3.318),pt(8.39*side,5.643,-.78),pt(8.94*side,7.58,-5.11)],13)
        ribbon(path,lambda t:.094+1.64*sin(pi*t)**.73,redHot,w,n,.965,gilt)
        path=arc([pt(.0,-1.71,9.977),pt(3.64*side,-.331,7.831),pt(4.62*side,-.176,2.3),pt(7.341*side,.194,-1.784)],13)
        ribbon(path,lambda t:.19+.479*sin(pi*t),gilt,w,n,.61)
        jaw=arc([pt(5.23*side,-.74,-.83),pt(5.07*side,-3.39,3.49),pt(2.13*side,-3.95,6.091),pt(.36*side,-3.166,7.87)],11)
        ribbon(jaw,lambda t:.31+.69*sin(t*pi),wine,w,n,.83,gilt)
        for j in range(2):
            q=path[3+j*3]
            sweepHorn([q,q-Y*1.28+G*1.13,q-Y*(2.79-j*.867)+G*.175],.717-.17*j,amber,w,n=6,sides=6)
        p=pt(3.64*side,4.314,-.84)
        sweepHorn([p,p+Y*4+E*side*3-G,p+Y*5.823+E*side*3.321-G*7.325,p+Y*10.241+E*side*1.636-G*9.93],
            2.631,charcoal,w,bands=4,trim=gilt,n=16,sides=9,tip=redHot)
        for j in range(3):
            q=pt(4.316*side,2.783-j*1.85,1.18)
            leaf(q,q+E*side*4.81+Y*2-G*4.15,q+E*side*(6.89+j*.27)+Y*(3.57-j*1.71)-G*10,
                 2.341,carmin,w,n,gilt,1.081,6)
    for j in range(4):
        z=8.717-j*3.12
        h,r,y=curve(sec,z)
        q=pt(0,y+r+.37,z)
        g=(Y+G*(.51-.111*j)).normalized()
        bevelPoly([q-G*2.86,q+E*(1.71+.32*j),q+G*2.11-Y*.64,q-E*(1.71+.32*j)],g,redHot,.83,w,gilt,.179,.681)
    bevelPoly([pt(0,-1.58,9.83),pt(-3.71,-1,4.33),pt(-4.63,-1.14,-3.146),pt(4.63,-1.14,-3.146),pt(3.71,-1,4.33)],-Y,ink,.744,w,bronze)
    for j in range(3):
        q=a.at(1.584,.56-j*.18,.38)
        leaf(q-Y*1.49,q+E*3.68-G*2.7,q+E*(4.55+j*.492)-G*6-Y*(2.32+j*1.88),2.96,carmin,w,E,gilt,1.081,7)
