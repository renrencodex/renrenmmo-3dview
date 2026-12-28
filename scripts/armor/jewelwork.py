"""形面、嵌线与宝石。所有高光和凹槽跟随对应网格，不用相机贴片。"""
from functools import lru_cache
TAU=pi*2
Z=V((0,0,1));Y=V((0,1,0));X=V((1,0,0))
HED='Head'
ink=tone('130f1e');pit=tone('090817');ivory=tone('ffdfaa');bone=tone('ebd5b6')
steel=tone('8795b6');sil=tone('d3ddf3');leather=tone('903d20');bronze=tone('b2692b')
gold=tone('eca032');rubine=tone('b21425');sky=tone('40b9ec');night=tone('18213d')
pearl=tone('eee4e6');charcoal=tone('2a2334');graphite=tone('45394e')
def colorMix(a,b,h):
    if isinstance(a,str):a=tone(a)
    if isinstance(b,str):b=tone(b)
    h=sat(h)
    return tuple(lerp(u,v,h) for u,v in zip(a,b))
@lru_cache(maxsize=65536)
def _paint(c,i):
    if isinstance(c,str):c=tone(c)
    t=i/160.
    warm=c[0]>1.15*c[2] and c[0]>.23
    if t<=1:
        darkening=(t**1.56,t**2.12,t**2.31) if warm else (t**1.94,t**1.85,t**1.69)
        return tuple(lerp(k,n,h) for k,n,h in zip(ink,c,darkening))
    # A glancing specular is lighter but does not bleach the whole field.
    if warm:sheen=(1,.78,.4)
    elif max(c)>.45:sheen=(.82,.95,1)
    else:sheen=(.47,.53,.73)
    a=sat((t-1)/.65)
    glow=tuple(lerp(k,max(k,n),a**(1.22 if warm else 1.57)) for k,n in zip(c,sheen))
    return colorMix(glow,(1.,1.,1.),(t-1.65)/.36)
def patina(c,k):
    return _paint(c,round(160*sat(k,0,2.05)))
def enamel(c,t,a=0,shade=0):
    # Irregular narrow brush strokes along the curve of a plate.
    k=.72+.27*t+.08*sin(5*a+3*t)+.09*cos(9*a-2.2*t)
    k+=.27*bell(sin(a+1.01-t*.41),.26)+.15*bell(sin(2*a-.6+t*.7),.22)
    return patina(c,k+shade)
def vlerp(a,b,x):
    return V(a).lerp(V(b),x)
def bez(pts,t):
    g=[V(p) for p in pts]
    while len(g)>1:g=[a.lerp(b,t) for a,b in zip(g,g[1:])]
    return g[0]
def arc(pts,n):
    return [bez(pts,t) for t in span(n)]
def frame(normal,up=Y):
    n=V(normal).normalized()
    if abs(n.dot(up))>.99:up=Z if abs(n.z)<.99 else X
    e=V(up).cross(n).normalized()
    return e,n.cross(e),n
def grating(us,vs,func,tint,w=HED,loop=False,rev=False,flat=False,cap=False,join=False,finish=None):
    """Loft at non-uniform stations with the paint stored at face corners."""
    if isinstance(us,int):us=span(us)
    if isinstance(vs,int):vs=span(vs)
    if loop:us=us[:-1]
    if join:vs=vs[:-1]
    rows=[];ramps=[]
    for k,v in enumerate(vs):
        ids=[];row=[]
        for j,u in enumerate(us):
            p=func(u,v)
            ids.append(B.pt(p,w))
            row.append(tint(u,v) if callable(tint) else tone(tint) if type(tint)==str else tint)
        rows.append(ids);ramps.append(row)
    uv=finishUV(finish,rows,loop,join) if finish else None
    if not uv:uv=gridmap(rows,ramps,loop,join)
    for k in range(len(vs)-(0 if join else 1)):
        L=(k+1)%len(vs)
        for j in range(len(us)-(0 if loop else 1)):
            l=(j+1)%len(us)
            B.face([rows[k][j],rows[k][l],rows[L][l],rows[L][j]],
                   [ramps[k][j],ramps[k][l],ramps[L][l],ramps[L][j]],flat,rev)
            if uv:layFinish(uv,j,k,rev)
    if cap and loop and not join:
        for k in [0,-1]:
            B.face(rows[k],ramps[k] if cap==True else cap,True,rev!=(k==0))
    return rows
