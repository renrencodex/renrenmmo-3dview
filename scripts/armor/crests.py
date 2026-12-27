"""腰封。用腰线上的位置定义织带、滚边、带袢和挂点。单位为厘米。"""
def cuirColor():
    colors={
        'CW':('883912','671916','184b4a','2d1a23','901626','231928'),
        'MW':('382734','154642','172b66','59245b','b51419','3e2635','281939'),
        'CK':('733618','15438e','1f3067','f6e6c5','e49938','103067'),
        'MK':('221e2a','26332e','3546b9','481137','b40b19','f4e3c6','eedaad'),
        'CM':('21174b','5f85c2','135246','6f1e88','6863c2','ae1715'),
        'MM':('981219','271543','1b3585','571d64','97131d','478057','251337'),
        'CR':('763315','59271c','14392d','351735','7a3614','3a241e'),
        'MR':('744226','006962','17244f','492257','9f1017','e4cda5','1c1427')}
    return tone(colors[code[:2]][seq-1])
def trimColor():
    if code in ('CK2','CK3','MW1','MW3','MW4','CW3','MK3','MM3','CM2'):return sil
    if code in ('CK1','MK4','CR4','MR4','MM4'):return metal
    return gold if code not in ('CW1','CW2','CW4','CR2','MR1') else metal
