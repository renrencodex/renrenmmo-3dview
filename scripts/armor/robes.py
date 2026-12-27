"""衣襟的立体扣件、琉璃、星轨及绶带。硬饰使用安装点的单一骨组，编织件沿衣面渐变。"""
def silkLoops(x,y,rx,ry,c,edge,center,scale=1):
    w=chestBind
    for s in [-1,1]:
        for k in (1,-1):
            def point(t):
                a=pi*t
                return x+s*rx*(1 if k>0 else .567)*sin(a)**.981,y+ry*((.441+.612*cos(a)) if k>0 else (-1.173-.512*cos(a)))*sin(a),.534+.561*sin(a)
            path=relief(point,16)
            rope(path,.342*scale,c,w,6)
            if k==1:
                p=path[2:9]+path[9:-2]
                q=relief(lambda t:(x+s*rx*t,y+ry*(.363*t+.12*sin(pi*t)),.719),10)
                ribbon(q,lambda t:ry*.428*sin(pi*t)**.837,edge,w,Z,.479)
    p=front(x,y,1.257)
    gemcut(p,Z,1.381*scale,center,.956,8,w,c)
def stitchLine(x0,x1,y0,y1,halfw,num,c,edging):
    # Alternating over-under lacing with a lug at every return.
    w=chestBind
    for s in [1,-1]:
        def at(t,u=0,d=0):
            y=lerp(y0,y1,t)
            return front(lerp(x0,x1,t)+s*u*halfw,y,.261+d)
        path=[at(t,1.283) for t in span(15)]
        drape(path,.437,edging,depth=.45)
        for i in range(num):
            t0=(i+.088)/num;t1=(i+.923)/num
            path=[at(lerp(t0,t1,t),2*t-1,.44+(.37+.186*s)*sin(pi*t)) for t in span(6)]
            for p in [path[0],path[-1]]:
                pin(p-Z*.16,frontNormal(p),.541,metal,w,6)
            rope(path,.281,c,w,5)
def radiantFork(x,y,dx,dy,arch,r,c,w=chestBind,puff=.356,edge=None):
    path=relief(lambda t:(x+dx*t,y+dy*t+arch*sin(pi*t),puff),13)
    drape(path,lambda t:r*(.024+.976*sin(t*pi)**.659*(1.264-.516*t)),c,edge,.447,w)
def breastSky(x,y,rx,ry,track,edge,tilt=0):
    w=chestBind
    def point(a,scale=1,d=0):
        return front(x+rx*scale*cos(a),y+ry*scale*sin(a)+scale*tilt*cos(a),.592+d)
    for radius,thickness in [(.852,.151),(1,.36)]:
        rope([point(t,radius) for t in span(32,0,TAU)],thickness,edge,w,6,closed=True)
    for i,(a,size) in enumerate(track):
        for j in [-1,1]:
            t=a+j*.08
            rope([point(t+l*.359,1.043,.112) for l in [0,.16,.34]],.125,edge,w,4)
        p=point(a,.916,.15)
        pin(p,frontNormal(p),size,edge,w,7)
        if size>.5:
            ps=[point(a+.177*v,.93*v,.293) for v in span(9)]
            rope(ps,.149,edge,w,5)
            pin(ps[6],frontNormal(ps[6]),.493,ivory,w,6)
    p=front(x,y,1.214)
    rosette(p,Z,3.326,edge,w,8,.256,jewelColor=jewel)
def summerSun(w):
    for s in [-1,1]:
        x=s*(8.163 if F else 8.723)
        y=139.242 if F else 136.137
        solarBoss(x,y,3.968 if F else 3.609,gold,tone('ffa31c'))
        def inner(t):
            return s*((1.112 if F else 2.856)+6.545*t**2.961),114.439+30.804*t,.291
        path=relief(inner,21)
        drape(path,.643,gold,bronze,.419)
        for j in range(4):
            q=(j+.18)/4
            x0,y0,z0=inner(q*.801)
            radiantFork(x0,y0,(1.63+j*.697)*s,5.479,-.746,.58,gold)
    for i in range(7):
        y=116.891+i*3.807
        path=relief(lambda t:(lerp(-1.564 if F else -2.921,1.564 if F else 2.921,t),y+1.51*t,.347),6)
        drape(path,.667,tone('9f2328'),depth=.61)
