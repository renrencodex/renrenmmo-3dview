"""职业用护肩，成对的皮带、铆印、铸造护边和浮雕。"""
def armBuckle(a):
    s=a.s;w=a.w
    y=a.y-11.49 if a.count>1 else a.y-6.81
    def band(t,u,d=0):
        yy=y+u*2.01
        center=ROOT+(ARMY-yy)*.233+.14
        k=(6.93 if F else 8.32)+d+.29*sin(u*pi)
        return V((s*(center+k*sin(t)),yy,a.z-.945+(k+.23)*cos(t)))
    us=span(22,-.627,3.71)
    grating(us,[-1,-.87,-.72,0,.73,.89,1],lambda t,u:band(t,u),
       lambda t,u:patina(leather,.86-.461*abs(u)**3+.11*cos(4*t)),w,rev=s<0)
    for u in [-1,1]:
        rope([band(t,u) for t in us],.186,bronze,w,4)
    n=a.n(.218,.03);p=band(.218,-.36,.63)
    e,f,g=frame(n);e=e*s
    path=[p+e*u*2.347+f*v*2.21 for u,v in [(-1,-.87),(-.87,-1),(.87,-1),(1,-.87),(1,.87),(.87,1),(-.87,1),(-1,.87),(-1,-.87)]]
    rope(path,.423,metal,w,6,closed=True)
    rope([p-e*2.27,p+n*.294+e*.471],.268,metal,w,6)
    for j in range(3):
        q=band(.716+.186*j,-.18,.181)
        pin(q,a.n(.716+.186*j),.299,bronze,w,n=5)
def keepMark(p,n,r,c,w,flag=False):
    e,f,g=frame(n)
    # Base of a gatehouse, a portcullis, and a pair of battlement towers.
    for i in [-1,1]:
        t=p+e*i*r*.61-f*r*.086
        pts=[t+(e*x+f*y)*r for x,y in [(-.24,-.66),(.24,-.66),(.29,.46),(.35,.49),(.35,.84),(.17,.84),(.17,.69),(-.17,.69),(-.17,.84),(-.35,.84),(-.35,.49),(-.29,.46)]]
        bevelPoly(pts,g,c,.52,w,edge=patina(c,.79))
        rope([t-e*.31*r+f*.42*r+g*.337,t+e*.31*r+f*.42*r+g*.337],.218,c,w,4)
        if flag:
            rope([t+g*.52-f*.273*r,t+g*.52+f*.172*r],.21,ink,w,4)
    path=[p+f*.14*r+e*t*r for t in [-.41,0,.41]]
    ribbon(path,.34*r,c,w,g,.322)
    for i in [-1,1]:mitre(p-f*.28*r+g*.349,e*.89,f*.93,r*.56,c,w)
    for i in [-1,0,1]:
        q=p+e*r*.134*i+g*.38
        rope([q-f*.72*r,q+f*.16*r],.102,metal,w,4)
def tufts(a,color=bone,spot=False,black=False,front=.021,back=3.04,num=19):
    for i,t in enumerate(span(num,front,back)):
        n=a.n(t);p=a.at(t,.09,.21)
        h=4.89+1.67*sin(t)+1.22*sin(i*2.98)
        q=p+n*2.532-Y*1.74
        tip=p+n*(1.18+1.39*cos(t*11.76))+a.sideAxis*.86-Y*h
        hue=patina(color,.93+.158*sin(i*3.73))
        leaf(p,q,tip,1.487 if not black else .976,hue,a.w,n,n=4)
        if i%2==0:
            leaf(p,q+n*.82,tip+n*.33+Y*1.19,1.017,patina(color,1.11),a.w,n,n=3)
        if spot:
            pin(p-Y*1.06+n*1.936,n,.561 if i%2 else .811,graphite,a.w,6,.37)
