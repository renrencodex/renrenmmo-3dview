"""头冠。使用游戏长发与侧分发型实测的内弧，不替换发型挂点。"""
def iceSpike(p,v,u,r,c,w=HED,n=5):
    p=V(p);d=V(v).normalized()
    height=V(v).length
    x=V(u).cross(d).normalized()
    y=d.cross(x).normalized()
    sections=[(0,.09),(.143,.33),(.54,1),(.607,.988),(.932,.19),(1,.021)]
    def at(a,i):return p+d*height*sections[i][0]+(cos(a)*x+sin(a)*y*.77)*r*sections[i][1]
    def shade(a,i):
        return patina(c,[.542,.794,.93,1.33,1.247,1.91][i]+.414*cos(a*2.0+i*.94)+.221*sin(a+.29))
    start=len(B.pts)
    if code=='CM2':
        facets=[]
        for i in range(6):
            ring=[B.pt(at(pi/2+j*TAU/n,i),w) for j in range(n)]
            facets.append(ring)
            if i:
                prev=facets[-2]
                for j in range(n):
                    k=(j+1)%n
                    v=pi/2+j*TAU/n
                    c0=shade(v,i-1);c1=shade(v,i);c2=shade(v+TAU/n,i);c3=shade(v+TAU/n,i-1)
                    shine=tone('e4fbff') if (i+j)%3==1 else colorMix(iceDeep,c1,.86)
                    B.face([prev[j],prev[k],ring[k]],[c0,c3,c2],True)
                    B.face([prev[j],ring[k],ring[j]],[patina(c0,1.18),shine,c1],True)
        B.face(facets[0],iceDeep,True,True);B.face(facets[-1],frost,True)
    else:grating(span(n,pi/2,TAU+pi/2),list(range(6)),at,shade,w,True,False,True,True)
    B.glass.append((start,len(B.pts)))
    for a in [pi/2,pi/2+TAU/n,pi/2-TAU/n]:
        rope([at(a,i) for i in range(6)],lambda t:r*(.017+.045*sin(t*pi)),pearl,w,4)
def tiaraBase(trim,lining):
    def at(a,t,d=0):
        k=cos(a);front=max(0,k)
        h=3.77+.996*sin(a)**2-1.94*max(0,-k)+t*1.27+.47*front**12
        arc=math.acos(sat(k,-1.,1.))
        shape=[10.54,11.41,12.17,12.07,11.75,10.52,9.78,9.97,10.42,10.62,10.68,10.78,10.75] if F else [9.08,9.18,9.36,9.59,9.73,9.71,9.39,9.05,8.93,8.66,8.31,8.09,8.06]
        r=curve([(i*pi/12,u) for i,u in enumerate(shape)],arc)[0]
        return ringp(a,h,r+d,1.23*r+d,-1.45)
    def rail(a,t):
        h,d=[(.012,-.516),(-.08,-.132),(0,.037),(.171,.147),(.514,.153),(.853,.147),
             (1,.037),(1.076,-.132),(.964,-.516),(.426,-.657)][t]
        return at(a,h,d)
    grating(span(56,0,TAU),list(range(11)),rail,lambda a,t:patina(lining,
            [.428,.673,1.13,1.047,.764,.973,1.11,.765,.619,.411][t]+.15*sin(8*a)),loop=True,join=True,finish='trim')
    for i in [0,1]:
        rope([at(a,i) for a in span(48,0,TAU)],.23,trim,HED,5,look=lambda t:radial(t*TAU),closed=True)
    for i in range(12):
        a=i*TAU/12
        pin(at(a,.55,.31),radial(a),.31,trim,n=6)
    # Paired temple bands turn into a hair clasp with a counterweight.
    cold=code=='CM2'
    clasp=tone('52cffe') if cold else tone('c1191c')
    q=at(pi,.45,.517)
    for s in [-1,1]:
        def bend(t,h,d):return at(pi-s*t,.517,d)+Y*h
        # These reverse curls need to follow the smaller men's hairline as well.
        def ridge(t):return bend(.161+1.611*t,.782+1.853*sin(pi*t)-.371*t,.129+.309*sin(pi*t))
        path=[ridge(t) for t in span(22)]
        ribbon(path,lambda t:.277+.294*sin(pi*t)**2,trim,HED,lambda t:radial(pi-s*(.163+t*1.611)),.342)
        for j in range(3):
            a=.967+.397*j
            n=radial(pi-a*s)
            start=bend(a,.219,.334);end=bend(a-.476,2.723-.527*j,.811)
            p=bend(a-.083,2.631-.331*j,.658)
            leaf(start,p,end,.603,pearl if cold else trim,HED,n,trim,.328,6)
            gemcut(start+n*.154,n,.574,clasp,1.16,4,HED,trim,simple=True)
        for i in range(3):
            path=[q-Z*.673,bend(.234,1.386*i-.316,.919),bend(.567+.116*i,1.926*(i-1)+1.193,.814)]
            leaf(*path,.657,trim,HED,radial(pi-.342*s),lip=pearl if cold else bronze,depth=.457,n=6)
        if not cold:
            ps=[bend(.203+v*1.444,-.316-1.514*sin(pi*v),.713) for v in span(11)]
            rope(ps,.123,trim,HED,4)
            for r in ps[1:-1:2]:pin(r,-Z,.38,trim,n=5)
    if cold:
        rosette(q-Z*.128,-Z,3.297,trim,points=6,shape=.432)
        for s in [0,-1,1]:
            p=q+V((1.928*s,-.257,-.638))
            a=V((1.031*s,-(4.061 if s else 6.369),-.883))
            iceSpike(p,a,-Z,.94 if s==0 else .661,clasp)
    else:
        rosette(q-Z*.233,-Z,3.446,trim,points=8,shape=.646)
        p=q-Y*2.276-Z*1.09
        hoop(p,-Z,.942,trim,.183,aspect=1.272,n=12)
        gemcut(p-Y*1.967,-Z,1.19,clasp,1.597,4,seat=trim)
    gemcut(q-Z*.894,-Z,1.614,clasp,1.124,6 if cold else 8,seat=trim)
    return at
