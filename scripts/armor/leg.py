"""腿部连续拓扑。两侧裤裆共用顶点，不在裤腿间另塞一块平底模型。"""
def riseY():
    return 86.719 if F else 85.437
def thighProfile(y):
    wide=role=='M' or code in ('CW3','MW2','MW4','MR2','MR6')
    rows=[(17,FOOT,ankZ,3.581,3.973),(24,FOOT,ankZ,4.097,4.183),(30,FOOT,-7.581,4.737,4.847),
        (33,FOOT,-7.411,5.114,5.236),(39,FOOT,-6.615,5.596,5.653),(45,FOOT,-5.73,5.68,5.67),
        (49.35,FOOT,-4.933,5.224,5.187),(KNEE,FOOT,-3.491,5.248,5.712),
        (60,FOOT,-3.274,5.643,6.267),(66,FOOT-.196,-3.136,6.619,7.216),(74,FOOT-.336,-2.756,7.614,8.278),
        (81,FOOT-.485,-2.493,8.394,9.068),(86,FOOT-.637,-2.557,8.927,9.297),
        (91,FOOT-.76,-2.716,9.314,9.518),(97,FOOT-1.117,-2.773,9.743,9.871)]
    cx,cz,rx,rz=curve(rows,y)
    if not F:
        cx+=.311*ease(72,88,y);rx=rx*1.078-.293*ease(71,87,y)
        rz+=.369
    if role=='K':rz+=.489
    if wide:
        volume=1.216
        if code=='MM2':volume=2.687
        if code in ['MR2','CM3','MM6']:volume=1.926
        fold=volume*bell(y-67.3,7.7)+.57*bell(y-46,5.111)
        rx+=fold;rz+=fold*1.041
    if code in ('MM2','MR2','CM1','MM6'):
        t=ease(49,40,y)*ease(25,36,y)
        rx+=.686*t;rz+=.691*t
    if not F and y>61:rx=min(rx,cx-.099)
    return cx,cz,rx,rz
def thighSurface(s,y,a,d=0):
    cx,cz,rx,rz=thighProfile(y)
    rise=riseY()
    # The inseam approaches the common bottom vertex gradually.
    t=ease(rise-5.271,rise,y)
    cx=lerp(cx,(cx+rx)*.5,t);rx=lerp(rx,cx,t)
    if y>=rise:rx=cx
    x=sin(a);z=cos(a)
    broad=role=='M' or code in ('MR2','MR6','MW4','CW3')
    crease=.256*sin(.93*y+x*2.92+z*.841)*bell(y-KNEE,8.641)
    crease+=.127*cos(1.482*y-2.917*x)*bell(y-KNEE+3.,5.772)
    crease+=.133*sin(1.49*y-x*1.526)*bell(y-81,4.176)
    if broad:
        crease+=.364*cos(a*8+.231*sin(y*.301))*bell(y-68,10.267)
        crease+=.264*cos((y-61.297)*.831-.969*x)*bell(y-63,6.716)
        crease+=.194*sin(14*a+1.232*cos(y*.421))*bell(y-69.9,9.797)
        crease+=.229*sin((y-81)*1.392+1.23*z)*bell(y-81,4.692)
    crease*=1-ease(rise-5,rise,y)
    x0=cx+(rx+crease)*powc(x,.962)
    z0=cz+(rz+crease)*powc(z,.964)
    # Upper half-arches meet on both sides of the rise. Their front and back
    # have different heights so the seat can retain its original side profile.
    if y>rise:
        a0=(a+pi*.5)*.5
        theta=a0-.212*sin(2*a0)
        c=cos(theta);i=sin(theta)
        high=contour(theta,y,-.529 if y>=99 else -.441)
        alpha=ease(rise,rise+9.548,y)
        zfront=1.-(1.-alpha)**1.231
        zback=1.-(1.-alpha)**1.173
        u=alpha+.171*(1-alpha)*ease(rise,rise+3.,y)
        t=lerp(zback,zfront,ease(-.15,.15,c))
        x0=lerp(x0,high.x,u)
        z0=lerp(z0,high.z,t)
        z0+=1.193*max(0,-c)*bell(x0,3.96)*bell(y-92.1,6.336)
        z0-=.239*max(0,c)*bell(x0,2.369)*bell(y-95.6,5.192)
    return V((s*(x0+x*d),y,z0+z*d))
def seatBind(p):
    x,y,z=p
    if y<79:return leg(p)
    if y>=HIP+5:return body(p)
    t=ease(HIP+5,HIP-12,y)
    other=.5*(1-ease(0,5.14,abs(x)))*ease(riseY()-3.82,riseY(),y)
    return weave(body(p),mixweights('thigh_'+choose(x),'thigh_'+choose(-x),other),t)