class Belt:
    def __init__(b):
        b.h=112.047 if F else 111.357
        b.r=3.646 if role=='R' else 4.236
        if code in ('MK7','MW5','MW6','CW6','MW7','MR7','MM7','MW2','CK3','CK5','MK5'):b.r=4.391
        b.c=cuirColor();b.ed=trimColor()
        b.silk=role=='M' or code in ('MR2','MR5','MK3','MW4','CR3')
        b.raised=.249 if b.silk else .131
        b.chin=.784 if heavy else .547
        b.p=b.at(0,0,.434)
        # A fixed group of blend weights keeps each metal crest rigid.
        b.w=body(b.p)
    def at(b,a,t,d=0):
        phi=a
        y=b.h+b.r*t-b.chin*max(0,cos(phi))**8+.413*max(0,-cos(phi))
        off=1.861+1.137*ease(113.13,107,y)+d
        if code in ('CK4','CR4','MM7','MM5','MK4','MK6','MK7','MK2','CW2'):off+=.246
        if code in ('MK5','MW5','MW6','MW7','MW4','CK5','CK6','CM4','CM6','CM5'):off+=.443
        return contour(phi,y,off+b.raised*max(0,1-t*t))
    def normal(b,a):return radial(a,.399*abs(sin(a))+.077)
    def link(b,a,t,r,edge=None,d=.399):
        pin(b.at(a,t,d),b.normal(a),r,edge or b.ed,body,n=6)
    def band(b):
        # The inner return and the outside share a rolled, closed edge.
        sect=[(-1,-.137,.46),(-.938,.074,1.49),(-.868,.016,.646),(-.717,0,.86),
              (-.445,.013,.912),(.017,.071,.98),(.419,.039,.939),(.741,.023,.724),
              (.871,.027,.77),(.957,.063,1.421),(1,-.13,.611),(.876,-.932,.391),
              (.294,-1.223,.381),(-.917,-1.194,.317)]
        def fn(a,i):
            t,d,_=sect[i];return b.at(a,t,d)
        def tint(a,i):
            t,d,v=sect[i];c=b.c if 2<=i<=8 or i>=11 else b.ed
            val=v+.124*cos(11*a+3*t)+.094*sin(5*a+4*t)-.087*abs(sin(23*a+.623*t))
            if 2<=i<=8:
                if b.silk:val+=.129*cos(t*8.84-3*a)
                if code in ('CK3','MM7','MW6','MK1','MW7','MR6','MM4','CR4','CW6'):
                    val+=.16*cos(22*a+3.*t)*cos(22*a-3.*t)
            return patina(c,val)
        grating(span(40,0,TAU),list(range(len(sect)+1)),fn,tint,body,True,False,False,False,True,finish='hide')
        if code in ('MW7','CW4','CR3','MR5','MM5','MW4','MR2','MK3','MM3','CM5','MM2','CM1','CM3','MK5'):
            for i in [-1,1]:
                p=[b.at(a,i*(.414+.157*sin(a*3))+.163*cos(2*a),.217) for a in span(44,-pi,pi)]
                rope(p,(1.173,.583) if b.silk else (.446,.361),
                    patina(b.c,1.071) if b.silk else b.ed,body,6,look=lambda t:b.normal(t*TAU-pi),closed=True,metallic=not b.silk)
        if code in ('CW1','CW2','CR1','CR2','CK1','MR1','CW4','MW1','MR4'):
            for g in [-1,1]:
                ps=[b.at(a,g*.693,.129) for a in span(40,0,TAU)]
                rope(ps,.091,colorMix(b.ed,ivory,.46),body,4,look=lambda t:b.normal(t*TAU),closed=True)
        if code in ('MR6','MW6','CK5','MK6','MK1','MK2','MM6','CW6','MR3','MW5','MK7','CK3','MK5','MR7'):
            for j in [-1,1]:
                for i in range(3):
                    a=j*(1.194+i*.643)
                    b.keeper(a,.077,.343)
        else:
            for i in [-1,1]:b.keeper(i*(2.241 if not b.silk else 2.74),.083,.293)
        b.joint()
    def keeper(b,a,w=.073,d=.336,c=None,clasp=True):
        c=c or b.ed
        def pt(t,k):
            t*=1.019
            top=1-.784*ease(.879,1,abs(t))
            return b.at(a+w*k,t,d*top+.303*(1.-k*k)*top-.232*ease(.927,1,abs(t))-.369*ease(.767,1,abs(k)))
        grating([-1,-.761,0,.756,1],[-1,-.913,-.719,-.136,.537,.881,1],lambda k,t:pt(t,k),
            lambda k,t:patina(c,.773+.277*(1-t*t)+.419*bell(k+.749,.086)-.223*abs(k)),body)
        if clasp:
            for j in [-1,1]:b.link(a,.596*j,.393,b.ed,d+.238)
    def joint(b):
        if code in ('MK5','MK2','MW2','MK1','MW1','CW6','CK3','MR4','MR7'):
            q=b.at(pi,0,.324)
            for j in [-1,1]:
                b.keeper(pi+.129*j,.104,.262,b.ed)
                for t in [-.499,.499]:
                    ps=[b.at(pi+.1*j,t,.499),b.at(pi,t+.128*j,.68)]
                    rope(ps,.611,b.ed,body,6)
            axis=V((0,.919,.361))
            for i in [-1,0,1]:
                disk(q+axis*(i*2.36)-Z*.43,axis,.819,bronze if i==0 else b.ed,1.717,8,body(q))
        else:
            b.keeper(pi,.147,.234,patina(b.c,.831),False)
            n=b.normal(pi)
            for j in [-1,1]:
                pts=[b.at(pi+.123*j*t,t*.673,.559) for t in span(6,-1,1)]
                rope(pts,.119,b.ed,body,4,look=n)
    def arc(b,start,end,t,r,c=None,d=.389,n=10):
        path=[b.at(lerp(start,end,v),fold(t,v),d) for v in span(n)]
        rope(path,r,c or b.ed,body,5,look=lambda v:b.normal(lerp(start,end,v)))
    def cab(b,c,edge=None,rad=5.31,aspect=.997,n=20,angle=0):
        disk(b.p,Z,rad,edge or b.ed,1.286,n,b.w,aspect,.145,angle)
        disk(b.p+Z*.876,Z,rad*.857,c,.478,n,b.w,aspect,.113,angle)
        return b.p+Z*1.289
    def plaque(b,c,edge=None,rx=5.47,ry=4.269,foils=0,diamond=False):
        if diamond:
            pts=[(0,1),(.761,.447),(1,0),(.696,-.489),(0,-1),(-.741,-.488),(-1,0),(-.811,.461)]
        elif foils:
            pts=[((.872+.128*cos(a*foils))*cos(a),(.871+.129*cos(a*foils))*sin(a)) for a in span(foils*6,0,TAU)[:-1]]
        else:
            pts=[(-.89,-1),(.89,-1),(1,-.747),(1,.727),(.881,1),(-.897,1),(-1,.747),(-1,-.748)]
        bevelPoly([b.p+X*x*rx+Y*y*ry-Z*.381*x*x for x,y in pts],Z,c,1.786,b.w,edge or b.ed,.136,.069,True)
        return b.p+Z*1.139
    def studLoop(b,a,t=.056,rad=.553):
        p=b.at(a,t,.167);n=b.normal(a)
        disk(p,n,rad,bronze,.271,7,body)
        pin(p+n*.163,n,rad*.61,pit,body,6,.28)
    def pouch(b,a=1.078,r=4.117,c=None,tall=1.237,wide=True,tilt=.0,loop=True):
        t=-.577
        p=b.at(a,t,2.387)
        n=b.normal(a)
        c=c or b.c
        b.keeper(a,.11,.641,c,False)
        # Independent belt loop, compartment, flap and retaining tongue.
        e,f,g=frame(n)
        rope([b.at(a,.741,.631),p+f*r*tall*.846-n*.346,p+f*r*tall*.467],
             (r*.321,.413),c,body,6,look=g)
        ribbon([b.at(a,.47,.351),p+f*2.331-g*.517,p-f*1.522-g*.713],.844,c,body,n,.666,b.ed)
        satchel(p,n,r,tall,c,b.ed,body(p),tilt,wide,loop)
        return p,n
    def drop(b,a,extent,dye,r=1.8,edge=None,tilt=0,spine=False,swallow=False,top=-.264):
        # Keep the strap outside both the placket and the skirt on both body shapes.
        n=b.normal(a)
        p=b.at(a,top,1.347)
        e,f,g=frame(n)
        s=sgn(a)
        w=lambda p:fallBind(p,s)
        c=edge or b.ed
        def pt(u,t,d=0):
            angle=a+tilt*t+.039*s*sin(t*4.813)
            h=p.y-extent*t
            tip=(1-abs(u))*(-1.76 if not swallow else 2.311)*t**4
            delta=t*2.719+1.051*sin(pi*t)
            h+=tip
            q0=hipAt(angle,h,1.266)
            base0=b.at(angle,top,1.348)
            q0=base0.lerp(q0,ease(.0,.633,t))
            q0.y=h
            return q0+e*u*r*(.766+.298*t)+radial(angle)*(delta+d+.261*cos(5.1*u-.92*t))
        grating(span(6,-1,1),8,pt,lambda u,t:patina(dye,.826+.1*sin(t*6+u)+.187*cos(4.*u)+.089*cos(9.717*u)),w,rev=True,finish='mantle')
        for k in [-1,1]:rope([pt(k,t) for t in span(8)],.174,c,w,4)
        rope([pt(u,1,.04) for u in span(6,-1,1)],.249,c,w,4)
        if spine:
            rope([pt(0,t,.147) for t in span(6,.21,.891)],.184,c,w,4)
            p=pt(0,.827,.283)
            gemcut(p,radial(a+tilt),r*.433,jewel,1.716,4,w,c,simple=True)
        else:
            for j in [.763,.837]:
                path=[pt(u,j,.196) for u in span(6,-1,1)]
                rope(path,.196,c,w,4,look=n)
        return pt
    def cord(b,s,t0,t1,dip,c,r=.217,beads=0,folds=10,start=.131,stop=1.031,off=.617):
        path=[]
        for t in span(folds):
            a=s*lerp(start,stop,t)
            h=lerp(t0,t1,t)-dip*sin(pi*t)
            p=b.at(a,h,off+.573*sin(t*pi))
            if h<-.65:
                p+=radial(a)*(.614*ease(-.65,-1.341,h))
            path.append(p)
        if beads<0:links(path,r,c,body,True)
        else:
            rope(path,r,c,body,5,look=Z)
            if beads:
                for j,p in enumerate(path):
                    if j%beads:continue
                    pin(p,radial(lerp(start,stop,j/folds)*s),r*2.871,pearl,body,n=6,depth=1.08)
        return path
    def tail(b,a,c=gold,r=1,drop=10,t=-.241):
        p=b.at(a,t,1.963);n=b.normal(a)
        q=p+n*.817
        rope([b.at(a,t+.317,.268),q+Y*1.341],.377,c,body,6)
        hoop(q,n,r*1.322,c,.364,body,n=12,aspect=1.237)
        fringe(q-Y*1.121+n*.416,n,drop,cloth,c,r*1.639,body,6)
    def keeperPair(b,x=.587,c=None,d=.523):
        for s in [-1,1]:b.keeper(s*x,.087,d,c or b.ed)
