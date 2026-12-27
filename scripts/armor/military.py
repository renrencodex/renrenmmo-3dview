"""军阶护肩的锻件与器物。"""
def drum(a,p,n,scale,cream,staves,edge):
    e,f,g=frame(n)
    r=scale;w=a.w
    p=p+g*r*.253
    disk(p-g*(.239*r),g,r,staves,.526*r,19,w)
    for j in range(14):
        t=TAU*j/14
        u=e*cos(t)+f*sin(t)
        pin(p+u*r*.912+g*.322*r,g,.064*r,edge,w,6)
        path=[]
        for v in [0,.5,1]:
            phi=t+v*TAU/14
            q=p+(e*cos(phi)+f*sin(phi))*1.007*r+g*r*(.121-abs(.5-v)*1.33)
            path.append(q)
        rope(path,.024*r,edge,w,4)
    disk(p+g*r*.213,g,r*.86,cream,r*.12,17,w)
    hoop(p+g*.311*r,g,r*.944,edge,r*.051,w,n=23)
    center=p+g*.301*r
    for j in [0,1,2]:
        path=[center+(e*cos(j*TAU/3+u*2.71)+f*sin(j*TAU/3+u*2.71))*r*u*.747 for u in span(10,.094,1)]
        ribbon(path,lambda t:r*.132*(.166*t+sin(t*pi)**.77),staves,w,g,r*.057)
    q=p+g*.303*r-f*.989*r
    wrappedKnot(q,n,cloth,1.94,w,edge)
    for s in [-1,1]:fringe(q+e*s*.98-Y*.664,n,6.16,cloth,edge,1.11,w,5)
def tripleWave(a):
    s=a.s;w=a.w;arm=a.sideAxis
    p=a.at(.21,.357,.74)
    q=p+a.sideAxis*1.721
    for j in range(3):
        path=[q-Y*1.13*j, q+arm*1.641+Y*8.812-Z*(2.433+j*1.11),
           q+arm*(9.581+1.471*j)+Y*(10.679-1.74*j)-Z*7.96,
           q+arm*(11.691+1.763*j)+Y*(15.44-j*5.41)-Z*(13.991-1.291*j)]
        local=arc(path,10)
        ribbon(local,lambda t:2.351*(.11+sin(pi*t)**.769),patina(base,.91+.042*j),w,a.n(.641),1.272,sil)
    e,f,g=frame(a.n(.271,.226))
    path=[p+g*1.17+e*s*(t*3.257*cos(6.682*t))+(f*t*3.391*sin(6.68*t)) for t in span(16,.116,1)]
    ribbon(path,lambda t:.17+.653*t,sil,w,g,.382)
def westernArms(a):
    w=a.w;s=a.s;p=a.at(.177,.461,.62);n=a.n(.183,.297)
    fwd=a.sideAxis
    if seq==1:
        def mark(t,u):return a.at(lerp(-.976,.366,u)+.064*t,.092+.73*u,.264)
        q=[mark(0,u) for u in span(12)]
        ribbon(q,1.637,sil,w,lambda t:a.n(lerp(-.976,.366,t),t),.441)
        for v in [-1,1]:
            p=a.at(pi/2+v*1.034,.997,.294)
            pin(p,Y,1.114,steel,w)
        p=a.point(0,a.high+.329,.56)
        hoop(p,a.n(.267),1.681,sil,.66,w)
    elif seq==2:
        tufts(a,ink,black=True,num=18)
        dragonRelief(p,n,4.88,gold,bronze,w,s)
        for j in [0,1]:
            path=[a.at(1.53+t,.146+.111*j,.257) for t in span(17,-1.71,1.71)]
            ribbon(path,.412,metal,w,lambda t:a.n(3.421*t-.18),.37)
    elif seq==3:tripleWave(a)
    elif seq==4:
        t=.473
        drum(a,a.at(t,.437,.96),a.n(t,.237),8.237*a.scl,tone('e9d8c1'),base,metal)
    elif seq==5:
        for j in range(4):
            q=a.at(.017+j*.213,.19,.31)
            t=a.n(.083+j*.208,.23)
            leaf(q,q+Y*5.41+fwd*1.74+t*1.23,q+Y*6.311+fwd*3.96-t*1.14,1.014,gold,w,t,depth=.867,n=5)
        path=arc([a.at(-.353,.037,.32),a.point(-.59,16.94,7.731),a.point(16.27,14.89,4.556),a.at(2.784,.031,.252)],39)
        braid(path,1.467,metal,bronze,w,turns=8)
        q=a.at(.221,.087,.471)
        rosette(q,n,2.391,metal,w,points=12,shape=.794,jewelColor=jewel)
    elif seq==6:
        dragonRelief(p,n,5.28,metal,bronze,w,s)
        for j in range(3):
            root=a.at(.911+.87*j,.383,.14)
            d=a.n(.911+.87*j)
            sweepHorn([root,root+d*5.734+Y*2.48,root+d*5.131+Y*6.027-Z*3.641],2.056,ivory,w,bands=2,trim=gold,n=7,sides=7)
            for i in [-1,1]:
                x=1.063+.471*i
                path=[a.at(.87+.81*j+.23*i*t,.18+.716*t,.117) for t in span(7)]
                rope(path,.188,metal,w,4)
    elif seq==7:
        # Cut-through crescent of the paired axes. A layered dark panel is retained behind them.
        p=a.at(.179,.211,.829)
        n=a.n(.273,.06)
        e,f,g=frame(n);out=e*s
        q=p+out*.517+f*2.92+g*1.46
        pts=[q+r*out+y*f-g*(r*.046) for r,y in [(-4.91,-3.41),(-5.99,4.916),(-1.83,8.693),(4.218,12.734),(8.279,1.071),(5.749,-4.69)]]
        bevelPoly(pts,g,patina(base,.917),1.914,w,edge=metal,bevel=.089,peak=.556)
        def edge(t,u):
            q1=q+out*(3.996+6.174*t-5.673*sin(pi*t)) + f*(12.823-19.116*t)
            return q1+out*u*(.173+4.51*sin(pi*t)*(.811+t*.76))+g*(1.323+.723*sin(pi*u))
        grating(span(13),[0,.129,.399,.76,.932,1],edge,lambda t,u:enamel(metal,t,u*3),w,rev=s<0)
        for u in [0,1]:rope([edge(t,u) for t in span(13)],.266,metal,w,5)
        for j in range(3):
            p=q+out*.151+f*(j*2.795)+g*2.16
            ribbon([p-out*2.63+f*.17,p+out*1.693+f*1.807],.687,rubine,w,n,.414,metal)
        p=q-out*4.+f*4.911+g*1.516
        pin(p,n,.911,gold,w)
        fringe(p,n,10.16,cloth,metal,1.39,w,6)
