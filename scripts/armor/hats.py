"""制帽、镶边、帽衬。"""
def hatLining(c,lower=-4,flaps=False,edge=None):
    # Under-cap sweeps behind the ears, covering the back of the shaved base head.
    def at(a,t,d=0):
        front=max(0,cos(a))
        low=lerp(lower,3.96,ease(-.53,.74,cos(a)))+.37*cos(a*3)
        h=lerp(low,9.72,t)
        r,z=curve([(-11,8.34,9.81),(-8,8.96,10.36),(-5,9.58,11.74),
                   (1,9.82,11.99),(5.32,9.64,11.67),(10.13,7.52,9.71)],h)
        return ringp(a,h,r+d,z+d,-1.53)
    grating(span(36,0,TAU),span(9),lambda a,t:at(a,t),lambda a,t:patina(c,.62-.18*t+.072*sin(10*a+t)),loop=True,finish='weave')
    rope([at(a,0,.04) for a in span(36,0,TAU)],.243,edge or patina(c,.68),HED,5,closed=True)
    if code in ('MM1','MM2','MM3','CR2'):
        for t in [0,.19]:
            path=[at(a,t,.13) for a in span(36,1.03,TAU-1.03)]
            rope(path,.14 if t==0 else .1,patina(metal,.78),HED,4)
        for s in [-1,1]:
            a=1.946*s
            coords=[at(a-.179*s*t,t,.11) for t in span(7)]
            ribbon(coords,lambda t:.78-t*.49,c,HED,radial(a),.31)
            pin(coords[1]+radial(a)*.169,radial(a),.43,metal)
        for j in [-1,0,1]:
            path=[at(pi+.212*j*t,.034+t*.82,.2) for t in span(8)]
            rope(path,.14,patina(c,1.31),HED,5)
    if flaps:
        for s in [-1,1]:lappets(s,c,edge or metal,9.3,.31)
def hatCore(c,edge,sets,bend=0,indent=0,square=1,pleat=0,columns=40):
    # Rows: relative level, height, radius, depth, shift in X and Z.
    def fn(a,t,d=0):
        h,r,z,x,off=curve(sets,t);sx=sin(a);co=cos(a)
        i=indent*(1-max(0,sin(pi*t))**.44)*cos(2*a)+pleat*sin(7*a+t*4)*.61
        q=(i+d)*min(1,r*.52)
        return hp(x+(r+q)*powc(sx,square),h+bend*sx+.61*i,-1.49+off+(z+q)*powc(co,square))
    sewnHat(fn,c,edge)
    ts=sorted(set([k[0] for k in sets]+span(16)))
    grating(span(columns,0,TAU),ts,lambda a,t:fn(a,t),
            lambda a,t:patina(c,.72+.24*t+.11*cos(3*a+.43*t)+.06*sin(11*a+4.66*t)+.14*bell(t-.77,.21)-.24*bell(t-.1,.08)),
            loop=True,cap=patina(c,.48),finish='mantle')
    return fn
def sweat(fn,c,trim,v0=.06,v1=.34,stitches=False):
    def at(a,t,d=0):
        return fn(a,lerp(v0,v1,t),.21+.031*t+.18*sin(pi*t)+d)
    grating(span(44,0,TAU),[0,.064,.16,.51,.819,.94,1],lambda a,t:at(a,t),lambda a,t:enamel(c,t,a),loop=True)
    for t in (0,1):
        arcLine(lambda a:at(a,t,.11),0,TAU,.27,trim,44,closed=True)
    if stitches:
        for j in range(44):
            a=(j+.53)*TAU/44
            rope([at(a-.035,.22,.15),at(a+.035,.22,.15)],.08,ivory,HED,4)
    return at