def metalCatch(p,w,c,edge,rx=4.951,ry=3.749):
    # Hinged frame and articulated pin.
    coords=[(-.74,1),(.823,1),(1,.733),(1,-.719),(.744,-1),(-.727,-1),(-.97,-.671),(-1,.704)]
    path=[p+e*rx*X+v*ry*Y-Z*.433*e*e for e,v in coords]
    rope(path,.683,c,w,8,closed=True)
    rope([p+X*rx-Z*.34,p+Z*.876,p-X*1.226+Z*.941],.471,c,w,7)
    for j in [-1,1]:
        q=p+Y*j*ry*.526+X*rx
        disk(q-Z*.319,Y,1.116,edge,1.337,8,w)
        pin(q+Z*.711,Z,.392,c,w,n=6)
def curlingStem(p,n,r,c,w,side=1,bent=False):
    e,f,g=frame(n);e*=side
    ps=[]
    for t in span(17):
        a=pi*(-.5+2.619*t)
        k=(1.046-.913*t)
        ps.append(p+e*r*cos(a)*k+f*r*sin(a)*k+g*(.741*t))
    ribbon(ps,lambda t:r*(.097+.146*sin(t*pi)),c,w,n,r*.216,bronze if bent else None)
    pin(ps[-1]+g*.216,n,r*.218,c,w,6)
