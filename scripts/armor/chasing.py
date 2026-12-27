"""头部与全身共用的锻件、雕羽、流苏及织物。"""
def highlightPath(path,c,width=.24,w=HED,look=Z):
    rope(path,width,c,w,5,False,look,False,.22)
def channel(p,q,r,c,w=HED,width=.21,n=8):
    rope(arc([p,q,r],n),lambda t:width*(.21+.79*sin(t*pi)**.52),c,w,5)
def hoop(p,normal,r,dye,width=.25,w=HED,aspect=1,n=18,begin=0,end=TAU,up=Y):
    e,f,g=frame(normal,up)
    rope(farc(p,e,f,r,r*aspect,begin,end,n),width,dye,w,5,look=g,closed=abs(end-begin-TAU)<1e-4)
def links(pts,thick,dye,w=HED,flat=False):
    ps=[V(p) for p in pts]
    for i,(a,b) in enumerate(zip(ps,ps[1:])):
        m=(b-a).normalized()
        norm=(Z-m*Z.dot(m)).normalized()
        if norm.length<.1:norm=X
        norm=Quaternion(m,((i%2)-.5)*(1.25 if flat else 1.76))@norm
        r=.395*(b-a).length
        hoop((a+b)*.5,norm,r,dye,thick,w,1.61,8,up=m)
def fringe(center,normal,length,dye,cap=None,width=1.19,w=HED,strands=8):
    # Tied tassel with bell-shaped ferrule and individually combed cords.
    e,f,z=frame(normal)
    p=V(center);axis=Y
    cap=cap or metal
    def at(t):return p-Y*t*length+z*length*.16*(t*t)
    prof=[(0,.11),(.08,.38),(.23,.49),(.38,.49),(.44,.68),(.64,.77),(.98,1.),(1,.94)]
    def fn(a,t):return at(t)+(e*sin(a)+z*cos(a))*curve(prof,t)[0]*width
    grating(span(12,0,TAU),[t for t,_ in prof],fn,lambda a,t:patina(dye,.74+.18*sin(a*6.5)-.31*bell(t-.44,.06)),w,True,True,False,True)
    for j in range(strands):
        a=j*TAU/strands
        ps=[fn(a+.178*t,t) for t in [.33,.47,.62,.86,1+.031*sin(3*j)]]
        rope(ps,lambda t:width*(.075+.19*t-.096*t**5),patina(dye,.84+.18*(j%2)),w,4,metallic=False)
    pin(at(.11),z,width*.67,dye,w)
    for t in [.221,.35]:
        q=at(t)
        disk(q,Y,width*(.77 if t>.27 else .69),cap,length*.087,9,w)
    pin(at(.26)+z*width*.63,z,width*.24,cap,w)
def sweepHorn(anchors,diam,c,w=HED,look=Z,bands=0,trim=None,n=18,sides=10,broken=False,tip=None,bulge=0):
    """Concentric curved horn plates and a continuous sharp tip."""
    trim=trim or metal;ps=arc(anchors,n)
    frame0=[]
    for i,p in enumerate(ps):
        t=i/n;d=(ps[min(n,i+1)]-ps[max(i-1,0)]).normalized()
        ref=frame0[-1][1] if i else V(look)
        if abs(ref.dot(d))>.99:ref=d.orthogonal()
        a=ref.cross(d).normalized()
        b=d.cross(a).normalized()
        frame0.append((a,b))
    def radius(t):
        return diam*((1-.97*t)**.81+bulge*sin(pi*t))*(1+.046*cos(bands*TAU*t) if bands else 1)
    def wall(a,i):
        b,g=frame0[i]
        r=radius(i/n)
        m=(1-.21*abs(cos(a)))*(1+.044*cos(a*5))
        if broken and i==n:r+=diam*.31
        return ps[i]+(b*cos(a)+g*sin(a))*r*m
    def dye(a,i):
        t=i/n
        v=.78+.18*sin(3*a+t*4)+.095*cos(a*7)+.18*sin(a)+.19*t+.074*cos(t*bands*TAU)
        return patina(colorMix(c,tip,ease(.4,1,t)) if tip else c,v)
    grating(span(sides,0,TAU),list(range(n+1)),wall,dye,w,True,cap=patina(c,.43),finish='hammer')
    if bands:
        for j in range(bands):
            i=int(n*((j+.35)/(bands+.2)))
            rope([wall(a,i) for a in span(sides,0,TAU)],max(.064,radius(i/n)*(.103 if j>0 else .19)),trim if j==0 or j==bands-1 else patina(c,.48),w,4,closed=True)
    return ps