def mageDay(w):
    if seq==1:
        path=relief(lambda t:(lerp(.23 if F else 2.41,12.087 if F else 15.091,t),115.627+25.876*t,.31),20)
        drape(path,.693,cloth,metal,.463)
        for i in range(4):
            t=[.053,.26,.481,.964][i]
            p=path[round(t*20)]-X*.684
            p=front(p.x,p.y,.682)
            disk(p,frontNormal(p),1.542,bronze,.621,9,w,.874)
            pin(p+frontNormal(p)*.52,frontNormal(p),1.147,metal,w,n=8)
        for x,y,r in ([(-7.94,142.237,4.33),(-10.603,135.227,1.709),(-2.707,137.317,1.362),(3.111,139.923,1.529)] if F else [(-10.74,140.189,4.599),(-11.278,131.211,1.908),(-3.181,134.236,1.511),(4.442,139.178,1.773)]):
            p,n=badgeBase(x,y,r*.494,depth=.413,dye=metal,n=9)
            rosette(p+n*.191,n,r,metal,w,8 if r>3 else 5,.309,jewel if r>3 else None)
        x=10.743 if F else 11.882
        y=135.162 if F else 131.512
        silkLoops(x,y,3.514,1.976,metal,gold,cloth)
        for j in [-1,1]:
            path=relief(lambda t:(x-2.659*t+j*.893,y-(9.6+j*.751)*t,1.193),12)
            rope(path,.342,metal,w,6)
            fringe(path[-1],Z,5.628,ivory,bronze,.944,w,5)
    if seq==2:
        y=120.638 if F else 129.37
        if F:
            for s in [-1,1]:
                for j in [-1,1]:
                    ps=relief(lambda t:(s*(1.966+8.163*t),y+j+1.719*t**1.783,.681),20)
                    braid(ps,.733,pearl,sil,w,4)
        else:
            pillar(0,[113,122,125,y,138,145],.436,metal)
            for j in [-1,1]:
                for i in range(3):
                    radiantFork(0,y+3.151+i*2.563,j*(5.192+i*3.391),6.084,1.035,.826,metal)
        p,n=badgeBase(0,y,1.821)
        for i in range(6):
            a=TAU*i/6+pi/2
            x=cos(a);m=sin(a)
            q=p+V((x,m,.241))*(2.649 if F else 2.97)+Z*.28
            gemcut(q,n,1.411 if F else 1.569,jewel,1.5,4,w,metal,up=V((x,m,0)),simple=True)
        gemcut(p+Z*1.037,n,1.758,sky,1.16,6,w,sil)
    if seq==3:
        y=141.563 if F else 138.821
        silkLoops(0,y,10.223 if F else 11.193,3.219,metal,tone('76d997'),jewel,1.142)
        pillar(0,[117,124,129,y-1.62],.341,gold)
        inset(0,y-(12.717 if F else 13.976),1.096,jewel,2.331,4,metal)
        for s in [-1,1]:
            radiantFork(s*.46,118.12,s*5.61,12.137,2.114,.436,metal)
    if seq==4:
        stitchLine(4.743 if F else 4.119,9.968 if F else 11.226,130.816,145.627,2.151,4,tone('f4cadc'),cloth)
        for j in [0,1]:
            path=relief(lambda t:(lerp(-10.556 if F else -15.196,9.718 if F else 13.374,t),115.66+j*4.2+10.22*t+.881*sin(t*pi),.391),19)
            drape(path,1.201 if j else .476,cloth,metal)
        points=([(-8.246,118.89),(-5.115,123.126),(-6.234,125.419),(-2.281,128.161),(-4.061,130.773),(.573,133.726),(2.434,138.039)] if F else [(-12.397,120.231),(-6.119,124.584),(-8.992,126.061),(-4.122,128.161),(-5.25,130.667),(.573,133.726),(2.434,138.039)])
        for i,(x,y) in enumerate(points):
            p=front(x,y,.92)
            rosette(p,frontNormal(p),.987,pearl,w,4,.287)
            if i:
                ps=relief(lambda t:(lerp(x,points[i-1][0],t),lerp(y,points[i-1][1],t),.767),5)
                rope(ps,.143,sil,w,4)
    if seq==5:
        y=137.113
        p,n=badgeBase(0,y,1.463,depth=.541)
        crescent(p+Z*.413,n,2.338,ivory,w)
        pillar(0,[115.1,120,125,130,135.13],.182,metal)
        for i,v in enumerate([132.473,127.607,123.226,119.102]):
            inset(0,v,[1.272,1.811,1.284,.743][i],tone('b3c2f8'),1.427,8,metal,True)
        p=front(0,115.723,.822)
        rosette(p,Z,1.804,ivory,w,6,.318)
        for j in [-1,1]:
            pts=[(j*lerp(1.522,14.596,t),138.761+6.924*t-1.733*sin(pi*t)) for t in span(10)]
            raisedLinks(pts,metal,thick=.154)
            for x,y in pts[2::2]:pin(front(x,y,1.193),Z,.462,pearl,w,6)
    if seq==6:summerSun(w)