def disk(center,normal,radius,dye,depth=.32,n=12,w=HED,aspect=1,bevel=.14,angle=0,cut=False,up=Y):
    # Bezel with a darker flange at the base, a lit slope and a quieter face.
    e,f,g=frame(normal,up)
    p=V(center)
    rows=[(-.65,.84,.32),(-.23,1,.58),(.49,1,.88),(.86,1-bevel,1.34),(.88,1-bevel*1.09,.84)]
    def pt(a,j):
        h,r,_=rows[j]
        return p+g*(h*depth)+radius*r*(cos(a)*e+sin(a)*f*aspect)
    def inked(a,j):
        return patina(dye,rows[j][2]+(.125 if j!=3 else .38)*sin(a*2+.52)+.12*sin(a))
    grating(span(n,angle,TAU+angle),list(range(len(rows))),pt,inked,w,True,False,cut,True)
def pin(pos,normal,r=.38,c=None,w=HED,n=7,depth=.75):
    if c is None:c=metal
    x,y,z=frame(normal);p=V(pos);radii=(.93,1,.63,.27);k=(-.34,.05,.59,.86);val=(.24,.61,1.12,1.75)
    def pt(a,j):return p+r*(radii[j]*(cos(a)*x+sin(a)*y)+depth*k[j]*z)
    def valfn(a,j):return patina(c,val[j]+(.14+.09*j)*sin(a-.63))
    if r<=.773:
        n=max(4,min(n,6))
        bottom=B.pt(p-z*r*depth*.501,w);top=B.pt(p+z*r*depth*.892,w)
        rings=grating(span(n,0,TAU),[1,2],pt,valfn,w,True)
        for i in range(n):
            j=(i+1)%n;a=i*TAU/n;b=(i+1)*TAU/n
            lo=[valfn(a,1),valfn(b,1),patina(c,.284)]
            hi=[valfn(a,2),valfn(b,2),patina(c,1.817)]
            B.face([rings[0][i],rings[0][j],bottom],lo,False,True)
            B.face([rings[1][i],rings[1][j],top],hi)
    else:
        grating(span(n,0,TAU),[0,1,2,3],pt,valfn,w,True,cap=True)
def rope(path,width,c,w=HED,n=6,flat=False,look=Z,closed=False,glint=.19,shade=0,metallic=True):
    """Tapered rolled beading. The angle of each section is transported along the curve."""
    pts=[V(p) for p in path]
    if len(pts)<2:return
    if isinstance(width,(int,float)) and width<.319:n=min(4,n)
    if closed and (pts[-1]-pts[0]).length<.0001:pts=pts[:-1]
    N=len(pts);m=[];d=[]
    for k,p in enumerate(pts):
        u=k/(N if closed else N-1)
        direction=(pts[(k+1)%N if closed else min(N-1,k+1)]-pts[k-1 if closed else max(k-1,0)]).normalized()
        normal=V(look(u) if callable(look) else look)
        if not callable(look) and m and not closed:normal=m[-1][1]
        left=normal.cross(direction)
        if left.length<.05:left=direction.orthogonal()
        a=left.normalized();b=direction.cross(a).normalized()
        rad=width(u) if callable(width) else width[k] if isinstance(width,list) else width
        if not isinstance(rad,(tuple,list)):rad=(rad,rad)
        m.append((a,b));d.append((a*rad[0],b*rad[1]))
    def at(a,i):return pts[i]+d[i][0]*cos(a)+d[i][1]*sin(a)
    def color(a,i):
        u=i/(N if closed else N-1)
        val=.72+.37*sin(a)+.19*cos(a)+glint*sin(11*u+.48)+glint*.7*cos(18.8*u-1.95)
        if metallic:val+=.30*max(0,sin(a+.52))**9
        else:val=.79+.64*(val-.8)
        return patina(c(u) if callable(c) else c,val+shade)
    grating(span(n,0,TAU),list(range(N+(1 if closed else 0))),at,color,w,True,False,flat,not closed,closed)