def laurels(b,s,c,low=.317,hi=1.07,down=0):
    path=[b.at(a*s,.036+down,.414) for a in span(8,low,hi)]
    rope(path,.143,c,body,4)
    for i in [0,2,4]:
        t=lerp(low,hi,(i+1)/8)
        for j in [-1,1]:
            q=b.at(s*(t+.121),j*.341+down,.611)
            r=b.at(s*(t+.227),j*.427+down,.434)
            leaf(path[i],q,r,.476,c,body,b.normal(s*t),n=4)
def hangingKey(p,n,r,c,w,out=0):
    e,f,g=frame(n);e=e*cos(out)-f*sin(out);f=g.cross(e)
    hoop(p,g,r,c,.257,w,n=10)
    a=p-f*r
    b=p-f*r*4.917+g*r*.173
    rope([a,b],.386,c,w,6)
    for i in [0,1]:
        v=b+f*r*(.243+i*.866)
        rope([v,v+e*r*(1.11 if i else 1.339)],.347,c,w,5)
    for q in [a-f*.617,b+f*r*1.883]:
        disk(q,f,.572,c,.346,7,w)
def gildBell(p,n,r,c,w):
    e,f,g=frame(n);u=Y
    ring=[(-.98,1.02),(-.861,.928),(-.66,.721),(.036,.633),(.57,.526),(.694,.34),(.787,.263)]
    def pt(a,t):return p+r*(Y*t+(e*sin(a)+g*cos(a))*curve(ring,t)[0])
    grating(span(11,0,TAU),[k[0] for k in ring],pt,lambda a,t:enamel(c,.93+t*.21,a),w,True,cap=True)
    for t in [-.846,-.649]:
        rope([pt(a,t) for a in span(12,0,TAU)],r*.073,c,w,4,closed=True,look=-Y)
    pin(p-Y*r*1.091,n,r*.284,bronze,w,n=6)
    hoop(p+Y*r*.941,n,r*.371,c,.21,w,n=9)