def bronzeBell(p,n,r,metalC,w):
    # A flared vessel with the dark inner return and its own clapper.
    steps=[(-.89,.13,.21),(-.97,.85,.39),(-1.03,1,.82),(-.93,1.03,1.28),(-.82,.916,.79),(-.74,.919,1.14),
        (-.63,.803,.73),(.21,.749,.83),(.71,.609,1.14),(.879,.31,.94),(.91,.21,.61)]
    def at(t,k):return p+Y*(steps[k][0]*r)+radial(t)*steps[k][1]*r
    grating(span(13,0,TAU),list(range(len(steps))),at,lambda a,i:patina(metalC,steps[i][2]+.171*sin(a*3)),w,True,cap=bronze,finish='hammer')
    pin(p-Y*r,-Y,r*.311,bronze,w,n=6)
    hoop(p+Y*r,n,r*.347,metalC,.107*r,w,n=9)
def shellFront(a,p,n,s):
    e,f,g=frame(n);w=a.w
    anchor=p-f*3.71-e*s*3.18
    for j in range(9):
        phi=(j-4)*.226+.281
        u=e*s
        v=f
        d=11.61-.817*abs(4-j)
        def pt(a,t):
            angle=phi+a*.13
            return anchor+(v*cos(angle)+u*sin(angle))*(2.113+d*t+1.316*t**5*(1-a*a)) +g*(.68+.861*(1-a*a)+.717*sin(pi*t))
        grating([-1,-.81,-.461,.01,.66,.94,1],[0,.24,.52,.75,.92,1],pt,lambda u,t:patina(base,.68+.411*t+.187*cos(u*4.41)),w,rev=s<0,finish='steel')
        pts=[pt(-1,t) for t in span(6)]+[pt(u,1) for u in span(6,-1,1)[1:]]
        if j==8:pts.extend([pt(1,t) for t in span(6,1,0)[1:]])
        rope(pts,.207,sil,w,5)
    for i in range(3):
        pin(anchor+g*2.11+e*(1.369*sin(TAU*i/3))+Y*1.24*cos(TAU*i/3),g,1.329,pearl,w,9,1.35)
def pennant(a,t,c,edge,long=14.5):
    w=a.w;p=a.at(t,.034,.21);n=a.n(t);e,f,g=frame(n)
    def at(x,u):
        return p+(e*(x*4.077)+g*(1.083*u+.46*cos(6.03*x+u*2.08))+Y*(u*(-long+1.771*abs(x))+1.024))
    grating(span(12,-1,1),[0,.07,.26,.46,.73,.86,.94,1],at,
        lambda x,t:patina(c if abs(x)<.941 and t<.951 else edge,.776+.097*cos(x*6+2*t)+.178*abs(x)),w,rev=True,finish='mantle')
    for x in [-1,1]:rope([at(x,t) for t in span(7)],.21,edge,w,5)
    for u in [.136,1]:rope([at(x,u) for x in span(9,-1,1)],.271,edge,w,5)
    for x in span(6,-.951,.951):
        q=at(x,1)
        rope([q,q-Y*1.816+g*.41],[.141,.462],gold,w,5)
    q=at(0,.471)+g*.28
    path=[q+e*r*2.143*sin(r*9.77)+f*(2.1*r-1.46)+g*.211 for r in span(13,-.946,1)]
    ribbon(path,.394,edge,w,g,.274)
    for x in [-1,1]:pin(at(x*.871,.137)+g*.31,g,.531,edge,w)