def ribbon(path,width,dye,w=HED,normal=Z,depth=.32,border=None,fold=.67,end=False,flip=False,back=True,shade=0):
    # A sculpted repoussé strip, not a flat plane. Its lowest return goes into the shell.
    ps=[V(p) for p in path];N=len(ps)
    if N<2:return
    frames=[]
    for i,p in enumerate(ps):
        t=i/(N-1);n=V(normal(t) if callable(normal) else normal).normalized()
        tang=(ps[min(N-1,i+1)]-ps[max(0,i-1)]).normalized()
        a=n.cross(tang).normalized()
        if a.length<.3:a=tang.orthogonal().normalized()
        b=tang.cross(a).normalized()
        rad=width(t) if callable(width) else width[i] if type(width)==list else width
        thick=depth(t) if callable(depth) else depth
        frames.append((a*rad,b*thick))
    geo=[(-1,-.2,.27),(-.92,.33,.84),(-.66,.56,1.51),(.0,1.,1.09),(.74,fold,.65),(.965,.39,1.17),(1,-.19,.31)]
    if border:
        geo=[(-1,-.32,.21),(-.98,.38,1.06),(-.75,.71,1.51),(-.64,.45,.63),(0,1.,1.13),(.64,.5,.79),(.78,.75,1.43),(.975,.32,.82),(1,-.33,.36)]
    if not border and isinstance(width,(int,float)) and width<.469:
        geo=[(-1,-.244,.34),(-.777,.552,1.41),(0,1.,1.17),(.723,.615,.731),(1,-.237,.381)]
    if back:geo.append((0,-.82,.36))
    geo=geo[::-1] if not flip else geo
    def pt(k,i):
        x,z,_=geo[k];return ps[i]+frames[i][0]*x+frames[i][1]*z
    def val(k,i):
        x,z,h=geo[k];t=i/(N-1);d=dye(t) if callable(dye) else dye
        return patina(border if border and abs(x)>.7 else d,h+.15*sin(t*9+1.6*x)+.095*cos(t*15-x)+shade)
    grating(list(range(len(geo)+int(back))),list(range(N)),pt,val,w,back,flip,False,back)
def leaf(p,q,r,width,c,w=HED,normal=Z,lip=None,depth=None,n=6):
    pts=arc([p,q,r],n)
    ribbon(pts,lambda t:width*(.04+.96*sin(pi*t)**.81*(1.38-.76*t)),c,w,normal,lambda t:(depth if depth is not None else width*.52)*(.14+.86*sin(pi*t)**.67),lip)
def gemcut(p,normal,r,c=None,aspect=1,n=6,w=HED,seat=None,angle=pi/2,up=Y,simple=False):
    """Pavilion, girdle, upper bevel, table. Each facet has its own bicolour reflection."""
    if c is None:c=jewel
    if seat is None:seat=metal
    x,y,z=frame(normal,up);p=V(p)
    if seat:
        disk(p-z*r*.11,z,r*1.08,seat,r*.43,n,w,aspect,.115,angle,False,up)
        if not simple:disk(p+z*r*.205,z,r*.887,ink,r*.13,n,w,aspect,.09,angle,False,up)
    p=p+z*r*(.23 if seat else 0)
    h=[(-.14,.71,0),(.042,.811,0),(.215,.676,.04),(.442,.363,0),(.512,.154,-.08)]
    if simple:h=h[:2]+[(.42,.25,0)]
    prev=None
    start=len(B.pts)
    for j,(a,b,rot) in enumerate(h):
        ids=[]
        for i in range(n):
            t=angle+(i+rot)*TAU/n
            ids.append(B.pt(p+r*(cos(t)*x*b+sin(t)*y*b*aspect+a*z),w))
        if j:
            for i in range(n):
                t=angle+(i+.5)*TAU/n
                flash=.67+.26*sin(t*2.3+j*1.4)+.18*sin(t-.48)
                if j==2:flash+=.38
                if j==3:flash+=.18
                if i==0 and j in [2,3]:flash=1.39
                if i==n-1 and j==3:flash=.49
                if i==int(n*.56) and j==2:flash=1.26
                k=(i+1)%n
                f0,f1,f2,f3=[patina(c,flash*v) for v in (.79,1.04,1.26,.85)]
                if i==0 and j==2:f2=tone('fff7e2')
                if j in (2,3):
                    B.face([prev[i],prev[k],ids[k]],[f0,f1,f2],True)
                    B.face([prev[i],ids[k],ids[i]],[patina(c,flash+.11),patina(c,flash+.25),f3],True)
                else:B.face([prev[i],prev[k],ids[k],ids[i]],[f0,f1,f2,f3],True)
        else:B.face(ids,ink,True,True)
        prev=ids
    B.glass.append((start,len(B.pts)))
    B.face(prev,[patina(c,1.01+.43*cos(i*TAU/n)+.21*sin(i*TAU/n)) for i in range(n)],True)