def mageBreast():
    w=chestBind
    if not MIL:mageDay(w)
    else:mageNight(w)

def sealedMail(w):
    y=138.31 if F else 135.514
    x=7.487 if F else 8.836
    p,n=badgeBase(x,y,3.927,.636,.469,6,w,dye=leather)
    e,f,g=frame(n)
    a=e*.921+f*.389;b=-e*.389+f*.921
    mid=p+n*.87
    def at(x,y,d=0):return mid+a*x+b*y+g*d
    rig=chestBind(p)
    pts=[at(i*4.59,j*2.567) for i,j in [(-1,1),(1,1),(1,-1),(-1,-1)]]
    bevelPoly(pts,n,ivory,.527,rig,metal,.081,.03)
    tri=[at(4.537,2.513,.36),at(-4.537,2.513,.36),at(0,-1.121,.53)]
    bevelPoly(tri,n,pearl,.371,rig,metal,.061)
    for i in [-1,1]:
        rope([at(i*4.522,-2.51,.323),at(i*1.098,.169,.54)],.1,metal,rig,4)
    q=at(.03,-.353,.934)
    disk(q,n,1.168,rubine,.47,11,rig)
    hoop(q+n*.419,n,.773,tone('f7422c'),.156,rig,n=10)
    rosette(q+n*.491,n,.641,metal,rig,5,.462)
    bx=x+1.488;by=y+5.176
    wrappedKnot(front(bx,by,1.479),Z,rubine,2.12,w,gold)
    ps=relief(lambda t:(bx+5.713*sin(TAU*t)-3.582*t,by-13.616*sin(pi*t)**1.632,.643),35)
    braid(ps,.51,cloth,rubine,w,7)
    line=relief(lambda t:(bx+4.193*sin(pi*t),by-13.719*t,.943),14)
    rope(line,.29,cloth,w,5)
    fringe(line[-1],Z,7.133,cloth,metal,1.098,w,5)
    for s in [-1,1]:
        rows=[117.872,123.116,128.179,133.412,138.918,143.187] if F else [121.741,128.131,135.147,141.992]
        for y in rows:
            if y>131 and s>0:continue
            x=s*((3.33 if F else 5.57)+.068*(y-116))
            p=front(x,y,.579)
            n=frontNormal(p);e,f,g=frame(n)
            pts=[p+e*i+f*j for i,j in [(-2.57,0),(-.89,.791),(.97,.746),(2.87,0),(.921,-.818),(-.93,-.767)]]
            bevelPoly(pts,g,metal,.547,w,bronze,.132,.713,True)
            pin(p+g*.73,g,.719,sil,w,n=6)