def quill(path,width,c,shaft,w=HED,normal=Z,n=11,cut=True,accent=None):
    """A curved, notched, double-faced feather with lifted central shaft and secondary barbs."""
    ps=arc(path,n);xs=[];ys=[];ds=[]
    for j,p in enumerate(ps):
        t=j/n
        tangent=(ps[min(n,j+1)]-ps[max(0,j-1)]).normalized()
        x=V(normal).cross(tangent).normalized()
        y=tangent.cross(x).normalized()
        xs.append(x);ys.append(y);ds.append(tangent)
    def pos(u,i):
        t=i/n;cutoff=(.79 if cut and (i+(u<0))%4==2 and i>1 and i<n-1 else 1)
        r=width*(.038+sin(t*pi)**.65*(1.28-.61*t))
        edge=cutoff+(1-cutoff)*ease(1,.24,abs(u))
        lift=r*(.32*(1-abs(u))+.13*sin(t*pi))
        return ps[i]+xs[i]*(u*r*edge)+ys[i]*lift-ds[i]*(abs(u)*r*(.31 if edge>.89 else .92))
    def color(u,i):
        t=i/n
        shade=.57+.43*sin(pi*t)**.3+.21*t+.12*u-.17*bell(abs(u)-.19,.14)+.16*bell(abs(u)-.85,.11)
        return patina(accent if accent and abs(u)>.92 else c,shade)
    grating([-1,-.84,-.43,-.08,0,.08,.43,.84,1],list(range(n+1)),pos,color,w,rev=True)
    for j in [-1,1]:
        rope([pos(j,i) for i in range(n+1)],lambda t:width*(.017+.052*sin(t*pi)),accent or patina(c,.82),w,4)
    rope([pos(0,i) for i in range(n+1)],lambda t:width*(.097-.083*t),shaft,w,5,look=normal)
    if cut:
        for f in range(2,n-2,2):
            for side in (-1,1):
                p=pos(0,f);q=pos(side*.91,f+1)
                rope([p,p.lerp(q,.53)+ys[f]*.12,q], [.08,.086,.015], patina(c,1.21),w,4)
def wing(anchor,s,scale,dye,edge,w=HED,num=5,rise=1,rotateZ=0,up=Y,out=X):
    # Layer successively smaller primaries and down feathers over an arched spar.
    p=V(anchor);side=V(out)*s
    for j in range(num):
        t=j/(num-1);a=scale
        q=p+side*(a*(.41+.28*t))+up*a*(.76-.64*t)*rise+Z*a*(.12*t-.03)
        tip=p+side*a*(.665+.23*sin(2.9*t)-.13*t)+up*a*rise*(1.1-.85*t)+Z*a*(-.35+.25*t+rotateZ)
        root=p+side*t*a*.17+up*t*a*.012+Z*t*a*.105
        quill([root,q,tip],a*(.118-.032*t),dye,edge,w,normal=(Z+side*.27).normalized(),n=9,cut=j<2,accent=edge if j==num-1 else None)
    for j in range(3):
        t=j/2
        leaf(p+Z*scale*.114,p+side*scale*.312+up*scale*(.28-.23*t)+Z*scale*.167,
             p+side*scale*(.41+.15*t)+up*scale*(.62-.41*t)+Z*scale*.11,scale*.072,
             dye,w,normal=Z,lip=edge,depth=.55,n=6)