def sweeps(a,dye,edge,kind=0):
    """Swan, falcon or martial blades; all start at the shoulder hinge."""
    s=a.s;w=a.w
    for j in range(3 if kind==0 else 5):
        k=j/(2. if kind==0 else 4.)
        p=a.at(.07+.133*k,.44-.092*k,.46)+Z*.96
        h=14.39 if kind==1 else 7.37
        v=h-14.51*k
        mid=p+V((s*(6.06+2.66*k),v*.107+2.18,1.57))
        tip=a.point(a.rx+5.11-1.37*k,v+4.61,-3.33+10.28*k)
        col=patina(dye,.843+.247*(1-k))
        if kind!=0:
            quill([p,mid,tip+a.sideAxis*1.04],2.018,col,edge,w,a.n(.489),7,j<2,edge if j==4 else None)
        else:
            leaf(p,mid,tip,3.06,col,w,a.n(.57,.38),edge,depth=1.17,n=8)
            rope(arc([p+Z,mid+Z*1.44,tip],9),lambda t:.086+.239*sin(pi*t),edge,w,5)
    p=a.at(.126,.383,1.478)
    gemcut(p,a.n(.133,.22),1.83,jewel,1,8,w,edge,simple=True)
def archWindow(p,n,r,dye,edge,w):
    e,f,g=frame(n)
    pts=[p+(x*e+y*f)*r for x,y in [(-.81,-.97),(-.846,.184),(-.61,.69),(0,1.36),(.61,.69),(.846,.184),(.81,-.97)]]
    bevelPoly(pts,g,dye,.589,w,edge=edge,peak=.169)
    rope([q+g*.32 for q in pts],.252,edge,w,5)
    for i in [-1,1]:
        q=p+e*i*.41*r+g*.464
        mitre(q,e,f,.381*r,edge,w)
        rope([q-f*.89*r,q+f*.14*r],.149,edge,w,5)
    rosette(p+f*.421*r+g*.628,n,.409*r,edge,w,points=4,shape=.556,jewelColor=jewel)
def battlements(a,c,trim):
    for k in [-1,1]:
        pa=a.at(.156 if k>0 else pi-.156,.444,1.041)
        normal=a.n(.11 if k>0 else pi-.11,.18)
        e,f,g=frame(normal)
        ps=[pa+e*x+f*y-g*.087*(abs(x)+abs(y)) for x,y in [(-5.38,-4.36),(5.38,-4.36),(5.38,5.11),(-5.38,5.11)]]
        bevelPoly(ps,g,night,.96,a.w,edge=trim,peak=0)
        for i in range(5):
            q=pa+e*(i-2)*2.32+g*(.9-.158*abs(2-i))
            ribbon([q-f*4.314,q+f*4.41],.572,c,a.w,g,.81,steel)
        for i in [-1,1]:
            q=pa+f*i*4.43+g*.91
            ribbon([q-e*6.086,q+e*6.086],.76,trim,a.w,g,.687)
            for side in [-1,1]:
                pin(q+e*side*5.14+g*.596,g,.54,trim,a.w,5)
    for j in range(10):
        t=TAU*j/10
        m=a.n(t)
        q=a.at(t,.95,.128)
        e,f,g=frame(m)
        pts=[q+e*x*1.496+f*y*1.8 for x,y in [(-1,-1),(1,-1),(1,1),(-1,1)]]
        bevelPoly(pts,g,steel,2.888,a.w,edge=trim,bevel=.141)
    rope([a.at(t,.911,.257) for t in span(32,0,TAU)],.477,trim,a.w,6,closed=True)
