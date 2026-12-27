"""法师与游侠肩饰。布、翼、叶片、冰晶、法器各有单独的支撑和收边。"""
def capelet(a,c,edge,rows=2,folds=12,amp=.841,pearls=False,fringeC=None,high=0):
    # Short gathered cape cut in cone sections. The seams advance as each
    # under-layer emerges so the silhouette never presents aligned stamp shapes.
    w=a.w
    for i in reversed(range(rows)):
        def pt(t,v,d=0):
            u=max(0,sin(t))
            b=folds*t+.768*v
            k=sin(b)
            # All tiers originate on the same dome. The lower layers pass
            # completely UNDER the short cape and emerge farther down the arm.
            short=1.42 if rows>1 else 4.481
            drop=(short+4.82*i)*(.749+.251*u)
            rise=(1-v)**1.37
            crimp=(.61*amp*k+.281*cos(t*7))*rise
            y=lerp(-drop+crimp,a.high*(.977-.118*i),v)
            station=sat(y/a.high)
            q=a.at(t,station)
            if y<0:q+=Y*y
            scale=1.188*(1-v)**.596+.22+.106*sin(pi*v)
            bias=1.131*(rows-i-1)*scale
            rib=amp*k*(.426+.63*rise)
            flare=(.39+.157*max(0,-y))*(.73+.27*u)
            return q+a.n(t)*(1.132*d+flare+bias+scale+.18+rib)+Y*(high+(.56-.281*i)*v**3)
        cols=c if isinstance(c,list) else [c]
        def dye(t,v):
            k=.826+.21*sin(folds*t+.87*i+1.11*v)+.074*cos(6.*t+.719*v)-.304*v**3
            return patina(cols[i%len(cols)],k)
        us=span(40,-.49,3.63)
        grating(us,[0,.049,.128,.213,.34,.457,.58,.7,.816,.904,.972,1],lambda u,v:pt(u,v),dye,w,rev=a.s<0,finish='mantle')
        for k in [0,1]:
            rope([pt(us[-k],t) for t in span(7)],.161,edge,w,4)
        path=[pt(t,0,.081) for t in us]
        rope(path,.296 if not pearls else .196,edge,w,5)
        if code=='CM1' and i==rows-1:
            for j,t in enumerate(us[4:-3:5]):
                goldStar=pt(t,.098,.109)
                rosette(goldStar,a.n(t),1.017 if j%2 else .681,gold,w,6,.311)
        if pearls:
            for j,p in enumerate(path[2:-2:2]):
                pin(p,a.n(us[2*j+2]),.401+.074*cos(j*pi),pearl,w,5,1.47)
        if i==rows-1 and fringeC:
            hemBells(path[2:-2:3],lambda t:a.n(pi*t),4.98,fringeC,metal,w)
    return pt
def moth(a,p,n):
    s=a.s;w=a.w
    plum=tone('6d387d')
    for i in [1,0]:
        def at(u,t):
            phi=lerp(-.81,.32,u)-.47*i
            width=(18.42-3.193*i)*t+.54
            flap=sin(u*5.41*pi)
            return p+V((s*width*cos(phi),width*sin(phi)+.628*flap*t**4+2.147*t,1.378*sin(pi*t)-t*t*3.74+.54*cos(6*pi*u)*t-.677*i))
        def tint(u,t):
            return patina(plum if i else base,.81+.236*cos(6*pi*u)+.18*sin(t*5.14))
        grating(20,8,at,tint,w,rev=s>0)
        rope([at(t,1) for t in span(21)],.318,metal,w,5)
        for u in [0,.311,.667,1]:
            rope([at(u,t)+Z*.136 for t in span(7)],.213 if not i else .117,metal,w,4)
        if not i:
            q=at(.596,.54)+Z*.39
            mysticEye(q,n,2.878,jewel,metal,w)
    for j in [0,1]:
        pt=at(.36+j*.31,.79)+Z*.22
        tip=pt-Y*(4.671+2.7*j)
        pearlLine(pt,pt-Y*2.812,tip,gold,.319,6,w)
        rosette(tip-Y*1.23,n,1.42,metal,w,points=4,ratio=1.166,jewelColor=jewel)