def plume(center,s,velvet,w=HED,length=23,height=14,count=13):
    p=V(center);light=colorMix(velvet,pearl,.29)
    rake=1 if code=='CK2' else -.88
    edge=gold if code=='CK2' else bronze
    dye=tone('264399') if code=='CK2' else tone('1d6475')
    # Combed horsehair. Start with a full lock, then pick out unequal flyaway strands.
    def lock(t):
        return p+V((rake*(2.06*t+8.46*t*t+1.174*sin(pi*t)),height*(.68*sin(pi*t**.732)-.417*t**3),
               length*(-t**1.45+.044*sin(pi*t))))
    def at(a,t,m=0):
        right=X
        tangent=(lock(min(1,t+.002))-lock(max(0,t-.002))).normalized()
        b=right.cross(tangent).normalized()
        right=tangent.cross(b).normalized()
        angle=a+.386*sin(5.36*t)+.62*t
        r=(1.418+2.92*sin(pi*t)**.736)*(1-.916*ease(.591,1,t))+m
        return lock(t)+b*sin(angle)*r+right*cos(angle)*r
    grating(span(20,0,TAU),26,lambda a,t:at(a,t),lambda a,t:patina(velvet,
            .639+.219*cos(8*a+1.64*t)+.133*cos(a+t*12.761)),w,True,cap=True,finish='weave')
    for i in range(count):
        a=i*TAU/count
        phase=.28*sin(i*5.137)+.256*cos(7.133*i)
        short=.933+.058*cos(2.713*i)
        band=1.163+.234*cos(2*a-.81)
        lift=1.48+2.74*sin(a)+.85*cos(3*a)
        path=[]
        for t in span(26):
            q=at(a,t*short,.116+.172*sin(10.3*t+1.75*i))
            q+=V((2.151*cos(a+1.01)+phase,.173*cos(a),1.099*sin(a*2)))*ease(.6,1,t)
            q+=V((2.364*sin(2.871*i),lift-1.776-4.119*sin(3.143*i)*sin(pi*t),
                 -1.36-3.24*cos(1.879*i)))*ease(.738,1,t)
            q+=V((.839*cos(a),1.734+.997*sin(a+2.13*i),-.612))*ease(.901,1,t)
            path.append(q)
        col=patina(velvet,.857+.13*cos(a*5)) if i%3 else light
        def width(t):
            r=band*(.121+sin(pi*(.078+.922*t))**.69)*(1-.743*ease(.631,1,t))
            return r,r*.711
        rope(path,width,lambda t:patina(col,.723+.317*sin(pi*t)**.371+.096*cos(t*7+.611*i)),
             w,7,look=X,glint=.074,metallic=False)
        if i%3==1:
            ps=[v+(v-lock((j/26)*short)).normalized()*.69*sin(pi*(j/26))**.72 for j,v in enumerate(path)]
            rope(ps,lambda t:.037+.121*sin(pi*t),light,w,4,metallic=False)
    # Fishtail ribbons trail beneath the horsehair and turn back at the narrow ends.
    for k in [-1,1]:
        points=[p+V((k*1.07,1.08,0)),p+V((k*5.18,5.71,-8.937)),
                p+V((k*6.76,4.89,-16.238)),p+V((k*8.374,-1.769,-20.531)),
                p+V((k*7.94,-9.131,-19.374)),p+V((k*5.93,-12.861,-20.643)),
                p+V((k*4.17,-13.237,-23.926))]
        def strip(u,t,d=0):
            b=bez(points,t)
            f=V((k*.37+1.768*sin(t*2.78),.511,-.231)).normalized()
            b.x+=1.26*sin(t*6.9)*t
            b.y+=k*t*2.531+sin(t*13.21)*.613
            b.z+=k*1.43*t
            n=V((.35+k*.723,-.723+.236*t,-1)).normalized()
            return b+f*(u*(.83+.473*sin(pi*t)**.73+.681*t))+n*(d+.216*cos(3.49*u+t))+Z*1.793*(1-abs(u))*t**11
        grating(span(8,-1,1),21,strip,lambda u,t:patina(dye,
                .74+.32*cos(4*u+t)+.149*sin(9.11*t)),w,rev=True,finish='weave')
        for u in [-1,1]:
            rope([strip(u,t) for t in span(21)],.165,edge if k>0 else metal,w,4)
        for t in [.913,1]:
            rope([strip(u,t,.056) for u in span(8,-1,1)],.182 if t==1 else .097,edge,w,4)
    for j in (0,1):
        disk(p+Y*(j*1.53-.16),Y,3.084-.17*j,edge,1.53,18,w)
    for i in range(8):
        n=radial(i*pi*.25)
        q=p+n*2.96+Y*.62
        pin(q,n,.442,metal,w,n=6)
        leaf(q,q+Y*2.094+n*.383,q+Y*3.69-n*.316,.747,edge,w,n,n=5)
    gemcut(p+Z*3.17+Y*.49,Z,1.076,jewel,1.461,4,w,metal,simple=True)
def crownSpine(c,r=.6,crest=False):
    for a in (0,pi):
        path=[capSurf(a,t,.27) for t in span(15,.015,.999)]
        ribbon(path,lambda t:r*(.82+.28*sin(t*pi)),c,HED,lambda t:radial(a,t*t*3.61),r*.74)
    p0=(capSurf(0,1)+capSurf(pi,1))*.5
    disk(p0+Y*.091,Y,r*1.961,c,.527,12)
    pin(p0+Y*.39,Y,r*.974,c,n=8)
    if crest:
        p=capSurf(0,1)
        disk(p,Y,2.75,c,.83,14)
        pin(p+Y*.52,Y,1.68,c,n=9)
def archedGorget(c,trim=None,gemstone=None,flare=.85,rows=2,opening=False):
    trim=trim or metal
    def at(a,t,u,d=0):
        r=lerp(8.06,12.15+flare,1-t)+.66*(1-u)**1.63-.81*sin(t*pi)+(.92 if not F else 0)
        h=lerp(-19.1-2.98*max(0,cos(a))**5+1.44*abs(sin(a)),(-10.79 if not expose else -11.47-5.19*max(cos(a),0)**2.8),t)
        return ringp(a,h,r+d,r+.42+d,-2.98)
    gap=.24 if opening else 0
    for k in range(rows):
        def fn(a,u):
            return at(a,lerp(k/rows,(k+1.27)/rows,u),u)
        grating(span(32,gap,TAU-gap),[0,.067,.18,.49,.82,1],fn,lambda a,u:enamel(c,u,a,-.23*bell(u-.91,.21)),loop=not opening,finish='plate')
        arcLine(lambda a:fn(a,.047),gap,TAU-gap,.29,trim,32,closed=not opening)
        if k==rows-1 and expose:
            arcLine(lambda a:fn(a,1),gap,TAU-gap,.29,trim,32,closed=not opening)
        if gap:
            for a in (gap,TAU-gap):
                rope([fn(a,u) for u in span(6)],.32,trim,HED,5)
        if not k:
            for a in (.53,-.53,1.24,-1.24,pi):
                pin(fn(a,.34)+radial(a)*.12,radial(a,.24),.42,trim,n=6)
            if gemstone:gemcut(fn(0,.22)+Z*.23,Z,1.21,gemstone,1.33,4,seat=trim)