def frostDiadem():
    edge=tone('d7d6ee');ice=tone('3d9ce9');icy=tone('50c4fe')
    at=tiaraBase(edge,patina(steel,1.06))
    p=at(0,.71,.71)+Y*.64
    # Five main crystals and two tiny lateral shards in a sweeping comb.
    for j in range(-3,4):
        s=sgn(j);i=abs(j)
        a=.338*j
        root=at(a,.93,.18)
        height=[12.676,9.55,6.831,3.79][i]
        dir=V((s*[0,2.91,4.31,3.16][i],height,-[1.66,1.83,2.53,2.76][i]))
        iceSpike(root,dir,radial(a),[2.206,1.636,1.341,.687][i],tone("358bea") if i%2 else tone("36bdfa"),n=7)
        gemcut(root+Y*.47+radial(a)*.49,radial(a),1.21 if i==0 else .91,icy,1.16,6,seat=edge,simple=True)
    for s in [-1,1]:
        path=[at(s*a,.67,.23)+Y*(2.32*sin(pi*u)**1.63+.14) for u,a in zip(span(16),span(16,0,1.24))]
        ribbon(path,lambda t:.25+.22*sin(pi*t),edge,HED,lambda t:radial(s*t*1.24),.26)
        path=[at(1.09*s,.01),at(1.65*s,.57,1.81)+Y*1.51,at(s*1.38,1.01,.94)+Y*3.68]
        leaf(*path,.86,edge,HED,radial(s*1.31))
        r=at(1.51*s,.1,.67)
        n=radial(s*1.432)
        anchor=r+V((.61*s,-.31,1.21))
        rope([r-X*s*.56,anchor],.243,edge,HED,5)
        hoop(anchor,n,1.14,edge,.24)
        pin(anchor,n,.79,icy,n=8)
        thread=[anchor-Y*t*6.15+V((s*t*.48,0,t*1.38)) for t in span(7)]
        rope(thread,.116,edge,HED,4)
        for a in thread:pin(a,radial(s*.91),.53,pearl,n=6,depth=1.31)
        iceSpike(thread[-1],V((s*.4,-4.61,.16)),Z,1.14,icy)
    for i in range(6):
        a=i*pi/3
        d=V((sin(a),cos(a),0))
        leaf(p+Z*.34,p+Z*1.14+d*2.36,p+d*4.12,.73,edge,HED,Z,lip=steel,depth=.55,n=6)
        gemcut(p+Z*.82+d*2.34,Z,.61,ice,1.35,4,seat=edge,simple=True)
    snowflower(at,p,icy,edge)