def bevelPoly(pts,normal,dye,depth,w=HED,edge=None,bevel=.132,peak=0,smooth=False):
    # Convex or star-shaped piece with a small return around its perimeter.
    pts=[V(p) for p in pts];cnt=len(pts)
    p=sum(pts,V())/cnt
    g=V(normal).normalized()
    if sum((a-p).cross(b-p).dot(g) for a,b in zip(pts,pts[1:]+pts[:1]))<0:pts.reverse()
    rows=[(-.48,1-bevel*.42,.35),(-.15,1,.51),(.27,1,.78),(.56,1-bevel,1.46),(.55,1-bevel*1.28,.88)]
    def pt(u,k):
        h,rr,v=rows[k]
        return p+(pts[u]-p)*rr+g*depth*h
    def clr(u,k):
        c=edge if edge and k<4 else dye
        return patina(c,rows[k][2]+.16*sin(u*2.31)+.12*cos(u*1.13))
    rings=grating(list(range(cnt+1)),list(range(5)),pt,clr,w,True,False,not smooth)
    B.face(rings[0],patina(dye,.37),True,True)
    idx=B.pt(p+g*depth*(.56+peak),w)
    for i in range(cnt):
        j=(i+1)%cnt
        B.face([rings[-1][i],rings[-1][j],idx],[clr(i,4),clr(j,4),patina(dye,1.03+.23*cos(i*2.2))],not smooth)
def rosette(center,normal,r,c,w=HED,points=4,shape=.38,jewelColor=None,angle=pi/2,ratio=1,up=Y):
    e,f,n=frame(normal,up);p=V(center)
    pts=[p+(e*cos(a)+f*ratio*sin(a))*(r*(shape if i%2 else 1)) for i,a in enumerate(span(points*2,angle,TAU+angle)[:-1])]
    bevelPoly(pts,n,c,r*.187,w,None,.145,.85,True)
    if jewelColor:gemcut(p+n*r*.184,n,r*shape*1.03,jewelColor,1,6,w,c,up=up,simple=True)
def farc(c,u,v,r,s,a,b,n):
    return [V(c)+V(u)*(cos(t)*r)+V(v)*(sin(t)*s) for t in span(n,a,b)]
def curvedFoil(path,width,c,w=HED,n=5,light=0):
    rope(arc(path,n),width,c,w,5,shade=light)
def braid(path,r,c1,c2,w=HED,turns=5):
    ps=[V(p) for p in path]
    for j,col in enumerate([c1,c2]):
        track=[]
        for i,p in enumerate(ps):
            m=(ps[min(i+1,len(ps)-1)]-ps[max(i-1,0)]).normalized()
            a,b,_=frame(m)
            ang=i/(len(ps)-1)*TAU*turns+j*pi
            track.append(p+r*.56*(a*cos(ang)+b*sin(ang)))
        rope(track,r*.54,col,w,5)
def lacquer(c,gloss=.8):
    return patina(c,gloss)
def pearlLine(p,q,r,dye,size=.46,n=9,w=HED):
    path=arc([p,q,r],n)
    rope(path,.16,metal,w,4)
    for i,a in enumerate(path):
        pin(a,Z,size*(.82+.21*sin(i*pi/n)),dye,w,6,1.22)
def gem(pos,r,w,color,aspect=1,n=6):
    gemcut(pos,Z,r,color,aspect,n,w,metal)