def aureoleBall(p,r,edge,w,quartz=False):
    # Two open orbits interlocked with the ecliptic, on a meridian foot.
    rope([p-Y*1.32*r,p+Y*r*1.118],.081*r,edge,w,6)
    for i,normal in enumerate([Y,Z,V((.69,.33,-.812)),V((.934,-.516,.152))]):
        hoop(p,normal,r*(1-.056*i),edge,.067*r,w,n=21)
    pin(p,Z,.351*r,jewel if quartz else gold,w,10,1.1)
    for j in [-1,1]:pin(p+Y*r*j*1.02,Y*j,r*.153,edge,w,6)
    disk(p-Y*r*1.177,Y,r*.481,edge,r*.31,9,w)
def glassTimer(p,r,c,w):
    rows=[(-1,.438,.69),(-.861,.441,.78),(-.781,.371,.61),(-.436,.341,1),(-.091,.087,1.49),
        (.083,.079,.91),(.393,.328,1.36),(.74,.366,.91),(.873,.456,1.31),(1,.419,.83)]
    def fn(t,i):return p+(Y*rows[i][0]+radial(t)*rows[i][1])*r
    grating(span(10,0,TAU),list(range(10)),fn,lambda a,i:patina(c if i in [0,1,8,9] else jewel,rows[i][2]+.201*sin(4*a+i)),w,True,cap=c)
    for j in [-1,1]:
        q=p+X*j*r*.408
        rope([q-Y*r*.96,q+X*r*.137*j,q+Y*r*.96],[r*.092,r*.038,r*.092],c,w,5)
        disk(p+Y*j*r,Y*j,r*.586,c,r*.181,10,w)
        hoop(p+Y*j*r*.821,Y,r*.459,c,r*.084,w,n=11)
def foldedRay(a,p,g,kind):
    e,f,g=frame(g);s=a.s;w=a.w
    for j in range(7):
        u=j/6
        theta=-.668+u*1.541
        vec=f*cos(theta)+e*s*sin(theta)
        side=e*s*cos(theta)-f*sin(theta)
        high=12.731-.79*abs(3-j)+2.733*(j%2)
        v=p+vec*high-g*2.246
        b=p+vec*high*.776-g*1.391
        pts=[p-g*.716,b-side*1.79,v,b+side*1.79]
        bevelPoly(pts,g,base if j%3 else patina(metal,.933),1.126,w,metal,.11,.93)
        q=p+g*.811-vec*(7.661-1.764*(j%3))+e*s*1.431
        if j%2:
            h=p+g*.81+(q-p)*.6
            bevelPoly([p+g*.52,h+side*1.883,q,h-side*1.8],g,cloth,.681,w,metal,.17,.71)
    path=[a.at(t,.211,.78) for t in span(25,-.797,3.82)]
    braid(path,.981,metal,sil,w,5)
    gemcut(p+g*.84,g,2.336,jewel,1.384,4,w,metal)