def trouserColor(a,y):
    palette={
       'CW':('523842','222846','263253','3d2733','392635','32232c'),
       'MW':('362c38','903f1c','252540','4d275f','381625','221c2b','22192f'),
       'CK':('222645','22203f','302735','66274b','e2d5b8','dedbd2'),
       'MK':('2b2028','462420','253ca2','41213e','ae111a','d8dad5','261b2b'),
       'CM':('3f335c','d9d7eb','134636','491654','422a6b','901421'),
       'MM':('614149','241544','ead9cd','682570','452455','dcc8a1','571648'),
       'CR':('56541a','683321','1e3d41','3f254a','ddceac','302431'),
       'MR':('393142','b37542','233b77','442448','341e2d','ddd7c4','211829')}
    d=palette[code[:2]][seq-1]
    shade=.831+.11*cos(a)**2+.064*sin(4*a-.791+.116*y)+.041*cos(3*a+.296*y)
    shade-=.164*max(0,-sin(a))**4+.331*bell(y-104,7)
    # Broken highlights and dark folds at the groin and behind the knee.
    u=sin(a);v=cos(a)
    shade+=bell(y-64.27,8.1)*(.082*cos(.776*y+1.633*u)+.046*sin(2.44*y+3.67*u))
    shade+=bell(y-85,6)*(.082*sin(y*.991-2.424*u)+.072*sin(y*1.233+2.369*u))
    shade+=.131*bell(u+.36-.36*sin(y*.124),.307)*bell(y-72,11.)
    shade-=.173*max(0,-v)**2*bell(y-55,7.8)
    if code in ('CK3','CW4','MK4','CR4','MW1'):
        spanA=10*a;spanY=(y-60)*.723
        shade-=.181*max(0,cos(spanA+spanY),cos(spanA-spanY))**5
        shade+=.091*max(0,sin(spanA+spanY),sin(spanA-spanY))**4
    if code in ('MM2','CM1','MW4','MR2','MM6','CM3'):
        shade+=.138*sin(9*a+.311*cos(y*.421))+.066*cos(13*a+y*.114)
    shade+=.049*sin(7*a-.215*y)
    shade-=.168*bell(u-.96,.138)
    shade-=.106*ease(.186,1,-sin(a))*bell(y-82,10.)
    # Valleys of the gathered fabric stay darker than convex folds.
    if code in ('MM2','MR2','CM1','CM2','CM3','MM6','MW4','CW3'):
        shade+=.121*cos(a*8+.231*sin(y*.301))*bell(y-68,11.234)
        shade+=.132*cos((y-61.297)*.831-.969*u)*bell(y-63,7.716)
    return patina(d,min(shade,1.043))
def trouserPattern(s):
    def dye(a,y,uv):
        if y>110.57:return patina(cloth,.3)
        return [trouserColor(q,y) for q,y in uv]
    return dye
def legClearance(s,p):
    # Some flared cuffs reach past x=0 in the bind pose. Keep a soft 1.6 cm
    # inner roll and retain the correct side for each vertex before weighting.
    if s*p.x<1.6:
        p.x=s*(.031+1.569*exp((s*p.x-1.6)/1.569))
    return p

def breeches():
    y0=riseY()
    ys=sorted(set([19.93,22,24,27,30,33,36,38,40,42,44,45.5,47,48.6,50,51,52.5,54,55.86,57,58.6,60,61.57,63,65,67,70,73,76,79,
                   y0-5,y0-3.5,y0-1.93,y0-.917,y0,y0+.867,y0+1.723,y0+2.84,y0+4.19,y0+5.81,y0+7.72,y0+9.526,98,100,103,106,109,110.431,111]))
    n=26 if code in ("MM2","MR2","CM1","CM2","CM3","MM6","MW4","CW3","CR5") else 22
    angles=span(n,-pi/2,pi*1.5)
    shared={};hem=[]
    for s in [1,-1]:
        pattern=trouserPattern(s)
        rings=[];corners=[]
        for i,y in enumerate(ys):
            ids=[]
            for j,a in enumerate(angles):
                p=thighSurface(s,y,a)
                if y<y0:
                    tgt=legClearance(s,p.copy())
                    p.x=lerp(tgt.x,p.x,ease(y0-3,y0,y))
                    if s*p.x<.002:p.x=s*.002
                if y>110.6:p+=V((-p.x,0,-p.z-2.62))*.142
                edge=j==0 or j==n
                if edge and y>=y0:
                    key=(i,j if y>y0 else 0)
                    if key not in shared:shared[key]=B.pt((0,y,p.z),seatBind)
                    idx=shared[key]
                elif y<y0 and j==n:idx=ids[0]
                else:idx=B.pt(p,seatBind)
                ids.append(idx)
            if i:
                for j in range(n):
                    a,b=angles[j:j+2]
                    uvs=[(a,ys[i-1]),(b,ys[i-1]),(b,y),(a,y)]
                    col=pattern((a+b)*.5,.5*(y+ys[i-1]),uvs)
                    corners.append(len(B.uv))
                    B.face([previous[j],previous[j+1],ids[j+1],ids[j]],col,False,s<0)
            else:B.face(ids[:-1],dark,True,s>0)
            previous=ids
            rings.append(ids)
        finish='quilt' if code in ('CW2','CW4','MW1','CK1','CK2','CK3','MK4','MK7','CR2','MR4') else 'damask' if code in ('MW4','CK4','MK3','MK5','MM1','CM4','CM5','MM7','CR5','MR3') else 'hide' if role in 'WR' and seq<4 else 'weave'
        surface=finishUV(finish,rings,False,False)
        for i,corner in enumerate(corners):
            j,h=divmod(i,n)
            (u0,u1),(v0,v1)=surface[0][h],surface[1][j]
            quad=[(u0,v0),(u1,v0),(u1,v1),(u0,v1)]
            B.uv[corner:corner+4]=quad[::-1] if s<0 else quad
        hem.extend(ids[:-1] if s==1 else ids[:0:-1])
    B.face(hem,dark,True)

def trouse():
    use('legs')
    breeches()
    legSkirt()
    for s in [-1,1]:
        B.localToBind=lambda p:legClearance(s,p)
        gusset(s)
        piping(s)
        privateCuisses(s)
        if role=='W':ironKnee(s)
        elif role=='K':orderKnee(s)
        elif role=='R':huntKnee(s)
        elif role=='M':mageKnee(s)
        legwork(s)
        B.localToBind=None

def shoes():
    use('feet')
    for s in [-1,1]:
        B.localToBind=lambda p:legClearance(s,p)
        l=Last(s)
        l.sole();l.instep();l.heel();l.stem()
        shoeUpper(l)
        footwork(l)
        B.localToBind=None