def dragonRelief(p,n,r,c,edge,w,side,fire=False):
    # Crested animal in profile. Separate upper and lower jaws frame a pair of ivory teeth.
    e,f,g=frame(n);e*=side
    def at(x,y,z=0):return p+r*(e*x+f*y+g*z)
    profile=[(-.96,-.61),(-.69,.22),(-.89,.61),(-.24,.47),(.29,.72),(.58,.29),(.69,.08),(1.09,-.03),(.996,-.366),(.52,-.236),(.12,-.198),(-.214,-.36)]
    bevelPoly([at(x,y) for x,y in profile],g,c,.319*r,w,edge=edge,bevel=.113,peak=.59)
    for i in range(3):
        leaf(at(.11-.21*i,.34,.21),at(-.79,.68-.074*i,.43),at(-1.33+.16*i,1.16-.57*i,.18),
             r*.249,c,w,g,edge,n=5)
    leaf(at(.46,.33,.249),at(-.074,.618,.529),at(-.51,.72,.29),.163*r,edge,w,g,n=5)
    gemcut(at(.39,.144,.271),g,r*.139,rubine if fire else jewel,.71,6,w,edge,simple=True)
    pin(at(.894,.0,.223),g,r*.072,ink,w,5)
    if not fire:
        # The curl of the neck and whiskers is mirrored so the dragons look out.
        path=arc([at(.22,-.02,.117),at(-.18,-.52,.411),at(-1.24,-.36,.223),at(-.43,-1.39,-.083),at(.16,-.776,.13)],11)
        ribbon(path,lambda t:r*(.08+.111*sin(pi*t)),c,w,g,r*.122,edge)
        for i in range(2):
            q=at(.13-.44*i,.481,.297)
            sweepHorn([q,q+f*r*.46-e*r*.16,q+f*r*(.663-.113*i)-e*r*(.31+.177*i)],r*.106,c,w,n=5,sides=5)
            path=arc([at(.671,-.082,.173),at(.946,-.144,.49),at(.23,-.539-.116*i,.376),at(.36-.42*i,-.613-.167*i,.18)],7)
            rope(path,lambda t:r*(.041-.031*t),edge,w,4)
    leaf(at(-.36,-.146,.211),at(.207,-.747,.187),at(.93,-.594,.226),.181*r,c,w,g,edge,n=4)
    for i in [0,1]:
        q=at(.66+.19*i,-.187,.201)
        sweepHorn([q,q-f*.21*r,q-e*.116*r-f*r*(.573-.183*i)],.086*r,ivory,w,n=5,sides=5)
def warriorArms(a):
    w=a.w;s=a.s;p=a.at(.204,.414,.741)
    n=a.n(.246,.267);e,f,g=frame(n);out=a.sideAxis
    if seq==1:
        for i in range(26):
            u=i/25
            path=[a.at(lerp(-.89,3.84,u)+t,.214,.167) for t in [.001,.107]]
            rope(path,.125,ivory,w,4)
        for side in [-1,1]:
            path=[p+e*side*t*3.62+f*(1.61-2.87*t) for t in [0,.61,1]]
            ribbon(path,.49,tone('552827'),w,g,.31,bronze)
        pin(p+g*.54,g,.682,gold,w)
    elif seq==2:
        keepMark(p,n,4.16,metal,w,True)
        path=[a.at(t,.031,.47)-Y*.56 for t in span(21,-.42,pi+.42)]
        rope(path,.443,cloth,w,6)
        for v in [-1,1]:
            q=a.at(1.58+.49*v,.258,.321)
            pin(q,a.n(1.58+.49*v),.719,gold,w,n=7)
    elif seq==3:
        sweeps(a,base,metal)
        tufts(a,ivory,num=14)
    elif seq==4:
        for j in [-1,0,1]:
            t=j*4.46
            x=a.point(t,12.53*a.scl,.68)
            raw=[(-1.51,-6.36),(1.51,-6.36),(1.97,-2.44),(1.893,6.92),(-1.93,6.92),(-1.81,-2.44)]
            pts=[x+out*u+Z*z-Y*(1.26*(z/7.1)**2+.077*abs(t)) for u,z in raw]
            bevelPoly(pts,Y,base,5.39,w,edge=tone('c08160'),bevel=.227)
            for v in [-1,1]:
                pin(x+Y*(2.93-.106*abs(t))+Z*4.61*v,Y,.55,metal,w)
        path=[a.at(t,.51-.297*bell(t-.274,.314),.263) for t in span(24,-.97,3.337)]
        ribbon(path,1.38,metal,w,lambda t:a.n(-.97+4.307*t,.22),.667,bronze)
    elif seq==5:
        tufts(a,ivory,num=16)
        for sign in [-1,1]:
            q=p+e*sign*2.671+g*.631
            path=arc([q-f*1.29,q-e*sign*4.817+f*4.197+g*1.53,q+e*sign*5.61+f*4.47+g*1.89,q+e*sign*2.78-f*3.41+g],16)
            rope(path,lambda t:.174+1.124*(1-t)**.76,metal,w,8,look=g)
            q=p+e*sign*1.09+f*.78+g*1.11
            leaf(q,q+e*sign*1.716-f*.34,q+e*sign*2.53-f*.286,1.,gold,w,g)
        q=p+f*1.81+g*1.39
        rope([q,p+g*1.45,p-f*3.68+g*2.14],[(1.28,1.39),(1.86,1.75),(.583,.61)],metal,w,9,look=n)
        for i in [-1,1]:pin(p+g*3.09+e*.956*i,g,.401,ink,w,6)
        q=[a.at(t,.186,.381) for t in span(41,-.851,3.811)]
        braid(q,.67,gold,bronze,w,turns=9)
    elif seq==6:
        dragonRelief(p+g*.17,n,6.41,base,metal,w,s,True)
        for j in range(2):
            q=a.at(1.3+j*.57,.659,.29)
            sweepHorn([q,q+out*7.18+Y*1.81-Z*1.166,q+out*8.161+Y*5.41-Z*(6.11-2.41*j),q+out*7.716+Y*10.58-Z*9.181],
             2.61-.73*j,charcoal,w,bands=3,trim=metal,n=12,sides=8)