def shardArm(a,c,gild,ice=False):
    s=a.s;w=a.w
    for row in [1,0]:
        count=6 if row else 5
        for j in range(count):
            t=-.09+3.1*(j+.436*(1-row))/5
            p=a.at(t,.29+(.32 if not row else .017),1.07)
            n=a.n(t)
            v=n*(4.149 if not row else 2.86)-Y*(9.42+2.41*row+1.81*sin(t)+1.09*cos(j*pi))+s*X*1.669
            if ice:
                iceSpike(p,v,n,2.87 if row else 2.604,sky if j%3==0 else c,w,4)
            else:
                e,f,g=frame(n)
                q=p+v
                b=p.lerp(q,.542)+g*2.034
                bevelPoly([p,b-e*2.997,q,b+e*2.997],g,c if not row else cloth,1.024,w,gild,.064,1.54)
    p=a.at(.163,.347,1.38)
    if ice:
        path=[a.at(t,.549,1.647) for t in span(33,-.82,3.87)]
        braid(path,1.947,pearl,sil,w,8)
        for j,t in enumerate(span(16,-.19,3.41)):
            q=a.at(t,.651,1.369)
            leaf(q-Y*3.257,q+a.n(t)*2.91+Y*1.64,q+Y*(3.116+1.22*sin(j*2.91))-a.sideAxis*2.849-a.n(t)*1.21,1.864,pearl,w,a.n(t,.469),n=4)
        rosette(p+Z*2.161,a.n(.181,.283),3.23,sky,w,6,.418,pearl)
    else:
        q=[a.at(.313+.463*t,.86-.817*t,.547) for t in span(9)]
        ribbon(q,2.94,c,w,a.n(.451,.583),1.126,metal)
        for i in [2,4,6]:
            p=q[i]+a.n(.616,.471)*1.247
            rope([p-a.sideAxis*1.286-Y*.573,p+a.sideAxis*1.319+Y*.628],.137,metal,w,5)
def lanternShoulder(a):
    w=a.w
    p=a.point(.79,5.839,1.51)
    h=8.17*a.scl; r=10.772*a.scl
    def at(t,u,d=0):
        amplitude=(.364+.632*sin(pi*u)**.779)*(1.-.032*cos(t*12))
        return p+Y*(h*(2*u-1))+a.n(t)*(r*amplitude+d)
    def paint(t,u):
        return patina(tone('fcc178'),.62+.83*sin(pi*u)**.73-.153*cos(t*12.))
    grating(span(36,0,TAU),span(12),lambda t,u:at(t,u),paint,w,True,a.s<0,cap=metal)
    for i in range(12):
        t=i*TAU/12
        rope([at(t,u,.066) for u in span(11)],.214,bronze,w,5)
    for j in [-1,1]:
        center=p+Y*j*h*.929
        disk(center,Y*j,6.24,metal,1.231,16,w)
        hoop(center-Y*j*.711,Y,6.857,metal,.43,w,n=21)
    for j in [-1,1]:
        q=p+Y*j*h*.721+Z*8.091
        for i in [1,-1,0]:
            c=q+X*i*2.587-Y*j*1.068*abs(i)-Z*.56*abs(i)
            pin(c,Z,1.629,tone('5c9b89'),w,8)
            hoop(c+Z*.281,Z,1.57,metal,.313,w,n=11)
    q=at(.422,.196,.591)-Y*2.294
    wrappedKnot(q,Z,tone('be3719'),2.573,w,metal)
    fringe(q-Y*1.421,Z,7.921,tone('b82b21'),metal,1.226,w)