def tideGauge(w):
    y=123.646 if F else 123.259
    h=6.084 if F else 7.106
    p=front(0,y,4.763)
    rig=chestBind(p)
    for k in [-1,1]:
        yy=y+h*.487*k
        for j in [-1,1]:
            q=front(8.379*j,yy,.827)
            n=frontNormal(q)
            disk(q,n,1.136,sil,.691,9,w)
            pin(q+n*.636,n,.843,metal,w,n=7)
            b=p+X*j*h*.539+Y*k*h*.487
            rope([q,q+Z*1.837,b],.527,sil,w,6)
            pin(b,Z,.737,sil,rig)
            corner=p+X*j*h*.631+Y*k*h*.973
            rope([b,corner,p+Y*k*h*.971],.32,metal,rig,5)
        rope([p+Y*k*h*.86,front(0,y+h*k,-.069)],1.8,steel,w,8)
        q=p+Y*k*h*1.044
        disk(q,Y*k,h*.482,steel,.974,14,rig)
        gemcut(q+Y*k,Y*k,1.271,sky,1,6,rig,sil,simple=True)
    glassTimer(p,h,sil,rig)
    for k in [-1,1]:
        ps=relief(lambda u:(k*(4.939+1.713*sin(pi*u))*u,130.431+13.87*u+2.949*u**3,.766),14)
        drape(ps,.631,pearl,metal,.57)
    for i in [2,1,0]:
        ps=relief(lambda t:((t-.5)*(8.63+i*.467),144.819-i*2.729-3.117*sin(pi*t)**1.412,1.497-.59*i),12)
        drape(ps,1.171,pearl,metal,.826)