def solarCrown():
    goldPlate=tone('e8972d');ruby=tone('e4161c');warm=tone('ffb53e')
    at=tiaraBase(goldPlate,rubine)
    celestialClasp(at)
    for s in [-1,1]:
        def at2(t,h,b=0):return at(s*t,.32,b)+V((s*.23,h,0))
        # Open filigree. Each S-scroll is pulled up into a pair of heraldic dragon necks.
        for i in range(3):
            paths=[at2(.36+i*.74,.33),at2(.32+i*.74,4.67,.39),at2(.66+i*.74,5.43,.77),
                   at2(.958+i*.74,2.59,1.02),at2(.716+i*.74,1.04,1.07),at2(.67+i*.74,2.81,.88)]
            ribbon(arc(paths,18),lambda t:.63*(1-.72*t),warm,HED,radial(s*(.74+.72*i)),.47,bronze)
        p=at2(.244,1.04,.37)
        path=[p,at2(.161,3.48,1.12),at2(1.13,6.33,1.31),at2(.708,11.41,.86),at2(.498,10.55,1.03)]
        track=arc(path,24)
        ribbon(track,lambda t:.71+.64*sin(pi*t)**.71,goldPlate,HED,radial(.5*s),.93,bronze)
        for i in range(6):
            q=track[5+i*3]+Z*.39
            u=q+V((s*2.03,1.1,-.97))
            tip=q+V((s*(2.28+.16*i),i*.42-1.2,-1.76))
            leaf(q,u,tip,.64,warm,HED,radial(s*.6),depth=.47,n=5)
        head=path[-1]
        n=radial(s*.36,.2)
        disk(head,n,1.74,warm,.86,8,aspect=.74)
        muzzle=V((1.812*s,head.y-.719,head.z+1.847))
        upper=[head,head-X*s*1.62+Z*.477,muzzle+Y*.31,muzzle+Y*.619+X*s*.08]
        lower=[head-Y*.241,head-Y*1.77+Z*.53,muzzle-Y*.51,muzzle-Y*.218]
        ribbon(arc(upper,9),lambda t:.416+.336*(1-t),goldPlate,HED,n,.541,bronze)
        ribbon(arc(lower,8),lambda t:.152+.422*(1-t)**3,warm,HED,n,.439,bronze)
        pin(muzzle+n*.41+Y*.373,n,.324,goldPlate,n=6)
        pin(muzzle+n*.68+Y*.416,n,.149,patina(bronze,.212),n=5)
        pin(head+n*.831,n,.521,patina(bronze,.324),n=7)
        pin(head+n*1.057,n,.327,ruby,n=7)
        brow=[head-X*s*.613+n*1.121,head+n*1.517+X*s*.574+Y*.883,head+n*.573+X*s*1.923+Y*.819]
        leaf(*brow,.339,warm,HED,n,bronze,.267,n=5)
        for j in [0,1]:
            q=head+V((s*.772,-.961*j,.475))
            leaf(q,q+V((s*1.917,1.31-j,-.381)),q+V((s*2.81,.497-1.986*j,-1.386)),.536,warm,HED,n,bronze,n=6)
        tail=[muzzle+Y*.114,muzzle+X*s*1.481-Y*1.336+Z*.741,
              muzzle+X*s*2.61-Y*2.571+Z*.693,muzzle+X*s*3.746-Y*1.887+Z*.33]
        rope(arc(tail,12),lambda t:.043+.139*(1-t),warm,HED,5)
        sweepHorn([head,head+Y*1.83,head+V((s*2.31,3.61,-1.78))],.67,warm,n=6,sides=6)
        for j in (0,1):
            u=at2(1.29+.94*j,.63,.41)
            iceSpike(u,V((s*1.63,8.17-2*j,-1.22)),radial(s*1.25),1.39,ruby)
            gemcut(u+Y*.73,radial(s*(1.29+.94*j)),1.31,ruby,1.29,4,seat=warm,simple=True)
        anchor=at(1.32*s,.17,.81)
        gemcut(anchor,radial(s*1.28),1.45,ruby,1.1,6,seat=warm)
        end=anchor+V((s*1.47,-4.41,.93))
        links([anchor.lerp(end,t) for t in span(4)],.16,warm)
        pin(end,radial(s*.67),.91,ruby)
        fringe(end-Y*.64,radial(s*1.36),6.84,rubine,warm,1.16)
    p=at(0,.11,.82)
    q=p+Y*6.44
    ribbon([p,q,q+Y*5.58],.53,warm,HED,Z,.38)
    rosette(q,Z,4.49,goldPlate,points=12,shape=.636)
    gemcut(q+Z*.71,Z,2.46,ruby,1.02,10,seat=warm)
    disk(q-Z*.541,-Z,2.35,goldPlate,.386,12)
    gemcut(q-Z*1.021,-Z,1.394,ruby,1.03,6,seat=warm,simple=True)
    gemcut(p+Z*.39,Z,1.61,ruby,1.47,4,seat=warm)
    iceSpike(q+Y*2.37,V((0,7.38,-.74)),Z,1.29,ruby)
def diadem():
    if helm=='circlet':frostDiadem()
    else:solarCrown()