def mageArms(a):
    s=a.s;w=a.w;out=a.sideAxis
    n=a.n(.216,.261);g=metal
    p=a.at(.171,.376,.966)
    if not MIL:
        if seq==1:
            capelet(a,[base,tone('b99366'),cloth],metal,3,6,.991)
        if seq==2:
            shardArm(a,sil,metal,True)
        if seq==3:
            for j in range(8):
                t=-.183+.447*j
                u=a.n(t)
                q=a.at(t,.898,.31)
                r=a.at(t,.173,6.519)+out*3.193
                tip=a.at(t+.238,.013,2.161)+out*2.644-u*.233-Y*(9.027-2.748*(j%2))
                leaf(q,r,tip,4.027 if j%2 else 3.143,patina(cloth if j%2 else base,1.043),w,u,metal,.911,8)
                path=arc([q,r+u*1.948,tip],10)
                rope(path,lambda t:.071+.153*sin(pi*t),metal,w,5)
                for i in [5,7]:pin(path[i],u,.323,gold,w,n=5)
            q=a.at(-.467,.716,.636)
            gemcut(q,n,1.86,gold,1,7,w,g,simple=True)
        if seq==4:shardArm(a,base,g)
        if seq==5:
            capelet(a,[base,cloth,base],g,3,6,.583,True)
            crescent(p+n*4.739,n,3.641,pearl,w,-s*.448)
            for j in [0,1]:
                ps=[a.at(t,.281+.381*j-.271*sin(t),5.664-1.672*j) for t in span(13,.192,2.881)]
                rope(ps,.239,metal,w,4)
                for j1,q in enumerate(ps):pin(q,a.n(.192+2.699*j1/13),.396,pearl,w,5)
        if seq==6:
            capelet(a,[cloth,base,tone('bb3423')],g,3,11,1.479)
            q=p+n*4.011
            rosette(q,n,4.377,gold,w,10,.611,jewel)
            for j in range(5):
                q0=q+out*(1.131*j)+Y*(1.513-.98*j)
                tip=a.at(1.716-.17*j,.83-.171*j,3.413)+Y*(6.313-1.61*j)
                leaf(q0,q+out*7.379+Y*(10.531-2.41*j),tip,1.627,cloth,w,a.n(.391,.369),g,.822,6)
    else:
        if seq==1:
            for j in range(3):
                def paper(t,u):
                    k=cos(t*12+.219*j)
                    v=a.at(t,.84-.136*j,1.484-.601*j)
                    y=a.at(t,.03,4.547-.981*j+.39*k)-Y*(2.173+j*3.721-.489*k)
                    return v.lerp(y,u)+a.n(t)*(2.067*sin(pi*u))
                grating(span(28,-.44,3.527),[0,.31,.57,.826,.97,1],paper,
                    lambda t,u:patina(ivory if abs(t-.42)>.18 else cloth,.591+.313*u+.148*cos(12*t)-.19*u**11),w,rev=s>0,finish='astral')
                rope([paper(t,1) for t in span(28,-.44,3.527)],.168,bronze,w,5)
                for t in [.189,.622]:
                    rope([paper(t,u)+a.n(t)*.091 for u in span(7)],.146,cloth,w,4)
            q=p+n*3.62
            braid([a.at(t,.352,4.81) for t in span(34,-.897,3.473)],.991,rubine,cloth,w,8)
            disk(q,n,2.717,cloth,1.617,9,w)
            rosette(q+n*1.361,n,1.71,patina(rubine,1.34),w,5,.52)
        if seq==2:
            capelet(a,cloth,g,1,7,.41,fringeC=g)
            aureoleBall(a.point(2.16,a.high+6.79,-1.81),5.82*a.scl,g,w)
            rosette(p+n*1.73,n,3.046,g,w,8,.218)
        if seq==3:
            seam=[a.at(t,.216,.846) for t in span(37,-.62,3.78)]
            braid(seam,.869,pearl,metal,w,11)
            glassTimer(a.point(.971,a.high+4.01,.794),4.219,g,w)
            for i in [-1,1]:
                path=[p+X*i*(3.897*t*cos(t*6.736)+4.021)+Y*t*3.64*sin(t*6.736)-Z*(1.-t)*.671 for t in span(16,.176,1)]
                rope(path,.457,g,w,6)
            hemBells(seam[1:-1:2],lambda t:a.n(4.14*t-.54),9.347,cloth,sil,w)
        if seq==4:foldedRay(a,p+Y*.87,n,0)
        if seq==5:
            capelet(a,[base,tone('772845')],g,2,7,.531,fringeC=rubine)
            e,f,g0=frame(n)
            q=p+g0*4.069
            polygon=[q+e*x+f*y for x,y in [(-5.81,5.036),(-4.72,-5.421),(4.72,-5.421),(5.81,5.036)]]
            bevelPoly(polygon,n,tone('282250'),1.113,w,metal,.077)
            for i in [-1,1]:
                for j in [-1,1]:rosette(q+e*i*2.268+f*j*2.373+n*.739,n,1.381,metal,w,6,.381)
            hoop(a.point(-1.31,a.high+.256,1.341),n,1.927,metal,.413,w)
        if seq==6:lanternShoulder(a)
        if seq==7:
            moth(a,a.at(-.073,.292,2.17),a.n(.193,.284))
            gemcut(p+n*1.44,n,2.24,jewel,1.17,7,w,metal)