def royalArms(a):
    s=a.s;w=a.w;m=metal;out=a.sideAxis
    p=a.at(.28,.394,.72);n=a.n(.28,.326);e,f,g=frame(n)
    if seq==1:
        q=p+n*.373
        pts=[q+e*x+Y*y-V((0,0,.043*x*x)) for x,y in [(-4.13,4.87),(4.12,4.87),(4.12,-4.87),(-4.13,-4.87)]]
        bevelPoly(pts,n,night,.69,w,m)
        keepMark(q+n*.764,n,3.82,m,w)
        path=[a.point(-7.8,5.24,3.18),a.point(-8.291,14.37,2.96),a.point(-6.73,17.45,1.91),a.point(2.27,10.11,-1.07)]
        rope(arc(path,12),.473,m,w,6)
    elif seq==2:
        for i in range(4):
            for j in range(2):
                t=i*.598+(.269 if j else 0)
                q=a.at(t,.347+.371*j,.601+.283*j)
                n=a.n(t,.361+j*.605)
                e,f,g=frame(n)
                pts=[q+r*(e*cos(a0)+f*sin(a0)) for r,a0 in [(3.97 if not j else 3.491,k*TAU/6+pi*.5) for k in range(6)]]
                bevelPoly(pts,n,base,.743,w,m,.14,.613)
                if j==0:pin(q+n*1.017,n,.69,metal,w,n=6)
        q=a.at(.216,.071,.74)
        fringe(q,a.n(.226),7.61,cloth,m,1.31,w,6)
    elif seq==3:
        shellFront(a,p,n,s)
        q=a.at(.22,.057,.59)
        path=arc([q,q+out*7.09-Y*12.07+Z*2.,a.at(1.39,.171,1.414)-Y*1.133],16)
        rope(path,.253,sil,w,6)
        for q in path[::3]:pin(q,n,.613,pearl,w,n=6)
        hemBells([a.at(t,.001,.24) for t in span(8,.3,2.89)],a.n(1.283),7.516,cloth,steel,w)
    elif seq==4:
        for i in range(2):
            def thorn(t):
                u=.36+.36*i+.117*sin(6*t+i*.69)
                return a.at(t,u,.61)
            rope([thorn(t) for t in span(28,-.69,3.79)],.391,metal,w,6)
            for j in range(7):
                v=j*.576-.29
                q=thorn(v)
                d=a.n(v,.56)
                sweepHorn([q,q+d*1.97,q+d*3.16+out*1.086+Y*1.91],.79,metal,w,n=5,sides=5)
        for j in range(2):
            q=a.at(.178,.006,.417)
            b=a.at(1.276,.137,.751)
            path=arc([q,q.lerp(b,.453)+out*3.56-Y*(14.01-5.36*j)+Z*3.63,b],23)
            braid(path,.716,tone('a63d92'),base,w,turns=5)
        pin(q,n,1.29,m,w,n=7)
    elif seq==5:
        for j in range(2):
            def skirt(t,u):
                h=(.624 if j==0 else .116)+u*.361
                d=(1.-u)**1.49
                cap=a.at(t,h,d*2.139)
                return cap+Y*(d**1.37*(cos(t*4)**6*3.16)+u*.423)
            grating(span(36,0,TAU),[0,.211,.45,.79,1],skirt,lambda t,u:enamel(base,u,t),w,True,rev=s<0,finish='steel')
            rope([skirt(t,.03) for t in span(45,0,TAU)],.551,m,w,6,closed=True)
        for i in range(9):
            t=TAU*i/9
            pin(a.at(t,.471,1.32),a.n(t,.58),.961,m,w,n=7)
        q=a.at(.627,.047,.717)
        wrappedKnot(q,a.n(.623),rubine,2.664,w,metal)
        fringe(q-Y*1.71,a.n(.61),7.791,cloth,m,1.417,w,5)
        for t in [-.021,1.89]:
            p=a.at(t,.013,.471)
            ring=p+a.n(t)*1.926-Y*2.031
            rope([p,ring],.319,m,w,5)
            bronzeBell(ring-Y*2.861,a.n(t),2.414,m,w)
    elif seq==6:
        dragonRelief(p,n,5.279,gold,bronze,w,s)
        pennant(a,.636,cloth,m,15.711)
        for phi in [.031,1.286]:
            p=a.at(phi,.036,.73)
            fringe(p,a.n(phi),8.669,m,bronze,1.13,w,5)