def orderArms(a):
    w=a.w;m=metal;p=a.at(.209,.482,.471);n=a.n(.211,.281)
    if seq==1:
        for j in range(7):
            u=lerp(-.857,2.714,j/6)
            pin(a.at(u,.156,.24),a.n(u,.14),.52,steel,w,n=6)
    elif seq==2:
        sweeps(a,sil,m,0)
        for j in range(4):
            path=[a.at(t,.169+j*.197+.088*cos(3.09*t),.41) for t in span(9,.27,2.872)]
            ribbon(path,.267,sil,w,lambda t:a.n(.27+2.61*t,.418),.14)
    elif seq==3:
        battlements(a,steel,m)
    elif seq==4:
        for i in [0,1,2]:
            t=.063+.773*i
            pos=a.at(t,.382,.647)
            archWindow(pos,a.n(t,.233),3.392,cloth,m,w)
        gemcut(p+Y*4.16+n*.126-X*a.s*1.51-Z*.83,n,1.621,jewel,1.719,4,w,m)
        for i in range(6):
            t=i*.544
            q=a.at(t,.019,.21)
            u=a.n(t)
            e,f,g=frame(u)
            pp=[q+e*x+f*y+g*(-y*.17) for x,y in [(-2,0),(2,0),(2,-4.41),(0,-7.04),(-2,-4.41)]]
            bevelPoly(pp,g,cloth,.51,w,edge=m)
            rosette(q-f*4.+g*1.01,g,1.43,m,w,shape=.41)
    elif seq==5:
        sweeps(a,ivory,m,1)
        gemcut(p+n*1.31,n,2.18,jewel,1,7,w,m)
    elif seq==6:
        out=a.sideAxis
        ps=[p,p+Y*1.91+out*6.387+Z*2.09,p+out*13.07+Y*9.91-Z*.37,p+out*8.79+Y*12.31-Z*3.66]
        root=arc(ps,13)
        left=arc([root[5],p+out*6.14+Z*1.59,p+out*7.22-Y*7.341+Z*1.33],9)
        rope(root,lambda t:.856-.74*t,m,w,7,look=n)
        rope(left,.338,bronze,w,5)
        for j in range(4):
            u=j/3
            q=p+out*(12.8+2.44*u)+Y*(-6.21+15.07*u)-Z*(.16+.51*u)
            rib=arc([root[5],p+out*(8.69+2.52*u)+Z*3.36+Y*(5.416-6.39*(1-u)),q],9)
            if j==0:old=left
            if j>=0:
                def web(i,t):return old[i].lerp(rib[i],t)+n*(sin(t*pi)*.54)-out*.817*sin(pi*t)*(i/9)
                grating(list(range(10)),[0,.06,.26,.61,.93,1],web,
                   lambda i,t:patina(m,.63+.44*sin(t*pi)+.21*t-.24*i/9),w,rev=a.s<0,finish='steel')
            old=rib
            rope(rib,lambda t:.434-.234*t,bronze,w,6,look=n)
        gemcut(p+n*1.17,n,2.237,jewel,1.238,4,w,m)