def brimHat(c,trim,rad,h0,bend,shift=0,warp=0,rise=0,stitch=False,ribs=0):
    def at(a,t,d=0):
        s=sin(a);k=cos(a)
        dr=warp*(.76*sin(a*3)+.33*cos(a*5))*t
        r=lerp(9.44,rad,t)
        h=h0+bend*t**1.34+(rise*abs(s)**2+shift*s)*t+dr+.76*cos(2*a)*t+1.23*max(k,0)**3
        return ringp(a,h+d,r+dr,r+1.49+dr,-1.47)
    for face in [-1,1]:
        u=span(56,0,TAU)
        v=[0,.047,.136,.3,.48,.72,.85,.948,1]
        def point(a,t):return at(a,t,face*.27)
        def color(a,t):return patina(c,.711+.13*face+.14*sin(t*pi)+.091*cos(8*a+3.62*t)-.17*bell(t-.1,.08))
        grating(u,v,point,color,loop=True,rev=face>0,finish='mantle')
    for t in (.053,.991):
        arcLine(lambda a:at(a,t),0,TAU,.392 if t>.5 else .31,trim,56,closed=True,look=Y)
    if stitch:
        for j in range(64):
            a=TAU*(j+.5)/64
            rope([at(a+.029,.911,.34),at(a-.029,.911,.34)],.107,ivory,HED,4,look=Y)
        arcLine(lambda a:at(a,.883,.287),0,TAU,.105,leather,56,closed=True)
    if ribs:
        for j in range(ribs):
            a=TAU*j/ribs
            ribbon([at(a,t,.29) for t in span(9)],lambda t:.27-.137*t,trim,HED,Y,.18)
            rope([at(a,t,-.32) for t in span(8)],.168,trim,HED,5,look=Y)
    return at
def fabricTail(controls,r,c,edge=None,normal=Z,w=HED,twist=.34):
    stops=arc(controls,18)
    axes=[]
    for i,p in enumerate(stops):
        d=(stops[min(18,i+1)]-stops[max(0,i-1)]).normalized()
        n=Quaternion(d,twist*sin(pi*i/18))@V(normal)
        e=n.cross(d).normalized()
        b=d.cross(e)
        axes.append((e,b))
    def at(t,i):
        e,b=axes[i]
        return stops[i]+r*(t*e*(.78+.22*cos(i*.3))+(.18*cos(t*3.34)+.22*t*sin(i*.63))*b)
    def dye(t,i):return patina(c,.751+.19*cos(i*.69)+.18*cos(5*t+.11*i))
    grating(span(6,-1,1),list(range(19)),at,dye,w,rev=True,finish='weave')
    for s in (-1,1):rope([at(s,i) for i in range(19)],.15,edge or metal,w,4)
    rope([at(t,18) for t in span(6,-1,1)],.17,edge or metal,w,5)
def pioneerHat():
    sienna=tone('b9682d');leatherRed=tone('87391d');silk=tone('ae2717')
    hatLining(tone('553024'),-4.16,False)
    crown=hatCore(sienna,metal,[(0,2.45,10.87,12.18,0,0),(.08,4.81,11.1,12.75,.06,0),(.34,7.45,10.96,12.64,.32,-.16),
                (.64,12.04,9.17,10.89,.77,-1.58),(.86,14.54,7.83,9.31,.92,-1.51),(1,15.24,1.49,2.19,.87,-1.4)],.77,.69,.96,.38)
    band=sweat(crown,leatherRed,gold,.061,.446,True)
    brimHat(sienna,leatherRed,19.61,5.39,-3.26,1.91,1.37,.67,True)
    for a in [0,pi]:highlightPath([crown(a,t,.13) for t in span(13,.37,1)],leatherRed,.24)
    p=band(.794,.59,.51)
    quill([p,p+V((3.81,8.41,.48)),p+V((7.31,13.92,-1.32)),p+V((10.88,15.31,-5.13))],2.91,silk,ivory,normal=radial(.487),n=17)
    pin(p,radial(.83),1.74,gold,n=10)
    for j in [0,1]:
        path=arc([p,p+V((3.13,1.37,-.43)),p+V((3.86+j*.82,-6.88+2.39*j,-1.27))],10)
        rope(path,.24,leatherRed,HED,5)
        pin(path[-1],Z,.54,metal)
    scarf=necker(silk,bronze,True,-2.44,-19.57,3)
    pos=scarf(1.063,.561,.68)
    wrappedKnot(pos,radial(.96),silk,2.73,center=metal)
    for j in range(2):
        fabricTail([pos,pos+V((3.83,-1.61,-1.94)),pos+V((4.19,-6.38,-4.87)),pos+V((4.51+j*1.63,-10.59+j*2.79,-9.69))],1.88,silk,bronze)
    for i in [-1,1]:
        p=scarf(0,.261,.49)
        leaf(p,p+V((i*1.71,2.31,-.51)),p+V((i*3.76,3.34,-.737)),.764,ivory)