def mageNight(w):
    if seq==1:sealedMail(w)
    if seq==2:
        k=1 if F else 1.131
        x,y=(9.719,141.063) if F else (13.761,138.294)
        p,n=badgeBase(x,y,2.793*k)
        rosette(p,n,4.913*k,metal,w,8,.296,jewel)
        for g in [.811,1]:
            ps=relief(lambda t:(x-15.928*k*g*cos(t*pi*.491),y-13.503*g*sin(t*pi*.49),.479),22)
            drape(ps,.721 if g==1 else .392,gold,bronze,.543)
        for u in [.09,.299,.48,.691,.875]:
            ps=relief(lambda t:(x-15.928*k*t*cos(u*pi*.49),y-13.503*t*sin(u*pi*.49),.496),11)
            rope(ps,.19,gold,w,5)
            pin(ps[9],frontNormal(ps[9]),.406,gold,w,6)
        for i in range(2):
            path=relief(lambda t:(x-.959*i+.416*sin(pi*t),y-t*(16.473-i*4.692),.426),14)
            rope(path,.139,metal,w,4)
            pin(path[-1],frontNormal(path[-1]),.754,gold,w,n=7)
        for v in ([126.412,119.876] if F else [126.13,118.847]):
            buckleFront(0,v,6.817*k,.979,gold)
            coatPins(lambda y:2.472,[v],1.176,metal)
            coatPins(lambda y:-2.472,[v],1.176,metal)
    if seq==3:tideGauge(w)
    if seq==4:
        x=-8.214 if F else -10.431;y=140.138 if F else 137.437
        p,n=badgeBase(x,y,3.816,depth=.433,diamond=True)
        rosette(p+n*.36,n,4.304,metal,w,8,.573)
        gemcut(p+n*1.179,n,2.447,jewel,1.14,4,w,sil)
        for i in range(2):
            seq0=[(lerp(x,-x,t),y+1.688*t-(5.167+i*2.941)*sin(t*pi)) for t in span(12)]
            raisedLinks(seq0,sil,w,.231)
        path=relief(lambda t:(2.127+8.194*t**1.374,115.927+28.814*t,.371),22)
        drape(path,1.29,metal,pearl,.631)
        for t in [.213,.427,.667,.882]:
            p=path[round(22*t)]+Z*.681
            gemcut(p,frontNormal(p),1.482,tone('b26d9c'),1.191,4,w,sil,simple=True)
        for q in [-1,1]:
            p=front(x+.762*q,y-2.141,1.368)
            t=front(x+q*.761,y-7.384,1.352)
            rope([p,p.lerp(t,.5)+Z,t],.256,metal,w,5)
            pin(t,Z,.766,pearl,w,6)
    if seq==5:
        track=[(pi*.067,.549),(.837,.709),(pi*.5,.663),(2.47,.692),(3.461,.716),(4.77,.957),(5.64,.794)]
        breastSky(0,132.686 if F else 129.689,10.352 if F else 9.213,9.967 if F else 12.357,track,metal)
        for j in [-1,1]:
            x=(13.609 if F else 14.136)*j;y=139.526 if F else 135.137
            p,n=badgeBase(x,y,1.633,dye=gold)
            rosette(p,n,2.369,gold,w,7,.38)
            ps=relief(lambda t:(j*(7.326+3.331*t),120.329+4.377*t,.323),9)
            drape(ps,.461,gold)
        pillar(0,[113,117,123,130],.241,gold)
    if seq==6:
        x=.337 if F else 1.271;y=140.79 if F else 138.387
        # The embroidered dragon curls more broadly on the full-width cut.
        if F:
            bends=([(5.21,114.186),(-2.03,115.734),(-1.296,118.423),(3.91,119.536)],
                   [(3.91,119.536),(9.326,120.736),(9.341,125.116),(2.319,126.098)],
                   [(2.319,126.098),(-3.097,127.579),(-.641,130.942),(6.816,131.539)],
                   [(6.816,131.539),(11.197,132.671),(13.861,136.437),(10.753,139.374)],
                   [(10.753,139.374),(8.418,141.754),(5.467,142.01),(2.47,140.571)])
        else:
            bends=([(7.331,112.584),(9.816,117.711),(5.557,118.486),(.416,119.609)],
                   [(.416,119.609),(-6.131,120.496),(-6.358,124.638),(-2.392,126.483)],
                   [(-2.392,126.483),(1.181,128.227),(9.677,127.719),(12.721,131.793)],
                   [(12.721,131.793),(15.972,134.747),(13.729,139.811),(9.287,139.136)],
                   [(9.287,139.136),(8.181,138.864),(6.647,138.813),(2.891,138.291)])
        path=[]
        for b in bends:
            for t in span(8)[:-1]:
                u,v=bez([(u,v,0) for u,v in b],t).xy
                path.append(front(u,v,.314))
        radius=lambda t:.113+(1.399 if F else 1.843)*sin(t*1.96)**.83
        drape(path,radius,gold,bronze,.866)
        for i in range(6,len(path)-4,2):
            p=path[i];d=(path[i+1]-path[i-1]).normalized()
            n=frontNormal(p);e=n.cross(d).normalized()
            r=radius(i/len(path))
            ps=[p+e*r*t-d*r*.446*(1-t*t)+n*(.549+.336*(1-t*t)) for t in span(4,-.93,.93)]
            rope(ps,.128,metal,w,4)
        p,n=badgeBase(x,y,3.331,.846,.796,dye=gold)
        dragonRelief(p+n*.43,n,4.619,gold,bronze,chestBind(p),-1)
        for s in [-1,1]:
            path=relief(lambda t:(x+2.38+t*10.591,y+1.278*s+3.894*t-.837*sin(t*pi*2),.719),18)
            drape(path,lambda t:.086+1.128*(1-t),gold,depth=.714)
        for v in ([119,128.032,137.883,143.219] if F else [121.176,132.872,141.916]):
            x=-6.719 if F else -11.156
            if v>133 and F:x-=2.199
            buckleFront(x,v,2.319,1.167,tone('336649'))
            pin(front(x,v,1.16),Z,.833,metal,w)
    if seq==7:
        y=138.971 if F else 138.036
        for i in [-1,0,1]:
            x=(10.776 if F else 11.843)*i
            radius=(5.231 if F else 6.011)*(1-.25*abs(i))
            p,n=badgeBase(x,y-.829*abs(i),radius,.591,.471,14,w,dye=gold)
            mysticEye(p+n*.341,n,radius,jewel,gold,w)
        pillar(0,[122,125,128,130,y-2.74],.439,gold)
        p=front(0,124.019 if F else 126.494,.739)
        rosette(p,Z,2.196,gold,w,4,.278,ratio=1.307)
        for j in [-1,1]:
            ps=relief(lambda t:(j*t*14.529,141.363+4.679*t-.62*sin(t*pi),.453),11)
            drape(ps,.39,gold)
            ps=relief(lambda t:(j*(.33+4.12*t),129.263+5.636*t**.619,.331),12)
            drape(ps,lambda t:.616*(1-.52*t),metal)
